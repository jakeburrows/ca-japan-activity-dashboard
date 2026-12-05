#!/usr/bin/env python3
"""CA Japan Activity dashboard (v1 layout): refresh the data blocks inside app.tsx from the shared snapshot + daily log,
then rebuild the standalone page. Layout and code stay as in v1; only these generated parts change:
  RANGES windows/fracs · REPS figures (only when sf_activity.csv exists) · DAYS + DAILY · BOOKINGS · MEETINGS ·
  meetingInRange dates · the "refreshed ..." line · trend-span strings ("18 Nov–1 Dec", "the N daily reads", "no read" caption).
Reads (never writes) the shared snapshot. Writes app.tsx, data/last-run.json, the daily log (only when per-rep activity
is in the snapshot) and deploy/ca-japan-activity-dashboard/index.html (via build.sh).
Exit codes: 0 ok, 2 missing input, 3 stale snapshot, 4 build/patch failed.
"""
import csv, datetime as dt, json, os, re, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
SNAP = os.environ.get("SNAPSHOT_DIR", "/workspace/shared-feeds")
LOG = os.environ.get("DAILY_LOG", "/workspace/ca-japan-activity/daily-log.csv")
MAX_AGE_H = float(os.environ.get("MAX_AGE_HOURS", "6"))
BASELINE = os.path.join(HERE, "data", "baseline.json")
LAST = os.path.join(HERE, "data", "last-run.json")
APP = os.path.join(HERE, "app.tsx")
JST = dt.timezone(dt.timedelta(hours=9))
NOW = dt.datetime.now(JST)

TEAM = ["Younkyung", "Yuji", "Norihide", "Ayumi", "Reiha"]          # Gabriel left; Tomoya excluded
FULL = {"Younkyung Jeon": "Younkyung", "Yuji Sasaki": "Yuji", "Norihide Kaseda": "Norihide", "Ayumi Mantoku": "Ayumi", "Reiha Ishijima": "Reiha"}
LOG_CODE = {"Younkyung": "YK", "Yuji": "Yuji", "Norihide": "Nori", "Ayumi": "Ayumi", "Reiha": "Reiha"}
CODE_REP = {v: k for k, v in LOG_CODE.items()}
RANGES = ["daily", "weekly", "monthly", "quarterly"]
MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
LOG_COLS = ["date", "run_time", "rep", "calls", "emails", "activities", "bookings", "prospects",
            "mtd_calls", "mtd_emails", "mtd_activities", "mtd_bookings", "mtd_prospects"]
# Proposed snapshot files (not produced yet) and the columns the dashboard needs for full coverage:
ACTIVITY_FILE, ACTIVITY_COLS = "sf_activity.csv", ["read_at", "rep", "range", "prospects", "calls", "emails", "successful_calls", "bookings"]
BOOKINGS_FILE, BOOKINGS_COLS = "sf_bookings.csv", ["booking_id", "rep", "booked_date", "account", "contact_title", "source", "meeting_type"]
EMAILS_FILE, EMAILS_COLS = "sf_emails.csv", ["date", "rep", "account", "subject"]
TREND_WEEKDAYS = 20   # 4 weeks

warnings = []
def die(code, msg): print(f"refresh: FAIL: {msg}"); sys.exit(code)
def warn(msg): warnings.append(msg); print(f"refresh: warn: {msg}")
def short(d): return f"{d.day} {MON[d.month-1]}"
def fmt_dt(t): return f"{t.day} {MON[t.month-1]} {t.year}, {t:%H:%M} JST"
JP_HOLIDAYS = {  # national holidays incl. substitutes; workdays = Mon–Fri minus these
 "2026-01-01", "2026-01-12", "2026-02-11", "2026-02-23", "2026-03-20", "2026-04-29", "2026-05-04", "2026-05-05", "2026-05-06",
 "2026-07-20", "2026-08-11", "2026-09-21", "2026-09-22", "2026-09-23", "2026-10-12", "2026-11-03", "2026-11-23",
 "2027-01-01", "2027-01-11", "2027-02-11", "2027-02-23", "2027-03-22", "2027-04-29", "2027-05-03", "2027-05-04", "2027-05-05",
 "2027-07-19", "2027-08-11", "2027-09-20", "2027-09-23", "2027-10-11", "2027-11-03", "2027-11-23"}
