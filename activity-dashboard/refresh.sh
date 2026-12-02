#!/usr/bin/env bash
# CA Japan Activity dashboard refresh (v1 layout: TEST BUILD page with heatmap, rep strips, scatter).
# Updates the generated data blocks in app.tsx, rebuilds deploy/ca-japan-activity-dashboard/index.html, optionally pushes,
# then prints the PAGE STEP the routine must do (write app.tsx back to the Page; this script cannot call WriteCanvas).
# Lives in activity-dashboard/. Run it from this directory. It still publishes only <REPO_DIR>/index.html
# (repository root on main). GitHub Pages serves that file. The box can keep REPO_DIR=./site-repo.
# Usage: ./refresh.sh [--no-push]
#   Env (optional): SNAPSHOT_DIR (default /workspace/shared-feeds), DAILY_LOG (default /workspace/ca-japan-activity/daily-log.csv),
#                   MAX_AGE_HOURS (default 6), REPO_DIR (default ./site-repo), GITHUB_DASHBOARD_TOKEN (push only; else read from
#                   GITHUB_DASHBOARD_TOKEN_FILE, default /home/box/.secrets/github_dashboard_token).
# Exit: 0 ok · 2 missing input · 3 stale snapshot · 4 build failed · 5 push failed · 75 another run in progress.
set -uo pipefail
cd "$(dirname "$0")"
exec 9>/tmp/ca-japan-activity-refresh.lock
flock -n 9 || { echo "refresh: another run in progress"; exit 75; }
START=$(date +%s.%N)
echo "refresh: start $(date '+%Y-%m-%d %H:%M:%S JST')"

python3 refresh.py
rc=$?
if [ $rc -ne 0 ]; then exit $rc; fi

# ===================== PUSH STEP (GitHub Pages) =====================
# Publishes deploy/ca-japan-activity-dashboard/index.html to jakeburrows/ca-japan-activity-dashboard (main, root).
# The token is read only by the credential helper below at push time; it never appears in a URL, argument or log.
REPO_DIR="${REPO_DIR:-$PWD/site-repo}"
# Token: env var wins; otherwise read from owner-only file (never printed; passed only via the credential helper).
TOKEN_FILE="${GITHUB_DASHBOARD_TOKEN_FILE:-/home/box/.secrets/github_dashboard_token}"
if [ -z "${GITHUB_DASHBOARD_TOKEN:-}" ] && [ -r "$TOKEN_FILE" ]; then
  IFS= read -r GITHUB_DASHBOARD_TOKEN < "$TOKEN_FILE" || true
  GITHUB_DASHBOARD_TOKEN="${GITHUB_DASHBOARD_TOKEN%$'\r'}"
  export GITHUB_DASHBOARD_TOKEN
fi
if [ "${1:-}" = "--no-push" ]; then
  echo "push: skipped (--no-push)"
elif [ -z "${GITHUB_DASHBOARD_TOKEN:-}" ]; then
  echo "push: skipped, GITHUB_DASHBOARD_TOKEN is not set and no readable token file"
else
  export GIT_TERMINAL_PROMPT=0
  [ -d "$REPO_DIR/.git" ] || { echo "push: FAIL: no git clone at $REPO_DIR"; exit 5; }
  git -C "$REPO_DIR" fetch -q origin +main:refs/remotes/origin/main && git -C "$REPO_DIR" merge -q --ff-only refs/remotes/origin/main || { echo "push: FAIL: could not fast-forward $REPO_DIR"; exit 5; }
  cp deploy/ca-japan-activity-dashboard/index.html "$REPO_DIR/index.html"
  git -C "$REPO_DIR" add index.html
  if ! git -C "$REPO_DIR" diff --cached --quiet; then
    ASOF=$(python3 -c "import json;print(json.load(open('data/last-run.json'))['activity_as_of'])")
    git -C "$REPO_DIR" commit -q -m "Refresh dashboard (activity as of $ASOF)"
  fi
  # Push whenever local main is ahead of origin (also retries a commit left by an earlier failed push).
  if [ "$(git -C "$REPO_DIR" rev-list --count origin/main..HEAD)" -eq 0 ]; then
    echo "push: no changes to publish"
  else
    if git -C "$REPO_DIR" -c credential.helper= \
         -c credential.helper='!f() { test "$1" = get || exit 0; echo username=x-access-token; echo "password=$GITHUB_DASHBOARD_TOKEN"; }; f' \
         push -q origin HEAD:main 2>&1 | sed -E 's/(gh[pousr]_|github_pat_)[A-Za-z0-9_]+/[redacted]/g'; [ "${PIPESTATUS[0]}" -eq 0 ]; then
      echo "push: published $(git -C "$REPO_DIR" rev-parse --short HEAD) → https://jakeburrows.github.io/ca-japan-activity-dashboard/"
    else
      echo "push: FAIL: git push rejected"; exit 5
    fi
  fi
fi
# ===================================================================

# ===================== PAGE STEP (done by the routine, not this script) =====================
CHANGED=$(python3 -c "import json;print(str(json.load(open('data/last-run.json'))['app_changed']).lower())")
echo "PAGE STEP: WriteCanvas canvas_id=01d6cc80-6527-4e7f-a2b5-7305ffddf7b5 with contents = full text of $PWD/app.tsx (app_changed=$CHANGED), then ReadCanvas to confirm."
# ============================================================================================

echo "refresh: done in $(python3 -c "print(f'{$(date +%s.%N)-$START:.1f}s')")"
