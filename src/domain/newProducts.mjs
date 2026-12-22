// 🆕 신상품 등록 (2026-11-10) — 구글시트 '업데이트 list' › '업데이트 순서' 탭 (순수 함수)
//  · 시트는 정보만: 읽기(newList) · 칸 하나 고치기(newSave) · 새 줄(newAdd) — 화면 모양은 V3 가 따로
//  · 칸 번호는 0부터 (A=0 … AD=29). 머리글 글자는 시트에서 받은 것을 그대로 씀 — 칸이 옮겨지면 여기 번호만 고치면 됨
export const COL = {
  brand: 1, image: 2, folder: 3, check: 4, option: 5, feature: 6, model: 7, name: 8, buyOption: 9,
  orderUnit: 10, minOrder: 11, cost: 12, price: 13, ratio: 14, vendor: 15, etc: 16, field: 17, barcode: 18,
  htmlMs: 19, htmlSs: 20, htmlAb: 21, direct: 22, sellpia: 23, own: 24, memo: 25,
};
// 카드에 늘 보이는 칸 (순서대로) · 여러 줄 칸
export const MAIN_FIELDS = [COL.name, COL.buyOption, COL.option, COL.check, COL.cost, COL.price, COL.ratio, COL.memo];
export const MULTILINE = new Set([COL.check, COL.option, COL.feature, COL.etc, COL.field, COL.htmlMs, COL.htmlSs, COL.htmlAb, 26, 27, 28]);
// 등록 진행 표시 (칸이 차 있으면 끝)
export const STEPS = [
  { c: COL.htmlMs, label: "HTML 메이크샵" },
  { c: COL.htmlSs, label: "HTML 스스" },
  { c: COL.htmlAb, label: "HTML 에이블리" },
  { c: 29, label: "메이크샵 등록" },
];
// 새 상품 입력 칸
export const ADD_FIELDS = [COL.folder, COL.check, COL.option, COL.name, COL.buyOption, COL.cost, COL.price, COL.vendor, COL.memo];

export const colName = (c) => { let s = ""; let n = c + 1; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

// 칸 이름: 시트 2~3줄은 예시 상품이라 머리글로 못 씀 → 알려진 칸은 정해 둔 이름, 그 밖(AE~)만 시트 1줄 머리글
const NAMES = ["", "브랜드", "이미지", "제품폴더", "체크 항목", "옵션", "제품 특징", "모델 착용", "제품명", "매입옵션명",
  "발주단위", "최소발주", "매입가", "소비자가", "배율", "매입처", "기타", "임의필드", "바코드(등록일)",
  "HTML 메이크샵", "HTML 스스", "HTML 에이블리", "직진배송", "셀피아코드", "자사코드", "메모",
  "셀피아 추가정보", "스스 추가상품", "에이블리 직접입력옵션", "메이크샵 등록"];
export function labelOf(labels = [], c) {
  if (NAMES[c]) return NAMES[c];
  const t = String(labels[c] || "").split(/\n/)[0].replace(/\s+/g, " ").trim();
  if (!t) return `${colName(c)}열`;
  return t.length > 18 ? `${t.slice(0, 18)}…` : t;
}

export const isHtml = (v) => /<\s*(p|div|img|table|span|br)\b/i.test(String(v || ""));
export function preview(v, max = 120) {
  const t = String(v ?? "");
  if (isHtml(t)) return `HTML ${t.length.toLocaleString("ko-KR")}자`;
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

export const stepsOf = (cells = []) => STEPS.map((s) => ({ ...s, done: !!String(cells[s.c] || "").trim() }));
// 12-22 사장님: HTML 메이크샵 · 스스 · 에이블리 세 칸이 ✓ 면 등록 끝 (「메이크샵 등록」 칸은 비어 있어도 됨)
export const DONE_STEPS = 3;
export const allDone = (cells = []) => stepsOf(cells).slice(0, DONE_STEPS).every((s) => s.done);

// 12-22 사장님: 「체크 항목」(E열) 반복 입력 → V3 체크박스. 시트 글자 = "전체 써지컬 : ㅇ\n바변경 : x\n원터치 : x" (ㅇ = 예 · x = 아니오 · 빈칸 = 안 정함)
export const CHECK_ITEMS = ["전체 써지컬", "바변경", "원터치"];
export function parseChecks(text) {
  const out = {};
  const s = String(text ?? "");
  let any = false;
  for (const k of CHECK_ITEMS) {
    const m = new RegExp(`${k}\\s*:\\s*([^\\n]*)`).exec(s);
    const v = m ? m[1].trim().toLowerCase() : "";
    out[k] = /^(ㅇ|o|0|○|y|예|v|✓|☑)$/.test(v) ? true : /^(x|ㄴ|n|아니오|no|-)$/.test(v) ? false : null;
    if (m) any = true;
  }
  return { checks: out, form: any || !s.trim() };   // form: 체크 양식(또는 빈칸)이면 체크박스로 보여 줌
}
export function checksText(checks = {}) {
  return CHECK_ITEMS.map((k) => `${k} : ${checks[k] === true ? "ㅇ" : checks[k] === false ? "x" : ""}`).join("\n");
}

// 찾기: 띄어쓰기로 나눈 낱말이 모두 어딘가 칸에 있으면 (HTML 칸은 빼고)
export function filterRows(rows = [], { q = "", todo = false } = {}) {
  const words = String(q || "").toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (todo && allDone(row.cells)) return false;
    if (!words.length) return true;
    const hay = row.cells.filter((v) => !isHtml(v)).join(" ").toLowerCase() + ` ${row.r}`;
    return words.every((w) => hay.includes(w));
  });
}

