import React, { useState, useEffect, useMemo, useRef, useCallback, useReducer, Fragment, createContext, useContext } from "react";
export { useState, useEffect, useMemo, useRef, useCallback, useReducer, Fragment };
const THEME = {
  font: { label: { fontSize: "12px" }, caption: { fontSize: "12px" }, body: { fontSize: "15px" } },
  text: { primary: "#14181F", secondary: "#4A5363", tertiary: "#7A8394" },
  border: { default: "#DCE0E6", subtle: "#ECEEF2", strong: "#B8C0CC" },
  weight: { regular: 400, medium: 500, semibold: 600 },
  fill: { secondary: "#F3F4F7" },
  bg: { base: "#FFFFFF" },
  dataviz: { categorical: ["#0B2545", "#C2410C", "#0E9CB5"], other: "#9AA3B2" },
};
export function useGrokTheme() { return THEME; }
const Depth = createContext(0);
const isUrl = (s) => typeof s === "string" && /^https?:\/\//.test(s);
const linkify = (s) => isUrl(s) ? <a href={s} target="_blank" rel="noopener" style={{ color: "#0B5CAD" }}>{s}</a> : s;
export function Page({ title, summary, width, children }) {
  const max = width === "full" ? "100%" : width === "wide" ? 1280 : 700;
  return <main className="pg" style={{ maxWidth: max, margin: "0 auto", padding: "32px 20px 64px" }}>
    <h1 style={{ fontSize: 30, margin: "0 0 8px", fontWeight: 600 }}>{title}</h1>
    {summary ? <p style={{ color: THEME.text.secondary, margin: "0 0 24px", fontSize: 16 }}>{summary}</p> : null}
    <div className="stack">{children}</div>
  </main>;
}
export function Section({ heading, id, caption, collapsible, defaultOpen = true, actions, children }) {
  const d = useContext(Depth);
  const [open, setOpen] = useState(defaultOpen);
  const H = d === 0 ? "h2" : "h3";
  return <section id={id} className={d === 0 ? "sec" : "subsec"}>
    <H onClick={collapsible ? () => setOpen(!open) : undefined} style={{ fontSize: d === 0 ? 21 : 17, margin: "0 0 4px", fontWeight: 600, cursor: collapsible ? "pointer" : "default" }}>{collapsible ? (open ? "▾ " : "▸ ") : ""}{heading}</H>
    {caption ? <div style={{ fontSize: 13, color: THEME.text.tertiary, marginBottom: 12 }}>{caption}</div> : null}
    {open ? <Depth.Provider value={d + 1}><div className="stack">{children}</div></Depth.Provider> : null}
  </section>;
}
export function Text({ children }) { return <p style={{ margin: 0, color: THEME.text.primary }}>{children}</p>; }
const TONES = { info: ["#EEF4FB", "#1F4E89"], success: ["#ECF7EF", "#1E6B37"], warning: ["#FDF3E7", "#8A4B0C"], danger: ["#FCECEC", "#9B1C1C"] };
export function Callout({ lead, tone, children }) {
  const [bg, ink] = TONES[tone] || [THEME.fill.secondary, THEME.text.primary];
  return <div style={{ background: bg, color: ink, borderRadius: 12, padding: "14px 16px" }}>{lead ? <div style={{ fontWeight: 600, marginBottom: 4 }}>{lead}</div> : null}<div>{children}</div></div>;
}
export function Table({ columns, rows }) {
  return <div className="tblwrap"><table className="tbl"><thead><tr>{columns.map((c, i) => <th key={i} style={{ textAlign: i === 0 ? "left" : "right" }}>{c}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={{ textAlign: j === 0 ? "left" : "right" }}>{c}</td>)}</tr>)}</tbody></table></div>;
}
export function Grid({ columns = 2, children }) { return <div className="grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0,1fr))` }}>{React.Children.map(children, (c) => <div className="cell">{c}</div>)}</div>; }
export function BulletList({ items }) { return <ul style={{ margin: 0, paddingLeft: 20 }}>{items.map((t, i) => <li key={i} style={{ margin: "4px 0" }}>{typeof t === "string" ? t : t.text}</li>)}</ul>; }
export function LinkCards({ links }) { return <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px,1fr))" }}>{links.map((l, i) => <a key={i} href={l.href} target="_blank" rel="noopener" className="lcard"><div style={{ fontWeight: 600, color: THEME.text.primary }}>{l.title}</div><div style={{ fontSize: 12, color: THEME.text.tertiary }}>{l.site}</div></a>)}</div>; }
export function Segmented({ options, value, onChange }) {
  return <div className="seg">{options.map((o0) => { const o = typeof o0 === "string" ? { value: o0, label: o0 } : o0; return <button key={String(o.value)} className={o.value === value ? "on" : ""} onClick={() => onChange(o.value)}>{o.label}</button>; })}</div>;
}
export function Select({ label, value, onChange, options }) {
  return <label style={{ display: "block" }}>{label ? <div style={{ fontSize: 12, color: THEME.text.tertiary, marginBottom: 6 }}>{label}</div> : null}
    <select value={value} onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value).value)} className="sel">{options.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}</select></label>;
}
export function Button({ label, onClick, variant }) { return <button className={"btn" + (variant === "primary" ? " primary" : "")} onClick={onClick}>{label}</button>; }
export function Properties({ items }) { return <dl className="props">{items.map((it, i) => <Fragment key={i}><dt>{it.label}</dt><dd>{linkify(it.value)}</dd></Fragment>)}</dl>; }
export function Legend({ names }) { return <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 12, color: THEME.text.secondary }}>{names.map((n, i) => <span key={n} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: i < 3 ? THEME.dataviz.categorical[i] : THEME.dataviz.other }} />{n}</span>)}</div>; }
export function TableOfContents({ items }) { return <nav className="toc">{items.map((it) => <a key={it.id} href={"#" + it.id}>{it.label}</a>)}</nav>; }

