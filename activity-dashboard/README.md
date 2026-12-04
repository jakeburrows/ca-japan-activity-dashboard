# CA Japan Activity dashboard

Source for the page at https://jakeburrows.github.io/ca-japan-activity-dashboard/.

The page is one self-contained `index.html`: React bundled with esbuild, CSS inlined by `build.sh`. Figures for the current build are the data blocks inside `app.tsx` (activity as of 4 Dec 2026, 16:09 JST). Prospecting, calls, emails and bookings are that Salesforce dashboard read. Bookings are fresh bookings by Created Date. Gong calls are still the 3 Dec 16:00 JST list. `refresh.py` rewrites those blocks from a snapshot, then `build.sh` rebuilds the page. Layout and components stay as they are; a refresh does not redesign the page.

This folder is the same idea as `pipeline-dashboard/` in [jakeburrows/ca-japan](https://github.com/jakeburrows/ca-japan): source in a folder, GitHub Pages serves the built page. Publishing here is different, and is described below.

## Scheduled reads

Weekdays only, Asia/Tokyo: **12:00** and **17:40**. No Saturday or Sunday run. Each run updates this source on the open pull request. It does not replace the root `index.html` and does not publish the live page.

The signed-in desktop Chrome session is reused. A refresh does not log Salesforce out. A sign-in starts only when that session is actually signed out or expired: the dashboard URL lands on a Salesforce or Microsoft login page instead of the CA Japan Activity dashboard viewed as Jake Burrows. That path is Meltwater SSO, then the Microsoft Authenticator number-match. The number is written in the agent reply so it can be relayed. The read waits for approval. Passwords, tokens, and cookie values are not printed or stored.

## Layout

| Path | Role |
|---|---|
| `app.tsx` | Dashboard. Data blocks are inline. This is what the live page is built from. |
| `entry.jsx` | Mounts `app.tsx` on `#root`. |
| `grok-canvas.jsx` | Shim aliased as `grok/canvas` at build time. |
| `build.sh` | esbuild bundle, then inline JS + CSS into one HTML file. |
| `refresh.py` | Rewrites the generated data blocks in `app.tsx` from a snapshot, then runs `build.sh`. |
| `refresh.sh` | Runs `refresh.py`, then pushes the built file to `main` as the repo-root `index.html`. |
| `make-page.py` | Writes `page/app.page.tsx`, a staging copy with a STAGING title and banner. Not published. |
| `data/baseline.json` | Fallback Salesforce figures (4 Dec 2026 16:09 JST; bookings are fresh bookings by Created Date, with account and source) used when the snapshot has no `sf_activity.csv`. |
| `data/last-run.json` | Written by the last refresh (activity-as-of, meeting count, warnings). |
| `data/data.json` | Earlier export (1 Dec 2026). Not read by the build or by `refresh.py`. |

`npm run build` writes `deploy/ca-japan-activity-dashboard/index.html`. That directory is gitignored, along with `node_modules/` and the intermediate `bundle.js`.

## Build

From this directory:

```bash
npm ci
npm run build
```

Open `deploy/ca-japan-activity-dashboard/index.html` directly. It does not need a server.

The root `index.html` in this repository is the file GitHub Pages serves. The build does not overwrite it. Copying the build onto that file and pushing `main` is the publish step (`refresh.sh`, below).

## Publish

GitHub Pages for this repository is **Deploy from a branch**: branch `main`, folder `/`. The site is whatever `index.html` is at the repository root. A push of that file is what updates the live page. That is the path the box refresh already uses.

`refresh.sh` still does only this:

1. Rebuild `deploy/ca-japan-activity-dashboard/index.html`.
2. Copy it to `$REPO_DIR/index.html` (default `./site-repo`, a clone of this repo on `main`).
3. Commit that one file if it changed (`Refresh dashboard (activity as of …)`).
4. Push `HEAD` to `origin` `main` when the clone is ahead.

The token is `GITHUB_DASHBOARD_TOKEN`, or the first line of `GITHUB_DASHBOARD_TOKEN_FILE` (default `/home/box/.secrets/github_dashboard_token`). It is passed only through an inline git credential helper. It is never written into a remote URL, a commit, or the log. Do not commit a token.

There is no GitHub Actions deploy. `.github/workflows/activity-dashboard-build.yml` runs `npm ci && npm run build` on pull requests and on pushes that touch this folder. It does not upload anything to Pages. Switching Pages to GitHub Actions would stop a root `index.html` push from updating the site, so the refresh path would stop working until the workflow itself deployed that file.

Merging the source folder does not change Pages settings and does not replace the root `index.html`. The live page stays as it is until the next refresh push (or a manual copy of the build onto the root `index.html` on `main`).

### What the box refresh must do after this folder is on `main`

Nothing, if the box keeps its own checkout of these scripts and a separate clone:

- Run `refresh.sh` from the directory that contains `app.tsx`, `build.sh`, and `refresh.py` (this folder, or a copy of it). Paths inside the scripts are relative to that directory.
- Leave `REPO_DIR` as the clone that should receive the file (default `./site-repo`). The script copies the build to `$REPO_DIR/index.html` and pushes that clone's `HEAD` to `main`.
- Do not point `REPO_DIR` at a checkout that has other unpushed commits. `git push origin HEAD:main` publishes the whole `HEAD`, not only `index.html`.

Optional environment variables, unchanged:

| Variable | Default | Meaning |
|---|---|---|
| `SNAPSHOT_DIR` | `/workspace/shared-feeds` | Snapshot with `manifest.json` and `gong_calls.json`. |
| `DAILY_LOG` | `/workspace/ca-japan-activity/daily-log.csv` | Daily activity log. |
| `MAX_AGE_HOURS` | `6` | Refuse a snapshot older than this. |
| `REPO_DIR` | `./site-repo` | Clone that receives `index.html`. |
| `GITHUB_DASHBOARD_TOKEN` | unset | Push token. Else read from the token file. |
| `GITHUB_DASHBOARD_TOKEN_FILE` | `/home/box/.secrets/github_dashboard_token` | Owner-only file, mode 600. |

```bash
./refresh.sh            # refresh, build, push root index.html
./refresh.sh --no-push  # refresh and build only
```

Exit codes: `0` ok · `2` missing input · `3` snapshot older than the limit · `4` patch or build failed · `5` push failed · `75` another run is in progress.

`refresh.sh` still prints a `PAGE STEP` line. The live site is the GitHub page. That line is not part of publishing. Ignore it.

The routine no longer writes the Cursor Page on a refresh. The Page (canvas `01d6cc80-6527-4e7f-a2b5-7305ffddf7b5`) is a staging copy, written by hand:

```bash
python3 make-page.py
```

That writes `page/app.page.tsx` with the title `CA Japan Activity — STAGING` and a banner that links to the live site. `build.sh` and `refresh.sh` never read that file, so `STAGING` is not in the published `index.html`.

## What a refresh rewrites

`refresh.py` changes only generated parts of `app.tsx`:

- `RANGES` windows, elapsed fractions, and goals
- `REPS` figures, when `sf_activity.csv` is in the snapshot (otherwise `data/baseline.json`)
- `DAYS`, `DAY_DATES`, and `DAILY` (last read per workday, last 4 weeks)
- `BOOKINGS` (ranges recomputed from booked dates; account and source copied when present; baseline rows when `sf_bookings.csv` is absent)
- `MEETINGS` from `gong_calls.json` (including `callId` when the type has it)
- `meetingInRange` dates, the "refreshed …" line, trend-span strings, and `BUILD_INFO`

Hand-written, not regenerated: `RANGE_NOTES`, the data-notes bullets, November totals, calls weekly history, and the pace colour scale (`PACE_BANDS` through the end of that block).

Monthly targets per rep (1 Dec 2026): 100 calls, 100 prospects, 200 emails, 10 outbound bookings (`data/baseline.json` `monthly_targets_per_rep`). Day, week, and quarter goals are prorated from those by JP workdays, with JP holidays removed.

Snapshot files the refresh can use, and does not require:

- `sf_activity.csv`: `read_at`, `rep`, `range`, `prospects`, `calls`, `emails`, `successful_calls`, `bookings`
- `sf_bookings.csv`: `booking_id`, `rep`, `booked_date`, `account`, `contact_title`, `source`, `meeting_type`
- `sf_emails.csv`: `date`, `rep`, `account`, `subject`

When those are missing, the page keeps the last Salesforce read and the sections that need them say they are not captured yet. `manifest.json` and `gong_calls.json` are required. The daily log is required; it is only rewritten when per-rep activity is in the snapshot.
