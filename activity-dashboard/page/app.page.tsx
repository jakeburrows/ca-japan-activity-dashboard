import { Page, Section, Text, Callout, Table, Grid, BulletList, LinkCards, Segmented, Select, Button, Properties, TableOfContents, Fragment, useGrokTheme, useState } from "grok/canvas";
import type { ReactNode, MouseEvent } from "grok/canvas";

const NAVY = "#0B2545";

type Metric = "Prospecting" | "Calls" | "Emails" | "Bookings";
const METRICS: Metric[] = ["Prospecting", "Calls", "Emails", "Bookings"];
type PaceRange = "daily" | "weekly" | "monthly" | "quarterly";
type Range = PaceRange | "trends";
const PACE_RANGES: PaceRange[] = ["daily", "weekly", "monthly", "quarterly"];
type RepName = "Younkyung" | "Yuji" | "Norihide" | "Ayumi" | "Reiha";
type RepFilter = "All" | RepName;
type TypeFilter = "All" | Metric;
type Stage = "Intro / meeting" | "Demo" | "Trial" | "Proposal" | "Onboarding" | "Q&A" | "Other";
type StageFilter = "All" | Stage;
const STAGES: Stage[] = ["Intro / meeting", "Demo", "Trial", "Proposal", "Onboarding", "Q&A", "Other"];
type MeetView = "fresh" | "all";
const FRESH_STAGE: Stage = "Intro / meeting";

type Vals = Record<Metric, number>;
const v = (p: number, c: number, e: number, b: number): Vals => ({ Prospecting: p, Calls: c, Emails: e, Bookings: b });

interface RangeInfo { label: string; window: string; frac: number; min: Vals; aim: Vals }
const RANGES: Record<PaceRange, RangeInfo> = {
  daily: { label: "daily", window: "Fri 4 Dec 2026 (read 16:09 JST)", frac: 1, min: v(4.35, 4.35, 8.7, 0.43), aim: v(4.35, 4.35, 8.7, 0.43) },
  weekly: { label: "weekly", window: "Sun 29 Nov–Sat 5 Dec 2026, after 5 of 5 workdays", frac: 5 / 5, min: v(22.65, 22.65, 45.31, 2.27), aim: v(22.65, 22.65, 45.31, 2.27) },
  monthly: { label: "monthly", window: "December 2026, after 4 of 23 workdays", frac: 4 / 23, min: v(100, 100, 200, 10), aim: v(100, 100, 200, 10) },
  quarterly: { label: "quarterly", window: "Oct–Dec 2026, after 44 of 63 workdays", frac: 44 / 63, min: v(300, 300, 600, 30), aim: v(300, 300, 600, 30) },
};

// Monthly targets per rep (Jake, 1 Dec 2026 20:58 JST). Day/week/quarter goals in RANGES are prorated from these by JP workdays.
const MONTHLY_TARGETS: Vals = v(100, 100, 200, 10);

const RANGE_NOTES: Record<PaceRange, string[]> = {
  daily: ["Prospecting, Calls and Emails numbers are from the Salesforce reports All Calls, All Emails Sent (CONTACTS), plus CA Prospects (Manager Approval = True, Lead Source blank), as of 4 Dec 2026 16:09 JST. Emails count contacts only. Bookings count fresh bookings by Created Date (non-inbound first demos), matching the Salesforce CA Japan Activity dashboard, as of 4 Dec 2026 16:09 JST."],
  weekly: ["Prospecting, Calls and Emails numbers are from the Salesforce reports All Calls, All Emails Sent (CONTACTS), plus CA Prospects (Manager Approval = True, Lead Source blank), as of 4 Dec 2026 16:09 JST. Emails count contacts only. Bookings count fresh bookings by Created Date (non-inbound first demos), matching the Salesforce CA Japan Activity dashboard, as of 4 Dec 2026 16:09 JST.", "Weekly can exceed monthly because this week is Sun 29 Nov–Sat 5 Dec. Yuji's week is 7 and December is 6: the 30 Nov Fujikyuko booking is in this week and not in December. Today Younkyung booked Saraya."],
  monthly: ["Prospecting, Calls and Emails numbers are from the Salesforce reports All Calls, All Emails Sent (CONTACTS), plus CA Prospects (Manager Approval = True, Lead Source blank), as of 4 Dec 2026 16:09 JST. Emails count contacts only. Bookings count fresh bookings by Created Date (non-inbound first demos), matching the Salesforce CA Japan Activity dashboard, as of 4 Dec 2026 16:09 JST.", "Weekly can exceed monthly because this week is Sun 29 Nov–Sat 5 Dec. Yuji's week is 7 and December is 6: the 30 Nov Fujikyuko booking is in this week and not in December. Today Younkyung booked Saraya."],
  quarterly: ["Prospecting, Calls and Emails numbers are from the Salesforce reports All Calls, All Emails Sent (CONTACTS), plus CA Prospects (Manager Approval = True, Lead Source blank), as of 4 Dec 2026 16:09 JST. Emails count contacts only. Bookings count fresh bookings by Created Date (non-inbound first demos), matching the Salesforce CA Japan Activity dashboard, as of 4 Dec 2026 16:09 JST. Assumes calendar Q4 (Oct–Dec); JP holidays deducted from the workdays.", "Quarter goal = monthly target per rep × 3."],
};

interface Rep { name: RepName; leave: boolean; v: Record<PaceRange, Vals>; nov: Vals; callsWeekly: (number | null)[] }

const HIST_WEEKS = ["7/12", "7/19", "7/26", "8/2", "8/9", "8/16", "8/23", "8/30", "9/6", "9/13", "9/20", "9/27", "10/4"];

const REPS: Rep[] = [
  { name: "Younkyung", leave: false, v: { daily: v(0, 4, 0, 1), weekly: v(14, 14, 20, 2), monthly: v(8, 14, 15, 2), quarterly: v(334, 88, 523, 19) }, nov: v(98, 28, 122, 7), callsWeekly: [45, 18, 1, 60, null, 57, 67, 33, 32, 26, null, 0, 26] },
  { name: "Yuji", leave: false, v: { daily: v(0, 0, 11, 0), weekly: v(4, 0, 29, 7), monthly: v(4, 0, 19, 6), quarterly: v(990, 15, 700, 23) }, nov: v(168, 15, 456, 10), callsWeekly: [1, 1, 0, 0, null, 0, 1, 0, 3, 0, null, 2, 0] },
  { name: "Norihide", leave: false, v: { daily: v(0, 0, 0, 0), weekly: v(0, 0, 7, 1), monthly: v(0, 0, 1, 1), quarterly: v(418, 11, 675, 21) }, nov: v(120, 1, 292, 9), callsWeekly: [1, 1, 0, 3, null, 0, 0, 5, 0, 1, null, 2, 7] },
  { name: "Ayumi", leave: false, v: { daily: v(0, 0, 0, 0), weekly: v(14, 0, 7, 1), monthly: v(14, 0, 7, 1), quarterly: v(85, 0, 7, 1) }, nov: v(0, 0, 0, 0), callsWeekly: [1, 0, 0, 0, null, 0, 0, 0, 2, 0, null, 0, 0] },
  { name: "Reiha", leave: false, v: { daily: v(0, 0, 0, 0), weekly: v(0, 0, 0, 0), monthly: v(0, 0, 0, 0), quarterly: v(0, 0, 0, 0) }, nov: v(0, 0, 0, 0), callsWeekly: [null, null, null, null, null, null, null, null, null, null, null, null, null] },
];

// Daily reads from the activity routine's dashboard log (last read of each workday, about 17:00 JST; 19 Nov last read 14:07). 23 Nov holiday (勤労感謝の日): empty slot, not 0. 1 Dec uses tonight's 19:55 read.
const DAYS = ["18 Nov", "19 Nov", "20 Nov", "23 Nov", "24 Nov", "25 Nov", "26 Nov", "27 Nov", "30 Nov", "1 Dec", "2 Dec"];
const DAY_DATES: string[] = ["2026-11-18", "2026-11-19", "2026-11-20", "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-30", "2026-12-01", "2026-12-02"];
const BUILD_INFO = { monthLabel: "December 2026", monthWorkdays: 23, today: "2026-12-04", weekStart: "2026-11-29", activityAsOf: "2026-12-04T16:09:00+09:00", activityLabel: "4 Dec 16:09", snapshotPulledAt: "2026-12-04T16:09:00+09:00", sfOk: true, gongOk: false };
type DailyMetric = "Calls" | "Emails" | "Bookings";
const N = null;
const DAILY: Record<RepName, Record<DailyMetric, (number | null)[]>> = {
  Younkyung: { Calls: [2, 10, 0, N, 8, 0, 1, 6, 0, 0, 0], Emails: [0, 0, 1, N, 2, 1, 0, 0, 0, 3, 0], Bookings: [1, 0, 0, N, 0, 0, 1, 0, 0, 1, 0] },
  Yuji: { Calls: [2, 6, 0, N, 3, 0, 0, 0, 0, 0, 0], Emails: [2, 16, 8, N, 48, 71, 1, 43, 0, 10, 3], Bookings: [0, 0, 1, N, 0, 1, 2, 1, 0, 2, 2] },
  Norihide: { Calls: [1, 0, 0, N, 0, 0, 0, 0, 0, 0, 0], Emails: [0, 0, 1, N, 0, 0, 0, 0, 0, 0, 0], Bookings: [0, 0, 0, N, 0, 1, 0, 0, 0, 1, 0] },
  Ayumi: { Calls: [0, 0, 0, N, 0, 0, 0, 0, 0, 0, 0], Emails: [0, 0, 0, N, 0, 0, 0, 0, 0, 0, 2], Bookings: [0, 0, 0, N, 0, 0, 0, 0, 0, 0, 0] },
  Reiha: { Calls: [N, N, N, N, N, N, N, N, N, N, N], Emails: [N, N, N, N, N, N, N, N, N, N, N], Bookings: [N, N, N, N, N, N, N, N, N, N, N] },
};
const sumN = (a: (number | null)[]): number => a.reduce((s: number, x: number | null) => s + (x ?? 0), 0);

