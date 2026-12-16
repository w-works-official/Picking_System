// 2026-11-09 검품 주문창: 상품순서번호 밑 [바변경] 미니메모 · 머리글 한 줄
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("../src/app/pickingApp.mjs", import.meta.url), "utf8");
const css = await readFile(new URL("../src/styles/picking.css", import.meta.url), "utf8");

const start = app.indexOf("function barChangeInfo");
const end = app.indexOf("function optionClass", start);
const BAR_CHECK = "써지컬피어싱 미니 볼 피어싱 바벨 얇은 0.8mm";
const escapeHtml = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const { barChangeInfo, optionHasBarChange, barChangeMemoHtml, setAblyBarOrders } = new Function("escapeHtml", `${app.slice(start, end)}; return { barChangeInfo, optionHasBarChange, barChangeMemoHtml, setAblyBarOrders };`)(escapeHtml);

const opt = (optionName) => ({ optionName });
assert.deepEqual(barChangeInfo(opt("골드 / 바 길이 변경(주문제작/취소불가): 10mm바")), { length: "10mm" });
assert.deepEqual(barChangeInfo(opt("실버, 바변경 8mm")), { length: "8mm" });
assert.deepEqual(barChangeInfo(opt("바 변경")), { length: "" });
assert.equal(barChangeInfo(opt("바 길이 변경: 없음")), null, "변경 없음은 아님");
assert.equal(barChangeInfo(opt("바길이변경 안함")), null);
assert.equal(barChangeInfo(opt("골드 8mm바")), null, "그냥 바 길이는 변경 아님");
assert.equal(barChangeInfo(opt("실버,바변경:일반바6mm(기본)")), null, "(기본) 표시 = 기본 바길이 → 변경 아님");
assert.equal(barChangeInfo(opt("골드,바변경:8mm(기본)")), null, "8mm 가 기본인 상품도 (기본) 이면 변경 아님");
assert.equal(barChangeInfo(opt("바변경:6mm( 기본 )")), null);
assert.deepEqual(barChangeInfo(opt("실버,바변경:일반바6mm")), { length: "6mm" }, "(기본) 표시가 없으면 변경");
assert.deepEqual(barChangeInfo(opt("실버,바변경:롱바8mm")), { length: "8mm" }, "기본이 아닌 값은 변경");
assert.deepEqual(barChangeInfo(opt("실버,바변경:일반바6mm(기본),골드")), null);
assert.equal(optionHasBarChange({ optionName: "", raw: { p_option: "바변경 6mm" } }), true, "원본 옵션도 봄");
assert.equal(barChangeMemoHtml(opt("골드")), "");
assert.match(barChangeMemoHtml(opt("바 길이 변경(주문제작/취소불가): 10mm바")), /class="bar-change-memo"[^>]*>바변경 <b>확인<\/b><\/em>/, "길이 대신 '바변경 확인'");
assert.equal(barChangeMemoHtml(opt("실버,바변경:일반바6mm(기본)")), "", "(기본) 이면 배너 없음");
// 상품명에 이 글자가 있으면 옵션과 상관없이 배너 (띄어쓰기 무시)
assert.match(barChangeMemoHtml({ optionName: "실버 5mm볼", productName: `[당일] ${BAR_CHECK} 1개` }), /바변경 <b>확인<\/b>/);
assert.match(barChangeMemoHtml({ optionName: "골드,바변경:6mm(기본)", productName: "써지컬피어싱미니볼피어싱 바벨 얇은0.8mm" }), /바변경 <b>확인<\/b>/, "(기본) 이어도 이 상품은 배너");
assert.equal(barChangeMemoHtml({ optionName: "실버", productName: "써지컬피어싱 미니 볼 피어싱 바벨 1.2mm" }), "", "다른 상품은 아님");
// 11-09 셀피아 주문메모의 바 변경 요청
const plain = { optionName: "실버 5mm볼", productName: "써지컬 바벨" };
for (const memo of ["12mm일반바로 변경 요청", "12mm 롱바로 교체 부탁드려요", "바를 10mm로 변경해주세요", "바변경 부탁", "바 길이 변경 8mm"]) {
  assert.match(barChangeMemoHtml(plain, memo), /바변경 <b>확인<\/b>/, memo);
}
for (const memo of ["", "주소 바로 변경해주세요", "빠른 배송 부탁", "바변경 안해도 됩니다", "12mm 바 그대로"]) {
  assert.equal(barChangeMemoHtml(plain, memo), "", `아님: ${memo}`);
}

