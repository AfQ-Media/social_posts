# Classes & More — Full Batch Video Render

**What this does:** turns all **343 entries** from the "Classes and More" sheet into **1080×1080 feed videos**, **1080×1920 story videos**, and **1200×630 wide videos** (≈ **1,029 MP4s**) — each with an on-screen animated card and a short spoken announcement in clear voice, plus a royalty-free music bed.

**Time estimate:** about 40 s per video on a good machine (~10–12 h for the full batch). That is why the batch is designed to run in **chunks** across platforms.

---

## What you need

| Thing | Where it comes from |
|---|---|
| The repo | `remotion_proj/` below (the project) |
| The data | `out_full/manifest.json` (343 entries, ~700 KB — **no** images needed) |
| Kokoro TTS model | downloaded automatically by the setup script (~160 MB) |
| Node 20+ and Python 3.10+ | installed on the machine |

A deployment machine does **not** need `node_modules`, `out/`, `models/`, or `public/voice/` — those are all created at deploy time. Everything is re-runnable, so you can safely resume a failed chunk.

---

## Option A — GitHub Actions *(recommended for the full batch)*

This runs the entire batch in the cloud — no local install, no babysitting. It splits the 343 entries into **8 chunks** that render in parallel, then uploads a zip of videos per chunk.

### Step 1 — Create a repository

This guide assumes the repository lives at `https://github.com/YOUR_USERNAME/your-repo` — substitute your own URL throughout.

Option **A-1 (public repo — recommended for free, unlimited Actions minutes):**
1. Create a **public** repo on GitHub (e.g. `classes-and-more-videos`).
2. Put the following **inside** the repo, preserving the structure:

```
.github/workflows/render.yml   ← workflow (at repo ROOT — required by Actions)
remotion_proj/
├── package.json
├── package-lock.json
├── requirements.txt
├── tsconfig.json
├── .gitignore
├── src/                  (VideoCard.tsx, fonts.ts, showcase.ts, Root.tsx, index.ts, index.css)
├── public/               (audio/background-music.mp3, fonts/*.woff2)
├── scripts/              (render-all.mjs, render-showcase.sh, fetch-models.sh, narrate.py)
└── out_full/            (manifest.json — the 343 entries, ~700 KB)
```

3. **Do NOT commit** `node_modules/`, `out/`, `models/`, or `public/voice/` (they are huge and are re-created automatically). The `.gitignore` already prevents this if you use git.
4. Push the repo to GitHub. **Easiest path: use the Colab push notebook** — upload `social_posts_deploy.zip` to Colab, open `colab/push-to-github.ipynb`, add your GitHub token to Colab's Secrets as `GITHUB_TOKEN`, and the notebook does the clone → copy → commit → push — including preserving the existing repo `README.md` untouched.
   - **Manual alternative:** `git init`, `git add`, `git commit`, `git remote add origin <url>`, `git push -u origin main`.

Option **A-2 (private repo):** same steps, but free GitHub Actions minutes are limited on private repos — the full batch may exceed them. Use the Chunk approach below or the Kaggle/Colab option (Option B/C) instead.

### Step 2 — Run the workflow

1. Open the repo on GitHub → tab **Actions**.
2. Click **Render full batch (343 entries x 3 variants)** in the left sidebar.
3. Click the **Run workflow** button — nothing to configure for 8 chunks.
4. Wait — the first job takes ~30–60 min; the others run in parallel. The whole batch finishes when all 8 `chunk` jobs show green.

### Step 3 — Get your videos

1. Open the run → click each **chunk** job.
2. Scroll to **Artifacts** at the bottom and download `videos-chunk-*.zip`.
3. Unzip them — you end up with ~1,029 MP4s, named like `hatha-yoga-feed.mp4`, `guitar-story.mp4`, `book-clubs-wide.mp4`.

> **Re-running:** if a chunk fails, the next run skips videos already rendered in that chunk (`--force` forces re-render, so **do not** pass it for re-runs).

---

## Option B — Google Colab *(good if you don't have GitHub Actions capacity)*

### Step 1 — Put the repo somewhere Colab can clone it

Colab clones over HTTPS, so the repo must be reachable publicly (or you provide a token — see the Troubleshooting section).

### Step 2 — Open the notebook

Open `colab/colab-render.ipynb` on Colab (via `colab.research.google.com` → open the `.ipynb` from GitHub, or upload it).

### Step 3 — Edit the config cell

```python
REPO_URL = "https://github.com/YOUR_USERNAME/your-repo.git"
CHUNK    = 0          # slice you want to render (0-based)
CHUNKS   = 4          # total chunks — use 4 so each session stays under ~3 h
TEST     = True       # first run? set True to sanity-check with 3 entries
```