interface Booking { id: string; rep: RepName; when: string; ranges: PaceRange[]; report: string; account: string; source: string }
const BOOKINGS: Booking[] = [
  { id: "yu-fuji-1130", rep: "Yuji", when: "Mon 30 Nov", ranges: ["weekly", "quarterly"], report: "00OPH00000BFcrR2AT", account: "Fujikyuko Co.", source: "Email" },
  { id: "yu-aiful", rep: "Yuji", when: "Tue 1 Dec", ranges: ["weekly", "monthly", "quarterly"], report: "00OPH00000BFcrR2AT", account: "Muninova Corporation (Aiful)", source: "Email" },
  { id: "yu-fuji-1201", rep: "Yuji", when: "Tue 1 Dec", ranges: ["weekly", "monthly", "quarterly"], report: "00OPH00000BFcrR2AT", account: "Fujikyuko Co.", source: "Email" },
  { id: "yu-yonex", rep: "Yuji", when: "Wed 2 Dec", ranges: ["weekly", "monthly", "quarterly"], report: "00OPH00000BFcrR2AT", account: "YONEX", source: "Email" },
  { id: "yu-gapo", rep: "Yuji", when: "Wed 2 Dec", ranges: ["weekly", "monthly", "quarterly"], report: "00OPH00000BFcrR2AT", account: "GAPO | DJI Japan", source: "Email" },
  { id: "yu-shibuya", rep: "Yuji", when: "Wed 2 Dec", ranges: ["weekly", "monthly", "quarterly"], report: "00OPH00000BFcrR2AT", account: "SHIBUYA109 ENTERTAINMENT", source: "Email" },
  { id: "yu-taikisha", rep: "Yuji", when: "Thu 3 Dec", ranges: ["weekly", "monthly", "quarterly"], report: "00OPH00000BEWMg2AP", account: "Taikisha Ltd", source: "Email" },
  { id: "ay-kai", rep: "Ayumi", when: "Thu 3 Dec", ranges: ["weekly", "monthly", "quarterly"], report: "00OPH00000BEWMg2AP", account: "Kai Corporation", source: "Email" },
  { id: "yk-saraya", rep: "Younkyung", when: "Fri 4 Dec", ranges: ["daily", "weekly", "monthly", "quarterly"], report: "00OPH00000BEWMg2AP", account: "Saraya Co, Ltd.", source: "Email" },
  { id: "yk-kitamura", rep: "Younkyung", when: "Tue 1 Dec", ranges: ["weekly", "monthly", "quarterly"], report: "00OPH00000BFcrR2AT", account: "Kitamura Co. ltd", source: "Email" },
  { id: "no-tkp", rep: "Norihide", when: "Tue 1 Dec", ranges: ["weekly", "monthly", "quarterly"], report: "00OPH00000BFcrR2AT", account: "TKP Corporation", source: "Email" },
];

interface Meeting { id: string; rep: RepName; date: string; time: string; account: string; title: string; stage: Stage; others: string; callId: string }
// Gong calls from 18 Nov through 3 Dec 2026, times converted to JST. Owner is one of the four reps. Stage inferred from the call title.
const MEETINGS: Meeting[] = [
  { id: "g31", rep: "Norihide", date: "2026-12-03", time: "3 Dec 16:00", account: "FM Nack5", title: "<trial-総評> 株式会社 FM NACK5 様", stage: "Trial", others: "+4", callId: "2013384350352203646" },
  { id: "g32", rep: "Yuji", date: "2026-12-03", time: "3 Dec 15:00", account: "Coinbase (Japan) - Signed by Platinum KK of Vector Group", title: "<Trial Kick Off MTG>DJI JAPAN 様向け", stage: "Trial", others: "+7", callId: "5295167162713255833" },
  { id: "g33", rep: "Norihide", date: "2026-12-03", time: "3 Dec 15:00", account: "TKP Corporation", title: "株式会社TKP 様 × Meltwater Japan", stage: "Intro / meeting", others: "+5", callId: "1434114945719888059" },
  { id: "g34", rep: "Yuji", date: "2026-12-03", time: "3 Dec 11:00", account: "【Tier 1 - Travel, Recreation & Leisure】Fujikyuko Co.", title: "<Demo>FUJIKYUKO", stage: "Demo", others: "+4", callId: "602721931148482246" },
  { id: "g35", rep: "Younkyung", date: "2026-12-03", time: "3 Dec 11:00", account: "bucks合同会社", title: "【Meltwater】 bucks合同会社 様 打ち合わせのご案内", stage: "Intro / meeting", others: "+2", callId: "8974959202756002801" },
  { id: "g36", rep: "Norihide", date: "2026-12-03", time: "3 Dec 09:00", account: "JGC HOLDINGS CORPORATION", title: "<trial-kickoff> 日揮ホールディングス株式会社 様", stage: "Trial", others: "+14", callId: "5382882758749317071" },
  { id: "g1", rep: "Yuji", date: "2026-12-02", time: "2 Dec 16:30", account: "【Big Bet】Milbon Co, Ltd", title: "<Demo>Milbon Co., Ltd.", stage: "Demo", others: "+6", callId: "6187942593172024848" },
  { id: "g2", rep: "Younkyung", date: "2026-12-02", time: "2 Dec 14:00", account: "Biko", title: "【Meltwater】 美工様 トライアルご利用に向けて", stage: "Trial", others: "+4", callId: "1661066745835126070" },
  { id: "g3", rep: "Yuji", date: "2026-12-02", time: "2 Dec 14:00", account: "Animate Ltd.", title: "<今後の流れ・プランについて>Animate Ltd.", stage: "Proposal", others: "+8", callId: "4042151793742615959" },
  { id: "g4", rep: "Yuji", date: "2026-12-02", time: "2 Dec 11:00", account: "【Tier 3 - Pharmaceuticals】FUJI YAKUHIN CO., LTD", title: "<Demo>FUJI YAKUHIN", stage: "Demo", others: "+1", callId: "2429995828177949160" },
  { id: "g5", rep: "Younkyung", date: "2026-12-02", time: "2 Dec 09:30", account: "Associate", title: "<H/O> PlatinumGames", stage: "Other", others: "+6", callId: "7565491575956299301" },
  { id: "g6", rep: "Yuji", date: "2026-12-01", time: "1 Dec 16:00", account: "【Tier 1 - Sports】YONEX", title: "<Demo>YONEX", stage: "Demo", others: "+2", callId: "4753758706789376978" },
  { id: "g7", rep: "Younkyung", date: "2026-12-01", time: "1 Dec 14:00", account: "[CA Freeze] Pia Corporation", title: "【Meltwater】 ぴあ様 打ち合わせのご案内", stage: "Intro / meeting", others: "+3", callId: "241694802692835934" },
  { id: "g8", rep: "Yuji", date: "2026-12-01", time: "1 Dec 14:00", account: "【Tier 1 - BFSI】Muninova Corporation (Aiful)", title: "<Demo>AIFUL CORPORATION", stage: "Demo", others: "+6", callId: "4482745152249167885" },
  { id: "g9", rep: "Younkyung", date: "2026-12-01", time: "1 Dec 11:00", account: "Everidge Co., Ltd.", title: "【Meltwater】 エバーリッジ様 打ち合わせのご案内", stage: "Intro / meeting", others: "+3", callId: "3223524067071112113" },
  { id: "g10", rep: "Norihide", date: "2026-12-01", time: "1 Dec 09:00", account: "FM Nack5", title: "<trial-中間> 株式会社 FM NACK5 様", stage: "Trial", others: "+4", callId: "2373380484898219367" },
  { id: "g11", rep: "Younkyung", date: "2026-11-30", time: "30 Nov 11:00", account: "Central Japan International Airport (Centrair)", title: "【Meltwater】 中部国際空港 様｜広報・CS部門横断での活用方法に関するご相談について", stage: "Intro / meeting", others: "+4", callId: "4333379939943398926" },
  { id: "g12", rep: "Yuji", date: "2026-11-30", time: "30 Nov 11:00", account: "Niwaka", title: "<Trial 総評 MTG>株式会社 俄", stage: "Trial", others: "+2", callId: "7741790303827265412" },
  { id: "g13", rep: "Norihide", date: "2026-11-27", time: "27 Nov 15:00", account: "株式会社ジャパン・プロゴルフツアー", title: "株式会社ジャパン・プロゴルフツアー 様 × Meltwater Japan", stage: "Intro / meeting", others: "+1", callId: "8156686587145029592" },
  { id: "g14", rep: "Younkyung", date: "2026-11-27", time: "27 Nov 12:00", account: "Shiba Park Hotel", title: "【Meltwater】 芝パークホテル 様 トライアル中間評価について", stage: "Trial", others: "+7", callId: "4349209293458554573" },
  { id: "g15", rep: "Norihide", date: "2026-11-26", time: "26 Nov 15:00", account: "FM Nack5", title: "<trial-kickoff> 株式会社 FM NACK5 様", stage: "Trial", others: "+1", callId: "38929588455406827" },
  { id: "g16", rep: "Younkyung", date: "2026-11-26", time: "26 Nov 14:00", account: "inglewood Co., Ltd.", title: "【Meltwater】 イングリウッド様 プランのご案内・今後の流れについて", stage: "Proposal", others: "+2", callId: "3795623817812965301" },
  { id: "g17", rep: "Yuji", date: "2026-11-26", time: "26 Nov 14:00", account: "Account not captured yet", title: "<Q&Aセッション>株式会社ストームレーベルズ", stage: "Q&A", others: "+1", callId: "3617042361302708794" },
  { id: "g18", rep: "Younkyung", date: "2026-11-26", time: "26 Nov 11:00", account: "The Japanese Society for Rights of Authors, Composers and Publishers (JASRAC)", title: "【Meltwater】 日本音楽著作権協会様 打ち合わせのご案内", stage: "Intro / meeting", others: "+3", callId: "6319255558365561228" },
  { id: "g19", rep: "Yuji", date: "2026-11-25", time: "25 Nov 16:00", account: "【Tier 2 - Personal & Household】Wacoal Corporation", title: "<Demo>Wacoal", stage: "Demo", others: "+5", callId: "3345210442374914657" },
  { id: "g20", rep: "Norihide", date: "2026-11-25", time: "25 Nov 15:00", account: "SEED Co.,Ltd.", title: "株式会社シード 様 × Meltwter Japan", stage: "Intro / meeting", others: "+3", callId: "4184517097327524638" },
  { id: "g21", rep: "Younkyung", date: "2026-11-25", time: "25 Nov 11:00", account: "Moomoo Securities Japan", title: "【Meltwater】 moomoo証券様 打ち合わせのご案内", stage: "Intro / meeting", others: "+7", callId: "4819591298278746536" },
  { id: "g22", rep: "Norihide", date: "2026-11-20", time: "20 Nov 15:00", account: "JAC Recruitment", title: "株式会社JACリクルートメント 様 × Meltwater Japan", stage: "Intro / meeting", others: "+2", callId: "7399520684203038466" },
  { id: "g23", rep: "Younkyung", date: "2026-11-20", time: "20 Nov 11:00", account: "Kakaku.com, Inc.", title: "【Meltwater】 カカクコム様 オンボーディングのご案内", stage: "Onboarding", others: "+11", callId: "3371001556080490301" },
  { id: "g24", rep: "Norihide", date: "2026-11-19", time: "19 Nov 15:00", account: "Hokuto Corporation", title: "ホクト株式会社 様 × Meltwater Japan", stage: "Intro / meeting", others: "+2", callId: "3770132222865221242" },
  { id: "g25", rep: "Younkyung", date: "2026-11-19", time: "19 Nov 14:00", account: "Shiba Park Hotel", title: "【Meltwater】 芝パークホテル様 トライアルご利用に向けて", stage: "Trial", others: "+3", callId: "1761774923980057351" },
  { id: "g26", rep: "Yuji", date: "2026-11-19", time: "19 Nov 14:00", account: "HARIBO Japan", title: "<Onboarding MTG>Haribo Japan", stage: "Onboarding", others: "+7", callId: "3500482592352105870" },
  { id: "g27", rep: "Norihide", date: "2026-11-19", time: "19 Nov 14:00", account: "FM Nack5", title: "株式会社 FM NACK5 様 × Meltwater Japan", stage: "Intro / meeting", others: "+1", callId: "59503999126037886" },
  { id: "g28", rep: "Norihide", date: "2026-11-19", time: "19 Nov 11:15", account: "Associate", title: "JGC 日揮ホールディングス株式会社 様 | trial set up [3rd]", stage: "Trial", others: "+4", callId: "4653765652286376162" },
  { id: "g29", rep: "Yuji", date: "2026-11-19", time: "19 Nov 11:00", account: "Animate Ltd.", title: "<Trial Q&Aセッション>Animate Ltd.", stage: "Trial", others: "+11", callId: "8003212460790351733" },
  { id: "g30", rep: "Norihide", date: "2026-11-18", time: "18 Nov 11:00", account: "Nissan Chemical Industries, Ltd", title: "日産化学株式会社 様 × Meltwater Japan", stage: "Intro / meeting", others: "+1", callId: "3378982288323373864" },
];
function meetingInRange(m: Meeting, r: Range): boolean {
  if (r === "daily") return m.date >= "2026-12-04";
  if (r === "monthly") return m.date >= "2026-12-01";
  if (r === "weekly") return m.date >= "2026-11-29";
  return true;
}

