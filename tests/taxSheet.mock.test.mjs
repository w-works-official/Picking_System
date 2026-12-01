// 🧾 세금계산서 요청 리스트 (2026-12-01) — 양식 만들기 → 다시 읽기 → 셀피아업체명별 묶기
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readSheetGrid } from "../src/domain/orderSheet.mjs";
import { groupTax, moneyText, taxLines, TAX_TITLES } from "../src/domain/taxSheet.mjs";
import { buildXlsx } from "../src/domain/xlsxWriter.mjs";

assert.deepEqual(TAX_TITLES, ["순번", "업체명(공식)", "공급가", "부가세포함", "메모", "업체명(셀피아)"]);
assert.deepEqual(taxLines([["순번", "업체명(공식)", "공급가", "부가세 포함", "메모", "업체명(셀피아)"], ["1", "(주)가", "100", "110", "", "가나"]]).map((l) => [l.buy, l.ask, l.vendor]), [["100원", "110원", "가나"]], "새 머리글");
assert.equal(moneyText("1234567"), "1,234,567원");
assert.equal(moneyText("1,200,000원"), "1,200,000원");
assert.equal(moneyText(""), "");
assert.equal(moneyText("협의"), "협의");

const bytes = buildXlsx({ sheetName: "세금계산서 요청", columns: TAX_TITLES.map((title) => ({ title, width: 12 })), rows: [
  [1, "(주)세븐", 1500000, 1650000, "11월분", "세븐피어싱"],
  [2, "수진사", "2,000,000", "2,200,000", "", ""],
  [3, "(주)세븐", 300000, 330000, "10월 누락분", "세븐피어싱"],
  [4, "", "", "", "", ""],
] });
const grid = await readSheetGrid(bytes);
assert.deepEqual(grid[0], TAX_TITLES);
const lines = taxLines(grid);
assert.equal(lines.length, 3, "순번만 있는 빈 줄은 뺌");
assert.deepEqual(lines[0], { no: "1", taxName: "(주)세븐", buy: "1,500,000원", ask: "1,650,000원", memo: "11월분", vendor: "세븐피어싱" });
assert.equal(lines[1].vendor, "수진사", "셀피아업체명이 비면 계산서업체명으로 짝");
const groups = groupTax(lines);
assert.deepEqual(groups.map((g) => [g.vendor, g.lines.length]), [["세븐피어싱", 2], ["수진사", 1]]);
assert.equal(taxLines([["순번", "사진", "옵션명", "발주량", "매입처"]]), null, "주문서는 세금계산서 양식이 아님");
assert.deepEqual(taxLines([["안내"], ["순번", "계산서 업체명", "사입금액", "요청 금액", "메모"], ["1", "가나다", "10", "11", ""]]).map((l) => l.vendor), ["가나다"], "머리줄 띄어쓰기 · 셀피아업체명 칸 없음");
assert.equal(taxLines([["순번", "업체명 (공식)", "사입금액", "발금 요청금액", "메모", "업체명 (셀피아)"], ["1", "(주)가", "100", "110", "", "가나"]])[0].vendor, "가나", "발금(옛 표기) · 띄어쓰기 달라도");

const html = await readFile(new URL("../cs/index.html", import.meta.url), "utf8");
assert.match(html, /data-vo-act="upload">📥 주문서업로드<\/button>\s*<button[^>]*data-vo-act="taxform"[^>]*>🧾 세금양식<\/button>/);
const app = await readFile(new URL("../src/app/vendorOrder.mjs", import.meta.url), "utf8");
assert.match(app, /const tax = taxLines\(await readSheetGrid\(bytes\)\);/);
assert.match(app, /dataset\.voAct === "taxform"\) taxForm\(\)/);
console.log("taxSheet.mock.test: OK");

// 12-01 양식의 순번 칸 = 빨강 굵게 · 가운데 (서식 4번) · 다른 칸·다른 양식은 예전 그대로
{
  const { buildXlsx } = await import("../src/domain/xlsxWriter.mjs");
  const txt = (u8) => new TextDecoder().decode(u8);
  const a = txt(buildXlsx({ columns: [{ title: "순번", width: 8, style: "redCenter" }, { title: "메모", width: 20 }], rows: [[1, ""], [2, "가"]] }));
  assert.ok(a.includes('<c r="A2" s="4"><v>1</v></c>') && a.includes('<c r="B2" s="2"/>'), "순번 칸만 서식 4");
  assert.ok(a.includes('<color rgb="FFDC2626"/>') && a.includes('<cellXfs count="5">'), "빨강 글꼴 · 서식 5개");
  const b = txt(buildXlsx({ columns: [{ title: "수량", width: 8 }], rows: [[1]] }));
  assert.ok(b.includes('<c r="A2" s="3"><v>1</v></c>'), "style 없으면 예전 숫자 서식");
}
