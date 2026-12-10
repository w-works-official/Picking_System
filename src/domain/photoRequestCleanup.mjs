// 🧹 사진요청 정리 (2026-12-09) — 사진요청 시트의 원본 줄을 보고
//  ① 같은 상품이 여러 줄로 쌓인 것(중복)과 ② 시트가 날짜로 바꿔 버린 코드("Sat Feb 01 1355 …")를 찾아
//     한 줄(글자 코드)로 정리하는 계획을 세우고,
//  ③ 사진이 생긴 요청을 판정합니다. 일반 요청 = 대표 사진(상품 현황·피킹과 같은 규칙),
//     변경 요청 = 요청한 뒤에 올라온 대표 또는 보조사진.
// 화면 없음 · 네트워크 없음 (순수 함수). 화면은 src/app/photoRequestCleanupPanel.mjs
import { buildPhotoRequestRecord, normalizePhotoRequestCode, sheetDateCodeCandidates } from "./photoRequests.mjs?v=20261109-photoreq1";
import { photoFor } from "./productBoard.mjs?v=20261127-vs2";

// 시트 닫기 한 번에 보낼 수 있는 코드 수 (docs/photo-request-sheet.gs MAX_CODES_PER_CALL 와 같음)
export const CLOSE_CHUNK = 200;