function pace(r: Rep, range: PaceRange, m: Metric): number {
  return (r.v[range][m] / (RANGES[range].min[m] * RANGES[range].frac)) * 100;
}
function avgPace(r: Rep, range: PaceRange, ms: Metric[]): number {
  return ms.reduce((s: number, m: Metric) => s + pace(r, range, m), 0) / ms.length;
}
function teamPace(reps: Rep[], range: PaceRange, m: Metric): number {
  const act = reps.filter((r: Rep) => !r.leave);
  if (act.length === 0) return 0;
  const actual = act.reduce((s: number, r: Rep) => s + r.v[range][m], 0);
  return (actual / (RANGES[range].min[m] * RANGES[range].frac * act.length)) * 100;
}
const fmt = (x: number): string => (Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : x.toFixed(1));

function buildHeadline(range: Range, rep: RepFilter, type: TypeFilter, stage: StageFilter): string {
  const ms: Metric[] = type === "All" ? METRICS : [type];
  const stageBit = stage === "All" ? "" : ` Stage "${stage}" applies to the Gong meetings list only (${MEETINGS.filter((m: Meeting) => m.stage === stage && (rep === "All" || m.rep === rep)).length} in the last 14 days); SF counts have no stage captured.`;
  const reps = REPS.filter((r: Rep) => !r.leave && (rep === "All" || r.name === rep));
  const who = rep === "All" ? "Team" : rep;
  if (range === "trends") {
    const dm: DailyMetric[] = (["Calls", "Emails", "Bookings"] as DailyMetric[]).filter((m: DailyMetric) => type === "All" || type === m);
    if (dm.length === 0) return `Past trends: daily prospecting was not captured before 1 Dec, so there is no prospecting trend yet. Monthly: ${who} logged ${reps.reduce((s: number, r: Rep) => s + r.nov.Prospecting, 0)} prospects in November and ${reps.reduce((s: number, r: Rep) => s + r.v.monthly.Prospecting, 0)} so far in December.${stageBit}`;
    const parts = dm.map((m: DailyMetric) => `${reps.reduce((s: number, r: Rep) => s + sumN(DAILY[r.name][m]), 0)} ${m.toLowerCase()}`);
    return `Past trends, ${who.toLowerCase() === "team" ? "team" : who}: ${parts.join(", ")} across the ${READ_COUNT} daily reads ${SPAN}. Calls history before that only runs Jul–Oct (truncated); weekly email and booking history is not captured.${stageBit}`;
  }
  const pr: PaceRange = range;
  const per = ms.map((m: Metric) => ({ m, p: teamPace(reps, pr, m) })).sort((a, b) => a.p - b.p);
  const overall = per.reduce((s: number, x) => s + x.p, 0) / per.length;
  const scope = rep === "All" ? "(5 active reps)" : "";
  let s = `${who} at ${Math.round(overall)}% of ${RANGES[pr].label} pace${type === "All" ? "" : ` on ${type.toLowerCase()}`} ${scope}`.trim() + ".";
  const rest = per.filter((x) => x.p < 100);
  if (rest.length > 0 && ms.length > 1) s += ` ${rest.map((x) => `${x.m} at ${Math.round(x.p)}%`).join(", ")}.`;
  const aheadBits: string[] = [];
  ms.forEach((m: Metric) => {
    const a = reps.filter((r: Rep) => pace(r, pr, m) >= 100).map((r: Rep) => `${r.name} (${Math.round(pace(r, pr, m))}%)`);
    if (a.length > 0) aheadBits.push(`${m.toLowerCase()}: ${a.join(", ")}`);
  });
  if (aheadBits.length > 0) s += ` Ahead of pace on ${aheadBits.join("; ")}.`;
  return s + stageBit;
}

// ===== Pace colour scale (v5, hand-written; refresh.py never touches this block) =====
// Five bands on % of pace. Text colour picked for WCAG AA contrast on each fill; edge = darker outline so light bars stay visible on the grey track.
interface PaceBand { min: number; label: string; name: string; bg: string; ink: string; edge: string }
const PACE_BANDS: PaceBand[] = [
  { min: 120, label: "≥120%", name: "well ahead", bg: "#166534", ink: "#FFFFFF", edge: "#166534" },
  { min: 100, label: "100–119%", name: "on pace", bg: "#4ADE80", ink: "#0B2545", edge: "#15803D" },
  { min: 70, label: "70–99%", name: "slightly behind", bg: "#FACC15", ink: "#0B2545", edge: "#A16207" },
  { min: 50, label: "50–69%", name: "behind", bg: "#F97316", ink: "#0B2545", edge: "#C2410C" },
  { min: -Infinity, label: "<50%", name: "well behind", bg: "#B91C1C", ink: "#FFFFFF", edge: "#B91C1C" },
];
function paceBand(p: number): PaceBand {
  const r = Math.round(p);
  return PACE_BANDS.filter((b: PaceBand) => r >= b.min)[0];
}
function cellColor(p: number): { bg: string; ink: string } {
  const b = paceBand(p);
  return { bg: b.bg, ink: b.ink };
}
function PaceLegend() {
  const theme = useGrokTheme();
  return (
    <div style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: 6, fontSize: theme.font.caption.fontSize, color: theme.text.secondary }}>
      <span>% of pace:</span>
      {[...PACE_BANDS].reverse().map((b: PaceBand) => (
        <span key={b.label} title={b.name} style={{ background: b.bg, color: b.ink, borderRadius: 4, padding: "1px 8px", fontVariantNumeric: "tabular-nums", fontWeight: theme.weight.medium }}>{b.label}</span>
      ))}
    </div>
  );
}
// ===== end pace colour scale =====

const REP_COLORS: Record<RepName, string> = { Younkyung: NAVY, Yuji: "#3A7CA5", Norihide: "#81C3D7", Ayumi: "#9AA3B2", Reiha: "#134074" };
const HOLIDAYS: Record<string, string> = {
  "2026-11-03": "文化の日", "2026-11-23": "勤労感謝の日", "2027-01-01": "元日", "2027-01-11": "成人の日", "2027-02-11": "建国記念の日",
  "2027-02-23": "天皇誕生日", "2027-03-22": "春分の日 (振替)", "2027-04-29": "昭和の日", "2027-05-03": "憲法記念日", "2027-05-04": "みどりの日", "2027-05-05": "こどもの日",
};
const gapLabel = (iso: string): string => (HOLIDAYS[iso] ? "holiday" : "no data");
const SPAN = `${DAYS[0]}–${DAYS[DAYS.length - 1]}`;
const READ_COUNT = DAYS.filter((_d: string, i: number) => REPS.some((r: Rep) => DAILY[r.name].Calls[i] !== null)).length;
const GAP_DAYS = DAYS.filter((_d: string, i: number) => REPS.every((r: Rep) => DAILY[r.name].Calls[i] === null));
const GAP_TEXT = GAP_DAYS.map((d: string) => `${d} ${gapLabel(DAY_DATES[DAYS.indexOf(d)])}${HOLIDAYS[DAY_DATES[DAYS.indexOf(d)]] ? ` (${HOLIDAYS[DAY_DATES[DAYS.indexOf(d)]]})` : ""}`).join(", ");
const GONG = (id: string): string => `https://app.gong.io/call?id=${id}`;
const pct = (actual: number, goal: number): string => (goal > 0 ? `${Math.round((actual / goal) * 100)}%` : "—");
const addDays = (iso: string, n: number): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

function Tip({ text, children, block }: { text: string; children: ReactNode; block?: boolean }) {
  const theme = useGrokTheme();
  const [show, setShow] = useState<boolean>(false);
  const mm = /(\d+)% of pace/.exec(text);
  const swatchPct: number | null = mm ? Number(mm[1]) : null;
  return (
    <div onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)} style={{ position: "relative", display: block ? "block" : "inline-block", width: block ? "100%" : undefined }}>
      {children}
      {show ? (
        <div role="tooltip" style={{ position: "absolute", bottom: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)", background: theme.text.primary, color: theme.bg.base, fontSize: theme.font.caption.fontSize, lineHeight: 1.4, padding: "4px 8px", borderRadius: 6, whiteSpace: "nowrap", zIndex: 20, pointerEvents: "none", display: "flex", alignItems: "center", gap: 6 }}>
          {swatchPct !== null ? <span data-swatch={paceBand(swatchPct).label} style={{ width: 10, height: 10, borderRadius: 2, background: paceBand(swatchPct).bg, boxShadow: "0 0 0 1px rgba(255,255,255,.6)", flex: "0 0 auto" }} /> : null}
          <span>{text}</span>
        </div>
      ) : null}
    </div>
  );
}

