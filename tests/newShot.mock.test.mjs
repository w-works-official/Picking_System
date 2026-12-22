import assert from "node:assert/strict";
import { cleanNames, filterTemps, pairOptions, readyToSave, repOf, repOptions, sellpiaCsv, sheetCells, tempCode } from "../src/domain/newShot.mjs";
import { COL } from "../src/domain/newProducts.mjs";

// 12-21 신상 사진 등록
assert.equal(tempCode("2026-12-21", 1, "54321"), "1221-01-[54321]");
assert.equal(tempCode("2026-12-21", 12, "7"), "1221-12-[7]");
assert.equal(repOf("[54321]"), "54321");
assert.equal(repOf("54321-3"), "54321");
assert.equal(repOf(" 54321 "), "54321");

const rows = [{ sku: "54321-10", option: "X" }, { sku: "54321-2", option: "골드" }, { sku: "54321-1", option: "실버" }, { sku: "543210-1", option: "다른 상품" }, { sku: "54321-1a" }];
assert.deepEqual(repOptions(rows, "54321").map((r) => r.code), ["54321-1", "54321-2", "54321-10"], "끝 번호 순 · 다른 상품 빼기");

const p = pairOptions(["실버", "골드"], repOptions(rows, "54321"));
assert.equal(p.same, false); assert.equal(p.rows.length, 3); assert.equal(p.rows[2].name, ""); assert.equal(p.rows[1].code, "54321-2");
assert.deepEqual(cleanNames([{ name: " 실버 " }, { name: "" }, { name: "실버" }]), ["실버", "실버 (2)"]);

const d = { photos: ["a"], okOptions: true, vendor: "A상사", okVendor: true, rep: "54321", okMatch: false };
assert.deepEqual(readyToSave(d), ["코드 짝짓기 확인"], "사람 확인 없으면 저장 안 됨");
assert.deepEqual(readyToSave({ ...d, okMatch: true }), []);

const rec = { code: "1221-01-[54321]", rep: "54321", name: "큐빅 링", vendor: "A상사", options: [{ name: "실버", code: "54321-1" }, { name: "골드, 큰", code: "54321-2" }, { name: "로즈", code: "" }], extra: { cost: "1200" } };
const cells = sheetCells(rec);
assert.equal(cells[COL.option], "실버\n골드, 큰\n로즈");
assert.equal(cells[COL.sellpia], "54321");
assert.match(cells[COL.memo], /V3 임시코드 1221-01-\[54321\]/);
assert.equal(cells[COL.cost], "1200");
assert.equal(cells[COL.price], undefined, "빈 칸은 안 씀");
assert.equal(sellpiaCsv(rec), "54321-1,실버\r\n54321-2,골드  큰", "코드 없는 옵션은 빼고 쉼표 없음");
assert.deepEqual(filterTemps([{ code: "1220-01-[1]", day: "2026-12-20", seq: 1, options: [] }, rec && { ...rec, day: "2026-12-21", seq: 1 }], "큐빅").map((r) => r.code), ["1221-01-[54321]"]);
console.log("newShot ok");

// 12-22 체크 항목 체크박스 · 등록 끝 = HTML 3칸
{
  const { parseChecks, checksText, allDone, COL: C } = await import("../src/domain/newProducts.mjs");
  assert.deepEqual(parseChecks("전체 써지컬 : ㅇ\n바변경 : x\n원터치 : o").checks, { "전체 써지컬": true, "바변경": false, "원터치": true });
  assert.deepEqual(parseChecks("전체 써지컬 : \n바변경 : \n원터치 :").checks, { "전체 써지컬": null, "바변경": null, "원터치": null });
  assert.equal(parseChecks("").form, true);
  assert.equal(parseChecks("925실버\n에폭시").form, false, "예전 재질 글은 그대로 글자로");
  assert.equal(checksText({ "전체 써지컬": true, "바변경": false, "원터치": false }), "전체 써지컬 : ㅇ\n바변경 : x\n원터치 : x");
  const cells = []; cells[C.htmlMs] = "<p>a</p>"; cells[C.htmlSs] = "<p>b</p>"; cells[C.htmlAb] = "<p>c</p>";
  assert.equal(allDone(cells), true, "HTML 3칸이면 메이크샵 등록 칸 비어도 끝");
  cells[C.htmlAb] = ""; assert.equal(allDone(cells), false);
  const sc = sheetCells({ code: "1222-01-[1]", rep: "1", options: [{ name: "a" }], extra: { checks: { "전체 써지컬": true, "바변경": false, "원터치": true } } });
  assert.equal(sc[C.check], "전체 써지컬 : ㅇ\n바변경 : x\n원터치 : ㅇ");
  console.log("checks ok");
}

// 12-22 카드 [셀피아 등록 요청] 글
{
  const { sellpiaRequestText, b64utf8, COL: C } = await import("../src/domain/newProducts.mjs");
  const cells = []; cells[C.name] = "큐빅 하트 링"; cells[C.folder] = "1222_큐빅하트"; cells[C.option] = "실버\n골드"; cells[C.htmlMs] = "<p>x</p>"; cells[C.cost] = "1200";
  const t = sellpiaRequestText({ r: 301, cells }, []);
  assert.ok(t.startsWith("#큐빅 하트 링\n- 구글시트: 업데이트 list › 업데이트 순서 301줄"));
  assert.ok(t.includes("- 옵션: 실버 / 골드") && t.includes("- 매입가: 1200") && !t.includes("<p>"), t);
  assert.equal(Buffer.from(b64utf8("한글"), "base64").toString("utf8"), "한글");
  console.log("sellpia req ok");
}