### Step 4 — Run the cells in order

Each cell has a plain-language header; just run them top to bottom:

1. **Config** — sets the variables above, clones the repo.
2. **Node check** — verifies `node -v` (Colab includes Node; you can install with the commented `apt-get` fallback if missing).
3. **Install dependencies** — `pip install -r requirements.txt` + download the Kokoro model.
4. **npm ci** — reproducible Node install.
5. **Narrate** — generates the announcement audio for this chunk's slice.
6. **Render** — renders this chunk.
7. **Zip to Drive** — saves the videos to Google Drive so they survive the session.

### Step 5 — Repeat for every chunk

```python
CHUNK = 0 → 1 → 2 → 3   # until every entry is rendered
```

Keep the Drive zip for each chunk — that's your final set.

> Colab free sessions are capped at ~12 h — with `--limit 3` for tests and 4 chunks for full runs you stay well inside the limit.

---

## Option C — Kaggle

Kaggle notebooks work exactly like the Colab notebook (same recipe, the clone step and the zip step differ):

```python
import os, zipfile, shutil, subprocess

REPO_URL = "https://github.com/YOUR_USERNAME/your-repo.git"
CHUNK, CHUNKS, TEST = 0, 4, True

if not os.path.exists("remotion_proj"):
    subprocess.check_call(["git", "clone", REPO_URL, "remotion_proj"])

os.chdir("remotion_proj")
subprocess.check_call(["pip", "install", "-q", "-r", "requirements.txt"])
subprocess.check_call(["bash", "scripts/fetch-models.sh", "fp16"])
subprocess.check_call(["npm", "ci"])

if TEST:
    subprocess.check_call(["python3", "scripts/narrate.py", "--limit", "3"])
    subprocess.check_call(["node", "scripts/render-all.mjs", "--limit", "3", "--out", "out"])
else:
    subprocess.check_call(["python3", "scripts/narrate.py", "--chunk", str(CHUNK), "--chunks", str(CHUNKS)])
    subprocess.check_call(["node", "scripts/render-all.mjs", "--chunk", str(CHUNK), "--chunks", str(CHUNKS), "--out", "out"])

# zip into the repo's working dir (Kaggle auto-saves output to the notebook page)
with zipfile.ZipFile(f"social_videos_chunk{CHUNK}.zip", "w", zipfile.ZIP_DEFLATED) as zf:
    for f in os.listdir("out"):
        if f.endswith(".mp4"):
            zf.write(os.path.join("out", f), f)
print("Done — zip is in the notebook's output files.")
```

Kaggle notebooks keep artifacts with the notebook output — after running, click **Output** on the right of the notebook to download the ZIP.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `node: command not found` / old Node | In Colab: use the commented `apt-get` fallback; locally: install Node 20+ (`nvm install 20 && nvm use 20`) |
| `model files` not found | Run `bash scripts/fetch-models.sh fp16` (or `fp32` for the 326 MB full-precision model) |
| Render fails at `npx remotion render` | Check the log line just above the error; most failures are missing `node_modules` (re-run `npm ci`) or bad props from the manifest |
| Video is silent / no announcement | Re-run `python3 scripts/narrate.py --limit 5` — usually a stale `public/voice/` |
| Repo won't clone in Colab/Kaggle (private repo) | Colab/Kaggle cannot clone a private repo anonymously — make the repo public, or paste a GitHub Personal Access Token into a cell and `git clone https://<token>@github.com/<owner>/<repo>.git` |
| Whole run is slow | It is single-threaded per entry by design — use chunks. `--limit 3` gives you the 3-entry test in ~3 minutes |

## Minimal test before the big run

Every platform can validate itself in ~3 minutes:

```bash
python3 scripts/narrate.py --limit 3
node scripts/render-all.mjs --limit 3 --out out
```

If the 3 test videos render and play, the full batch will (barring manifest-data surprises).

## What the final output looks like

```
out/
├── hatha-yoga-feed.mp4      (1080x1080, 8.00 s — music + voiceover)
├── hatha-yoga-story.mp4     (1080x1920, 9.00 s)
├── hatha-yoga-wide.mp4      (1200x630,  8.00 s)
├── guitar-feed.mp4 ...
└── ... (342 more entries x 3 formats)
```

Each video is:
- a navy-gradient animated card (per-tab accent color)
- the entry name in bold headline type, on-screen spot count, numbered list of up to 4 spots (feed) / 9 (story) / 3 (wide)
- a footer branded: "Classes & More · Snohomish County · North Sound"
- an **announcement narration** in clear voice ("Hatha Yoga. Eight local spots. Link in bio.")
- a ducked royalty-free music bed (Mixkit's `Serene View`, Arulo — CC0-free license)