// 🤖 Claude 에게 보낼 글 (그 줄의 정보)
export function claudePrompt(row, labels = []) {
  const pick = [COL.folder, COL.check, COL.option, COL.feature, COL.model, COL.name, COL.buyOption, COL.vendor, COL.memo];
  const lines = pick.map((c) => [labelOf(labels, c), String(row.cells[c] || "").trim()]).filter(([, v]) => v).map(([k, v]) => `- ${k}: ${v.replace(/\n+/g, " / ")}`);
  return `[신상품 등록 · 업데이트 순서 ${row.r}줄]\n${lines.join("\n")}\n\n이 상품의 판매용 상품명 후보를 만들어 주세요.`;
}
export const CLAUDE_URL_DEFAULT = "https://claude.ai/new";
export function claudeLink(base, prompt) {
  const url = String(base || CLAUDE_URL_DEFAULT).trim();
  if (/^https:\/\/claude\.ai\/new\/?$/.test(url)) return `${url}?q=${encodeURIComponent(prompt).slice(0, 6000)}`;
  return /^https:\/\//.test(url) ? url : CLAUDE_URL_DEFAULT;
}

// 카드 사진: 시트 C열 셀 안 사진(구글 임시 주소) → 없으면 허브 상품 사진(셀피아코드 X열: 공용 → 1번 옵션)
export function photoCandidates(row) {
  const out = [];
  if (/^https:\/\//.test(String(row?.img || ""))) out.push({ src: row.img, from: "시트" });
  const code = String(row?.cells?.[COL.sellpia] || "").trim();
  if (/^[0-9A-Za-z][0-9A-Za-z_-]{0,40}$/.test(code)) {
    for (const stem of [`${code}.__priority`, code, `${code}-1.__priority`, `${code}-1`, `${code}-1.__group`, `${code}-1.__range`]) out.push({ hub: `${stem}.jpg`, from: "허브" });
  }
  return out;
}

// 12-22 사장님: 카드마다 [🏷 셀피아 등록 요청] → 「셀피아_상품」 세션이 구글 드라이브 수정 · 셀피아 셋팅 · 메이크샵 배포
//  보낼 글: 첫 줄 '#상품명' + 그 줄의 정보 (HTML 칸은 빼고, 빈 칸 빼고)
export const SELLPIA_REQ_CODE = "SELLPIA_PRODUCT_REQ";
export function sellpiaRequestText(row = {}, labels = []) {
  const c = row.cells || [];
  const pick = [COL.folder, COL.name, COL.vendor, COL.buyOption, COL.option, COL.check, COL.cost, COL.price, COL.orderUnit, COL.minOrder, COL.sellpia, COL.own, COL.feature, COL.etc, COL.memo];
  const lines = pick
    .map((i) => [labelOf(labels, i), String(c[i] ?? "").trim()])
    .filter(([, v]) => v && !isHtml(v))
    .map(([k, v]) => `- ${k}: ${v.replace(/\n+/g, " / ")}`);
  const title = String(c[COL.name] || c[COL.folder] || `${row.r}줄`).trim().replace(/\n+/g, " ");
  return `#${title}\n- 구글시트: 업데이트 list › 업데이트 순서 ${row.r}줄\n${lines.join("\n")}`.slice(0, 4000);   // 사무실 PC 명령줄 길이 한도 안
}
export function b64utf8(text) { const bytes = new TextEncoder().encode(String(text)); let s = ""; bytes.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s); }

