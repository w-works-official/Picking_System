// 12-07 인원 계산
import assert from "node:assert/strict";
import { dailyWorkStats, historyRate, perPersonRate, requiredPersons, targetMsFromClock, kstDayKey } from "../src/domain/staffPlan.mjs";

const at = (hm, day = "2026-12-04") => new Date(`${day}T${hm}:00+09:00`).toISOString();
const rows = [];
for (let i = 0; i < 60; i += 1) rows.push({ event_at: at(`10:${String(i).padStart(2, "0")}`), order_group_no: `A${i}` });
rows.push({ event_at: at("13:00"), order_group_no: "A0" });          // 2시간 쉬고 → 작업 시간에 안 들어감
const [d] = dailyWorkStats(rows);
assert.equal(d.day, "2026-12-04");
assert.equal(d.invoices, 60);
assert.equal(d.activeMin, 59);
assert.equal(d.devices, 0);
assert.ok(Math.abs(perPersonRate(d, 2) - 60 / (59 / 60 * 2)) < 1e-9, "태블릿 기록 없으면 평소 인원");
// 태블릿 2대
const dev = [];
for (let i = 0; i < 30; i += 1) dev.push({ event_at: at(`11:${String(i * 2).padStart(2, "0")}`, "2026-12-05"), order_group_no: `B${i}`, payload: { device: i % 2 ? "X" : "Y" } });
const [d2] = dailyWorkStats(dev);
assert.equal(d2.devices, 2);
assert.equal(d2.deviceMin, 112);
assert.ok(Math.abs(perPersonRate(d2, 2) - 30 / (d2.activeMin / 60 * 2)) < 1e-9, "태블릿 기록이 있어도 평소 인원으로 봄 (12-07)");
assert.equal(historyRate([{ invoices: 10, activeMin: 100, devices: 0 }], 2).days, 0, "송장 20건 미만인 날은 뺌");
// 필요 인원: 남은 166건, 52분, 1인 시간당 65.5건 → 3명
const now = Date.parse("2026-12-07T11:08:00+09:00");
const tgt = targetMsFromClock("12:00", now);
assert.equal(tgt, Date.parse("2026-12-07T12:00:00+09:00"));
assert.equal(requiredPersons({ remaining: 166, rate: 65.5, nowMs: now, targetMs: tgt }).persons, 3);
assert.equal(requiredPersons({ remaining: 0, rate: 65.5, nowMs: now, targetMs: tgt }).persons, 0);
assert.equal(requiredPersons({ remaining: 10, rate: 65.5, nowMs: tgt + 1, targetMs: tgt }).persons, null);
assert.equal(kstDayKey("2026-12-06T15:30:00Z"), "2026-12-07");
console.log("staffPlan.unit.test: OK");
// 12-07 검품: 컴퓨터별 다음 송장까지 간격 (10분 넘는 공백 뺌)
import { inspectionDailyStats, inspectionAvgSec } from "../src/domain/staffPlan.mjs";
const ins = [];
for (let i = 0; i < 25; i += 1) ins.push({ pc_no: 1, invoice_no: `I${i}`, at: new Date(Date.parse("2026-12-04T13:00:00+09:00") + i * 30000).toISOString() });
for (let i = 0; i < 25; i += 1) ins.push({ pc_no: 2, invoice_no: `J${i}`, at: new Date(Date.parse("2026-12-04T13:00:10+09:00") + i * 60000).toISOString() });
ins.push({ pc_no: 1, invoice_no: "late", at: "2026-12-04T06:00:00Z" });   // 15:00 — 공백 1시간 → 뺌
const [is] = inspectionDailyStats(ins);
assert.equal(is.invoices, 51);
assert.equal(is.pcs, 2);
assert.equal(is.gapCount, 48);
assert.ok(Math.abs(is.avgSec - 45) < 1e-9, "30초 24번 + 60초 24번 → 평균 45초");
assert.ok(Math.abs(inspectionAvgSec([is]).avgSec - 45) < 1e-9);
console.log("staffPlan inspection: OK");