const TONE_INK = { success: "#1E6B37", warning: "#8A4B0C", danger: "#B42318" };
const TONE_BG = { success: "#E6F4EA", warning: "#FDF0DC", danger: "#FDE8E6", accent: "#E1EFF0", neutral: "#F0F4F4" };
export function Status({ tone = "neutral", children }) { return <span style={{ display: "inline-block", padding: "2px 10px", borderRadius: 999, fontSize: 12, fontWeight: 600, background: TONE_BG[tone], color: TONE_INK[tone] || "#1C7070" }}>{children}</span>; }
export function Metrics({ metrics }) {
  return <div className="grid mets" style={{ gridTemplateColumns: `repeat(${Math.min(4, metrics.length)}, minmax(0,1fr))` }}>{metrics.map((m, i) => <div key={i} className="tile">
    <div style={{ fontSize: 13, color: THEME.text.secondary }}>{m.label}</div>
    <div style={{ fontSize: 30, fontWeight: 600, color: m.tone ? TONE_INK[m.tone] : THEME.text.primary, fontVariantNumeric: "tabular-nums", lineHeight: 1.2, marginTop: 4 }}>{m.value}</div>
    {m.detail ? <div style={{ fontSize: 12, color: THEME.text.tertiary, marginTop: 4 }}>{m.detail}</div> : null}</div>)}</div>;
}
export function Rows({ rows }) {
  return <div>{rows.map((r, i) => <div key={i} style={{ display: "flex", gap: 12, alignItems: "baseline", padding: "10px 0", borderTop: i ? "1px solid #ECEEF2" : "none", flexWrap: "wrap" }}>
    {r.lead ? <span style={{ minWidth: 84, fontWeight: 600, color: THEME.text.primary }}>{r.lead}</span> : null}
    <span style={{ flex: "1 1 200px", minWidth: 0 }}><div style={{ color: THEME.text.primary }}>{r.title}</div>{r.detail ? <div style={{ fontSize: 12, color: THEME.text.tertiary }}>{r.detail}</div> : null}</span>
    {r.status ? <Status tone={r.status.tone || "neutral"}>{r.status.label}</Status> : null}
    {r.meta ? <span style={{ fontSize: 12, color: THEME.text.tertiary, whiteSpace: "nowrap" }}>{r.meta}</span> : null}</div>)}</div>;
}
const PAL = ["#28BBBB", "#1C7070", "#FF6221"];
export function LineChart({ points, ceiling, floor = 0 }) {
  const W = 560, H = 220, L = 36, R = 12, T = 12, B = 28;
  const sx = (i) => L + (points.length < 2 ? 0 : (i / (points.length - 1)) * (W - L - R));
  const sy = (v) => H - B - ((v - floor) / (ceiling - floor || 1)) * (H - T - B);
  const pts = points.map((p, i) => `${sx(i)},${sy(p.value)}`).join(" ");
  return <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: "block" }}>
    {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={W - R} y1={sy(floor + (ceiling - floor) * f)} y2={sy(floor + (ceiling - floor) * f)} stroke="#ECEEF2" /><text x={L - 6} y={sy(floor + (ceiling - floor) * f) + 4} textAnchor="end" fontSize="11" fill="#7A8394">{Math.round(floor + (ceiling - floor) * f)}</text></g>)}
    <polygon points={`${sx(0)},${sy(floor)} ${pts} ${sx(points.length - 1)},${sy(floor)}`} fill={PAL[0]} opacity="0.12" />
    <polyline points={pts} fill="none" stroke={PAL[0]} strokeWidth="2.5" />
    {points.map((p, i) => <g key={i}><circle cx={sx(i)} cy={sy(p.value)} r="3" fill={PAL[0]} />{p.label ? <text x={sx(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#7A8394">{p.label}</text> : null}</g>)}
  </svg>;
}
export function Columns({ points }) {
  const W = 560, H = 220, B = 28, T = 22; const max = Math.max(1, ...points.map((p) => p.value)); const bw = (W - 20) / points.length;
  return <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: "block" }}>
    {points.map((p, i) => { const h = (p.value / max) * (H - B - T); const x = 10 + i * bw + bw * 0.2; return <g key={i}>
      <rect x={x} y={H - B - h} width={bw * 0.6} height={h} rx="4" fill={i === points.length - 1 ? PAL[0] : "#A3DFDF"} />
      <text x={x + bw * 0.3} y={H - B - h - 6} textAnchor="middle" fontSize="12" fill="#14181F">{p.display ?? p.value}</text>
      <text x={x + bw * 0.3} y={H - 8} textAnchor="middle" fontSize="11" fill="#7A8394">{p.label}</text></g>; })}
  </svg>;
}
