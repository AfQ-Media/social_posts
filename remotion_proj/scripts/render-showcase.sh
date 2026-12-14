#!/bin/bash
set -e
cd "$(dirname "$0")/.."
mkdir -p out

IDS="workout__hatha-yoga,music__guitar,groups__book-clubs,things-to-go-to-around-the-light-rail-stations__judkins-park"

echo "=== generating announcement narration ==="
python3 scripts/narrate.py --only "$IDS"

echo "=== rendering 4 entries x 3 variants with narration ==="
node scripts/render-all.mjs --only "$IDS" --format all --force --out out

echo "=== SHOWCASE RENDER COMPLETE ==="
ls -lh out/*.mp4
