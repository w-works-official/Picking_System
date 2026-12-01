// 🧾 세금계산서 요청 리스트 (2026-12-01 사장님) — 거래처 메신저로 업체마다 표 그림을 보냄
//  · 양식: 순번 / 업체명(공식) / 공급가 / 부가세포함 / 메모 / 업체명(셀피아)  (12-01 업체 혼동 없게 사입금액→공급가 · 요청금액→부가세포함)
//  · 업체명(셀피아) = 메신저 슬롯(카톡방)과 짝 맞추는 이름 (그림에는 안 나옴) · 비어 있으면 업체명(공식)으로 짝
//  · 머리줄 이름이 조금 달라도 읽음 (계산서업체명 · 사입금액 · 요청금액 · 발급 요청금액 · 셀피아업체명 …) — 예전 양식도 그대로 읽음
import { normName } from "./orderSheet.mjs?v=20261201-tax1";

export const TAX_HEAD = { no: "순번", taxName: "업체명(공식)", buy: "공급가", ask: "부가세포함", memo: "메모", vendor: "업체명(셀피아)" };
// 머리줄 알아보기 (띄어쓰기 뺀 글자 기준)
const TAX_MATCH = {
  no: (t) => t === "순번" || t === "번호" || /^no\.?$/i.test(t),
  taxName: (t) => /^업체명\(?공식\)?$/.test(t) || /계산서.*업체/.test(t) || t === "공식업체명",
  buy: (t) => /^사입(금액|액)$/.test(t) || /^공급가(액)?$/.test(t),
  ask: (t) => /요청금액$/.test(t) || /^부가세포함(금액|가)?$/.test(t),
  memo: (t) => t === "메모" || t === "비고",
  vendor: (t) => /^업체명\(?셀피아\)?$/.test(t) || /셀피아.*업체/.test(t),
};
export const TAX_TITLES = Object.values(TAX_HEAD);
export const TAX_FILE = "세금계산서_요청_양식.xlsx";

const clean = (s) => String(s ?? "").replace(/\s+/g, "");
export function moneyText(v) {
  const t = String(v ?? "").trim();
  if (!t) return "";
  const n = Number(t.replace(/[,\s₩원]/g, ""));
  return Number.isFinite(n) && /\d/.test(t) ? `${Math.round(n).toLocaleString("ko-KR")}원` : t;
}

// 표(줄 배열) → 세금계산서 줄. 머리줄(계산서업체명 · 요청금액)이 없으면 null = 세금계산서 양식이 아님
export function taxLines(grid = []) {
  const hi = grid.findIndex((r) => { const k = (r || []).map(clean); return k.some(TAX_MATCH.ask) && (k.some(TAX_MATCH.taxName) || k.some(TAX_MATCH.vendor)); });
  if (hi < 0) return null;
  const head = grid[hi].map(clean), col = {};
  for (const [k, is] of Object.entries(TAX_MATCH)) col[k] = head.findIndex(is);
  const at = (r, k) => (col[k] >= 0 ? String(r?.[col[k]] ?? "").trim() : "");
  const out = [];
  for (const r of grid.slice(hi + 1)) {
    const taxName = at(r, "taxName"), vendor = at(r, "vendor");
    if (!taxName && !vendor) continue;                       // 순번만 있는 빈 줄
    out.push({ no: at(r, "no") || String(out.length + 1), taxName: taxName || vendor, buy: moneyText(at(r, "buy")), ask: moneyText(at(r, "ask")), memo: at(r, "memo"), vendor: vendor || taxName });
  }
  return out;
}

// 셀피아업체명(짝 이름)별로 묶기 — 올린 순서 그대로
export function groupTax(lines = []) {
  const map = new Map();
  for (const l of lines) {
    const k = normName(l.vendor);
    if (!map.has(k)) map.set(k, { vendor: l.vendor, lines: [] });
    map.get(k).lines.push(l);
  }
  return [...map.values()];
}