// 검품 표 두 곳(검품 탭 · CS 주문창) 모두 번호 칸에 붙음
assert.equal((app.match(/<span class="workflow-seq-cell">\$\{itemSequenceNo\(item, index\)\}\$\{barChangeMemoHtml\(item, sellpiaOrderMemo\)\}<\/span>/g) || []).length, 2, "검품 · CS 주문창 둘 다 주문메모까지 봄");
// 번호 칸 넓힘 + 머리글 한 줄
assert.match(css, /\.inspection-item-table\.is-code-stacked \.workflow-item-row \{ grid-template-columns: 84px /);
assert.match(css, /\.inspection-item-table \.workflow-item-header > span:first-child \{ white-space: nowrap; \}/);
assert.match(css, /\.bar-change-memo \{[^}]*background: #fff1f2[^}]*color: #dc2626/);
// 11-27 에이블리 "10,일반" 꼴 = 바변경
setAblyBarOrders([{ ord_no: "A1", seller: "에이블리" }, { ord_no: "Z1", seller: "지그재그" }]);
assert.deepEqual(barChangeInfo({ orderGroupNo: "A1", optionName: "10,일반" }), { length: "10mm" });
assert.deepEqual(barChangeInfo({ orderGroupNo: "A1", optionName: " 8 , 롱바 " }), { length: "8mm" });
assert.match(barChangeMemoHtml({ orderGroupNo: "A1", optionName: "10,일반" }), /바변경 <b>확인<\/b>/);
assert.equal(barChangeInfo({ orderGroupNo: "Z1", optionName: "10,일반" }), null, "에이블리가 아니면 아님");
assert.equal(barChangeInfo({ orderGroupNo: "A1", optionName: "골드,일반" }), null);
assert.equal(barChangeInfo({ orderGroupNo: "A1", optionName: "1,골드" }), null, "숫자 뒤가 바 종류가 아니면 아님");
assert.equal(barChangeInfo({ orderGroupNo: "A1", optionName: "100,일반" }), null, "바 길이가 아닌 숫자");
assert.equal(optionHasBarChange({ ably: true, optionName: "12,일반" }), true);
// 12-04 에이블리 "바길이 6,라블렛으로 변경" (앞에 다른 옵션이 붙어 와도)
assert.deepEqual(barChangeInfo(opt("실버[PK-8-15]/2개↑구매시 증정(공지확인)/바길이 6,라블렛으로 변경")), { length: "6mm" });
assert.deepEqual(barChangeInfo(opt("실버/2개↑구매시 증정(공지확인)/바 길이 6,라블렛으로 변경")), { length: "6mm" });
assert.deepEqual(barChangeInfo({ orderGroupNo: "A1", optionName: "실버/2개↑구매시 증정/바 길이 8,라블렛" }), { length: "8mm" });
assert.equal(barChangeInfo(opt("실버/바길이 6,변경 없음")), null);
assert.equal(barChangeInfo(opt("실버/바길이 6")), null, "변경 글자 없으면 아님(에이블리 외)");
// 12-04 오른쪽 버튼 두 번 → 배송보류 해제
assert.match(app, /document\.addEventListener\("contextmenu", releaseHoldByDoubleRightClick\)/);
assert.match(app, /function releaseHoldByDoubleRightClick[\s\S]{0,900}now - holdRightClickAt <= 600[\s\S]{0,80}button\.click\(\)/);
console.log("inspectionBarChangeMemo.contract.test: OK");
