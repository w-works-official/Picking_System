import assert from "node:assert/strict";
import { defaultGiftSets, giftChannelOf, giftsFor, normalizeGiftSets } from "../src/domain/giftRules.mjs";

// 12-18 사은품 표시 셋팅
assert.equal(giftChannelOf("핑크로켓(메이크샵)"), "자사몰");
assert.equal(giftChannelOf("스마트스토어(핑크로켓)"), "스마트스토어");
assert.equal(giftChannelOf("플레이오토_에이블리_pink_rocket@naver.com"), "에이블리");
assert.equal(giftChannelOf("토스쇼핑"), "토스");
assert.equal(giftChannelOf("지그재그(핑크로켓)"), "지그재그");
assert.equal(giftChannelOf(""), "자사몰", "모르면 자사몰");

const sets = defaultGiftSets();
const at = (seller, total, stage = "inspection", today = "2026-12-20") => giftsFor(sets, { seller, total, stage, today }).map((g) => `${g.n}:${g.gift}`);
assert.deepEqual(at("핑크로켓(메이크샵)", 19990), []);
assert.deepEqual(at("핑크로켓(메이크샵)", 20000), ["1:기본 사은품"]);
assert.deepEqual(at("핑크로켓(메이크샵)", 50000), ["1:럭키백", "2:럭키백"], "가장 높은 구간 하나 · 세트는 중복");
assert.deepEqual(at("스마트스토어(핑크로켓)", 55000), ["1:럭키백"], "스마트스토어 크리스마스는 6만부터");
assert.deepEqual(at("스마트스토어(핑크로켓)", 60000), ["1:럭키백", "2:럭키백"]);
assert.deepEqual(at("플레이오토_에이블리_x", 30000), ["1:에이블리 사은품"]);
assert.deepEqual(at("핑크로켓(메이크샵)", 50000, "inspection", "2027-01-02"), ["1:럭키백"], "크리스마스 기간 끝");
assert.deepEqual(at("핑크로켓(메이크샵)", 50000, "picking"), [], "피킹 단계는 꺼짐");

// 여러 개 · 세트 끔 · 모양 맞추기
const custom = normalizeGiftSets([{ on: true, name: "A", tiers: [10000, "2만", 0], cells: { 쿠팡: ["스티커, 파우치"] }, inspection: true }, { on: false, cells: { 쿠팡: ["X"] } }]);
assert.equal(custom[0].tiers[1], 2, "숫자만 남김"); // "2만" → 2 (이상한 값) — 저장 화면은 버튼으로만 바꿈
assert.deepEqual(giftsFor(custom, { seller: "쿠팡", total: 15000, today: "2026-12-20" }).map((g) => g.gift), ["스티커", "파우치"]);
assert.equal(custom[1].on, false);
console.log("giftRules ok");