interface BarItem { key: string; color: string; value: number | null; tip: string }
interface BarGroup { label: string; gap: string | null; bars: BarItem[] }
function GroupedBars({ groups, height, labelEvery }: { groups: BarGroup[]; height: number; labelEvery: number }) {
  const theme = useGrokTheme();
  const max = Math.max(1, ...groups.flatMap((g: BarGroup) => g.bars.map((b: BarItem) => b.value ?? 0)));
  const small = { fontSize: theme.font.caption.fontSize, color: theme.text.tertiary };
  return (
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", ...small, marginBottom: 4 }}><span>{`max ${max}`}</span></div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height, borderBottom: `1px solid ${theme.border.default}` }}>
        {groups.map((g: BarGroup, gi: number) => (
          <div key={gi} style={{ flex: "1 1 0", minWidth: 0, height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 1, background: g.gap ? theme.fill.secondary : "transparent", borderRadius: 4 }}>
            {g.gap ? (
              <span style={{ ...small, alignSelf: "center", writingMode: "vertical-rl" }}>{g.gap}</span>
            ) : (
              g.bars.map((b: BarItem) => (
                <div key={b.key} style={{ flex: "1 1 0", maxWidth: 16, minWidth: 2, height: "100%", display: "flex", alignItems: "flex-end" }}>
                  {b.value === null ? null : (
                    <Tip text={b.tip} block>
                      <div style={{ width: "100%", height: Math.max(2, (b.value / max) * (height - 4)), background: b.value === 0 ? theme.border.strong : b.color, borderRadius: "2px 2px 0 0" }} />
                    </Tip>
                  )}
                </div>
              ))
            )}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
        {groups.map((g: BarGroup, gi: number) => (
          <div key={gi} style={{ flex: "1 1 0", minWidth: 0, textAlign: "center", ...small, whiteSpace: "nowrap", overflow: "visible" }}>{gi % labelEvery === 0 || gi === groups.length - 1 ? g.label : ""}</div>
        ))}
      </div>
    </div>
  );
}

function RepLegend({ reps, onRep }: { reps: RepName[]; onRep: (n: RepName) => void }) {
  const theme = useGrokTheme();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: theme.font.caption.fontSize, color: theme.text.secondary }}>
      {reps.map((n: RepName) => (
        <span key={n} onClick={() => onRep(n)} title={`Filter page to ${n}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: REP_COLORS[n] }} />
          <span style={{ textDecoration: "underline", textDecorationColor: theme.border.default, textUnderlineOffset: 3 }}>{n}</span>
        </span>
      ))}
    </div>
  );
}

interface HBar { label: string; value: number; max: number; color: string; tip: string; display: string }
function PairBars({ rows, onRep }: { rows: { name: RepName; bars: HBar[] }[]; onRep: (n: RepName) => void }) {
  const theme = useGrokTheme();
  return (
    <div style={{ width: "100%" }}>
      {rows.map((r: { name: RepName; bars: HBar[] }, i: number) => (
        <div key={r.name} style={{ display: "flex", gap: 12, alignItems: "center", padding: "8px 0", borderTop: i === 0 ? "none" : `1px solid ${theme.border.subtle}` }}>
          <span onClick={() => onRep(r.name)} style={{ flex: "0 0 84px", cursor: "pointer", color: theme.text.primary, fontWeight: theme.weight.medium, textDecoration: "underline", textDecorationColor: theme.border.default, textUnderlineOffset: 3 }}>{r.name}</span>
          <div style={{ flex: "1 1 auto", minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
            {r.bars.map((b: HBar) => (
              <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ flex: "0 0 64px", fontSize: theme.font.caption.fontSize, color: theme.text.tertiary }}>{b.label}</span>
                <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                  <Tip text={b.tip} block>
                    <div style={{ height: 10, borderRadius: 3, background: theme.fill.secondary }}>
                      <div style={{ width: `${b.max > 0 ? Math.max(b.value > 0 ? 2 : 0, (b.value / b.max) * 100) : 0}%`, height: "100%", borderRadius: 3, background: b.color }} />
                    </div>
                  </Tip>
                </div>
                <span style={{ flex: "0 0 34px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: theme.text.primary, fontSize: theme.font.caption.fontSize }}>{b.display}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function MiniBars({ values, dates, color, tipFor }: { values: (number | null)[]; dates: string[] | null; color: string; tipFor: (i: number) => string }) {
  const theme = useGrokTheme();
  const max = Math.max(1, ...values.map((x: number | null) => x ?? 0));
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 34, borderBottom: `1px solid ${theme.border.subtle}` }}>
      {values.map((x: number | null, i: number) => (
        <div key={i} style={{ flex: "1 1 0", minWidth: 0, height: "100%", display: "flex", alignItems: "flex-end", background: x === null ? theme.fill.secondary : "transparent", borderRadius: 2 }}>
          <Tip text={x === null ? (dates ? gapLabel(dates[i]) : "no data") : tipFor(i)} block>
            <div style={{ width: "100%", height: x === null ? 34 : Math.max(2, (x / max) * 30), background: x === null ? "transparent" : x === 0 ? theme.border.strong : color, borderRadius: "2px 2px 0 0" }} />
          </Tip>
        </div>
      ))}
    </div>
  );
}

function PaceHeatmap({ reps, metrics, range, showTeam, selected, onRep, onCell, openCell }: { reps: Rep[]; metrics: Metric[]; range: PaceRange; showTeam: boolean; selected: RepFilter; onRep: (n: RepName) => void; onCell: (n: RepName, m: Metric) => void; openCell: string | null }) {
  const theme = useGrokTheme();
  const label = { fontSize: theme.font.label.fontSize, color: theme.text.tertiary };
  const info = RANGES[range];
  const sorted = [...reps.filter((r: Rep) => !r.leave).sort((a: Rep, b: Rep) => avgPace(a, range, metrics) - avgPace(b, range, metrics)), ...reps.filter((r: Rep) => r.leave)];
  const team = REPS.filter((r: Rep) => !r.leave);
  const teamAvg = metrics.reduce((s: number, m: Metric) => s + teamPace(team, range, m), 0) / metrics.length;
  return (
    <div className="hmwrap" style={{ width: "100%", overflowX: "auto" }}>
      <div className="hm" style={{ display: "grid", gridTemplateColumns: `minmax(110px, 140px) repeat(${metrics.length + 1}, minmax(0, 1fr))`, gap: 4, minWidth: 140 + 90 * (metrics.length + 1), ["--hmcols" as any]: metrics.length + 1 }}>
        <div className="hmn" />
        {metrics.map((m: Metric) => (
          <div key={m} style={{ ...label, padding: "0 0 6px", textAlign: "center" }}>{m}<br />pace {fmt(info.min[m] * info.frac)} · goal {fmt(info.min[m])}</div>
        ))}
        <div style={{ ...label, padding: "0 0 6px", textAlign: "center" }}>Average</div>
        {sorted.map((r: Rep) => (
          <div key={r.name} style={{ display: "contents" }}>
            <div className="hmn" onClick={() => onRep(r.name)} title="Click to filter the page to this rep (click again for all)" style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 8, color: theme.text.primary, fontWeight: selected === r.name ? theme.weight.semibold : theme.weight.medium, padding: "0 4px", textDecoration: "underline", textDecorationColor: theme.border.default, textUnderlineOffset: 3 }}>
              {r.name}
            </div>
            {metrics.map((m: Metric) => {
              const p = pace(r, range, m);
              const c = cellColor(p);
              const open = openCell === `${r.name}|${m}`;
              return (
                <Tip key={m} block text={`${r.name} · ${m}: ${r.v[range][m]} / goal ${fmt(info.min[m])} (pace ${fmt(info.min[m] * info.frac)}) / ${Math.round(p)}% of pace`}>
                  <div onClick={() => onCell(r.name, m)} style={{ cursor: "pointer", background: c.bg, color: c.ink, borderRadius: 6, height: 52, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", outline: open ? `2px solid ${theme.text.primary}` : "none" }}>
                    <span style={{ fontSize: "18px", fontWeight: theme.weight.semibold, fontVariantNumeric: "tabular-nums" }}>{Math.round(p)}%</span>
                    <span style={{ fontSize: theme.font.caption.fontSize, opacity: 0.85 }}>{r.v[range][m]} done</span>
                  </div>
                </Tip>
              );
            })}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>{`${Math.round(avgPace(r, range, metrics))}%`}</div>
          </div>
        ))}
        {showTeam ? (
          <div style={{ display: "contents" }}>
            <div className="hmn" style={{ color: theme.text.secondary, padding: "6px 4px 0", fontWeight: theme.weight.medium }}>Team (4)</div>
            {metrics.map((m: Metric) => (
              <div key={m} style={{ textAlign: "center", padding: "6px 0 0", color: theme.text.secondary, fontVariantNumeric: "tabular-nums" }}>{Math.round(teamPace(team, range, m))}%</div>
            ))}
            <div style={{ textAlign: "center", padding: "6px 0 0", color: theme.text.secondary, fontVariantNumeric: "tabular-nums" }}>{Math.round(teamAvg)}%</div>
          </div>
        ) : null}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 12, ...label }}>
        <PaceLegend />
        <span style={{ marginLeft: 8 }}>Click a rep name to filter the page; click a cell for that rep's detail.</span>
      </div>
    </div>
  );
}

function Bullet({ actual, m, info }: { actual: number; m: Metric; info: RangeInfo }) {
  const theme = useGrokTheme();
  const max = Math.max(info.aim[m], info.min[m]);
  const paceMark = info.min[m] * info.frac;
  const min = info.min[m];
  const x = (val: number) => 4 + (Math.min(val, max) / max) * 192;
  const band = paceBand(paceMark > 0 ? (actual / paceMark) * 100 : 0);
  return (
    <Tip block text={`${m}: ${actual} / goal ${min} (pace ${fmt(paceMark)}) / ${pct(actual, paceMark)} of pace`}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: theme.font.caption.fontSize, color: theme.text.secondary }}>
        <span>{m}</span>
        <span style={{ fontVariantNumeric: "tabular-nums", color: theme.text.primary }}>{actual}</span>
      </div>
      <svg width="100%" viewBox="0 0 200 18" style={{ display: "block" }}>
        <rect x={4} y={4} width={192} height={10} rx={2} fill={theme.fill.secondary} />
        <rect x={4} y={6} width={Math.max(actual > 0 ? 2 : 0, x(actual) - 4)} height={6} rx={1} fill={band.bg} stroke={band.edge} strokeWidth={0.75} />
        <line x1={x(paceMark)} x2={x(paceMark)} y1={1} y2={17} stroke={theme.text.primary} strokeWidth={2} />
        <line x1={x(min)} x2={x(min)} y1={3} y2={15} stroke={theme.text.tertiary} strokeWidth={1.5} strokeDasharray="2 2" />
      </svg>
    </Tip>
  );
}

interface Insight { text: string; target: string }
function buildInsights(range: Range, rep: RepFilter, type: TypeFilter): Insight[] {
  const out: Insight[] = [];
  const reps = REPS.filter((r: Rep) => !r.leave && (rep === "All" || r.name === rep));
  const pr: PaceRange = range === "trends" ? "weekly" : range;
  const ms: Metric[] = type === "All" ? METRICS : [type];
  // (a) under 70% of pace
  const under = reps.map((r: Rep) => ({ r, bad: ms.filter((m: Metric) => pace(r, pr, m) < 70) })).filter((x) => x.bad.length > 0);
  if (ms.length > 0) {
    out.push(under.length > 0
      ? { target: "pace", text: `Under 70% of ${RANGES[pr].label} pace: ${under.map((x) => `${x.r.name} (${x.bad.map((m: Metric) => `${m.toLowerCase()} ${x.r.v[pr][m]}, ${Math.round(pace(x.r, pr, m))}%`).join("; ")})`).join(" · ")}.` }
      : { target: "pace", text: `${rep === "All" ? "Every rep is" : `${rep} is`} at 70%+ of ${RANGES[pr].label} pace on ${ms.map((m: Metric) => m.toLowerCase()).join(", ")}.` });
  }
  // (b) high touches, 0 bookings this week
  const team = REPS.filter((r: Rep) => !r.leave);
  const avgTouch = team.reduce((s: number, r: Rep) => s + r.v.weekly.Calls + r.v.weekly.Emails, 0) / Math.max(1, team.length);
  const busy = reps.filter((r: Rep) => r.v.weekly.Bookings === 0 && r.v.weekly.Calls + r.v.weekly.Emails > 0 && r.v.weekly.Calls + r.v.weekly.Emails >= avgTouch);
  if (busy.length > 0) out.push({ target: "touches", text: `Busy but not booking this week: ${busy.map((r: Rep) => `${r.name} ${r.v.weekly.Calls + r.v.weekly.Emails} touches, 0 bookings`).join(" · ")}.` });
  // (c) successful calls vs 20 a week: no successful-calls figure exists yet, so it goes into the data warnings below
  // (e) fresh bookings this week vs last week
  const ws = BUILD_INFO.weekStart;
  const lastIdx = DAY_DATES.map((d: string, i: number) => (d >= addDays(ws, -7) && d < ws ? i : -1)).filter((i: number) => i >= 0);
  const thisWeek = reps.reduce((s: number, r: Rep) => s + r.v.weekly.Bookings, 0);
  if (lastIdx.length > 0) {
    const lastWeek = reps.reduce((s: number, r: Rep) => s + lastIdx.reduce((t: number, i: number) => t + (DAILY[r.name].Bookings[i] ?? 0), 0), 0);
    out.push({ target: "bookings", text: `Fresh bookings: ${thisWeek} this week so far vs ${lastWeek} last week (${rep === "All" ? "team" : rep}; last week from the daily reads).` });
  } else {
    out.push({ target: "bookings", text: `Fresh bookings: ${thisWeek} this week so far (${rep === "All" ? "team" : rep}); last week not in the daily reads.` });
  }
  // (d) biggest mover vs the same point last week
  const today = BUILD_INFO.today;
  const nowIdx = DAY_DATES.map((d: string, i: number) => (d >= ws && d <= today ? i : -1)).filter((i: number) => i >= 0);
  const thenIdx = DAY_DATES.map((d: string, i: number) => (d >= addDays(ws, -7) && d <= addDays(today, -7) ? i : -1)).filter((i: number) => i >= 0);
  const dms: DailyMetric[] = (["Calls", "Emails", "Bookings"] as DailyMetric[]).filter((m: DailyMetric) => type === "All" || type === m);
  const hasData = (idx: number[]) => idx.some((i: number) => REPS.some((r: Rep) => DAILY[r.name].Calls[i] !== null));
  if (dms.length > 0 && hasData(nowIdx) && hasData(thenIdx) && out.length < 5) {
    let best: { name: RepName; m: DailyMetric; now: number; then: number } | null = null;
    reps.forEach((r: Rep) => dms.forEach((m: DailyMetric) => {
      const now = nowIdx.reduce((s: number, i: number) => s + (DAILY[r.name][m][i] ?? 0), 0);
      const then = thenIdx.reduce((s: number, i: number) => s + (DAILY[r.name][m][i] ?? 0), 0);
      if (now !== then && (best === null || Math.abs(now - then) > Math.abs(best.now - best.then))) best = { name: r.name, m, now, then };
    }));
    const b = best as { name: RepName; m: DailyMetric; now: number; then: number } | null;
    if (b) out.push({ target: "trends", text: `Biggest mover vs this point last week: ${b.name} ${b.m.toLowerCase()} ${b.now} vs ${b.then} (${b.now - b.then > 0 ? "+" : ""}${b.now - b.then}).` });
  }
  // (f) data warnings, with (c)
  const warns: string[] = [];
  warns.push("calls are answered calls; no separate successful-calls figure, so no pace vs 20 a week");
  if (!BUILD_INFO.sfOk) warns.push(`Salesforce figures are the ${BUILD_INFO.activityLabel} reads (snapshot had no SF data)`);
  const ageH = (Date.parse(BUILD_INFO.snapshotPulledAt) - Date.parse(BUILD_INFO.activityAsOf)) / 3600000;
  if (ageH > 12) warns.push(`activity figures are ${Math.round(ageH)}h older than the snapshot`);
  out.push({ target: "notes", text: `Data: ${warns.join("; ")}.` });
  return out.slice(0, 5);
}

const SF = (id: string) => `https://meltwater.lightning.force.com/lightning/r/Report/${id}/view`;
const RANGE_OPTS: { value: Range; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "trends", label: "Past trends" },
];

export default function App() {
  const theme = useGrokTheme();
  const [range, setRange] = useState<Range>("weekly");
  const [rep, setRep] = useState<RepFilter>("All");
  const [type, setType] = useState<TypeFilter>("All");
  const [stage, setStage] = useState<StageFilter>("All");
  const [openStrip, setOpenStrip] = useState<RepName | null>(null);
  const [openItem, setOpenItem] = useState<string | null>(null);
  const [meetView, setMeetView] = useState<MeetView>("fresh");
  const [openCell, setOpenCell] = useState<string | null>(null);
  const [trendPick, setTrendPick] = useState<DailyMetric>("Emails");

  const toggleRep = (n: RepName) => setRep(rep === n ? "All" : n);
  const toggleItem = (id: string) => setOpenItem(openItem === id ? null : id);
  const reset = () => { setRange("weekly"); setRep("All"); setType("All"); setStage("All"); setOpenStrip(null); setOpenItem(null); setMeetView("fresh"); setOpenCell(null); setTrendPick("Emails"); };
  const jump = (id: string) => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const metrics: Metric[] = type === "All" ? METRICS : [type];
  const reps: Rep[] = REPS.filter((r: Rep) => rep === "All" || r.name === rep);
  const activeReps: Rep[] = reps.filter((r: Rep) => !r.leave);
  const pr: PaceRange | null = range === "trends" ? null : range;
  const headline = buildHeadline(range, rep, type, stage);
  const insights = buildInsights(range, rep, type);
  const stageNote = stage === "All" ? null : `Stage filter "${stage}" does not narrow these Salesforce counts: no booking or opp stage was captured for them. It filters the Gong meetings list below.`;
  const muted = { fontSize: theme.font.caption.fontSize, color: theme.text.tertiary };
  const link = { color: theme.text.primary, textDecoration: "underline", textDecorationColor: theme.border.default, textUnderlineOffset: 3, cursor: "pointer" };
  const rowBtn = (open: boolean) => ({ cursor: "pointer", display: "flex", flexWrap: "wrap" as const, gap: 12, alignItems: "baseline", padding: "10px 4px", borderTop: `1px solid ${theme.border.subtle}`, background: open ? theme.fill.secondary : "transparent", borderRadius: 6 });
  const repLink = (n: RepName, prefix: string) => (
    <span onClick={(e: MouseEvent) => { e.stopPropagation(); toggleRep(n); }} title={`Filter page to ${n}`} style={{ ...link, fontWeight: theme.weight.medium, minWidth: 100 }}>{prefix}{n}</span>
  );

  // Chips
  const chips: { label: string; clear: () => void }[] = [];
  if (range !== "weekly") chips.push({ label: `Range: ${RANGE_OPTS.filter((o) => o.value === range)[0].label}`, clear: () => setRange("weekly") });
  if (rep !== "All") chips.push({ label: `Rep: ${rep}`, clear: () => setRep("All") });
  if (type !== "All") chips.push({ label: `Type: ${type}`, clear: () => setType("All") });
  if (stage !== "All") chips.push({ label: `Stage: ${stage}`, clear: () => setStage("All") });
  if (meetView !== "fresh") chips.push({ label: "Meetings: All meetings", clear: () => setMeetView("fresh") });

  // Bookings drill-down data
  const showBookings = type === "All" || type === "Bookings";
  const bookingsInRange = BOOKINGS.filter((b: Booking) => (rep === "All" || b.rep === rep) && (pr === null || b.ranges.includes(pr)));
  const meetings = MEETINGS.filter((m: Meeting) => (rep === "All" || m.rep === rep) && (stage === "All" || m.stage === stage) && meetingInRange(m, range));
  const freshMeetings = MEETINGS.filter((m: Meeting) => (rep === "All" || m.rep === rep) && m.stage === FRESH_STAGE && (stage === "All" || stage === FRESH_STAGE) && meetingInRange(m, range));
  const bookingTable = (
    <Table
      columns={["Bookings per day", ...DAYS]}
      rows={(rep === "All" ? REPS.map((r: Rep) => r.name) : [rep]).map((n: RepName) => [n, ...DAILY[n].Bookings.map((x: number | null, i: number) => (x === null ? gapLabel(DAY_DATES[i]) : String(x)))])}
    />
  );

  // Email breakdown data
  const showEmails = type === "All" || type === "Emails";
  const emailRows = activeReps.map((r: Rep) => {
    const e = pr ? r.v[pr].Emails : sumN(DAILY[r.name].Emails);
    const b = pr ? r.v[pr].Bookings : sumN(DAILY[r.name].Bookings);
    return { name: r.name, e, b };
  });
  const emailTotal = emailRows.reduce((s: number, x) => s + x.e, 0);
  const bookTotal = emailRows.reduce((s: number, x) => s + x.b, 0);
  const goalOf = (m: Metric): number => (pr ? Math.round(RANGES[pr].min[m] * 10) / 10 : 0);
  const paceGoal = (m: Metric): number => (pr ? RANGES[pr].min[m] * RANGES[pr].frac : 0);
  const tipOf = (n: RepName, m: Metric, actual: number): string => (pr ? `${n} · ${m}: ${actual} / goal ${goalOf(m)} / ${pct(actual, paceGoal(m))} of pace` : `${n} · ${m}: ${actual} (sum of daily reads, no goal)`);

  // Touches
  const touchRows = activeReps.map((r: Rep) => {
    const touches = pr ? r.v[pr].Calls + r.v[pr].Emails : sumN(DAILY[r.name].Calls) + sumN(DAILY[r.name].Emails);
    const bookings = pr ? r.v[pr].Bookings : sumN(DAILY[r.name].Bookings);
    return { name: r.name, touches, bookings };
  });
  const maxTouch = Math.max(1, ...touchRows.map((t) => t.touches));
  const maxBook = Math.max(1, ...touchRows.map((t) => t.bookings));
  const showTouch = type !== "Prospecting";

  // Trends
  const dailyMetrics: DailyMetric[] = (["Calls", "Emails", "Bookings"] as DailyMetric[]).filter((m: DailyMetric) => type === "All" || type === m);
  const trendMetric: DailyMetric = type === "Calls" || type === "Emails" || type === "Bookings" ? type : trendPick;
  const trendReps: RepName[] = rep === "All" ? REPS.filter((r: Rep) => !r.leave).map((r: Rep) => r.name) : [rep];
  const dailyGroups: BarGroup[] = DAYS.map((d: string, i: number) => {
    const allNull = trendReps.every((n: RepName) => DAILY[n][trendMetric][i] === null);
    return {
      label: d,
      gap: allNull ? gapLabel(DAY_DATES[i]) : null,
      bars: trendReps.map((n: RepName) => {
        const val = DAILY[n][trendMetric][i];
        const g = RANGES.daily.min[trendMetric];
        return { key: n, color: REP_COLORS[n], value: val, tip: val === null ? "no data" : `${n} · ${d}: ${val} ${trendMetric.toLowerCase()} / goal ${g} / ${pct(val, g)} of pace` };
      }),
    };
  });
  const weekGroups: BarGroup[] = HIST_WEEKS.map((w: string, i: number) => {
    const allNull = trendReps.every((n: RepName) => REPS.filter((r: Rep) => r.name === n)[0].callsWeekly[i] === null);
    return {
      label: w,
      gap: allNull ? "no data" : null,
      bars: trendReps.map((n: RepName) => {
        const val = REPS.filter((r: Rep) => r.name === n)[0].callsWeekly[i];
        const g = RANGES.weekly.min.Calls;
        return { key: n, color: REP_COLORS[n], value: val, tip: val === null ? "no data" : `${n} · w/c ${w}: ${val} calls / goal ${g} / ${pct(val, g)} of pace` };
      }),
    };
  });
  const whoLabel = rep === "All" ? "team (5 active reps)" : rep;
  const novMetric: Metric = type === "All" ? "Emails" : type;
  const cellRep: RepName | null = openCell ? (openCell.split("|")[0] as RepName) : null;
  const cellMetric: Metric | null = openCell ? (openCell.split("|")[1] as Metric) : null;

  return (
    <Page
      title="CA Japan Activity — STAGING"
      summary="Pace for the CA Japan reps on prospecting, calls, emails and bookings, filterable by range, rep, activity type and meeting stage, with a bookings drill-down, an email check and past trends."
      width="wide"
      palette={[NAVY, "#B91C1C"]}
    >
      <Callout lead="STAGING" tone="warning">Staging copy, updated by hand before changes go live. For fresh numbers use the <a href="https://jakeburrows.github.io/ca-japan-activity-dashboard/" target="_blank" rel="noopener">live dashboard</a>.</Callout>
      <Callout lead="Numbers from Salesforce and Gong · refreshed manually 4 Dec 2026 ~16:09 JST" tone="info">Salesforce tiles and this week's bookings were read at 16:09 JST. Gong was signed out, so the meeting list is still through 3 Dec 16:00 JST.</Callout>
      <Text>{`Monthly targets per rep: ${MONTHLY_TARGETS.Calls} calls · ${MONTHLY_TARGETS.Prospecting} prospects · ${MONTHLY_TARGETS.Emails} emails · ${MONTHLY_TARGETS.Bookings} outbound bookings. Day and week goals are prorated by JP workdays (${BUILD_INFO.monthLabel}: ${BUILD_INFO.monthWorkdays} workdays, so ${fmt(RANGES.daily.min.Calls)} calls, ${fmt(RANGES.daily.min.Prospecting)} prospects, ${fmt(RANGES.daily.min.Emails)} emails and ${fmt(RANGES.daily.min.Bookings)} bookings a day). Team goal = 4 reps × per-rep goal.`}</Text>
      <Section heading="Insights" id="insights" caption="Computed from the figures on this page; they follow the filters. Click one to jump to its section.">
        <div style={{ width: "100%" }}>
          {insights.map((x: Insight, i: number) => (
            <div key={i} onClick={() => jump(x.target)} style={{ cursor: "pointer", display: "flex", gap: 10, alignItems: "baseline", padding: "8px 4px", borderTop: i === 0 ? "none" : `1px solid ${theme.border.subtle}`, color: theme.text.primary }}>
              <span style={{ color: theme.text.tertiary }}>•</span>
              <span style={{ flex: "1 1 auto" }}>{x.text}</span>
              <span style={muted}>›</span>
            </div>
          ))}
        </div>
      </Section>
      <TableOfContents items={[
        { label: "Insights", id: "insights" },
        { label: "Filters", id: "filters" },
        { label: "Pace", id: "pace" },
        { label: "Rep strips", id: "strips" },
        { label: "Bookings drill-down", id: "bookings" },
        { label: "Email types and bookings", id: "emails" },
        { label: "Busy but not booking", id: "touches" },
        { label: "Past trends", id: "trends" },
        { label: "Data notes", id: "notes" },
      ]} />
      <Section heading="Filters" id="filters" caption="Filters combine, and every section below follows them.">
        <div className="filters" style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-end" }}>
          <div>
            <div style={{ ...muted, marginBottom: 6 }}>Range</div>
            <Segmented<Range> options={RANGE_OPTS} value={range} onChange={(x: Range) => setRange(x)} />
          </div>
          <div style={{ minWidth: 160 }}>
            <Select<RepFilter> label="Rep" value={rep} onChange={(x: RepFilter) => setRep(x)} options={[{ value: "All", label: "All reps" }, { value: "Younkyung", label: "Younkyung" }, { value: "Yuji", label: "Yuji" }, { value: "Norihide", label: "Norihide" }, { value: "Ayumi", label: "Ayumi" }, { value: "Reiha", label: "Reiha" }]} />
          </div>
          <div style={{ minWidth: 160 }}>
            <Select<TypeFilter> label="Activity type" value={type} onChange={(x: TypeFilter) => setType(x)} options={[{ value: "All", label: "All types" }, { value: "Prospecting", label: "Prospecting" }, { value: "Calls", label: "Calls" }, { value: "Emails", label: "Emails" }, { value: "Bookings", label: "Bookings" }]} />
          </div>
          <div style={{ minWidth: 170 }}>
            <Select<StageFilter> label="Meeting stage" value={stage} onChange={(x: StageFilter) => setStage(x)} options={[{ value: "All", label: "All stages" }, ...STAGES.map((s: Stage) => ({ value: s, label: s }))]} />
          </div>
          <Button label="Reset" onClick={reset} />
        </div>
        {chips.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <span style={muted}>Active filters</span>
            {chips.map((c) => (
              <span key={c.label} onClick={c.clear} title="Clear this filter" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, border: `1px solid ${theme.border.default}`, borderRadius: 999, padding: "2px 10px", fontSize: theme.font.caption.fontSize, color: theme.text.primary }}>
                {c.label}<span style={{ color: theme.text.tertiary }}>✕</span>
              </span>
            ))}
            <span onClick={reset} style={{ ...muted, ...link, color: theme.text.secondary }}>Clear all</span>
          </div>
        ) : null}
        <Callout>{headline}</Callout>
      </Section>

      <Section heading={pr ? `Pace, ${RANGES[pr].label}` : "Pace"} id="pace" caption={pr ? `${RANGES[pr].window}. % of pace = actual ÷ (goal × elapsed share); goals come from the monthly targets per rep, prorated by JP workdays. Sorted by average pace, lowest on top. Colours: red <50%, orange 50–69%, yellow 70–99%, green 100–119%, dark green ≥120%.` : undefined}>
        {pr ? (
          <PaceHeatmap reps={reps} metrics={metrics} range={pr} showTeam={rep === "All"} selected={rep} onRep={toggleRep} onCell={(n: RepName, m: Metric) => setOpenCell(openCell === `${n}|${m}` ? null : `${n}|${m}`)} openCell={openCell} />
        ) : (
          <Text>Pace needs a period. Pick Daily, Weekly, Monthly or Quarterly; the history is in Past trends below.</Text>
        )}
        {pr && cellRep && cellMetric ? (
          <Section heading={`${cellRep} · ${cellMetric}`}>
            <Grid columns={2}>
              <Table
                columns={["Range", "Actual", "Goal", "% of pace"]}
                rows={PACE_RANGES.map((x: PaceRange) => {
                  const r0 = REPS.filter((r: Rep) => r.name === cellRep)[0];
                  return [RANGES[x].label, String(r0.v[x][cellMetric]), fmt(RANGES[x].min[cellMetric]), `${Math.round(pace(r0, x, cellMetric))}%`];
                })}
              />
              {cellMetric === "Prospecting" ? (
                <Text>{`November total: ${REPS.filter((r: Rep) => r.name === cellRep)[0].nov.Prospecting}. Daily prospecting was not captured before 1 Dec.`}</Text>
              ) : (
                <div style={{ width: "100%" }}>
                  <div style={{ ...muted, marginBottom: 6 }}>{`${cellMetric} per day, ${SPAN} · November total ${REPS.filter((r: Rep) => r.name === cellRep)[0].nov[cellMetric]}`}</div>
                  <MiniBars values={DAILY[cellRep][cellMetric as DailyMetric]} dates={DAY_DATES} color={REP_COLORS[cellRep]} tipFor={(i: number) => `${DAYS[i]}: ${DAILY[cellRep][cellMetric as DailyMetric][i]} / goal ${fmt(RANGES.daily.min[cellMetric])} / ${pct(DAILY[cellRep][cellMetric as DailyMetric][i] ?? 0, RANGES.daily.min[cellMetric])} of pace`} />
                </div>
              )}
            </Grid>
            <div><Button label="Close detail" onClick={() => setOpenCell(null)} /></div>
          </Section>
        ) : null}
        {pr ? <BulletList items={RANGE_NOTES[pr].filter((n: string) => type === "All" || n.toLowerCase().includes(type.toLowerCase()) || n.includes("workday") || n.includes("Quarter values"))} /> : null}
        {stageNote ? <Text>{stageNote}</Text> : null}
      </Section>

      <Section heading="Rep strips" id="strips" caption="One card per rep. Click a name to filter the page; open a card for all ranges side by side.">
        <Grid columns={2}>
          {reps.map((r: Rep) => {
            const open = openStrip === r.name;
            return (
              <Section key={r.name}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                  <span onClick={() => toggleRep(r.name)} title={`Filter page to ${r.name}`} style={{ ...link, fontWeight: theme.weight.semibold, fontSize: "16px" }}>{r.name}</span>
                  <span onClick={() => setOpenStrip(open ? null : r.name)} style={{ ...muted, cursor: "pointer" }}>{open ? "▾ hide ranges" : "▸ all ranges"}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                  {pr
                    ? metrics.map((m: Metric) => <Bullet key={m} actual={r.v[pr][m]} m={m} info={RANGES[pr]} />)
                    : dailyMetrics.map((m: DailyMetric) => (
                        <div key={m}>
                          <div style={{ fontSize: theme.font.caption.fontSize, color: theme.text.secondary }}>{`${m} / day, ${SPAN}`}</div>
                          <MiniBars values={DAILY[r.name][m]} dates={DAY_DATES} color={REP_COLORS[r.name]} tipFor={(i: number) => `${r.name} · ${DAYS[i]}: ${DAILY[r.name][m][i]} / goal ${fmt(RANGES.daily.min[m])} / ${pct(DAILY[r.name][m][i] ?? 0, RANGES.daily.min[m])} of pace`} />
                          <div style={muted}>{`total ${sumN(DAILY[r.name][m])}${GAP_TEXT ? `, ${GAP_TEXT}` : ""}`}</div>
                        </div>
                      ))}
                  {!pr && type === "Prospecting" ? <div style={muted}>Daily prospecting not captured before 1 Dec.</div> : null}
                </div>
                {type === "All" || type === "Calls" ? (
                  <div>
                    <div style={{ fontSize: theme.font.caption.fontSize, color: theme.text.secondary }}>Calls / week, Jul–Oct 2026, truncated, not current</div>
                    <MiniBars values={r.callsWeekly} dates={null} color={REP_COLORS[r.name]} tipFor={(i: number) => `${r.name} · w/c ${HIST_WEEKS[i]}: ${r.callsWeekly[i]} calls / goal ${fmt(RANGES.weekly.min.Calls)} / ${pct(r.callsWeekly[i] ?? 0, RANGES.weekly.min.Calls)} of pace`} />
                    <div style={muted}>{`last 10/4 · peak ${Math.max(0, ...r.callsWeekly.map((x: number | null) => x ?? 0))}`}</div>
                  </div>
                ) : null}
                {open ? (
                  <Table
                    columns={[r.name, "Daily", "Weekly", "Monthly", "Quarterly", "Nov total"]}
                    rows={metrics.map((m: Metric) => [m, ...PACE_RANGES.map((x: PaceRange) => `${r.v[x][m]} (${Math.round(pace(r, x, m))}%)`), String(r.nov[m])])}
                  />
                ) : null}
              </Section>
            );
          })}
        </Grid>
        {pr ? <PaceLegend /> : null}
        <div style={muted}>
          {pr ? "Bar = actual for the range, coloured by % of pace. Solid tick = pace to date. Dashed tick and bar end = goal. " : "Daily bars from the last read of each workday, about 17:00 JST, so late-day activity can be missing. "}
          Calls weekly history skips 8/9 and 9/20 (missing from the report) and ends 10/4 (2,000-row truncation). Weekly email and booking history not captured.
        </div>
        {stageNote ? <Text>{stageNote}</Text> : null}
      </Section>

      <Section heading="Bookings drill-down" id="bookings" caption={pr ? RANGES[pr].window : "Past trends: bookings per day from the daily reads, plus 14 days of Gong meetings."}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <div style={muted}>Meetings view</div>
          <Segmented<MeetView> options={[{ value: "fresh", label: "Fresh bookings" }, { value: "all", label: "All meetings" }]} value={meetView} onChange={(x: MeetView) => setMeetView(x)} />
          <div style={muted}>{meetView === "fresh" ? "Fresh bookings: new first meetings only. Switch to All meetings for every meeting type." : "All meetings: every meeting type, with stage and source detail."}</div>
        </div>
        {!showBookings ? (
          <Text>{`Activity type is ${type}, so the bookings drill-down is hidden. Set type to All or Bookings.`}</Text>
        ) : (
          <Fragment>
            {pr ? (
              <div style={{ width: "100%" }}>
                <div style={{ ...muted, paddingBottom: 6 }}>{meetView === "fresh" ? `${bookingsInRange.length} fresh booking${bookingsInRange.length === 1 ? "" : "s"} for ${whoLabel}. Click one for details.` : `${bookingsInRange.length} booking${bookingsInRange.length === 1 ? "" : "s"} itemised for ${whoLabel}. Click one for details. Account and source are from the bookings report. Contact title and stage are not on that report.`}</div>
                {bookingsInRange.length === 0 ? <div style={{ ...muted, padding: "8px 4px" }}>{`No ${meetView === "fresh" ? "fresh " : ""}bookings logged for ${whoLabel} in this range.`}</div> : null}
                {bookingsInRange.map((b: Booking) => {
                  const open = openItem === b.id;
                  return (
                    <div key={b.id}>
                      <div onClick={() => toggleItem(b.id)} style={rowBtn(open)}>
                        {repLink(b.rep, open ? "▾ " : "▸ ")}
                        <span style={{ color: theme.text.secondary }}>{`Booking ${BOOKINGS.filter((x: Booking) => x.rep === b.rep).indexOf(b) + 1} · ${b.when}`}</span>
                        <span style={muted}>{b.account ? `${b.account}${b.source ? ` · ${b.source}` : ""}` : "account not captured yet"}</span>
                      </div>
                      {open ? (
                        <div style={{ padding: "8px 4px 12px" }}>
                          <Properties items={meetView === "fresh" ? [
                            { label: "Rep", value: b.rep },
                            { label: "Booked", value: b.when },
                            { label: "Account", value: b.account || "Not on the bookings report" },
                            { label: "Source", value: b.source || "Not on the bookings report" },
                            { label: "Report", value: SF(b.report) },
                          ] : [
                            { label: "Rep", value: b.rep },
                            { label: "Booked", value: b.when },
                            { label: "Account", value: b.account || "Not on the bookings report" },
                            { label: "Contact title", value: "Not on the bookings report" },
                            { label: "Source", value: b.source || "Not on the bookings report" },
                            { label: "Opp / stage", value: "Not captured yet" },
                            { label: "Report", value: SF(b.report) },
                          ]} />
                        </div>
                      ) : null}
                    </div>
                  );
                })}
                {pr === "quarterly" ? (
                  <div style={{ ...muted, paddingTop: 8 }}>{`Quarter ${meetView === "fresh" ? "fresh bookings" : "counts"}: ${activeReps.map((r: Rep) => `${r.name} ${r.v.quarterly.Bookings}`).join(", ")}. Tile counts are fresh bookings by Created Date as of 16:09 JST. The list itemises this week's rows (30 Nov–4 Dec). Earlier quarter bookings are counts only, so the list is short of the quarter count.`}</div>
                ) : null}
              </div>
            ) : bookingTable}
            <Section heading={meetView === "fresh" ? "Fresh first meetings held, from Gong" : "Meetings held, from Gong"} collapsible defaultOpen caption={meetView === "fresh" ? "Gong calls whose title reads as a first meeting (Intro / meeting), last 14 days, JST. Meetings held, not the Salesforce bookings above." : "Real accounts from Gong (last 14 days, JST). These are meetings held, not the Salesforce bookings above; they can't be matched yet. Stage is inferred from the call title."}>
              {(meetView === "fresh" ? freshMeetings : meetings).length === 0 ? (
                <Text>{meetView === "fresh" && stage !== "All" && stage !== FRESH_STAGE ? `Stage filter is ${stage}; fresh bookings only cover first meetings. Switch to All meetings to see ${stage}.` : `No ${meetView === "fresh" ? "fresh first meetings" : "Gong meetings"} for ${whoLabel}${meetView === "all" && stage !== "All" ? ` at stage ${stage}` : ""} in this range.`}</Text>
              ) : (
                <div style={{ width: "100%" }}>
                  <div style={{ ...muted, paddingBottom: 6 }}>{`${(meetView === "fresh" ? freshMeetings : meetings).length} meeting${(meetView === "fresh" ? freshMeetings : meetings).length === 1 ? "" : "s"}. Click one for details; Gong links open the call.`}</div>
                  {(meetView === "fresh" ? freshMeetings : meetings).map((m: Meeting) => {
                    const open = openItem === m.id;
                    return (
                      <div key={m.id}>
                        <div onClick={() => toggleItem(m.id)} style={rowBtn(open)}>
                          {repLink(m.rep, open ? "▾ " : "▸ ")}
                          <span style={{ color: theme.text.primary }}>{m.account}</span>
                          {meetView === "all" ? <span style={{ color: theme.text.secondary }}>{m.stage}</span> : null}
                          <span style={muted}>{m.time} JST</span>
                          {m.callId ? <a href={GONG(m.callId)} target="_blank" rel="noopener noreferrer" onClick={(e: MouseEvent) => e.stopPropagation()} style={{ ...muted, color: theme.text.secondary }}>Open in Gong ↗</a> : null}
                        </div>
                        {open ? (
                          <div style={{ padding: "8px 4px 12px" }}>
                            <Properties items={[
                              { label: "Call title", value: m.title },
                              { label: "Account", value: m.account },
                              { label: "When", value: `${m.time} JST` },
                              { label: "Rep", value: m.rep },
                              { label: "Others on the call", value: m.others },
                              ...(meetView === "all" ? [{ label: "Stage (from title)", value: m.stage }] : []),
                              ...(m.callId ? [{ label: "Gong call", value: GONG(m.callId) }] : []),
                            ]} />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </Section>
          </Fragment>
        )}
      </Section>

      <Section heading="Email types and bookings" id="emails" collapsible defaultOpen caption={pr ? RANGES[pr].window : `${SPAN} daily reads`}>
        {!showEmails ? (
          <Text>{`Activity type is ${type}, so the email breakdown is hidden. Set type to All or Emails.`}</Text>
        ) : (
          <Fragment>
            <Callout tone="warning" lead="Too thin to show a correlation">{`This week's contact-email subjects were read from Salesforce and are not typed into buckets yet, so emails can't be matched to booked accounts. In this view there are ${emailTotal} emails and ${bookTotal} bookings for ${whoLabel}; that is counts only, not a pattern.`}</Callout>
            <Grid columns={2}>
              <Table
                columns={["Rep", "Emails", "Bookings", "Email types"]}
                rows={[
                  ...emailRows.map((x) => [x.name, String(x.e), String(x.b), "Not captured yet"]),
                  ...(rep === "All" ? [["Team (4)", String(emailTotal), String(bookTotal), "Not captured yet"]] : []),
                ]}
              />
              <PairBars onRep={toggleRep} rows={emailRows.map((x) => ({ name: x.name, bars: [
                { label: "Emails", value: x.e, max: Math.max(1, ...emailRows.map((y) => y.e)), color: NAVY, display: String(x.e), tip: tipOf(x.name, "Emails", x.e) },
                { label: "Bookings", value: x.b, max: Math.max(1, ...emailRows.map((y) => y.b)), color: "#81C3D7", display: String(x.b), tip: tipOf(x.name, "Bookings", x.b) },
              ] }))} />
            </Grid>
            <Text>Planned buckets once subjects are read: first-touch outbound, topic-report offer, follow-up, inbound reply, meeting recap, other. Each booking would then show the emails sent to that account in the 30 days before it.</Text>
          </Fragment>
        )}
        {stageNote ? <Text>{stageNote}</Text> : null}
      </Section>

      <Grid columns={2}>
        <Section heading="Busy but not booking" id="touches" caption={pr ? (pr === "quarterly" ? "Quarter to date. Touches are calls plus emails." : "Touches are calls plus emails.") : `Sum of the daily reads, ${SPAN}.`}>
          {showTouch ? (
            <PairBars onRep={toggleRep} rows={touchRows.map((t) => ({ name: t.name, bars: [
              { label: "Touches", value: t.touches, max: maxTouch, color: NAVY, display: String(t.touches), tip: pr ? `${t.name} · touches: ${t.touches} / goal ${goalOf("Calls") + goalOf("Emails")} / ${pct(t.touches, paceGoal("Calls") + paceGoal("Emails"))} of pace` : `${t.name} · touches: ${t.touches} (no goal for trends)` },
              { label: "Bookings", value: t.bookings, max: maxBook, color: "#81C3D7", display: String(t.bookings), tip: pr ? `${t.name} · bookings: ${t.bookings} / goal ${goalOf("Bookings")} / ${pct(t.bookings, paceGoal("Bookings"))} of pace` : `${t.name} · bookings: ${t.bookings} (no goal for trends)` },
            ] }))} />
          ) : <Text>Touches against bookings uses calls, emails and bookings, not prospecting. Set type to another value.</Text>}
        </Section>
        <Section heading="Touches and bookings">
          {showTouch ? (
            <Table
              columns={["Rep", "Touches", "Bookings", "Per 100 touches"]}
              rows={touchRows.map((t) => [t.name, String(t.touches), String(t.bookings), t.touches > 0 ? ((t.bookings / t.touches) * 100).toFixed(1) : "—"])}
            />
          ) : (
            <Text>Not applicable to prospecting.</Text>
          )}
          <Text>{`Touches and bookings have separate scales. Team rate: ${touchRows.reduce((s: number, t) => s + t.touches, 0) > 0 ? ((touchRows.reduce((s: number, t) => s + t.bookings, 0) / touchRows.reduce((s: number, t) => s + t.touches, 0)) * 100).toFixed(1) : "—"} bookings per 100 touches.`}</Text>
        </Section>
      </Grid>

      <Section heading="Past trends" id="trends" caption={`Showing ${whoLabel}. Empty slots are real gaps (holidays or missing reads), never filled in.`}>
        {dailyMetrics.length > 0 || type === "All" ? (
          <Fragment>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
              <RepLegend reps={trendReps} onRep={toggleRep} />
              {type === "All" ? <Segmented<DailyMetric> options={["Calls", "Emails", "Bookings"]} value={trendPick} onChange={(x: DailyMetric) => setTrendPick(x)} /> : null}
            </div>
            <Grid columns={2}>
              <Section heading={`${trendMetric} per workday, ${SPAN}`}>
                <GroupedBars groups={dailyGroups} height={180} labelEvery={2} />
                <Text>{`Last read of each workday (about 17:00 JST; 19 Nov 14:07; 1 Dec 19:55).${GAP_TEXT ? ` ${GAP_TEXT}.` : ""} Calls in this chart come from those earlier daily reads, not the 16:09 JST tile refresh.`}</Text>
              </Section>
              {type === "All" || type === "Calls" ? (
                <Section heading="Calls per week, Jul–Oct 2026">
                  <GroupedBars groups={weekGroups} height={90} labelEvery={3} />
                  <Text>From the calls weekly report, which truncates at 2,000 rows, so nothing after 10/4. Weeks 8/9 and 9/20 are missing from the report. Weekly email and booking history: not captured.</Text>
                </Section>
              ) : (
                <Section heading="Daily totals">
                  <Table columns={["Rep", "Total", "Days with data"]} rows={trendReps.map((n: RepName) => [n, String(sumN(DAILY[n][trendMetric])), String(DAILY[n][trendMetric].filter((x: number | null) => x !== null).length)])} />
                </Section>
              )}
            </Grid>
          </Fragment>
        ) : (
          <Text>Daily prospecting was not captured before 1 Dec, so there is no prospecting trend chart. Monthly totals are below.</Text>
        )}
        <Section heading="November total against December so far">
          <Grid columns={2}>
            <Table
              columns={["Rep", ...metrics.flatMap((m: Metric) => [`${m} Nov`, `${m} Dec`])]}
              rows={reps.map((r: Rep) => [r.name, ...metrics.flatMap((m: Metric) => [String(r.nov[m]), String(r.v.monthly[m])])])}
            />
            <div style={{ width: "100%" }}>
              <div style={{ ...muted, marginBottom: 6 }}>{`${novMetric}: November (dark) vs December so far (light)`}</div>
              <PairBars onRep={toggleRep} rows={reps.map((r: Rep) => ({ name: r.name, bars: [
                { label: "Nov", value: r.nov[novMetric], max: Math.max(1, ...reps.map((x: Rep) => Math.max(x.nov[novMetric], x.v.monthly[novMetric]))), color: NAVY, display: String(r.nov[novMetric]), tip: `${r.name} · ${novMetric} Nov: ${r.nov[novMetric]} / goal ${fmt(RANGES.monthly.min[novMetric])} / ${pct(r.nov[novMetric], RANGES.monthly.min[novMetric])} of goal` },
                { label: "Dec", value: r.v.monthly[novMetric], max: Math.max(1, ...reps.map((x: Rep) => Math.max(x.nov[novMetric], x.v.monthly[novMetric]))), color: "#81C3D7", display: String(r.v.monthly[novMetric]), tip: tipOf(r.name, novMetric, r.v.monthly[novMetric]).replace(/goal [\d.]+ \/ [^ ]+ of pace/, `goal ${fmt(RANGES.monthly.min[novMetric])} / ${Math.round(pace(r, "monthly", novMetric))}% of pace`) },
              ] }))} />
            </div>
          </Grid>
          <Text>November from the 30 Nov 17:06 read (month-to-date columns). December prospecting, calls, emails and bookings are the Salesforce dashboard as of 4 Dec 2026 16:09 JST. Bookings are fresh bookings by Created Date.</Text>
        </Section>
      </Section>

      <Section heading="Data notes" id="notes" collapsible defaultOpen={false}>
        <BulletList
          items={[
            "Prospecting, Calls and Emails numbers are from the Salesforce reports All Calls, All Emails Sent (CONTACTS), plus CA Prospects (Manager Approval = True, Lead Source blank), as of 4 Dec 2026 16:09 JST. Emails count contacts only. Bookings count fresh bookings by Created Date (non-inbound first demos), matching the Salesforce CA Japan Activity dashboard, as of 4 Dec 2026 16:09 JST.",
            "Weekly can exceed monthly because this week is Sun 29 Nov–Sat 5 Dec. Yuji's week is 7 and December is 6: the 30 Nov Fujikyuko booking is in this week and not in December. Today Younkyung booked Saraya.",
            "This week's booking rows include the account and the demo source. Contact title and opportunity stage are not on that report.",
            "This week's contact-email subjects were read and are not typed into buckets yet.",
            "Gong was signed out at 16:09, so no calls were added. The meeting list is still through 3 Dec 16:00 JST.",
            "Gong dates are shown in JST (ISO 8601 timestamps, or converted from PT when needed). Gong rows link to the call. Jake's own call is left out.",
            "Calls weekly history ends 10/4/2026 because the report truncates at 2,000 rows.",
            `Daily trend values come from the activity routine's earlier dashboard reads; the daily prospecting column was empty before 1 Dec.${GAP_TEXT ? ` ${GAP_TEXT}: empty slot, not 0.` : ""}`,
            "Successful calls are not captured yet; the insight compares against 20 a week once they are.",
            "Tomoya Maekawa appears in the reports but is not on the team and is excluded. Gabriel (leaving Dec) is on the SF dashboard (QTD 18 calls, 94 emails, 8 bookings) but is not a row here.",
          ]}
        />
        <LinkCards
          links={[
            { title: "Bookings today", site: "Salesforce report 00OPH00000BEWMg2AP", href: SF("00OPH00000BEWMg2AP") },
            { title: "Bookings this week", site: "Salesforce report 00OPH00000BFcrR2AT", href: SF("00OPH00000BFcrR2AT") },
            { title: "Bookings this month", site: "Salesforce report 00OPH00000BFczV2AT", href: SF("00OPH00000BFczV2AT") },
            { title: "Emails this week", site: "Salesforce report 00OPH00000BsSKN2A3", href: SF("00OPH00000BsSKN2A3") },
            { title: "All emails", site: "Salesforce report 00OPH00000COjRh2AL", href: SF("00OPH00000COjRh2AL") },
            { title: "Calls this week", site: "Salesforce report 00OPH00000BEZAr2AP", href: SF("00OPH00000BEZAr2AP") },
            { title: "Prospects this week", site: "Salesforce report 00OPH00000BMq012AD", href: SF("00OPH00000BMq012AD") },
            { title: "Calls weekly history", site: "Salesforce report 00OPH00000BFw0X2AT", href: SF("00OPH00000BFw0X2AT") },
          ]}
        />
      </Section>
    </Page>
  );
}