const plainCode = (value) => normalizePhotoRequestCode(String(value ?? "").replace(/^'+/, ""));
const isChangeSource = (source) => /^변경/.test(String(source || ""));
const timeOf = (iso) => { const t = Date.parse(iso || ""); return Number.isFinite(t) ? t : 0; };
export const productOf = (sku) => /^(.+)-\d+$/.exec(String(sku || ""))?.[1] ?? String(sku || "");

// 시트 칸 값 → 실제 셀피아코드. 날짜로 바뀐 칸은 후보 중 셀피아에 있는 코드를 고름.
// { code, dateForm, sure } — sure=false 면 후보가 셀피아에 없어 확신 못 함(자동 정리에서 뺌)
export function resolveRequestCode(sheetCode, knownSkus = new Set()) {
  const raw = plainCode(sheetCode);
  const cands = sheetDateCodeCandidates(raw);
  if (!cands.length) return { code: raw, dateForm: false, sure: true };
  const hit = cands.find((c) => knownSkus.has(c));
  return { code: hit || cands[0], dateForm: true, sure: Boolean(hit) };
}

// 날짜로 바뀐 칸에서 나올 수 있는 코드 후보 전부 (셀피아 조회용)
export function dateCandidatesOf(rows = []) {
  const out = new Set();
  for (const r of rows) for (const c of sheetDateCodeCandidates(plainCode(r?.code))) out.add(c);
  return [...out];
}

// 원본 줄(시트 목록 응답 requests 그대로, 중복 포함) → 셀피아코드별 묶음
// 묶음: { code, sheetCodes[], rows, dateForm, sure, change, record }
//  - record = 다시 넣을 한 줄 (변경 요청이 섞여 있으면 마지막 변경 요청 기준, 아니면 가장 이른 요청 기준)
export function groupPhotoRequestRows(rows = [], knownSkus = new Set()) {
  const groups = new Map();
  for (const row of rows || []) {
    const sheetCode = normalizePhotoRequestCode(row?.code);
    if (!sheetCode) continue;
    const r = resolveRequestCode(sheetCode, knownSkus);
    if (!r.code) continue;
    const g = groups.get(r.code) || { code: r.code, sheetCodes: [], rows: 0, dateForm: false, sure: true, change: false, items: [] };
    g.rows += 1;
    if (!g.sheetCodes.includes(sheetCode)) g.sheetCodes.push(sheetCode);
    g.dateForm = g.dateForm || r.dateForm;
    g.sure = g.sure && r.sure;
    g.change = g.change || isChangeSource(row?.source);
    g.items.push(row);
    groups.set(r.code, g);
  }
  const out = [];
  for (const g of groups.values()) {
    const items = [...g.items].sort((a, b) => timeOf(a?.requestedAt) - timeOf(b?.requestedAt));
    const base = g.change ? [...items].reverse().find((x) => isChangeSource(x?.source)) : items[0];
    const pick = (key) => String(base?.[key] || items.find((x) => String(x?.[key] || "").trim())?.[key] || "");
    g.record = buildPhotoRequestRecord({ code: g.code, title: pick("title"), productName: pick("productName"), source: pick("source"), requestedAt: String(base?.requestedAt || "") });
    delete g.items;
    out.push(g);
  }
  return out.sort((a, b) => String(a.code).localeCompare(String(b.code), "en", { numeric: true }));
}

// 정리 계획: 줄이 2개 이상이거나 날짜 코드인 묶음만. 확신 못 하는 날짜 코드는 unsure 로 따로.
//  steps: [{ code, close: [시트 코드…], add: record, addFirst }]
//   - addFirst=true: 닫을 줄이 모두 날짜 코드라 글자 코드 줄과 겹치지 않음 → 먼저 넣고 닫음(중간에 실패해도 요청이 사라지지 않음)
//   - addFirst=false: 같은 글자 코드 줄이 여러 개 → 닫기가 새 줄까지 닫지 않게 먼저 닫고 넣음
export function photoRequestCleanupPlan(groups = []) {
  const steps = [], unsure = [];
  let extraRows = 0, dateRows = 0;
  for (const g of groups) {
    if (g.rows < 2 && !g.dateForm) continue;
    if (!g.sure) { unsure.push({ code: g.code, sheetCodes: g.sheetCodes, rows: g.rows }); continue; }
    extraRows += g.rows - 1;
    if (g.dateForm) dateRows += 1;
    const addFirst = !g.sheetCodes.includes(g.code);
    steps.push({ code: g.code, close: [...g.sheetCodes], add: g.record, addFirst, rows: g.rows, dateForm: g.dateForm });
  }
  return { steps, unsure, extraRows, dateRows };
}

// 보관소 파일 목록 [{ name, updated_at | created_at }] → { names[], stamps: Map(name → ms) }
export function storageStamps(list = []) {
  const names = [], stamps = new Map();
  for (const f of list || []) {
    const name = String(f?.name || "");
    if (!name || name.startsWith("__")) continue;   // 검토용 __pilot_ 등은 뺌
    names.push(name);
    stamps.set(name, timeOf(f.updated_at || f.created_at));
  }
  return { names, stamps };
}

// 요청 하나에 사진이 생겼는지 → { done, file, via: "대표" | "보조" | "", subOnly }
//  index = productBoard.photoIndex(names), stamps = storageStamps(list).stamps
//  · 일반 요청: 대표 사진(옵션 사진 또는 상품 공용 사진)이 있으면 완료. 보조사진만 있으면 subOnly(완료 아님 — 피킹 화면엔 대표만 보임)
//  · 변경 요청: 요청 시각 뒤에 올라온 대표 또는 보조사진이 있으면 완료
export function photoRequestFulfilled(record, index, stamps = new Map()) {
  const code = plainCode(record?.code);
  if (!code || !index) return { done: false, file: "", via: "", subOnly: false };
  const master = photoFor(code, productOf(code), index).file || "";
  const subs = index.subs?.get(code) || [];
  if (!isChangeSource(record?.source)) {
    if (master) return { done: true, file: master, via: "대표", subOnly: false };
    return { done: false, file: "", via: "", subOnly: subs.length > 0 };
  }
  const since = timeOf(record?.requestedAt);
  const newer = [master, ...subs].filter(Boolean).find((f) => (stamps.get(f) || 0) > since);
  return newer ? { done: true, file: newer, via: newer === master ? "대표" : "보조", subOnly: false } : { done: false, file: "", via: "", subOnly: false };
}

// 닫기 코드를 시트 한 번 요청 크기로 나눔
export function chunkCodes(codes = [], size = CLOSE_CHUNK) {
  const list = [...new Set((codes || []).filter(Boolean))];
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

// 화면에 보일 한 줄 요약
export function cleanupSummary({ plan, fulfilled = [], subOnly = [] } = {}) {
  const parts = [];
  if (plan?.extraRows) parts.push(`중복 ${plan.extraRows}줄`);
  if (plan?.dateRows) parts.push(`날짜로 바뀐 코드 ${plan.dateRows}건`);
  if (fulfilled.length) parts.push(`사진 생긴 요청 ${fulfilled.length}건`);
  if (plan?.unsure?.length) parts.push(`확인 필요 ${plan.unsure.length}건`);
  if (subOnly.length) parts.push(`보조사진만 있음 ${subOnly.length}건`);
  return parts.join(" · ");
}
