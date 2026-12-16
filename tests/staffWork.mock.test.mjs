import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanStaffName, clock, filterLogs, minutesText, pickedToday, staffOfTeam, summarizeLogs, teamOfTab } from "../src/domain/staffWork.mjs";
import { createStaffGate } from "../src/app/staffGate.mjs";
import { makeRpc } from "../src/app/staffAdminPanel.mjs";

// 탭 → 팀
assert.equal(teamOfTab("picking"), "picking");
assert.equal(teamOfTab("shortage"), "picking");
assert.equal(teamOfTab("inspection"), "inspection");
assert.equal(teamOfTab("dashboard"), "");

// 오늘 고른 이름만
assert.equal(pickedToday({ picking: { day: "2026-12-11", name: "가" } }, "picking", "2026-12-11"), "가");
assert.equal(pickedToday({ picking: { day: "2026-12-10", name: "가" } }, "picking", "2026-12-11"), "", "어제 고른 이름은 다시 물음");
assert.equal(cleanStaffName("  김  철수  "), "김 철수");
assert.deepEqual(staffOfTeam([{ id: 2, team: "picking", name: "나" }, { id: 1, team: "picking", name: "가" }, { id: 3, team: "inspection", name: "다" }], "picking").map((s) => s.name), ["가", "나"]);

// 요약 · 걸러 보기
const rows = [
  { day: "2026-12-11", team: "picking", staff_name: "가", invoice_no: "111122223333", first_at: "2026-12-11T00:10:00Z", last_at: "2026-12-11T00:12:00Z", items: [{ code: "A-1", name: "링", option: "골드", qty: 2 }] },
  { day: "2026-12-11", team: "picking", staff_name: "가", invoice_no: "111122224444", first_at: "2026-12-11T01:40:00Z", last_at: "2026-12-11T01:40:00Z", items: [{ code: "B-1", name: "볼", qty: 1 }, { code: "A-1", name: "링", qty: 1 }] },
  { day: "2026-12-11", team: "inspection", staff_name: "나", invoice_no: "111122223333", first_at: "2026-12-11T02:00:00Z", last_at: "2026-12-11T02:00:00Z", items: [] },
];
const sum = summarizeLogs(rows);
const ga = sum.find((s) => s.name === "가");
assert.equal(ga.invoices, 2); assert.equal(ga.qty, 4); assert.equal(ga.kinds, 2); assert.equal(ga.minutes, 90);
assert.equal(clock(ga.first), "09:10"); assert.equal(minutesText(90), "1시간 30분");
assert.equal(filterLogs(rows, { q: "볼" }).length, 1);
assert.equal(filterLogs(rows, { q: "3333" }).length, 2);
assert.equal(filterLogs(rows, { team: "inspection" }).length, 1);

// 작업자 선택 팝업 · 기록
{
  const calls = [];
  const db = { rpc: async (name, body) => { calls.push([name, body]); return name === "work_staff_list" ? { data: [{ id: 1, team: "picking", name: "가" }], error: null } : { data: null, error: null }; } };
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const els = [];
  const mk = (tag) => {
    const el = { tag, children: [], className: "", dataset: {}, hidden: false, textContent: "", innerHTML: "", listeners: {}, classList: { toggle() {} },
      appendChild(c) { els.push(c); this.children.push(c); return c; }, addEventListener(t, f) { this.listeners[t] = f; }, remove() { this.removed = true; },
      querySelector() { return mk("div"); } };
    return el;
  };
  const docListeners = {};
  const document = { head: mk("head"), body: mk("body"), getElementById: () => null, createElement: mk, querySelector: () => null, addEventListener(t, f) { docListeners[t] = f; } };
  const tap = (hit) => docListeners.pointerdown({ target: { closest: () => (hit ? {} : null) } });
  const anchor = mk("nav");
  const gate = createStaffGate({ document, window: {}, db, storage, anchor: () => anchor, device: () => "컴퓨터1" });
  gate.onTab("picking");
  assert.equal(document.body.children.length, 0, "탭을 열기만 하면 팝업 없음 (12-14)");
  tap(false);
  assert.equal(document.body.children.length, 0, "주문서가 아닌 곳을 누르면 팝업 없음");
  tap(true);
  assert.equal(document.body.children.length, 1, "주문서·상품을 처음 고르면 팝업");
  tap(true);
  assert.equal(document.body.children.length, 1, "팝업이 떠 있으면 다시 띄우지 않음");
  gate.onTab("settings");
  tap(true);
  assert.equal(document.body.children.length, 1, "피킹·검품 탭이 아니면 팝업 없음");
  gate.onTab("picking");
  gate.log("picking", { invoiceNo: "1111-2222-3333", orderGroupNo: "G1" });
  gate.log("picking", { invoiceNo: "111122223333", orderGroupNo: "G1" });
  await new Promise((r) => setTimeout(r, 5));
  const logs = calls.filter((c) => c[0] === "work_staff_log");
  assert.equal(logs.length, 1, "같은 송장은 30초에 한 번");
  assert.deepEqual(logs[0][1], { p_team: "picking", p_staff: "컴퓨터1", p_invoice: "111122223333", p_order_group: "G1", p_device: "컴퓨터1" }, "12-16 이름 안 고르면 PC 번호로");
  const t = await gate.trail("1111-2222-3333");
  assert.ok(Array.isArray(t));
  assert.deepEqual(calls.find((c) => c[0] === "work_invoice_trail")[1], { p_invoice: "111122223333", p_order_group: "" });
}