// ───────── 12-22 사장님: 카드 = 옵션표(옵션마다 매입가·배율·소비자가) + 체크항목(소재·카테고리·디자인 전부 체크박스, 아래쪽)
//  시트 칸은 그대로: F 옵션 · M 매입가 · O 배율 · N 소비자가 — 여러 옵션이면 줄바꿈으로 한 줄씩 짝 (값이 모두 같으면 한 칸에 하나만)
const num = (v) => { const n = Number(String(v ?? "").replace(/[^0-9.]/g, "")); return Number.isFinite(n) ? n : 0; };
export function priceCalc(cost, ratio) { const c = num(cost), r = num(ratio); return c > 0 && r > 0 ? String(Math.round((c * r) / 100) * 100) : ""; }
const lines = (v) => String(v ?? "").split(/\r?\n/).map((s) => s.trim());
export function optsOf(cells = []) {
  const names = lines(cells[COL.option]).filter(Boolean);
  const pick = (c) => { const a = lines(cells[c]).filter(Boolean); return (i) => (a[i] != null ? { v: a[i], ai: false } : a.length === 1 ? { v: a[0], ai: i > 0 } : { v: "", ai: false }); };
  const cost = pick(COL.cost), ratio = pick(COL.ratio), price = pick(COL.price);
  const n = Math.max(names.length, 1);
  return Array.from({ length: n }, (_, i) => {
    const c = cost(i), r = ratio(i), p = price(i);
    const calc = !p.v && priceCalc(c.v, r.v);
    return { name: names[i] || "", cost: c.v, ratio: r.v, price: p.v || calc || "", ai: { cost: c.ai, ratio: r.ai, price: p.ai || !!calc } };
  });
}
const joinCol = (vals) => { const t = vals.map((v) => String(v ?? "").trim()); return t.every((v) => v === t[0]) ? t[0] : t.join("\n"); };
export function optsCells(opts = []) {
  const o = opts.filter((x) => String(x.name || x.cost || x.price || "").trim());
  return { [COL.option]: o.map((x) => String(x.name || "").trim()).join("\n"), [COL.cost]: joinCol(o.map((x) => x.cost)), [COL.ratio]: joinCol(o.map((x) => x.ratio)), [COL.price]: joinCol(o.map((x) => x.price)) };
}