def is_workday(d): return d.weekday() < 5 and d.isoformat() not in JP_HOLIDAYS
def weekdays(a, b):  # JP workdays between a and b inclusive
    n, d = 0, a
    while d <= b: n += is_workday(d); d += dt.timedelta(days=1)
    return n
def month_workdays(d):
    s = d.replace(day=1); e = (s + dt.timedelta(days=32)).replace(day=1) - dt.timedelta(days=1)
    return weekdays(s, e)
def js(s): return json.dumps(s, ensure_ascii=False)
def arr(xs): return "[" + ", ".join("N" if x is None else str(x) for x in xs) + "]"

# ---------- inputs + freshness ----------
mpath = os.path.join(SNAP, "manifest.json")
if not os.path.exists(mpath): die(2, f"missing {mpath}")
try:
    manifest = json.load(open(mpath)); pulled = dt.datetime.fromisoformat(manifest["pulled_at"]).astimezone(JST)
except Exception as e: die(2, f"manifest.json unreadable ({type(e).__name__})")
age_h = (NOW - pulled).total_seconds() / 3600
if age_h > MAX_AGE_H: die(3, f"snapshot stale: pulled_at {fmt_dt(pulled)} is {age_h:.1f}h old (limit {MAX_AGE_H:g}h)")
gpath = os.path.join(SNAP, "gong_calls.json")
for p in (gpath, LOG, BASELINE, APP):
    if not os.path.exists(p): die(2, f"missing {p}")
if not manifest.get("gong_ok"): warn("manifest gong_ok=false; using gong_calls.json as pulled (%s rows)" % manifest.get("rows", {}).get("gong_calls.json", "?"))
if not manifest.get("sf_ok"): warn("manifest sf_ok=false; SF figures stay as last read")
base = json.load(open(BASELINE))
src = open(APP, encoding="utf-8").read()
orig = src

def read_csv(name, cols):
    p = os.path.join(SNAP, name)
    if not os.path.exists(p): return None
    rows = list(csv.DictReader(open(p, encoding="utf-8")))
    miss = [c for c in cols if rows and c not in rows[0]]
    if miss: warn(f"{name} lacks columns {miss}; ignored"); return None
    return rows
def sub1(pattern, repl, s, what, flags=re.S):
    out, n = re.subn(pattern, repl, s, count=1, flags=flags)
    if n != 1: die(4, f"app.tsx: could not find {what}")
    return out

# ---------- per-rep activity (REPS) ----------
last_run = json.load(open(LAST)) if os.path.exists(LAST) else {}
activity_as_of = dt.datetime.fromisoformat(last_run.get("activity_as_of", base["activity_as_of"])).astimezone(JST)
try:
    base_as_of = dt.datetime.fromisoformat(base["activity_as_of"]).astimezone(JST)
    if base_as_of > activity_as_of: activity_as_of = base_as_of
except Exception:
    pass
act = read_csv(ACTIVITY_FILE, ACTIVITY_COLS) if manifest.get("sf_ok") else None
activity_live = bool(act)
def apply_rep_vals(vals):
    global src
    for name, rv in vals.items():
        if set(rv) != set(RANGES): warn(f"REPS: {name} missing some ranges; kept old figures"); continue
        seg = "v: { " + ", ".join(f"{r}: v({', '.join(map(str, rv[r]))})" for r in RANGES) + " }"
        src = sub1(r'(\{ name: "%s", leave: \w+, )v: \{[^}]*\}' % name, lambda m, seg=seg: m.group(1) + seg, src, f"REPS row {name}")
if act:
    vals = {}
    for row in act:
        name = FULL.get(row["rep"], row["rep"])
        if name not in TEAM or row["range"] not in RANGES: continue
        num = lambda k: int(float(row[k])) if row.get(k) not in (None, "") else 0
        vals.setdefault(name, {})[row["range"]] = (num("prospects"), num("calls"), num("emails"), num("bookings"))
        activity_as_of = dt.datetime.fromisoformat(row["read_at"]).astimezone(JST)
    apply_rep_vals(vals)