// 12-16 송장 기록 줄: 처음 한 순서대로
{
  const { trailText, trailParts } = await import("../src/domain/staffWork.mjs");
  const rows = [{ team: "picking", staff: "채린", hits: 1 }, { team: "inspection", staff: "채린", hits: 2 }, { team: "inspection", staff: "성수", hits: 1 }, { team: "x", staff: "?" }];
  assert.equal(trailText(rows), "피킹: 채린 > 검품: 채린 > 검품: 성수");
  assert.equal(trailParts(rows)[1].hits, 2);
  assert.equal(trailText([]), "");
  const app2 = readFileSync(new URL("../src/app/pickingApp.mjs", import.meta.url), "utf8");
  const look = app2.slice(app2.indexOf("function logInspectionLookup"), app2.indexOf("function logInspectionLookup") + 400);
  assert.ok(look.indexOf('staffGate?.log("inspection"') < look.indexOf("inspectionLoggedToday.has"), "검품 기록은 하루 한 번 거르기 전에 (여러 번 검품)");
  assert.match(app2, /data-staff-trail=/);
}

// 관리자 RPC: 함수 없음 → 안내
{
  const ses = { getItem: () => JSON.stringify({ token: "t", expiresAt: "2999-01-01T00:00:00Z" }) };
  let sent = null;
  const rpc = makeRpc(async (url, opt) => { sent = opt.headers; return { ok: false, status: 404, text: async () => JSON.stringify({ message: "Could not find the function public.work_staff_list" }) }; }, [ses]);
  await assert.rejects(() => rpc("work_staff_list"), /DB 준비 전/);
  assert.equal(sent["x-picking-session"], "t", "피킹 로그인 세션을 같이 보냄");
  await assert.rejects(() => makeRpc(async () => ({}), [])("work_staff_list"), /피킹시스템 로그인 필요/);
}

// 연결
const app = readFileSync(new URL("../src/app/pickingApp.mjs", import.meta.url), "utf8");
assert.match(app, /import\("\.\/staffGate\.mjs\?v=20261216-trail2"\)/);
assert.match(app, /if \(eventType === "picked"\) staffGate\?\.log\("picking", invoice\)/);
assert.match(app, /staffGate\?\.log\("inspection", invoice\)/);
assert.match(app, /staffGate\?\.onTab\(state\.activeTab\)/);
const task = readFileSync(new URL("../task/index.html", import.meta.url), "utf8");
assert.match(task, /data-work-tab="staff">사용자 등록</);
assert.match(task, /data-work-tab="admin">🔒 관리자</);
assert.match(task, /staffAdminBoot\.mjs\?v=20261211-staff2/);
const sql = readFileSync(new URL("../supabase/pr_system_migrations/20261211120000_work_staff.sql", import.meta.url), "utf8");
assert.match(sql, /extensions\.crypt\(/, "비밀번호는 암호화");
assert.doesNotMatch(sql, /grant select|grant insert|grant update/i, "표는 함수로만");

console.log("staffWork ok");
// 12-16 바변경 송장 주황 채우기 연결
{
  const app3 = readFileSync(new URL("../src/app/pickingApp.mjs", import.meta.url), "utf8");
  assert.match(app3, /invoiceHasBarChange\(invoice\) \? "has-bar-change"/);
  assert.match(app3, /invoiceHasBarChange\(selected\) \? "has-bar-change"/);
  const css = readFileSync(new URL("../src/styles/picking.css", import.meta.url), "utf8");
  assert.match(css, /\.workflow-row\.has-bar-change:not\(\.is-hold\)[^{]*\{[^}]*background: #fed7aa/);
}

// 12-16 검품자: 검품 메뉴를 고르면 바로 팝업 · 이 기기에 계속 기억(날짜 바뀌어도) · 정해져 있으면 넘어감
{
  const { pickedName } = await import("../src/domain/staffWork.mjs");
  const saved = { inspection: { day: "2026-12-01", name: "성수" }, picking: { day: "2026-12-01", name: "채린" } };
  assert.equal(pickedName(saved, "inspection", "2026-12-16"), "성수", "검품자는 날짜가 바뀌어도 기억");
  assert.equal(pickedName(saved, "picking", "2026-12-16"), "", "피킹은 오늘만");
  const mk = (tag) => ({ tag, children: [], dataset: {}, classList: { toggle() {} }, appendChild(c) { this.children.push(c); return c; }, addEventListener() {}, remove() { this.removed = true; }, querySelector() { return mk("div"); }, insertAdjacentElement() {} });
  const body = mk("body");
  const document = { head: mk("head"), body, getElementById: () => null, createElement: mk, querySelector: () => null, addEventListener() {} };
  const store = {}; const storage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  const db = { rpc: async () => ({ data: [], error: null }) };
  const { createStaffGate } = await import("../src/app/staffGate.mjs");
  const gate = createStaffGate({ document, window: {}, db, storage, anchor: () => mk("nav") });
  gate.onTab("inspection");
  assert.equal(body.children.length, 1, "검품 메뉴를 고르면 바로 검품자 팝업");
  body.children.length = 0;
  store.system_v3_staff_pick = JSON.stringify({ inspection: { day: "2026-01-01", name: "성수" } });
  const gate2 = createStaffGate({ document, window: {}, db, storage, anchor: () => mk("nav") });
  gate2.onTab("inspection");
  assert.equal(body.children.length, 0, "이미 정해진 검품자가 있으면 넘어감");
  assert.equal(gate2.current("inspection"), "성수");
}
{ const a = readFileSync(new URL("../src/app/pickingApp.mjs", import.meta.url), "utf8"); assert.match(a, /data-inspection-drawer[^\n]*<\/textarea>\s*\$\{invoiceHasBarChange\(selected\) \? '<span class="invoice-badge inspection-bar-change-badge">바변경<\/span>'/, "서랍번호 옆 바변경 뱃지"); assert.doesNotMatch(a, /renderInspectionTotalAmountBadge\(selected\)\}\s*\$\{invoiceHasBarChange/); }