export const INFO_GROUPS = [
  { k: "소재", items: ["써지컬", "14K", "925 실버", "신주", "아크릴", "가죽", "기타"] },
  { k: "카테고리", items: ["피어싱", "귀걸이", "반지", "팔찌", "목걸이", "헤어", "기타"] },
  { k: "디자인", items: ["전체 써지컬", "바변경 가능", "원터치", "진주", "큐빅"], yn: true },
];
const SHEET_KEY = { "바변경 가능": "바변경" };   // 예전 시트 글자 "바변경 : x" 와 맞춤
const GUESS = {
  소재: [[/써지컬|surgical|316l/i, "써지컬"], [/14\s*k/i, "14K"], [/925|실버/i, "925 실버"], [/신주/, "신주"], [/아크릴/, "아크릴"], [/가죽/, "가죽"]],
  카테고리: [[/피어싱/, "피어싱"], [/귀걸이|이어링/, "귀걸이"], [/반지/, "반지"], [/팔찌|발찌/, "팔찌"], [/목걸이|네크리스/, "목걸이"], [/헤어|집게|핀$/, "헤어"]],
  디자인: [[/전체\s*써지컬/, "전체 써지컬"], [/원터치/, "원터치"], [/진주/, "진주"], [/큐빅|지르코니아|프롱/, "큐빅"]],
};
// E열 글 → { 소재:[…], 카테고리:[…], 디자인:{항목:true/false/null}, extra:[알아보지 못한 줄 — 저장할 때 그대로 붙임], ai:{그룹:Set(추천)} }
export function parseInfo(text, hint = "") {
  const info = { 소재: [], 카테고리: [], 디자인: {}, extra: [], ai: { 소재: new Set(), 카테고리: new Set(), 디자인: new Set() } };
  const design = INFO_GROUPS[2].items;
  for (const k of design) info.디자인[k] = null;
  for (const raw of lines(text)) {
    if (!raw) continue;
    const m = /^([^:：]+)[:：]\s*(.*)$/.exec(raw);
    const key = m ? m[1].trim() : "";
    if (key === "소재" || key === "카테고리") { info[key] = m[2].split(/[,/·]/).map((s) => s.trim()).filter(Boolean); continue; }
    const d = design.find((x) => x === key || SHEET_KEY[x] === key);
    if (d) { const v = m[2].trim().toLowerCase(); info.디자인[d] = /^(ㅇ|o|0|○|y|예|v|✓|☑)$/.test(v) ? true : /^(x|ㄴ|n|아니오|no|-)$/.test(v) ? false : null; continue; }
    info.extra.push(raw);
  }
  // 추천(노랑): 정해지지 않은 것만 — 예전 글·상품명에서 찾음. 사람이 누르면 확정
  const hay = `${info.extra.join(" ")} ${hint}`;
  for (const [g, rules] of Object.entries(GUESS)) {
    for (const [re, item] of rules) {
      if (!re.test(hay)) continue;
      if (g === "디자인") { if (info.디자인[item] == null) { info.디자인[item] = true; info.ai.디자인.add(item); } }
      else if (!info[g].length || info.ai[g].size) { if (!info[g].includes(item)) { info[g].push(item); info.ai[g].add(item); } }
    }
  }
  return info;
}
export function infoText(info) {
  const out = [`소재 : ${(info.소재 || []).join(", ")}`, `카테고리 : ${(info.카테고리 || []).join(", ")}`];
  for (const k of INFO_GROUPS[2].items) { const v = info.디자인?.[k]; out.push(`${SHEET_KEY[k] || k} : ${v === true ? "ㅇ" : "x"}`); }
  return [...out, ...(info.extra || [])].join("\n");
}

// 12-22 모델 착용부위 (H열) — 여러 개 고름 · 시트 글 = "귓볼, 이너컨츠" (모르는 글은 뒤에 그대로)
export const WEAR_ITEMS = ["귓볼", "이너컨츠", "아웃컨츠", "트라거스", "귓바퀴", "기타"];
export function parseWear(text, hint = "") {
  const parts = String(text ?? "").split(/[,/\n·]/).map((x) => x.trim()).filter(Boolean);
  const items = parts.filter((x) => WEAR_ITEMS.includes(x));
  const extra = parts.filter((x) => !WEAR_ITEMS.includes(x));
  const ai = new Set();
  if (!items.length) for (const k of WEAR_ITEMS.slice(0, 5)) if (String(hint).includes(k) || extra.some((x) => x.includes(k))) { items.push(k); ai.add(k); }
  return { items, extra: extra.filter((x) => !items.some((k) => x === k)), ai };
}
export const wearText = (w) => [...WEAR_ITEMS.filter((k) => w.items.includes(k)), ...(w.extra || [])].join(", ");
