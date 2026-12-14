// 12-14 주문제작: 피킹·미송피킹 완료 → 입고 완료(날짜·시각) 자동 · 미송은 메모 한 줄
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

{ // 피킹 완료 → 입고 완료
  const { fn, patches } = harness({ operation_id: "o1", custom_required_at: "2026-12-01T00:00:00Z" });
  fn({}, true); await flush();
  assert.equal(patches[0].custom_received_on, "2026-12-14");
  assert.equal(patches[0].custom_received_source, "picking");
  assert.ok(patches[0].custom_received_at);
  assert.ok(!("internal_memo" in patches[0]), "일반 피킹은 메모 없음");
}
{ // 미송피킹 완료 → 입고 완료 + 메모 덧붙임
  const { fn, patches } = harness({ operation_id: "o1", custom_required_at: "x", internal_memo: "기존 메모" });
  fn({}, true, { shortage: true }); await flush();
  assert.equal(patches[0].custom_received_on, "2026-12-14");
  assert.match(patches[0].internal_memo, /^기존 메모\n\[\d\d\/\d\d \d\d:\d\d\] 미송피킹 완료 → 입고 완료$/);
}
{ // 이미 입고일 있으면 입고는 그대로, 미송은 메모만
  const { fn, patches } = harness({ operation_id: "o1", custom_required_at: "x", custom_received_on: "2026-12-10", custom_received_source: "manual" });
  fn({}, true); await flush();
  assert.equal(patches.length, 0);
  fn({}, true, { shortage: true }); await flush();
  assert.deepEqual(Object.keys(patches[0]), ["internal_memo"]);
  assert.match(patches[0].internal_memo, /미송피킹 완료$/);
}
{ // 완료취소: 자동으로 넣은 입고만 지움
  const { fn, patches } = harness({ operation_id: "o1", custom_required_at: "x", custom_received_on: "2026-12-14", custom_received_source: "picking" });
  fn({}, false, { shortage: true }); await flush();
  assert.equal(patches[0].custom_received_on, null);
  assert.match(patches[0].internal_memo, /미송피킹 완료취소 → 입고 완료 지움$/);
}
{ // 주문제작 아님 · 취소된 건은 손대지 않음
  const a = harness({ operation_id: "o1", custom_required_at: "" }); a.fn({}, true, { shortage: true });
  const b = harness({ operation_id: "o1", custom_required_at: "x", custom_cancelled_at: "y" }); b.fn({}, true, { shortage: true });
  await flush();
  assert.equal(a.patches.length + b.patches.length, 0);
}
assert.match(source, /syncCustomOrderReceivedFromPicking\(row\.item, true, \{ shortage: true \}\)/);
assert.match(source, /syncCustomOrderReceivedFromPicking\(item, false, \{ shortage: true \}\)/);
console.log("customOrderReceivedSync ok");
