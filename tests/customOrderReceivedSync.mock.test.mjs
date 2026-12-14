// 12-14 주문제작: 피킹·미송피킹 완료 → 피킹 완료 시각(초록 표시) · 미송은 메모 한 줄 · 입고 완료는 사람이
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/app/pickingApp.mjs", import.meta.url), "utf8");
const grab = (name) => {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  let depth = 0;
  for (let i = source.indexOf(") {", start) + 2; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    else if (source[i] === "}") { depth -= 1; if (depth === 0) return source.slice(start, i + 1); }
  }
  throw new Error(name);
};

function harness(operation) {
  const patches = [];
  const deps = {
    operationForPickingItem: () => operation,
    todayDateString: () => "2026-12-14",
    orderItemOperations: { updateOperation: async (id, patch) => { patches.push(patch); return { ...operation, ...patch }; } },
    mergeOperationState: () => {}, renderCustomOrdersPanel: () => {}, renderPickingSurfaces: () => {}, toast: () => {},
  };
  const fn = new Function(...Object.keys(deps), `${grab("customOrderMemoStamp")}\n${grab("syncCustomOrderReceivedFromPicking")}; return syncCustomOrderReceivedFromPicking;`)(...Object.values(deps));
  return { fn, patches };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

{ // 피킹 완료 → 피킹 완료 시각만 (입고 완료는 사람이)
  const { fn, patches } = harness({ operation_id: "o1", custom_required_at: "2026-12-01T00:00:00Z" });
  fn({}, true); await flush();
  assert.ok(patches[0].custom_picked_at);
  assert.equal(patches[0].custom_picked_source, "picking");
  assert.ok(!("custom_received_on" in patches[0]), "입고 완료는 자동으로 넣지 않음");
  assert.ok(!("internal_memo" in patches[0]), "일반 피킹은 메모 없음");
}
{ // 미송피킹 완료 → 시각 + 메모 덧붙임
  const { fn, patches } = harness({ operation_id: "o1", custom_required_at: "x", internal_memo: "기존 메모" });
  fn({}, true, { shortage: true }); await flush();
  assert.equal(patches[0].custom_picked_source, "shortage");
  assert.match(patches[0].internal_memo, /^기존 메모\n\[\d\d\/\d\d \d\d:\d\d\] 미송피킹 완료$/);
}
{ // 이미 시각 있으면 그대로, 미송은 메모만
  const { fn, patches } = harness({ operation_id: "o1", custom_required_at: "x", custom_picked_at: "2026-12-10T01:00:00Z" });
  fn({}, true); await flush();
  assert.equal(patches.length, 0);
  fn({}, true, { shortage: true }); await flush();
  assert.deepEqual(Object.keys(patches[0]), ["internal_memo"]);
}
{ // 완료취소: 시각 지움 + 메모
  const { fn, patches } = harness({ operation_id: "o1", custom_required_at: "x", custom_picked_at: "2026-12-14T01:00:00Z" });
  fn({}, false, { shortage: true }); await flush();
  assert.equal(patches[0].custom_picked_at, null);
  assert.match(patches[0].internal_memo, /미송피킹 완료취소$/);
}
{ // 주문제작 아님 · 취소된 건은 손대지 않음
  const a = harness({ operation_id: "o1", custom_required_at: "" }); a.fn({}, true, { shortage: true });
  const b = harness({ operation_id: "o1", custom_required_at: "x", custom_cancelled_at: "y" }); b.fn({}, true, { shortage: true });
  await flush();
  assert.equal(a.patches.length + b.patches.length, 0);
}
{ // 카드 표시: 「피킹완료 (MM/DD HH:MM)」 한국 시각
  const label = new Function(`${grab("customOrderMemoStamp")}\n${grab("customOrderPickedLabel")}; return customOrderPickedLabel;`)();
  assert.equal(label({ custom_picked_at: "2026-12-14T04:05:00Z" }), "피킹완료 (12/14 13:05)");
  assert.equal(label({}), "");
}
assert.match(source, /syncCustomOrderReceivedFromPicking\(row\.item, true, \{ shortage: true \}\)/);
assert.match(source, /syncCustomOrderReceivedFromPicking\(item, false, \{ shortage: true \}\)/);
console.log("customOrderReceivedSync ok");