else:
    vals = {}
    for rep in base.get("reps", []):
        name = rep.get("name")
        if name not in TEAM: continue
        try:
            vals[name] = {r: (int(rep["v"][r]["Prospecting"]), int(rep["v"][r]["Calls"]), int(rep["v"][r]["Emails"]), int(rep["v"][r]["Bookings"])) for r in RANGES}
        except Exception:
            warn(f"baseline.json: {name} figures unreadable; kept old row")
    apply_rep_vals(vals)
today = activity_as_of.date()
def rep_daily(name):  # (P, C, E, B) from the REPS daily figures in app.tsx
    m = re.search(r'name: "%s".*?daily: v\((\d+), (\d+), (\d+), (\d+)\)' % name, src)
    return tuple(int(x) for x in m.groups()) if m else None

# ---------- daily log upsert (only with live activity) ----------
log_rows = list(csv.DictReader(open(LOG, encoding="utf-8")))
if activity_live:
    run_time = f"{activity_as_of:%H:%M}"
    mrow = lambda n: re.search(r'name: "%s".*?monthly: v\((\d+), (\d+), (\d+), (\d+)\)' % n, src).groups()
    new = []
    for n in TEAM:
        p, c, e, b = rep_daily(n); mp, mc, me, mb = map(int, mrow(n))
        new.append(dict(zip(LOG_COLS, map(str, [today.isoformat(), run_time, LOG_CODE[n], c, e, c + e, b, p, mc, me, mc + me, mb, mp]))))
    kept = [r for r in log_rows if not (r["date"] == today.isoformat() and r["run_time"] == run_time)]
    replaced = len(log_rows) - len(kept); log_rows = kept + new
    shutil.copy2(LOG, LOG + ".bak")
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(LOG), suffix=".tmp")
    with os.fdopen(fd, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=LOG_COLS); w.writeheader(); w.writerows(log_rows)
    os.replace(tmp, LOG)
    print(f"refresh: daily-log {'replaced' if replaced else 'appended'} {len(new)} rows for {today} {run_time}")
else:
    print(f"refresh: daily-log unchanged ({ACTIVITY_FILE} not in snapshot; activity stays as of {fmt_dt(activity_as_of)})")

# ---------- RANGES windows + fracs ----------
week_start = today - dt.timedelta(days=(today.weekday() + 1) % 7); week_end = week_start + dt.timedelta(days=6)
month_start = today.replace(day=1); month_end = (month_start + dt.timedelta(days=32)).replace(day=1) - dt.timedelta(days=1)
q0 = (today.month - 1) // 3 * 3 + 1; q_start = today.replace(month=q0, day=1)
q_end = (dt.date(today.year, q0 + 3, 1) if q0 < 10 else dt.date(today.year + 1, 1, 1)) - dt.timedelta(days=1)
ew, tw = weekdays(week_start, today), weekdays(week_start, week_end)
em, tm = weekdays(month_start, today), weekdays(month_start, month_end)
eq, tq = weekdays(q_start, today), weekdays(q_start, q_end)
wy = f" {week_end.year}"
windows = {
 "daily": (f"{DOW[today.weekday()]} {short(today)} {today.year}, full day (read about {activity_as_of:%H:%M} JST)", "1"),
 "weekly": (f"{DOW[week_start.weekday()]} {short(week_start)}–{DOW[week_end.weekday()]} {short(week_end)}{wy}, after {ew} of {tw} workdays", f"{ew} / {tw}"),
 "monthly": (f"{MONTH[today.month-1]} {today.year}, after {em} of {tm} workdays", f"{em} / {tm}"),
 "quarterly": (f"{MON[q_start.month-1]}–{MON[q_end.month-1]} {today.year}, after {eq} of {tq} workdays", f"{eq} / {tq}"),
}
MT = base["monthly_targets_per_rep"]; MET = ["Prospecting", "Calls", "Emails", "Bookings"]
def goal_over(a, b):  # sum of each workday's share of its month's target
    g, d = {m: 0.0 for m in MET}, a
    while d <= b:
        if is_workday(d):
            for m in MET: g[m] += MT[m] / month_workdays(d)
        d += dt.timedelta(days=1)
    return g
goals = {"daily": {m: MT[m] / month_workdays(today) for m in MET}, "weekly": goal_over(week_start, week_end),
         "monthly": {m: float(MT[m]) for m in MET}, "quarterly": goal_over(q_start, q_end)}
