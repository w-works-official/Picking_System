// 📷 신상 사진 등록 (2026-12-21 사장님) — 주문/상품 › 상품등록 › 신상품 등록 맨 위 (순수 함수)
//  · 촬영 → 3장 고르기 → AI 가 옵션·업체 → 사람 확인·수정 → 셀피아 대표코드의 옵션 코드와 갯수 맞춰 짝짓기 → 종합 확인 → 임시 저장
//  · 임시코드 = 입고날짜(MMDD) - 그날 순번(2자리) - [대표코드]   예) 1221-01-[54321]   (번호는 CS 시트가 매김)
import { COL, checksText } from "./newProducts.mjs?v=20261222-chk1";

export const SHOT_PICK = 3;

export function tempCode(day, seq, rep) {
  const d = String(day || "").replace(/[^0-9]/g, "");
  const mmdd = d.length >= 8 ? d.slice(4, 8) : d.slice(-4);
  return `${mmdd}-${String(Math.max(1, Number(seq) || 1)).padStart(2, "0")}-[${String(rep || "").trim()}]`;
}

// 대표코드 정리: "54321", "[54321]", "54321-3" → "54321"
export function repOf(text) {
  const t = String(text || "").trim().replace(/^\[|\]$/g, "");
  const m = t.match(/^([0-9A-Za-z_]+?)(?:-\d+)?$/);
  return m ? m[1] : t.replace(/[^0-9A-Za-z_]/g, "");
}

// 셀피아 옵션 코드 순서: 54321-2 < 54321-10 (끝 번호 숫자로)
export const codeNo = (sku) => { const m = String(sku || "").match(/-(\d+)$/); return m ? Number(m[1]) : 0; };
export function repOptions(rows = [], rep) {
  const pre = `${rep}-`;
  return rows.filter((r) => String(r.sku || "").startsWith(pre) && /^\d+$/.test(String(r.sku).slice(pre.length)))
    .map((r) => ({ code: String(r.sku), option: String(r.option || ""), product: String(r.product || ""), own: String(r.own_sku || r.own || "") }))
    .sort((a, b) => codeNo(a.code) - codeNo(b.code));
}

// 사진에서 읽은 옵션(사람이 고친 것) ↔ 셀피아 옵션 코드, 순서대로 한 줄씩
//  · 남는 쪽은 빈칸으로 보여 줌 (갯수가 안 맞으면 경고)
export function pairOptions(names = [], codes = []) {
  const n = Math.max(names.length, codes.length);
  const rows = [];
  for (let i = 0; i < n; i++) rows.push({ name: names[i] ?? "", code: codes[i]?.code ?? "", sellpiaOption: codes[i]?.option ?? "" });
  return { rows, same: names.length === codes.length, names: names.length, codes: codes.length };
}

// 옵션 이름 목록 정리 (빈칸 빼고 · 앞뒤 공백 · 같은 이름 겹치면 뒤에 (2))
export function cleanNames(list = []) {
  const seen = new Map();
  return list.map((x) => String(x?.name ?? x ?? "").replace(/\s+/g, " ").trim()).filter(Boolean).map((t) => {
    const k = seen.get(t) || 0; seen.set(t, k + 1);
    return k ? `${t} (${k + 1})` : t;
  });
}

// 확인 단계가 모두 끝났는지 (사람 확인 꼭)
export function readyToSave(d) {
  const missing = [];
  if (!d?.photos?.length) missing.push("사진");
  if (!d?.okOptions) missing.push("옵션 확인");
  if (!d?.vendor || !d?.okVendor) missing.push("업체 확인");
  if (!d?.rep) missing.push("셀피아 대표코드");
  if (!d?.okMatch) missing.push("코드 짝짓기 확인");
  return missing;
}

// [구글 시트에 정리] — '업데이트 list' 의 해당 칸만 (newAdd cells: 칸 번호 0부터)
export function sheetCells(rec = {}) {
  const ex = rec.extra || {};
  const opts = (rec.options || []).map((o) => o.name).filter(Boolean);
  const cells = {
    [COL.option]: opts.join("\n"),
    [COL.name]: rec.name || "",
    [COL.vendor]: rec.vendor || "",
    [COL.sellpia]: rec.rep || "",
    [COL.memo]: [`V3 임시코드 ${rec.code}`, ex.memo].filter(Boolean).join(" · "),
  };
  if (ex.buyOption) cells[COL.buyOption] = ex.buyOption;
  if (ex.cost) cells[COL.cost] = ex.cost;
  if (ex.price) cells[COL.price] = ex.price;
  if (ex.folder) cells[COL.folder] = ex.folder;
  if (ex.checks && typeof ex.checks === "object") cells[COL.check] = checksText(ex.checks);   // 12-22 체크 항목 (V3 체크박스)
  Object.keys(cells).forEach((k) => { if (!String(cells[k]).trim()) delete cells[k]; });
  return cells;
}

