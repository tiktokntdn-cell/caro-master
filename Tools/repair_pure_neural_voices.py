import asyncio
import os
import re
import shutil
import time
import edge_tts

ROOT = r"C:\Users\Home\Documents\Codex\App_Co_Caro_Master"
VOICE_JS = os.path.join(ROOT, "web", "js", "voice.js")
AUDIO_DIR = os.path.join(ROOT, "web", "audio")

PACK_SPECS = [
    ("vi_hoaimy",    "vi-VN-HoaiMyNeural",  "LINES_VI",     False),  # keep existing pure fff364c4
    ("vi_namminh",   "vi-VN-NamMinhNeural", "LINES_VI",     False),  # keep existing pure fff364c4
    ("vi_taothao",   "vi-VN-NamMinhNeural", "vi_taothao",   True),   # fresh uniform neutral for pitch-shift
    ("vi_khongminh", "vi-VN-NamMinhNeural", "vi_khongminh", True),   # fresh uniform neutral for rate-shift
]


def extract_js_blocks(js_text):
    def parse_cat_obj(block_text):
        cats = {}
        for m in re.finditer(r'(\w+)\s*:\s*\[(.*?)\]', block_text, re.S):
            cat = m.group(1)
            lines = re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(2))
            if lines:
                cats[cat] = [s.replace('\\"', '"') for s in lines]
        return cats

    m_vi = re.search(r'const LINES_VI\s*=\s*\{(.*?)\n  \};', js_text, re.S)
    m_tt = re.search(r'vi_taothao\s*:\s*\{(.*?)\n    \},', js_text, re.S)
    m_km = re.search(r'vi_khongminh\s*:\s*\{(.*?)\n    \},', js_text, re.S)
    assert m_vi and m_tt and m_km, "Failed to parse voice.js banks!"
    return {
        "LINES_VI": parse_cat_obj(m_vi.group(1)),
        "vi_taothao": parse_cat_obj(m_tt.group(1)),
        "vi_khongminh": parse_cat_obj(m_km.group(1)),
    }


def clean_tts_text(text):
    t = text.replace("?!", "?").replace("!?", "!").replace("...", ", ")
    t = re.sub(r"\s+", " ", t).strip()
    return t


async def fetch_once(text, voice_name):
    comm = edge_tts.Communicate(text, voice_name)
    buf = bytearray()
    async for chunk in comm.stream():
        if chunk["type"] == "audio":
            buf.extend(chunk["data"])
    return bytes(buf)


async def worker(wid, queue, stats):
    while True:
        item = await queue.get()
        if item is None:
            queue.task_done()
            return
        pack_id, voice_name, key, text, out_path, tries = item
        spoken = clean_tts_text(text)
        ok = False
        try:
            data = await asyncio.wait_for(fetch_once(spoken, voice_name), timeout=8.5)
            if len(data) > 1500 and data[:4].hex() == "fff364c4":
                tmp_path = out_path + f".w{wid}.tmp"
                with open(tmp_path, "wb") as f:
                    f.write(data)
                os.replace(tmp_path, out_path)
                stats["ok"] += 1
                ok = True
                if stats["ok"] % 10 == 0 or stats["ok"] == stats["total"]:
                    print(f"Progress: {stats['ok']}/{stats['total']} (elapsed={time.time()-stats['t0']:.0f}s, q={queue.qsize()})", flush=True)
        except Exception:
            pass

        if not ok:
            if tries < 40:
                await asyncio.sleep(0.25)
                await queue.put((pack_id, voice_name, key, text, out_path, tries + 1))
            else:
                stats["failed"].append(key)
                print(f"FAILED after 40 tries: {key}", flush=True)
        queue.task_done()


async def main():
    js_text = open(VOICE_JS, "r", encoding="utf-8").read()
    banks = extract_js_blocks(js_text)

    for dup in ("vi_nhi", "vi_suphu"):
        dp = os.path.join(AUDIO_DIR, dup)
        if os.path.isdir(dp):
            shutil.rmtree(dp)

    # Clean up any leftover .tmp or manifest files
    for root_d, _, files in os.walk(AUDIO_DIR):
        for fn in files:
            if fn.endswith(".tmp") or fn.startswith(".pure_neural"):
                try:
                    os.remove(os.path.join(root_d, fn))
                except Exception:
                    pass

    queue = asyncio.Queue()
    skipped = 0
    total_jobs = 0
    for pack_id, voice_name, bank_key, force_regen in PACK_SPECS:
        pack_dir = os.path.join(AUDIO_DIR, pack_id)
        os.makedirs(pack_dir, exist_ok=True)
        for cat, lines in banks[bank_key].items():
            for idx, text in enumerate(lines):
                key = f"{pack_id}/{cat}_{idx}.mp3"
                out_path = os.path.join(pack_dir, f"{cat}_{idx}.mp3")
                if not force_regen and os.path.exists(out_path) and os.path.getsize(out_path) > 1500:
                    with open(out_path, "rb") as f:
                        if f.read(4).hex() == "fff364c4":
                            skipped += 1
                            continue
                total_jobs += 1
                queue.put_nowait((pack_id, voice_name, key, text, out_path, 1))

    stats = {"total": total_jobs, "ok": 0, "failed": [], "t0": time.time()}
    print(f"Queue ready: {total_jobs} clips to generate | {skipped} pure neural clips kept | 18 parallel workers (8.5s timeout)", flush=True)

    num_workers = 18
    workers = [asyncio.create_task(worker(i, queue, stats)) for i in range(num_workers)]
    await queue.join()
    for _ in range(num_workers):
        await queue.put(None)
    await asyncio.gather(*workers)

    print(f"DONE in {time.time()-stats['t0']:.1f}s | ok={stats['ok']}/{total_jobs} | failed={len(stats['failed'])}", flush=True)
    if stats["failed"]:
        print("FAILED:", stats["failed"], flush=True)
        raise SystemExit(1)

    # Strict audit of ALL MP3 files across ALL VI + EN packs
    total_files = 0
    bad_files = []
    for d in sorted(os.listdir(AUDIO_DIR)):
        p = os.path.join(AUDIO_DIR, d)
        if not os.path.isdir(p):
            continue
        for fn in sorted(os.listdir(p)):
            if not fn.endswith(".mp3"):
                continue
            total_files += 1
            fp = os.path.join(p, fn)
            with open(fp, "rb") as f:
                hdr = f.read(4).hex()
            if hdr != "fff364c4":
                bad_files.append((f"{d}/{fn}", hdr))
    print(f"STRICT AUDIT: {total_files} MP3s checked | Pure Microsoft Neural (fff364c4) = {total_files - len(bad_files)}/{total_files} | Leaks = {len(bad_files)}", flush=True)
    if bad_files:
        print("LEAKS:", bad_files[:20], flush=True)
        raise SystemExit(2)


if __name__ == "__main__":
    asyncio.run(main())