def num1(x): x = round(x, 2); return str(int(x)) if x == int(x) else str(x)
def vlit(g): return "v(" + ", ".join(num1(g[m]) for m in MET) + ")"
for r_, g in goals.items():
    src = sub1(r'(  %s: \{ label: "%s", [^\n]*?)min: v\([^)]*\), aim: v\([^)]*\)' % (r_, r_), lambda m, g=g: f"{m.group(1)}min: {vlit(g)}, aim: {vlit(g)}", src, f"RANGES.{r_} goals")
if "const MONTHLY_TARGETS" in src:
    src = sub1(r"const MONTHLY_TARGETS: Vals = v\([^)]*\);", lambda _: f"const MONTHLY_TARGETS: Vals = {vlit(MT)};", src, "MONTHLY_TARGETS")
for r, (win, fr) in windows.items():
    src = sub1(r'(  %s: \{ label: "%s", window: )"[^"]*"(, frac: )[^,]+,' % (r, r), lambda m, win=win, fr=fr: f'{m.group(1)}{js(win)}{m.group(2)}{fr},', src, f"RANGES.{r}")

# ---------- DAYS + DAILY (last read per workday, last 4 weeks) ----------
old_days = json.loads(re.search(r"const DAYS = (\[[^\]]*\]);", src).group(1))
last = {}
for r in log_rows:
    if r["rep"] in CODE_REP and (r["date"] not in last or r["run_time"] > last[r["date"]]): last[r["date"]] = r["run_time"]
reads = {}
for r in log_rows:
    if r["rep"] in CODE_REP and r["run_time"] == last.get(r["date"]): reads.setdefault(r["date"], {})[CODE_REP[r["rep"]]] = r
first_log = min(dt.date.fromisoformat(d) for d in last) if last else today
days, d = [], today
while len(days) < TREND_WEEKDAYS and d >= first_log:
    if d.weekday() < 5: days.append(d)
    d -= dt.timedelta(days=1)
days.reverse()
override = activity_live and f"{activity_as_of:%H:%M}" > last.get(today.isoformat(), "")   # only with a live SF activity read
series = {n: {"Calls": [], "Emails": [], "Bookings": []} for n in TEAM}
for day in days:
    for n in TEAM:
        if day == today and override and rep_daily(n):
            p, c, e, b = rep_daily(n); row = {"calls": c, "emails": e, "bookings": b}
        else:
            row = reads.get(day.isoformat(), {}).get(n)
        for k in ("Calls", "Emails", "Bookings"):
            series[n][k].append(int(float(row[k.lower()])) if row else None)
day_labels = [short(x) for x in days]
gaps = [short(x) for x, i in zip(days, range(len(days))) if all(series[n]["Calls"][i] is None for n in TEAM)]
src = sub1(r"const DAYS = \[[^\]]*\];", "const DAYS = " + js(day_labels).replace('","', '", "') + ";", src, "DAYS")
if "const DAY_DATES" in src:
    src = sub1(r"const DAY_DATES: string\[\] = \[[^\]]*\];", lambda _: "const DAY_DATES: string[] = " + js([x.isoformat() for x in days]).replace('","', '", "') + ";", src, "DAY_DATES")

daily_block = "const DAILY: Record<RepName, Record<DailyMetric, (number | null)[]>> = {\n" + "".join(
    f"  {n}: {{ Calls: {arr(series[n]['Calls'])}, Emails: {arr(series[n]['Emails'])}, Bookings: {arr(series[n]['Bookings'])} }},\n" for n in TEAM) + "};"
src = sub1(r"const DAILY: Record<RepName, Record<DailyMetric, \(number \| null\)\[\]>> = \{.*?\n\};", lambda _: daily_block, src, "DAILY")
old_span, new_span = f"{old_days[0]}–{old_days[-1]}", f"{day_labels[0]}–{day_labels[-1]}"
src = src.replace(old_span, new_span)
n_reads = len(days) - len(gaps)
src = re.sub(r"across the \d+ daily reads", f"across the {n_reads} daily reads", src)
gap_txt = (", " + ", ".join(gaps) + " no read") if gaps else ""
src = re.sub(r"(caption=\{`total \$\{sumN\(DAILY\[r\.name\]\[m\]\)\})[^`]*`", lambda m: m.group(1) + gap_txt + "`", src, count=1)  # v1 only; v3 computes captions in code

