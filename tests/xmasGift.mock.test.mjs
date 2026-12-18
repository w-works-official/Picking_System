import assert from "node:assert/strict";
import { xmasGiftTarget } from "../src/domain/xmasGift.mjs";

const d = "2026-12-18";
assert.equal(xmasGiftTarget("핑크로켓(메이크샵)", 50000, d), true);
assert.equal(xmasGiftTarget("핑크로켓(메이크샵)", 49990, d), false);
assert.equal(xmasGiftTarget("스마트스토어(핑크로켓)", 59000, d), false);
assert.equal(xmasGiftTarget("스마트스토어(핑크로켓)", 60000, d), true);
assert.equal(xmasGiftTarget("토스쇼핑", 90000, d), false);
assert.equal(xmasGiftTarget("지그재그(핑크로켓)", 90000, d), false);
assert.equal(xmasGiftTarget("핑크로켓(메이크샵)", 70000, "2027-01-01"), false, "기간 끝");
assert.equal(xmasGiftTarget("핑크로켓(메이크샵)", null, d), false);
console.log("xmasGift ok");
