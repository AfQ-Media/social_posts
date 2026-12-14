#!/usr/bin/env python3
"""narrate.py — Generate announcement narration for every manifest entry.

Reads out_full/manifest.json, builds a short announcement line per entry,
synthesizes it with kokoro-onnx, and writes:
  public/voice/{id}.wav          — the announcement audio
  public/voice/{id}.meta.json     — { duration, durationInFrames, voice, text }

Skips entries that already have a WAV (rerun with --force to regenerate).
Only generates the entries listed in --only (comma separated), if provided.
"""
import argparse
import logging
import json
import os
import re
import sys

logging.getLogger("onnxruntime").setLevel(logging.ERROR)
logging.getLogger("kokoro_onnx").setLevel(logging.ERROR)

import soundfile as sf
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = os.path.join(ROOT, "../out_full/manifest.json")
VOICE_DIR = os.path.join(ROOT, "public/voice")
MODELS = os.path.join(ROOT, "models")

FPS = 30
VOICE = "am_michael"
SPEED = 1.05

NUMBER_WORDS = {
    1: "one", 2: "two", 3: "three", 4: "four", 5: "five",
    6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten",
    11: "eleven", 12: "twelve", 13: "thirteen", 14: "fourteen",
    15: "fifteen", 16: "sixteen", 17: "seventeen", 18: "eighteen",
    19: "nineteen", 20: "twenty",
}


def display_host(url):
    try:
        from urllib.parse import urlparse
        host = urlparse(url).netloc or url
        return re.sub(r"^www\.", "", host)
    except Exception:
        return url


def announcement(entry):
    spots = []
    seen = set()
    for u in (entry.get("links") or []):
        host = display_host(u)
        if host not in seen:
            seen.add(host)
            spots.append(host)
    text_items = entry.get("text_items") or []
    name = entry.get("name") or entry.get("id") or "Spot"
    parts = [f"{name}."]
    if text_items:
        # textItems are the actual "nearby" spots — announce those, not a count
        joined = ", ".join(text_items[:3])
        if len(text_items) > 3:
            joined += f", and {len(text_items) - 3} more"
        parts.append(f"Also near: {joined}.")
    elif spots:
        n = len(spots)
        word = NUMBER_WORDS.get(n, str(n))
        suffix = "local spot" + ("s" if n != 1 else "")
        parts.append(f"{word} {suffix}.")
    if len(parts) == 1:
        return None
    parts.append("Link in bio.")
    return " ".join(parts)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default=None, help="comma-separated entry ids")
    parser.add_argument("--limit", type=int, default=0, help="generate at most N (0 = all)")
    parser.add_argument("--chunk", type=int, default=-1, help="0-based chunk index (-1 = all)")
    parser.add_argument("--chunks", type=int, default=1, help="total chunks (chunk = 0-based)")
    parser.add_argument("--force", action="store_true", help="overwrite existing files")
    args = parser.parse_args()

    with open(MANIFEST) as f:
        manifest = json.load(f)

    only = set(args.only.split(",")) if args.only else None
    entries = [e for e in manifest if not only or e.get("id") in only]
    if args.chunk >= 0 and args.chunks > 1:
        import math
        size = math.ceil(len(entries) / args.chunks)
        entries = entries[args.chunk * size : (args.chunk + 1) * size]
    if args.limit:
        entries = entries[: args.limit]

    os.makedirs(VOICE_DIR, exist_ok=True)

    from kokoro_onnx import Kokoro
    print("loading kokoro model...")
    model = Kokoro(os.path.join(MODELS, "kokoro-v1.0.fp16.onnx"),
                    os.path.join(MODELS, "voices-v1.0.bin"))

    ok = skip = failed = 0
    for i, entry in enumerate(entries, 1):
        eid = entry.get("id") or re.sub(r"[^a-z0-9]+", "-", (entry.get("name") or "spot").lower())
        wav_path = os.path.join(VOICE_DIR, f"{eid}.wav")
        meta_path = os.path.join(VOICE_DIR, f"{eid}.meta.json")
        if os.path.exists(wav_path) and not args.force:
            skip += 1
            continue
        text = announcement(entry)
        if not text:
            print(f"[{i}/{len(entries)}] {eid}: no spots, skipping")
            failed += 1
            continue
        try:
            samples, sr = model.create(text, voice=VOICE, speed=SPEED, lang="en-us")
            duration = len(samples) / float(sr)
            sf.write(wav_path, samples, sr)
            with open(meta_path, "w") as f:
                json.dump({
                    "duration": round(duration, 3),
                    "durationInFrames": int(round(duration * FPS)),
                    "voice": VOICE,
                    "speed": SPEED,
                    "text": text,
                }, f, indent=2)
            ok += 1
            print(f"[{i}/{len(entries)}] {eid}: {duration:.1f}s — {text!r}")
        except Exception as e:
            failed += 1
            print(f"[{i}/{len(entries)}] {eid}: FAILED — {e}")

    print(f"\ndone. generated: {ok}, skipped(exists): {skip}, failed: {failed}")


if __name__ == "__main__":
    main()