# ---------- BOOKINGS ----------
def booking_ranges(dd):
    return [r for r, ok in (("daily", dd == today), ("weekly", week_start <= dd <= today), ("monthly", month_start <= dd <= today), ("quarterly", q_start <= dd <= today)) if ok]
bk = read_csv(BOOKINGS_FILE, BOOKINGS_COLS) if manifest.get("sf_ok") else None
blines = []
if bk:
    for i, r in enumerate(bk):
        n = FULL.get(r["rep"], r["rep"])
        if n not in TEAM: continue
        dd = dt.date.fromisoformat(r["booked_date"][:10])
        blines.append(f'  {{ id: {js(r.get("booking_id") or f"b{i}")}, rep: {js(n)}, when: {js(DOW[dd.weekday()] + " " + short(dd))}, ranges: {js(booking_ranges(dd))}, report: "00OPH00000BFcrR2AT", account: {js(r.get("account") or "")}, source: {js(r.get("source") or "")} }},')
else:
    for b in base["bookings"]:
        if b["rep"] in TEAM:
            rg = booking_ranges(dt.date.fromisoformat(b["booked_date"]))
            blines.append(f'  {{ id: {js(b["id"])}, rep: {js(b["rep"])}, when: {js(b["when"])}, ranges: {js(rg).replace(chr(34)+","+chr(34), chr(34)+", "+chr(34))}, report: {js(b["report"])}, account: {js(b.get("account") or "")}, source: {js(b.get("source") or "")} }},')
src = sub1(r"const BOOKINGS: Booking\[\] = \[.*?\n\];", lambda _: "const BOOKINGS: Booking[] = [\n" + "\n".join(blines) + "\n];", src, "BOOKINGS")

# ---------- MEETINGS (Gong) ----------
def stage_of(t0):
    t = t0.lower()
    if "trial" in t or "トライアル" in t0: return "Trial"
    if "demo" in t or "デモ" in t0: return "Demo"
    if "q&a" in t: return "Q&A"
    if "onboarding" in t or "オンボーディング" in t0: return "Onboarding"
    if "プラン" in t0 or "proposal" in t or "ご提案" in t0: return "Proposal"
    if "打ち合わせ" in t0 or "×" in t0 or "ご相談" in t0 or "intro" in t: return "Intro / meeting"
    return "Other"
def pt_to_jst(s):
    t = dt.datetime.strptime(s.replace(" PT", "").replace(",", ""), "%b %d %Y %I:%M %p"); y = t.year
    a = dt.datetime(y, 3, 8); a += dt.timedelta(days=(6 - a.weekday()) % 7, hours=2)
    z = dt.datetime(y, 11, 1); z += dt.timedelta(days=(6 - z.weekday()) % 7, hours=2)
    return (t + dt.timedelta(hours=7 if a <= t < z else 8)).replace(tzinfo=dt.timezone.utc).astimezone(JST)
def parse_gong_date(s):
    """ISO 8601 with offset or Z, or the old 'Mon D YYYY H:MM AM PT' format (commas optional)."""
    s = (s or "").strip()
    if not s: raise ValueError("empty date")
    if re.match(r"\d{4}-\d{2}-\d{2}", s):
        t = dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
        if t.tzinfo is None: t = t.replace(tzinfo=JST)
        return t.astimezone(JST)
    return pt_to_jst(s)
def others(p):
    m = re.search(r"\+\s*(\d+)\s*more", p or "")
    return f"+{m.group(1)}" if m else ("+1" if "+" in (p or "") else "")
