// 12-18 크리스마스 시즌 사은품 (사장님): 자사몰(메이크샵) 5만원 · 스마트스토어 6만원 이상 → 검품창 기존 사은품 표시 옆 빨간 표시
//  · 판매처 이름(피킹 DB orders.seller): "핑크로켓(메이크샵)" · "스마트스토어(핑크로켓)" — 토스쇼핑 등 다른 곳은 대상 아님
//  · XMAS_GIFT_UNTIL 이 지나면 저절로 안 보임
export const XMAS_GIFT_UNTIL = "2026-12-31";
export const XMAS_GIFT_MIN = { makeshop: 50000, smartstore: 60000 };

export function xmasGiftTarget(seller, totalAmount, today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10)) {
  const amount = Number(totalAmount);
  if (String(today) > XMAS_GIFT_UNTIL || !Number.isFinite(amount)) return false;
  const text = String(seller || "").toLowerCase();
  if ((text.includes("메이크샵") || text.includes("makeshop")) && amount >= XMAS_GIFT_MIN.makeshop) return true;
  if ((text.includes("스마트") || text.includes("smart")) && amount >= XMAS_GIFT_MIN.smartstore) return true;
  return false;
}
