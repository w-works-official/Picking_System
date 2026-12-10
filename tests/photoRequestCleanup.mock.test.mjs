import assert from "node:assert/strict";
import {
  chunkCodes,
  cleanupSummary,
  dateCandidatesOf,
  groupPhotoRequestRows,
  photoRequestCleanupPlan,
  photoRequestFulfilled,
  resolveRequestCode,
  storageStamps,
} from "../src/domain/photoRequestCleanup.mjs";
import { photoIndex } from "../src/domain/productBoard.mjs";
import { applyPhotoRequestCleanup, scanPhotoRequests } from "../src/app/photoRequestCleanupPanel.mjs";

// ---------- 코드 풀기 ----------
const known = new Set(["1355-2", "1355-3", "3102-1", "3102-2", "9834-2", "2133-1"]);
assert.deepEqual(resolveRequestCode("Sat Feb 01 1355 16:20:50 GMT+0827 (한국 표준시)", known), { code: "1355-2", dateForm: true, sure: true });
assert.deepEqual(resolveRequestCode("Wed Jan 01 3102 17:00:00 GMT+0900", known), { code: "3102-1", dateForm: true, sure: true });
assert.deepEqual(resolveRequestCode("'11447-1", known), { code: "11447-1", dateForm: false, sure: true }, "앞의 ' 는 뗌");
assert.equal(resolveRequestCode("Sun Jan 01 7777 17:00:00 GMT+0900", known).sure, false, "셀피아에 없는 후보는 확신 못 함");
assert.deepEqual(dateCandidatesOf([{ code: "Sat Feb 01 1355 16:20:50 GMT+0827" }, { code: "11447-1" }]), ["1355-2", "1355-2-1", "1355-02"]);

// ---------- 묶기 · 계획 (11/20 실제 모양: 날짜 코드 5줄 · 4줄 · 2줄, 정상 1줄) ----------
const D1355_2 = "Sat Feb 01 1355 16:20:50 GMT+0827 (한국 표준시)";
const D3102_1 = "Wed Jan 01 3102 17:00:00 GMT+0900 (한국 표준시)";
const rows = [
  ...Array.from({ length: 5 }, (_, i) => ({ code: D1355_2, title: i === 0 ? "S" : "", source: "inspection", requestedAt: `2026-11-0${i + 2}T01:00:00.000Z`, productName: "팔레트 피어싱 보관함" })),
  ...Array.from({ length: 4 }, (_, i) => ({ code: D3102_1, title: "S(5개set)", source: "picking", requestedAt: `2026-10-3${i % 2}T01:00:00.000Z`, productName: "" })),
  { code: "11447-1", title: "S", source: "picking", requestedAt: "2026-11-20T01:00:00.000Z", productName: "청키 스톤" },
  { code: "11447-1", title: "S", source: "picking", requestedAt: "2026-11-21T01:00:00.000Z", productName: "" },
  { code: "5420-3", title: "핑크골드", source: "변경:picking", requestedAt: "2026-11-25T01:00:00.000Z", productName: "" },
  { code: "Sun Jan 01 7777 17:00:00 GMT+0900", title: "?", source: "picking", requestedAt: "2026-11-01T00:00:00.000Z" },
];
const groups = groupPhotoRequestRows(rows, known);
const by = Object.fromEntries(groups.map((g) => [g.code, g]));
assert.equal(groups.length, 5);
assert.equal(by["1355-2"].rows, 5);
assert.deepEqual(by["1355-2"].sheetCodes, [D1355_2]);
assert.equal(by["1355-2"].record.requestedAt, "2026-11-02T01:00:00.000Z", "가장 이른 요청 시각");
assert.equal(by["1355-2"].record.title, "S");
assert.equal(by["3102-1"].record.productName, "", "빈 상품명은 빈 채로");
assert.equal(by["11447-1"].record.productName, "청키 스톤");
assert.equal(by["5420-3"].change, true);

const plan = photoRequestCleanupPlan(groups);
assert.deepEqual(plan.steps.map((s) => s.code), ["1355-2", "3102-1", "11447-1"]);
assert.equal(plan.extraRows, 4 + 3 + 1);
assert.equal(plan.dateRows, 2);
assert.deepEqual(plan.unsure.map((u) => u.code), ["7777-1"]);
assert.equal(plan.steps.find((s) => s.code === "1355-2").addFirst, true, "날짜 코드만이면 먼저 넣고 닫음");
assert.equal(plan.steps.find((s) => s.code === "11447-1").addFirst, false, "같은 글자 코드 중복이면 먼저 닫고 넣음");
assert.equal(photoRequestCleanupPlan(groupPhotoRequestRows([{ code: "1-1" }], new Set())).steps.length, 0, "정상 한 줄은 그대로");