mlines, k = [], 0
HAS_CALLID = "callId: string" in src
for c in json.load(open(gpath, encoding="utf-8")):
    n = FULL.get(c.get("rep") or "")
    if not n: continue
    try:
        j = parse_gong_date(c.get("date") or "")
    except Exception:
        try: j = parse_gong_date(c.get("date_pt") or "")
        except Exception: warn(f"gong call {c.get('call_id')} has unreadable date"); continue
    acc = c.get("account") or "Account not captured yet"
    m = re.match(r"【(.+?)】\s*(.+)", acc)
    if m: acc = f"{m.group(2)} ({m.group(1)})"
    title = (c.get("title") or "").strip(); k += 1
    mlines.append(f'  {{ id: "g{k}", rep: {js(n)}, date: "{j.date().isoformat()}", time: "{short(j)} {j:%H:%M}", account: {js(acc)}, title: {js(title)}, stage: {js(stage_of(title))}, others: {js(others(c.get("participants")))}' + (f', callId: {js(str(c.get("call_id") or ""))}' if HAS_CALLID else "") + ' },')
src = sub1(r"(const MEETINGS: Meeting\[\] = \[\n).*?\n\];", lambda m: m.group(1) + "\n".join(mlines) + "\n];", src, "MEETINGS")

# ---------- meetingInRange dates + refreshed line ----------
if today == month_start:
    body = f'  if (r === "daily" || r === "monthly") return m.date >= "{today.isoformat()}";\n'
else:
    body = f'  if (r === "daily") return m.date >= "{today.isoformat()}";\n  if (r === "monthly") return m.date >= "{month_start.isoformat()}";\n'
body += f'  if (r === "weekly") return m.date >= "{week_start.isoformat()}";\n'
src = sub1(r"(function meetingInRange\(m: Meeting, r: Range\): boolean \{\n).*?(  return true;)", lambda m: m.group(1) + body + m.group(2), src, "meetingInRange")
how = "automatically" if activity_live else "manually"
src = sub1(r"refreshed (manually|automatically) [^\"]*? JST", f"refreshed {how} {today.day} {MON[today.month-1]} {today.year} ~{activity_as_of:%H:%M} JST", src, "refreshed line")

# ---------- BUILD_INFO (v3) ----------
if "const BUILD_INFO" in src:
    info = {"monthLabel": f"{MONTH[today.month-1]} {today.year}", "monthWorkdays": month_workdays(today), "today": today.isoformat(), "weekStart": week_start.isoformat(), "activityAsOf": activity_as_of.isoformat(),
            "activityLabel": f"{today.day} {MON[today.month-1]} {activity_as_of:%H:%M}", "snapshotPulledAt": pulled.isoformat(),
            "sfOk": bool(manifest.get("sf_ok")), "gongOk": bool(manifest.get("gong_ok"))}
    lit = "{ " + ", ".join(f"{k}: {js(v) if not isinstance(v, bool) else str(v).lower()}" for k, v in info.items()) + " }"
    src = sub1(r"const BUILD_INFO = \{[^\n]*\};", lambda _: f"const BUILD_INFO = {lit};", src, "BUILD_INFO")

# ---------- write + build ----------
missing = []
if not activity_live: missing.append(f"per-rep activity counts incl. successful calls ({ACTIVITY_FILE}: {', '.join(ACTIVITY_COLS)})")
if not bk: missing.append(f"booking account/type ({BOOKINGS_FILE}: {', '.join(BOOKINGS_COLS)})")
if not os.path.exists(os.path.join(SNAP, EMAILS_FILE)): missing.append(f"email subjects ({EMAILS_FILE}: {', '.join(EMAILS_COLS)})")
if src != orig:
    fd, tmp = tempfile.mkstemp(dir=HERE, suffix=".tsx.tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f: f.write(src)
    os.replace(tmp, APP)
json.dump({"activity_as_of": activity_as_of.isoformat(), "snapshot_pulled_at": pulled.isoformat(), "ran_at": NOW.isoformat(),
           "app_changed": src != orig, "meetings": len(mlines), "trend_days": day_labels, "missing_snapshot_columns": missing, "warnings": warnings},
          open(LAST, "w"), ensure_ascii=False, indent=1)
b = subprocess.run([os.path.join(HERE, "build.sh")], capture_output=True, text=True)
if b.returncode != 0: print(b.stdout + b.stderr); die(4, "build.sh failed")
print(f"refresh: app.tsx {'updated' if src != orig else 'unchanged'} · activity {fmt_dt(activity_as_of)} · meetings {len(mlines)} · trend {new_span} · built deploy/ca-japan-activity-dashboard/index.html")
for m_ in missing: print(f"refresh: not in snapshot yet: {m_}")
