# Classes & More — Video Batch Renderer

Turns all 343 entries from the "Classes and More" sheet into animated MP4 videos (feed / story / wide) with an on-screen card, spoken announcement narration, and a royalty-free music bed.

**First time? Read [DEPLOY.md](../DEPLOY.md) for the full newbie-proof setup guide.**

## What the project contains

- `src/` — the animated card (Remotion), `src/Root.tsx` registers feed/story/wide compositions
- `public/fonts/` — Space Grotesk + Inter (woff2)
- `public/audio/background-music.mp3` — Mixkit's `Serene View` (royalty-free, no attribution required)
- `scripts/narrate.py` — builds the per-entry announcement narration (kokoro-onnx)
- `scripts/render-all.mjs` — renders any subset of the batch × any format
- `scripts/render-showcase.sh` — renders the 4 showcase entries × all formats
- `scripts/fetch-models.sh` — downloads the Kokoro TTS model (not committed to git)

## Quick check (3-entry test)

```bash
python3 scripts/narrate.py --limit 3
node scripts/render-all.mjs --limit 3 --out out
```

## The full batch

See [DEPLOY.md](../DEPLOY.md) — GitHub Actions (recommended), Colab, or Kaggle.