// ---------- 사진 생김 판정 ----------
const files = [
  { name: "8000-1.jpg", updated_at: "2026-11-01T00:00:00Z" },          // 옵션 대표
  { name: "8001.jpg", updated_at: "2026-11-01T00:00:00Z" },            // 상품 공용 (옵션 사진 없음)
  { name: "8002-2.jpg", updated_at: "2026-11-01T00:00:00Z" },          // 다른 옵션만 있음 → 8002-1 은 빈칸
  { name: "8003-1.__sub1.jpg", updated_at: "2026-11-01T00:00:00Z" },   // 보조만
  { name: "8004-1.jpg", updated_at: "2026-11-01T00:00:00Z" },          // 변경 요청 전 사진
  { name: "8004-1.__sub2.jpg", updated_at: "2026-11-30T00:00:00Z" },   // 변경 요청 뒤 보조
  { name: "8005-1.jpg", updated_at: "2026-11-01T00:00:00Z" },          // 변경 요청 전 사진만
  { name: "__pilot_src_8006_00-00.jpg", updated_at: "2026-11-30T00:00:00Z" },
];
const { names, stamps } = storageStamps(files);
assert.ok(!names.some((n) => n.startsWith("__")), "검토용 __ 파일은 뺌");
const idx = photoIndex(names);
const f = (code, source = "picking", requestedAt = "2026-11-10T00:00:00Z") => photoRequestFulfilled({ code, source, requestedAt }, idx, stamps);
assert.deepEqual(f("8000-1"), { done: true, file: "8000-1.jpg", via: "대표", subOnly: false });
assert.equal(f("8001-3").done, true, "상품 공용 사진도 완료");
assert.equal(f("8002-1").done, false, "다른 옵션 사진만 있으면 미완료(노란 빈칸)");
assert.deepEqual(f("8003-1"), { done: false, file: "", via: "", subOnly: true }, "보조만 있으면 완료 아님, 표시만");
assert.deepEqual(f("8004-1", "변경:picking"), { done: true, file: "8004-1.__sub2.jpg", via: "보조", subOnly: false }, "변경 요청 뒤 보조사진");
assert.equal(f("8005-1", "변경:picking").done, false, "변경 요청 전 사진만 있으면 미완료");
assert.equal(f("8006-1").done, false);

// ---------- 나누기 · 요약 ----------
assert.deepEqual(chunkCodes(["a", "b", "a", "c"], 2), [["a", "b"], ["c"]]);
assert.equal(cleanupSummary({ plan, fulfilled: [{}], subOnly: ["x"] }), "중복 8줄 · 날짜로 바뀐 코드 2건 · 사진 생긴 요청 1건 · 확인 필요 1건 · 보조사진만 있음 1건");

// ---------- 가짜 시트 + 허브로 점검 → 정리 (docs/photo-request-sheet.gs 동작을 흉내) ----------
function fakeWorld() {
  const plain = (v) => String(v ?? "").replace(/^'/, "");
  const sheet = [
    ...Array.from({ length: 3 }, () => ({ code: D1355_2, title: "S", source: "inspection", requestedAt: "2026-11-02T01:00:00.000Z", productName: "", status: "요청" })),
    { code: "8000-1", title: "옵션A", source: "picking", requestedAt: "2026-11-10T00:00:00Z", productName: "", status: "요청" },
    { code: "8000-1", title: "옵션A", source: "picking", requestedAt: "2026-11-11T00:00:00Z", productName: "", status: "요청" },
    { code: "11447-1", title: "S", source: "picking", requestedAt: "2026-11-20T01:00:00.000Z", productName: "", status: "요청" },
    { code: "11447-1", title: "S", source: "picking", requestedAt: "2026-11-21T01:00:00.000Z", productName: "", status: "요청" },
    { code: "9999-1", title: "멀쩡", source: "picking", requestedAt: "2026-11-21T01:00:00.000Z", productName: "", status: "요청" },
    { code: "8000-1", title: "옛날", source: "picking", requestedAt: "2026-10-01T00:00:00Z", productName: "", status: "완료" },
  ];
  const open = () => sheet.filter((r) => r.status === "요청").map(({ status, ...r }) => ({ ...r, code: plain(r.code) }));
  const json = (body, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => body });
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    url = String(url);
    if (url.startsWith("SHEET")) {
      if (!opts.method) return json({ ok: true, requests: open() });
      const body = JSON.parse(opts.body);
      calls.push(body.action);
      if (body.action === "add") {
        const hit = sheet.find((r) => plain(r.code) === plain(body.code) && r.status === "요청");
        if (hit) hit.requestedAt = "NOW"; else sheet.push({ code: body.code, title: body.title, source: body.source, requestedAt: "NOW", productName: body.productName, status: "요청" });
        return json({ ok: true, changed: 1, requests: open() });
      }
      if (body.action === "close") {
        const want = new Set(body.codes.map(plain));
        let n = 0;
        for (const r of sheet) if (r.status === "요청" && want.has(plain(r.code))) { r.status = body.reason; n += 1; }
        return json({ ok: true, changed: n, requests: open() });
      }
    }
    if (url.includes("/rest/v1/sellpia_stock_latest")) return json(["1355-2", "8000-1", "11447-1", "9999-1"].map((c) => ({ sellpia_sku_code: c })));
    if (url.includes("/storage/v1/object/list/")) {
      const search = JSON.parse(opts.body).search;
      return json([{ name: "8000-1.jpg", updated_at: "2026-11-01T00:00:00Z" }].filter((x) => x.name.startsWith(search)));
    }
    throw new Error("예상 못 한 요청: " + url);
  };
  return { sheet, fetchImpl, calls, open };
}

