// 👤 피킹·검품 사용자 · 작업 기록 (2026-12-11 사장님 요청) — 화면 없음 · 네트워크 없음
export const STAFF_TEAMS = [
  { key: "picking", label: "피킹팀" },
  { key: "inspection", label: "검품팀" },
];
export const teamLabel = (key) => STAFF_TEAMS.find((t) => t.key === key)?.label || key || "";

// 피킹 앱 탭 → 팀 (피킹 · 미송피킹 = 피킹팀, 검품 = 검품팀)
export function teamOfTab(tab) {
  if (tab === "picking" || tab === "shortage") return "picking";
  if (tab === "inspection") return "inspection";
  return "";
}

// 한국 날짜 (YYYY-MM-DD)
export function seoulDay(ms = Date.now()) {
  return new Date(ms + 9 * 3600000).toISOString().slice(0, 10);
}

// 이 기기에서 오늘 고른 이름 { picking: { day, name }, inspection: {...} } → 오늘 것만
export function pickedToday(saved = {}, team, day = seoulDay()) {
  const v = (saved || {})[team];
  return v && v.day === day && v.name ? v.name : "";
}

export function staffOfTeam(list = [], team) {
  return (list || []).filter((s) => s.team === team).map((s) => ({ id: s.id, name: s.name })).sort((a, b) => a.name.localeCompare(b.name, "ko"));
}

// 등록 이름 다듬기 (앞뒤 공백 · 20자)
export function cleanStaffName(name) {
  return String(name ?? "").replace(/\s+/g, " ").trim().slice(0, 20);
}

const ms = (t) => (t ? new Date(t).getTime() : NaN);

// 상품 목록 한 줄 (코드 상품명 / 옵션 ×수량)
export function itemsText(items = []) {
  return (items || []).map((it) => `${it.code || ""} ${it.name || ""}${it.option ? ` / ${it.option}` : ""} ×${it.qty ?? ""}`.trim()).join("\n");
}

// 기록 걸러 보기: 팀 · 이름 · 검색어(송장 · 코드 · 상품명)
export function filterLogs(rows = [], { team = "", name = "", q = "" } = {}) {
  const key = String(q || "").trim().toLowerCase();
  return (rows || []).filter((r) => {
    if (team && r.team !== team) return false;
    if (name && r.staff_name !== name) return false;
    if (!key) return true;
    if (String(r.invoice_no || "").includes(key)) return true;
    return (r.items || []).some((it) => `${it.code || ""} ${it.name || ""} ${it.option || ""}`.toLowerCase().includes(key));
  });
}

// 사람별 · 날짜별 요약: 처음 · 마지막 시각, 작업 시간(분), 송장 수, 상품 수량, 상품 종류 수
export function summarizeLogs(rows = []) {
  const by = new Map();
  for (const r of rows || []) {
    const k = `${r.day}|${r.team}|${r.staff_name}`;
    let s = by.get(k);
    if (!s) { s = { day: r.day, team: r.team, name: r.staff_name, first: Infinity, last: -Infinity, invoices: 0, qty: 0, codes: new Set() }; by.set(k, s); }
    const a = ms(r.first_at), b = ms(r.last_at);
    if (a < s.first) s.first = a;
    if (Math.max(a, b || a) > s.last) s.last = Math.max(a, b || a);
    s.invoices += 1;
    for (const it of r.items || []) { s.qty += Number(it.qty) || 0; if (it.code) s.codes.add(it.code); }
  }
  return [...by.values()].map((s) => ({
    day: s.day, team: s.team, name: s.name, invoices: s.invoices, qty: s.qty, kinds: s.codes.size,
    first: Number.isFinite(s.first) ? new Date(s.first).toISOString() : "",
    last: Number.isFinite(s.last) ? new Date(s.last).toISOString() : "",
    minutes: Number.isFinite(s.first) && Number.isFinite(s.last) ? Math.round((s.last - s.first) / 60000) : 0,
  })).sort((x, y) => (x.day === y.day ? x.first.localeCompare(y.first) : y.day.localeCompare(x.day)));
}

// 시:분 (한국 시각)
export function clock(t) {
  const v = ms(t);
  if (!Number.isFinite(v)) return "";
  return new Date(v + 9 * 3600000).toISOString().slice(11, 16);
}
export function minutesText(m) {
  const n = Math.max(0, Math.round(Number(m) || 0));
  return n >= 60 ? `${Math.floor(n / 60)}시간 ${n % 60}분` : `${n}분`;
}

// 12-16 검품창 「오늘 피킹·검품 기록」: 처음 한 순서대로 「피킹: 채린 > 검품: 채린 > 검품: 성수」
export function trailParts(rows = []) {
  return (rows || [])
    .filter((r) => r && (r.team === "picking" || r.team === "inspection") && String(r.staff || "").trim())
    .map((r) => ({ label: r.team === "picking" ? "피킹" : "검품", staff: String(r.staff).trim(), hits: Number(r.hits) || 1, at: r.first_at || "" }));
}
export function trailText(rows = []) {
  return trailParts(rows).map((p) => `${p.label}: ${p.staff}`).join(" > ");
}

// 12-16 검품팀은 거의 같은 컴퓨터 → 검품자 이름은 날짜가 바뀌어도 이 기기에 계속 기억 (피킹은 오늘만)
export const KEEP_NAME_TEAMS = ["inspection"];
export function pickedName(saved = {}, team, day = seoulDay()) {
  if (KEEP_NAME_TEAMS.includes(team)) { const v = (saved || {})[team]; return v && v.name ? v.name : ""; }
  return pickedToday(saved, team, day);
}
