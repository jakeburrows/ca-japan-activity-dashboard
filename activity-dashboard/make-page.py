#!/usr/bin/env python3
"""Page-only wrapper. Reads app.tsx (or argv[1]) and writes page/app.page.tsx with the STAGING title and banner.
The GitHub build (build.sh / refresh.sh -> deploy/.../index.html) never sees this file, so 'STAGING' never ships there.
Usage: python3 make-page.py [source.tsx]   then WriteCanvas canvas 01d6cc80-6527-4e7f-a2b5-7305ffddf7b5 with page/app.page.tsx (manual)."""
import sys, re, pathlib
here = pathlib.Path(__file__).resolve().parent
src = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else here / "app.tsx"
s = src.read_text()
LIVE = "https://jakeburrows.github.io/ca-japan-activity-dashboard/"
# Live app.tsx title is "CA Japan Activity" (no suffix). Also accept an existing " — …" suffix.
s, n1 = re.subn(r'title="CA Japan Activity(?: — [^"]*)?"', 'title="CA Japan Activity — STAGING"', s, count=1)
banner = ('      <Callout lead="STAGING" tone="warning">Staging copy, updated by hand before changes go live. For fresh numbers use the '
          f'<a href="{LIVE}" target="_blank" rel="noopener">live dashboard</a>.</Callout>\n')
s, n2 = re.subn(r'(\n    <Page\n(?:      [^\n]*\n)*?    >\n)', lambda m: m.group(1) + banner, s, count=1)
if n1 != 1 or n2 != 1:
    sys.exit(f"make-page: FAIL (title {n1}, banner {n2}); app.tsx layout changed")
out = here / "page" / "app.page.tsx"
out.parent.mkdir(exist_ok=True)
out.write_text(s)
print(f"make-page: wrote {out} from {src.name}")
