// 12-18 사은품 표시 셋팅 (사장님) — 배송시스템 › 대시보드 ⚙ 셋팅 › 「사은품 셋팅」
//  · 세트 여러 개를 함께 켤 수 있음(중복 진행). 세트마다: 이름 · 기간 · 금액 구간 5칸 · 판매처 6줄 · 표시 단계(피킹 · 검품)
//  · 칸에 적은 글(메모) = 사은품 이름. 줄바꿈·쉼표로 여러 개
//  · 한 세트에서는 넘은 구간 중 가장 높은 구간 하나만 (글이 있는 칸 기준)
export const GIFT_CHANNELS = ["자사몰", "스마트스토어", "지그재그", "에이블리", "토스", "쿠팡"];
export const GIFT_TIER_COUNT = 5;

// 판매처 이름(피킹 DB orders.seller) → 줄 이름. 예 "핑크로켓(메이크샵)" · "스마트스토어(핑크로켓)" · "플레이오토_에이블리_…"
export function giftChannelOf(seller) {
  const t = String(seller || "").toLowerCase();   // 모르는 판매처·빈 값은 자사몰로 (배지 판매처 표시와 같은 규칙, 예전 「사은품확인!」이 모든 주문에 뜨던 것 유지)
  if (t.includes("지그재그") || t.includes("zigzag")) return "지그재그";
  if (t.includes("에이블리") || t.includes("ably")) return "에이블리";
  if (t.includes("토스") || t.includes("toss")) return "토스";
  if (t.includes("쿠팡") || t.includes("coupang")) return "쿠팡";
  if (t.includes("스마트") || t.includes("smart") || t.includes("naver") || t.includes("네이버")) return "스마트스토어";
  return "자사몰";
}

const row = (cells) => { const out = Array(GIFT_TIER_COUNT).fill(""); cells.forEach((v, i) => { out[i] = v || ""; }); return out; };
const rows = (map = {}) => Object.fromEntries(GIFT_CHANNELS.map((c) => [c, row(map[c] || [])]));
export function emptyGiftSet(n = 1) {
  return { on: false, name: "", unlimited: true, from: "", to: "", tiers: [10000, 20000, 30000, 40000, 50000], cells: rows(), picking: false, inspection: true, n };
}
// 처음 값: 1번 = 기존 셋팅(2만원 기본 사은품 · 5만원 럭키백), 2번 = 크리스마스(자사몰 5만 · 스마트스토어 6만 럭키백)
export function defaultGiftSets() {
  const basic = ["", "기본 사은품", "", "", "럭키백"];
  return [
    { ...emptyGiftSet(1), on: true, name: "기본 사은품", picking: false, inspection: true,
      cells: rows({ 자사몰: basic, 스마트스토어: basic, 지그재그: basic, 에이블리: ["", "에이블리 사은품", "", "", "에이블리 사은품"], 토스: basic, 쿠팡: basic }) },
    { ...emptyGiftSet(2), on: true, name: "크리스마스", unlimited: false, from: "2026-12-18", to: "2026-12-31", tiers: [10000, 20000, 30000, 50000, 60000], picking: false, inspection: true,
      cells: rows({ 자사몰: ["", "", "", "럭키백", ""], 스마트스토어: ["", "", "", "", "럭키백"] }) },
    emptyGiftSet(3),
  ];
}

const money = (v) => { const n = Math.round(Number(String(v ?? "").replace(/[^\d.-]/g, ""))); return Number.isFinite(n) && n > 0 ? n : 0; };
const ymd = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : "");
// 저장된 값 → 모양 맞추기 (빠진 칸 채움 · 이상한 값 버림)
export function normalizeGiftSets(sets) {
  const list = Array.isArray(sets) && sets.length ? sets : defaultGiftSets();
  return list.slice(0, 9).map((s, i) => {
    const base = emptyGiftSet(i + 1);
    const tiers = Array.from({ length: GIFT_TIER_COUNT }, (_, k) => money(s?.tiers?.[k]) || base.tiers[k]);
    const cells = Object.fromEntries(GIFT_CHANNELS.map((c) => [c, Array.from({ length: GIFT_TIER_COUNT }, (_, k) => String(s?.cells?.[c]?.[k] ?? "").slice(0, 60))]));
    const from = ymd(s?.from), to = ymd(s?.to);
    const unlimited = s?.unlimited === undefined ? !from && !to : !!s.unlimited;   // 12-18 무제한 체크 (예전 값은 기간이 비었으면 무제한)
    return { on: !!s?.on, name: String(s?.name ?? "").slice(0, 30), unlimited, from, to, tiers, cells, picking: !!s?.picking, inspection: s?.inspection === undefined ? true : !!s.inspection, n: i + 1 };
  });
}

export const giftNames = (text) => String(text || "").split(/[\n,·]+/).map((x) => x.trim()).filter(Boolean);
export function giftSetActive(set, today) {
  if (!set?.on) return false;
  if (set.unlimited) return true;
  if (set.from && today < set.from) return false;
  if (set.to && today > set.to) return false;
  return true;
}
// 12-18 기간은 주문 시점 기준(사장님): 주문일시 글 → YYYY-MM-DD (여러 개면 가장 이른 날). 못 읽으면 ""
export function orderDayOf(values = []) {
  const days = (Array.isArray(values) ? values : [values]).map((v) => {
    const m = String(v || "").match(/(20\d{2})[-./]?(\d{1,2})[-./]?(\d{1,2})/);
    return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : "";
  }).filter(Boolean).sort();
  return days[0] || "";
}
// 주문 하나에 뜰 사은품: [{ n, set, gift, tier }] — 켠 세트마다 · 이 단계(picking|inspection)에 표시하는 세트만
//  · orderDay = 주문일(기간 비교). 없으면 오늘
export function giftsFor(sets, { seller, total, stage = "inspection", orderDay = "", today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10) } = {}) {
  if (orderDay) today = orderDay;
  const amount = Number(total);
  const channel = giftChannelOf(seller);
  if (!Number.isFinite(amount) || total === null || total === undefined || total === "") return [];
  const out = [];
  for (const set of normalizeGiftSets(sets)) {
    if (!giftSetActive(set, today) || !set[stage]) continue;
    const cells = set.cells[channel] || [];
    let pick = -1;
    set.tiers.forEach((t, k) => { if (amount >= t && giftNames(cells[k]).length) pick = k; });
    if (pick < 0) continue;
    for (const gift of giftNames(cells[pick])) out.push({ n: set.n, set: set.name || `${set.n}번`, gift, tier: set.tiers[pick] });
  }
  return out;
}