// [셀피아 등록 요청] — 셀피아_상품 세션에 보낼 줄 (옵션코드,옵션명 · 머리줄 없음 · 쉼표 없음)
export function sellpiaCsv(rec = {}) {
  return (rec.options || []).filter((o) => o.code && o.name).map((o) => `${o.code},${String(o.name).replace(/[,\r\n]/g, " ")}`).join("\r\n");
}
export function sellpiaHead(rec = {}) {
  const ex = rec.extra || {};
  return [`임시코드 ${rec.code}`, `대표코드 ${rec.rep}`, rec.name && `상품명 ${rec.name}`, rec.vendor && `업체 ${rec.vendor}`,
    ex.cost && `매입가 ${ex.cost}`, ex.price && `소비자가 ${ex.price}`, ex.memo && `메모 ${ex.memo}`].filter(Boolean).join(" | ").replace(/,/g, " ");
}

// 찾기: 임시코드 · 대표코드 · 상품명 · 업체 · 옵션 (띄어쓰기로 여러 낱말)
export function filterTemps(rows = [], q = "") {
  const words = String(q || "").toLowerCase().split(/\s+/).filter(Boolean);
  const list = rows.slice().sort((a, b) => String(b.day).localeCompare(String(a.day)) || b.seq - a.seq);
  if (!words.length) return list;
  return list.filter((r) => {
    const hay = [r.code, r.rep, r.name, r.vendor, ...(r.options || []).map((o) => `${o.name} ${o.code}`)].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export const drivePic = (id, w = 400) => `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w${w}`;

// ---------- 12-22 사장님: 상품 정보 입력 양식 (임시코드 카드) ----------
//  노랑 칸 = 사진을 AI 가 판독해 최대한 채움 → 사람이 수정 · 나머지는 사람이 입력
export const INFO_MAT = ["써지컬", "14K", "925 실버", "신주", "아크릴", "가죽", "기타"];
export const INFO_CAT = ["피어싱", "귀걸이", "반지", "팔찌", "목걸이", "헤어", "기타"];
export const INFO_DESIGN = ["전체 써지컬", "바변경 가능", "원터치", "진주", "큐빅"];
export const INFO_WEAR = ["귓볼", "이너컨츠", "아웃컨츠", "트라거스", "귓바퀴", "기타"];   // 12-22 모델 착용부위 (여러 개 고름)
export const INFO_MIN_ROWS = 5;
const n0 = (v) => { const x = Number(String(v ?? "").replace(/[^0-9.]/g, "")); return Number.isFinite(x) ? x : 0; };
// 판매가 = 매입가 × 배율 (100원 단위 반올림) — 사람이 판매가를 직접 고치면 그 값 그대로
export function priceOf(cost, ratio) { const c = n0(cost), r = n0(ratio); return c > 0 && r > 0 ? String(Math.round((c * r) / 100) * 100) : ""; }
export const emptyOpt = () => ({ name: "", main: false, cost: "", ratio: "", price: "", priceManual: false, code: "" });
// 임시코드 줄(rec) → 양식 데이터. 예전 저장분(extra.info 없음)은 옵션·매입가에서 만듦
export function infoOf(rec = {}) {
  const ex = rec.extra || {};
  const inf = ex.info && typeof ex.info === "object" ? ex.info : {};
  const opts = Array.isArray(inf.opts) && inf.opts.length
    ? inf.opts.map((o) => ({ ...emptyOpt(), ...o }))
    : (rec.options || []).map((o, i) => ({ ...emptyOpt(), name: o.name || "", code: o.code || "", main: i === 0, cost: ex.cost || "", price: ex.price || "" }));
  while (opts.length < INFO_MIN_ROWS) opts.push(emptyOpt());
  if (!opts.some((o) => o.main) && opts[0]) opts[0].main = true;
  return { opts, mat: [...(inf.mat || [])], cat: [...(inf.cat || [])], design: [...(inf.design || [])], wear: Array.isArray(inf.wear) ? [...inf.wear] : String(inf.wear || "").split(/[,/\n·]/).map((x) => x.trim()).filter(Boolean), size: inf.size || "", ai: { ...(inf.ai || {}) } };
}
// 저장용: 빈 줄 빼고 · 옵션(이름·셀피아코드)도 같이
export function infoSave(info = {}) {
  const opts = (info.opts || []).filter((o) => String(o.name || "").trim() || String(o.cost || "").trim());
  return { info: { ...info, opts }, options: opts.filter((o) => String(o.name || "").trim()).map((o) => ({ name: String(o.name).trim(), code: String(o.code || "").trim() })) };
}
