import assert from "node:assert/strict";
import { defaultGiftSets, giftChannelOf, giftsFor, normalizeGiftSets, orderDayOf } from "../src/domain/giftRules.mjs";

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
// 기간 = 주문 시점
assert.equal(orderDayOf(["2026-12-17 14:22:00", "2026-12-16 09:00"]), "2026-12-16");
assert.equal(orderDayOf(["20261231"]), "2026-12-31");
assert.equal(orderDayOf([""]), "");
assert.deepEqual(giftsFor(sets, { seller: "핑크로켓(메이크샵)", total: 50000, orderDay: "2026-12-17", today: "2026-12-20" }).map((g) => g.n), [1], "12/17 주문은 크리스마스(12/18~) 아님");
assert.deepEqual(giftsFor(sets, { seller: "핑크로켓(메이크샵)", total: 50000, orderDay: "2026-12-31", today: "2027-01-03" }).map((g) => g.n), [1, 2], "12/31 주문은 1월에 검품해도 크리스마스");
// 무제한: 체크하면 기간 무시 · 예전 값(기간 빈 세트)은 무제한
assert.equal(normalizeGiftSets([{ on: true }])[0].unlimited, true);
assert.equal(normalizeGiftSets([{ on: true, from: "2026-12-01" }])[0].unlimited, false);
const unl = normalizeGiftSets([{ on: true, unlimited: true, from: "2026-01-01", to: "2026-01-02", cells: { 쿠팡: ["A"] } }]);
assert.equal(giftsFor(unl, { seller: "쿠팡", total: 20000, orderDay: "2026-12-18" }).length, 1, "무제한이면 기간 밖도 표시");
console.log("giftRules ok");