{
  const w = fakeWorld();
  const scan = await scanPhotoRequests(w.fetchImpl, { endpoint: "SHEET" });
  assert.equal(scan.rows, 8, "원본 열린 줄 8");
  assert.equal(scan.open, 4, "상품 4개");
  assert.deepEqual(scan.fulfilled.map((x) => x.code), ["8000-1"]);
  assert.deepEqual(scan.plan.steps.map((s) => s.code), ["1355-2", "11447-1"], "사진 생긴 8000-1 은 정리 대신 완료로");
  assert.equal(w.calls.length, 0, "점검은 읽기만");

  const r = await applyPhotoRequestCleanup(w.fetchImpl, scan, { endpoint: "SHEET" });
  assert.deepEqual(r, { done: ["8000-1"], fixed: ["1355-2", "11447-1"], failed: [] });
  const after = w.open();
  assert.deepEqual(after.map((x) => x.code).sort(), ["11447-1", "1355-2", "9999-1"], "상품마다 한 줄, 사진 생긴 요청은 빠짐");
  assert.ok(!after.some((x) => /GMT/.test(x.code)), "날짜 코드 줄 없음");
  assert.equal(w.sheet.find((x) => x.title === "옛날").status, "완료", "이미 닫힌 줄은 그대로");
  assert.equal(w.sheet.filter((x) => x.status === "취소").length, 3 + 2, "중복 줄은 지우지 않고 취소");
  assert.equal(w.sheet.filter((x) => x.code === "'1355-2").length, 1, "글자 코드(' 붙음)로 다시 넣음");
  assert.equal(w.sheet.find((x) => x.code === "9999-1").status, "요청", "멀쩡한 줄은 손대지 않음");

  const again = await scanPhotoRequests(w.fetchImpl, { endpoint: "SHEET" });
  assert.equal(again.plan.steps.length + again.fulfilled.length, 0, "두 번 돌려도 더 할 것 없음");
}

// 시트 쓰기가 중간에 실패해도 요청이 사라지지 않음 (날짜 코드: 먼저 넣고 닫음)
{
  const w = fakeWorld();
  const scan = await scanPhotoRequests(w.fetchImpl, { endpoint: "SHEET" });
  let n = 0;
  const flaky = async (url, opts = {}) => {
    if (String(url) === "SHEET" && opts.method === "POST" && JSON.parse(opts.body).action === "close" && JSON.parse(opts.body).reason === "취소" && n++ === 0) return { ok: false, status: 500, json: async () => ({}) };
    return w.fetchImpl(url, opts);
  };
  const r = await applyPhotoRequestCleanup(flaky, scan, { endpoint: "SHEET" });
  assert.equal(r.failed.length, 1);
  assert.ok(w.open().some((x) => x.code === "1355-2"), "1355-2 요청은 남아 있음");
}

// 12-10 상품 현황 › 사진요청보기 에 정리 띠가 붙음
{
  const fs = await import("node:fs");
  const box = fs.readFileSync(new URL("../src/app/productPhotoBox.mjs", import.meta.url), "utf8");
  assert.match(box, /data-pp-cleanup/);
  assert.match(box, /photoRequestCleanupPanel\.mjs\?v=20261210-prc1/);
  // 12-10 정리 뒤 남은 요청이 있으면 주문서 세션에 사진 채우기 요청 (보드 PHOTO_REQ_MENT)
  assert.match(box, /code: "PHOTO_REQ_MENT"/);
  assert.match(box, /if \(st\.req\.records\.length\) askOrderSession/);
}

console.log("photoRequestCleanup ok");
