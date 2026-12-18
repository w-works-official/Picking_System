import assert from "node:assert/strict";
import { noUiZoom } from "./helpers/uiZoom.mjs";
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const staffOptionRaw = "14K 옵션 기본 no ball 설명 참고: 크리스탈/M";
const currentVendorRaw = "001-VENDOR-TEST//ㅁhidden";
const snapshotVendorRaw = "SNAP/VENDOR//TEST//ㅁhidden";
const maliciousVendorCode = '<img src=x onerror="window.__vendorRawExecuted=true"> & VENDOR';
const maliciousVendorRaw = `${maliciousVendorCode}//ㅁhidden`;
const maliciousSupplierRaw = '<img src=x onerror="window.__supplierRawExecuted=true"> & SUPPLIER';
const maliciousOrderer = '<img src=x onerror="window.__ordererExecuted=true"> & 주문자';
const longOrderer = "박같은상품다른주문자이름이아주길어도전체표시검증";
const orBadgeFixtureItems = [
  ["R-OR-GPA", "GPA-3-191", "3-오르 [40]", true],
  ["R-OR-GPB", "GPB-1-019", "0-오르 [ 1 ]", true],
  ["R-OR-BARE", "[GPA]", "오르", true],
  ["R-OR-OTHER", "GPA-3-191", "0-베니스톤 [ 28 ]", false],
  ["R-OR-NONGOLD", "BP-1-019", "오르", false],
  ["R-OR-DECOY", "GPA-3-191", "0-베니스톤 [ 28 ]", false],
].map(([rowId, ownCode, supplier, expectedBadge], index) => ({
  expectedBadge,
  raw: {
    ord_no: "O-OR", sellpia_order_item_no: rowId, item_no: `${index + 1}_${rowId}`, sort_order: index + 1,
    p_code: "OR-SAME-SKU", p_dpcode: ownCode, p_name: "오르 이름은 분류 근거 아님", p_option: "실버/S",
    p_location: "오르 위치", o_shop_memo: "오르 메모", qty: 1, sellpia_supplier_cell_raw: supplier,
  },
}));
const photoFixtures = {
  "SAME-SKU": { width: 600, height: 800 },
  LEGACY: { width: 800, height: 600 },
  "PICK-SKU": { width: 600, height: 600 },
  "OR-SAME-SKU": { width: 600, height: 600 },
};

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};

const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://local.test").pathname);
    const requested = pathname === "/" ? "/index.html" : pathname;
    const file = path.resolve(root, `.${requested}`);
    if (!file.startsWith(root)) throw new Error("outside root");
    response.writeHead(200, { "content-type": contentTypes[path.extname(file)] || "application/octet-stream" });
    response.end(await readFile(file));
  } catch {
    response.writeHead(404);
    response.end("not found");
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();

const launchOptions = { headless: true };
if (process.env.PLAYWRIGHT_EXECUTABLE_PATH) {
  launchOptions.executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH;
}
let browser;
let context;
try {
browser = await chromium.launch(launchOptions);
context = await browser.newContext({
  viewport: { width: 1600, height: 1000 },
  timezoneId: "Asia/Seoul",
  serviceWorkers: "block",
});
await noUiZoom(context);
const page = await context.newPage();
await page.clock.install({ time: new Date("2026-10-01T12:00:00+09:00") });
const pageErrors = [];
const supabaseNetworkAttempts = { blocked: 0, mockedPhotos: 0, storage: 0, api: 0 };
const consoleErrors = [];
const failedRequests = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
page.on("requestfailed", (request) => failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
await page.addInitScript(() => {
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input, options = {}) => {
    const url = String(typeof input === "string" ? input : input.url);
    if (url.includes("/rpc/picking_")) {
      const body = JSON.parse(options.body || "{}");
      if (url.endsWith("/picking_login_v1") && body.p_password !== "fixture-only") {
        return new Response(JSON.stringify({ authenticated: false, error_code: "invalid_credentials" }));
      }
      return new Response(JSON.stringify({
        authenticated: true, logged_out: true, session_token: "a".repeat(64), expires_at: "2030-01-01T00:00:00Z",
      }));
    }
    return originalFetch(input, options);
  };
  window.__xlsxUploadMatrix = [
    ["셀피아 SKU", "입고예정일", "자사코드"],
    ["UPLOADED-SKU", "2026-10-18", "UPLOADED-OWN"],
  ];
  window.XLSX = {
    read() {
      return { SheetNames: ["입고예정일"], Sheets: { 입고예정일: {} } };
    },
    utils: {
      sheet_to_json() { return window.__xlsxUploadMatrix; },
      book_new() { return { SheetNames: [], Sheets: {} }; },
      aoa_to_sheet(values) { return { __values: values }; },
      book_append_sheet(workbook, worksheet, name) {
        workbook.SheetNames.push(name);
        workbook.Sheets[name] = worksheet;
      },
    },
    writeFile(workbook, filename) {
      window.__xlsxDownload = { workbook, filename };
    },
  };
});
await page.route("**/*", async (route) => {
  const url = new URL(route.request().url());
  if (url.hostname === "supabase.co" || url.hostname.endsWith(".supabase.co")) {
    if (url.pathname.startsWith("/storage/v1/")) {
      supabaseNetworkAttempts.storage += 1;
      const imageCode = decodeURIComponent(url.pathname.split("/").at(-1))
        .replace(/\.jpg$/, "").replace(/\.__priority$/, "");
      const fixture = photoFixtures[imageCode];
      if (fixture && route.request().resourceType() === "image") {
        supabaseNetworkAttempts.mockedPhotos += 1;
        await route.fulfill({
          contentType: "image/svg+xml",
          body: `<svg xmlns="http://www.w3.org/2000/svg" width="${fixture.width}" height="${fixture.height}" viewBox="0 0 ${fixture.width} ${fixture.height}"><rect width="100%" height="100%" fill="#e2e8f0"/><rect x="0" y="0" width="${fixture.width}" height="24" fill="#2563eb"/><rect x="0" y="${fixture.height - 24}" width="${fixture.width}" height="24" fill="#16a34a"/></svg>`,
        });
        return;
      }
    } else supabaseNetworkAttempts.api += 1;
    supabaseNetworkAttempts.blocked += 1;
    await route.abort();
    return;
  }
  if (url.hostname === "127.0.0.1" && url.port === String(port)) {
    await route.continue();
    return;
  }
  await route.abort();
});
await page.route("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js", async (route) => {
  await route.fulfill({ contentType: "text/javascript", body: "/* test uses the init-script XLSX stub */" });
});
await page.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2", async (route) => {
  await route.fulfill({
    contentType: "text/javascript",
    body: `
      window.__supabaseCalls = [];
      const base = { custom_required_at: "2026-09-28T03:00:00Z", custom_ordered_on: null, custom_received_on: null, custom_cancelled_at: null, inbound_expected_date: null, inbound_expected_source: null, internal_memo: null };
      window.__tables = {
        orders: [
          { ord_no: "O-P", inv_no: "6890123456789", receipt_date: "2026-10-01", sort_order: 1, receiver: "테스트", orderer: "새등록주문자", seller: "스마트스토어" },
          { ord_no: "O-OR", inv_no: "6890123456790", receipt_date: "2026-10-01", sort_order: 2, receiver: "배지검증", orderer: "탭조회후등록주문자", seller: "오르" },
          { ord_no: "O-1", receipt_date: "2026-09-28", orderer: "  김주문  " },
          { ord_no: "O-2", receipt_date: "2026-09-27", orderer: ${JSON.stringify(longOrderer)} },
          { ord_no: "O-M", receipt_date: "2026-09-26", orderer: "원천행없는주문자" },
          { ord_no: "O-3", receipt_date: "2026-09-25", orderer: ${JSON.stringify(maliciousOrderer)} },
          { ord_no: "O-5", receipt_date: "2026-09-24", orderer: "   " }
        ],
        order_item_operations: [
          { ...base, operation_id: "op-before", ord_no: "O-1", sellpia_order_item_no: "R-1", item_no: "1_R-1", sellpia_product_code_snapshot: "OLD", arbitrary_field_raw_snapshot: "OLD-VENDOR-SNAPSHOT", product_name_snapshot: "예전 상품", supplier_cell_raw_snapshot: "예전 매입처", internal_memo: "8바 입고 예정, 주문 확인" },
          { ...base, operation_id: "op-missing", ord_no: "O-M", sellpia_order_item_no: "R-M", item_no: "1_R-M", custom_ordered_on: "2026-09-29", inbound_expected_date: "2026-10-05", inbound_expected_source: "sku_schedule", sellpia_product_code_snapshot: "SNAP", own_code_snapshot: "SNAP-OWN", arbitrary_field_raw_snapshot: ${JSON.stringify(snapshotVendorRaw)}, product_name_snapshot: "스냅 상품", product_option_snapshot: "스냅 옵션", supplier_cell_raw_snapshot: "0-스냅매입처 [ 9 ]" },
          { ...base, operation_id: "op-manual-clear", ord_no: "O-2", sellpia_order_item_no: "R-2", item_no: "1_R-2", custom_ordered_on: "2026-09-30", inbound_expected_source: "manual", inbound_expected_date: null, internal_memo: "4바" },
          { ...base, operation_id: "op-legacy", ord_no: "O-3", sellpia_order_item_no: "R-3", item_no: "1_R-3", custom_ordered_on: "2026-09-30" },
          { ...base, operation_id: "op-received", ord_no: "O-4", sellpia_order_item_no: "R-4", item_no: "1_R-4", custom_received_on: "2026-10-01" },
          { ...base, operation_id: "op-cancelled", ord_no: "O-5", sellpia_order_item_no: "R-5", item_no: "1_R-5", custom_cancelled_at: "2026-10-01T04:00:00Z" }
        ],
        order_items: [
          { ord_no: "O-P", sellpia_order_item_no: "R-P", item_no: "1_R-P", sort_order: 1, p_code: "PICK-SKU", p_dpcode: "PICK-OWN", p_name: "피킹 주문제작 상품", p_option: "테스트 옵션", p_location: "A-1", qty: 1 },
          { ord_no: "O-1", sellpia_order_item_no: "R-1", item_no: "9_R-1", p_code: "SAME-SKU", p_dpcode: "OWN-1", p_name: "아트피어스 현재 상품 1", p_option: ${JSON.stringify(staffOptionRaw)}, qty: 0, o_amount: 99, sellpia_supplier_cell_raw: "0-베니스톤 [ 28 ]", sellpia_arbitrary_field_raw: ${JSON.stringify(currentVendorRaw)} },
          { ord_no: "O-2", sellpia_order_item_no: "R-2", item_no: "1_R-2", p_code: "SAME-SKU", p_dpcode: "OWN-2", p_name: "현재 상품 2", p_option: "골드 / 6mm 큐빅", o_amount: "3", sellpia_supplier_cell_raw: "0-세븐피어싱 [ 1 ]", sellpia_outbound_confirmed_date: "2026-10-08" },
          { ord_no: "O-3", sellpia_order_item_no: "R-3", item_no: "1_R-3", p_code: "LEGACY", p_dpcode: "OWN-3", p_name: "레거시 상품", p_option: "반지 8호", sellpia_supplier_cell_raw: "0-베니스톤 [ 28 ]", sellpia_arbitrary_field_raw: ${JSON.stringify(maliciousVendorRaw)}, sellpia_outbound_confirmed_date: "2026-10-09" },
          { ord_no: "O-LONLY", sellpia_order_item_no: "R-LONLY", item_no: "1_R-LONLY", p_code: "LEGACY-ONLY", p_dpcode: "OWN-LONLY", p_name: "operation 없는 셀피아 일정", sellpia_supplier_cell_raw: "0-신규매입처 [ 7 ]", sellpia_outbound_confirmed_date: "2026-10-11" },
          ${orBadgeFixtureItems.map(({ raw }) => JSON.stringify(raw)).join(",\n          ")}
        ],
        sku_inbound_schedules: [
          { sellpia_sku: "LEGACY-ONLY", inbound_expected_date: "2026-10-07", own_code: "OWN-LONLY", created_at: "2026-10-01T01:00:00Z", updated_at: "2026-10-01T01:00:00Z" }
        ]
      };
      function query(table) {
        const state = { table, mode: "select", payload: null, filters: [], notNull: "" };
        let proxy;
        proxy = new Proxy({}, {
          get(_target, prop) {
            if (prop === "then") return (resolve) => {
              let rows = [...(window.__tables[table] || [])];
              for (const [kind, column, value] of state.filters) {
                if (kind === "eq") rows = rows.filter((row) => row[column] === value);
                if (kind === "in") rows = rows.filter((row) => value.includes(row[column]));
              }
              if (state.notNull) rows = rows.filter((row) => row[state.notNull] !== null && row[state.notNull] !== undefined);
              if (state.mode === "update") {
                rows.forEach((row) => Object.assign(row, state.payload));
              }
              if (state.mode === "insert") {
                const inserted = { operation_id: "generated-" + Date.now(), ...state.payload };
                (window.__tables[table] ||= []).push(inserted);
                rows = [inserted];
              }
              if (state.mode === "upsert") {
                const payload = Array.isArray(state.payload) ? state.payload : [state.payload];
                rows = payload.map((value) => {
                  const existing = (window.__tables[table] ||= []).find((row) => row.sellpia_sku === value.sellpia_sku);
                  if (existing) return Object.assign(existing, value, { updated_at: new Date().toISOString() });
                  const inserted = { created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...value };
                  window.__tables[table].push(inserted);
                  return inserted;
                });
              }
              resolve({ data: structuredClone(rows), error: null });
            };
            return (...args) => {
              window.__supabaseCalls.push({ table, method: String(prop), args });
              if (prop === "eq") state.filters.push(["eq", args[0], args[1]]);
              if (prop === "in") state.filters.push(["in", args[0], args[1]]);
              if (prop === "not" && args[1] === "is" && args[2] === null) state.notNull = args[0];
              if (prop === "update") { state.mode = "update"; state.payload = args[0]; }
              if (prop === "insert") { state.mode = "insert"; state.payload = args[0]; }
              if (prop === "upsert") { state.mode = "upsert"; state.payload = structuredClone(args[0]); }
              return proxy;
            };
          }
        });
        return proxy;
      }
      window.supabase = { createClient() {
        return {
          from: (table) => query(table),
          rpc: () => Promise.resolve({ data: [], error: null }),
          storage: { from: () => ({ download: () => Promise.resolve({ data: null, error: new Error("mock empty") }), list: () => Promise.resolve({ data: [], error: null }) }) }
        };
      }};
    `,
  });
});

  await page.goto(`http://127.0.0.1:${port}/index.html?write=1`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#picking-login-form");
  assert.equal(await page.locator("#app").isVisible(), false);
  assert.equal(await page.evaluate(() => window.__supabaseCalls.length), 0, "no dataset request before login");
  await page.locator('[name="username"]').fill("demo");
  await page.locator('[name="password"]').fill("wrong");
  await page.locator('#picking-login-form [type="submit"]').click();
  await page.waitForFunction(() => document.getElementById("picking-login-status").textContent.includes("비밀번호"));
  assert.equal(await page.locator("#app").isVisible(), false);
  await page.locator('[name="password"]').fill("fixture-only");
  await page.locator('#picking-login-form [type="submit"]').click();
  await page.waitForSelector('[data-app-tab="custom-orders"]');
  try {
    await page.waitForSelector('.picking-item-card[data-order-group="O-P"]', { timeout: 10000 });
  } catch (error) {
    const diagnostics = await page.evaluate(() => ({
      title: document.title,
      bodyText: document.body.innerText.slice(0, 600),
      supabaseCalls: JSON.stringify(window.__supabaseCalls?.map(({ table, method, args }) => ({ table, method, args }))),
      mockOrders: window.__tables?.orders,
      tabMarkup: [...document.querySelectorAll("[data-app-tab]")].map((node) => ({
        tab: node.dataset.appTab,
        active: node.classList.contains("active"),
      })),
    }));
    console.error("customOrderUi.browser.test initial picking card diagnostics", {
      diagnostics,
      pageErrors,
      consoleErrors,
      localFailedRequests: failedRequests.filter(({ url }) => url.startsWith(`http://127.0.0.1:${port}/`)),
    });
    throw error;
  }
  const assertOrBadges = async (rowClass, optionTag) => {
    const fixtureRows = page.locator(`${rowClass}[data-order-group="O-OR"]`);
    assert.equal(await fixtureRows.count(), orBadgeFixtureItems.length);
    assert.equal(await fixtureRows.locator(".or-supplier-badge").count(), 3, "only three gold items with literal Or suppliers receive badges");
    for (const { raw, expectedBadge } of orBadgeFixtureItems) {
      const row = page.locator(`${rowClass}[data-order-group="O-OR"][data-item-no="${raw.item_no}"]`);
      assert.equal(await row.locator(".or-supplier-badge").count(), expectedBadge ? 1 : 0, `${rowClass}: ${raw.item_no} must classify only its own supplier`);
      assert.equal(await row.locator(".picking-option-heading").count(), expectedBadge ? 1 : 0, "nonmatching option markup must remain unchanged");
      assert.equal(await row.locator(`${optionTag}.option`).textContent(), "실버/S", "the existing cleaned option must remain unchanged");
      if (expectedBadge) {
        const heading = row.locator(".picking-option-heading");
        assert.deepEqual(await heading.evaluate((node) => [...node.children].map((child) => child.tagName)), [optionTag.toUpperCase(), "SPAN"], "the badge must directly follow the option");
        assert.equal(await heading.locator(".or-supplier-badge").textContent(), "오르");
        const geometry = await heading.evaluate((node) => {
          const bounds = node.getBoundingClientRect();
          const option = node.children[0].getBoundingClientRect();
          const badge = node.children[1].getBoundingClientRect();
          return {
            badgeBesideOption: badge.left >= option.right - 1 && badge.top < option.bottom && badge.bottom > option.top,
            badgeFits: badge.left >= bounds.left - 1 && badge.right <= bounds.right + 1 && badge.top >= bounds.top - 1 && badge.bottom <= bounds.bottom + 1,
          };
        });
        assert.equal(geometry.badgeBesideOption, true, "Or badge must sit beside the product option");
        assert.equal(geometry.badgeFits, true, "Or badge must remain inside its option heading");
      }
    }
  };
  await page.click('#filter-bar [data-filter="todo"]');
  await assertOrBadges(".picking-item-card", "p");
  await page.click('#filter-bar [data-filter="gold"]');
  await assertOrBadges(".gold-item-row", "strong");
  await page.click('#filter-bar [data-filter="all"]');
  assert.equal(await page.locator('.picking-item-card[data-order-group="O-P"]').count(), 1);
  await page.fill("#search-input", "테스트");
  assert.equal(await page.locator("#search-input").inputValue(), "테스트", "normal keyboard search must remain immediate");
  await page.fill("#search-input", "6890123456789".repeat(3));
  await page.waitForFunction(() => document.getElementById("search-input")?.value === "");
  assert.equal(await page.locator('.picking-item-card[data-order-group="O-P"]').count(), 1, "a repeated scanner payload must resolve to the matching invoice once");
  await page.fill("#search-input", "6890123456789");
  await page.waitForFunction(() => document.getElementById("search-input")?.value === "");
  await page.fill("#jump-invoice-input", "6890123456789".repeat(2));
  await page.waitForFunction(() => document.getElementById("jump-invoice-input")?.value === "6890123456789");
  const before = await page.evaluate(() => window.__supabaseCalls.filter((entry) => entry.table === "order_item_operations" && entry.method === "not").length);
  assert.equal(before, 0, "custom-order workspace query must not run before the tab opens");
  const ordererLookupCount = () => page.evaluate(() => window.__supabaseCalls.filter((entry) => entry.table === "orders" && entry.method === "select" && entry.args[0] === "ord_no,orderer").length);
  assert.equal(await ordererLookupCount(), 0, "orderer lookup must lazy-load with the custom-order workspace");

  let pickingCard = page.locator('.picking-item-card[data-order-group="O-P"]');
  assert.match(await pickingCard.textContent(), /스마트스토어/);
  assert.match(await pickingCard.textContent(), /A-1/);
  await pickingCard.locator('[data-action="custom-order-toggle"]').check();
  await page.waitForFunction(() => window.__tables.order_item_operations.some((row) => row.ord_no === "O-P" && row.custom_required_at));
  pickingCard = page.locator('.picking-item-card[data-order-group="O-P"]');
  assert.equal(await pickingCard.locator('[data-action="custom-order-toggle"]').isChecked(), true);
  await pickingCard.locator('[data-action="custom-order-toggle"]').click();
  await page.waitForFunction(() => window.__tables.order_item_operations.some((row) => row.ord_no === "O-P" && row.custom_required_at === null));
  pickingCard = page.locator('.picking-item-card[data-order-group="O-P"]');
  await pickingCard.locator('[data-action="custom-order-memo-input"]').fill("내부 제작 메모");
  await pickingCard.locator('[data-action="custom-order-memo-save"]').click();
  await page.waitForFunction(() => window.__tables.order_item_operations.some((row) => row.ord_no === "O-P" && row.internal_memo === "내부 제작 메모"));
  pickingCard = page.locator('.picking-item-card[data-order-group="O-P"]');
  await pickingCard.locator('[data-action="custom-order-toggle"]').check();
  assert.deepEqual(await pickingCard.locator(".picking-custom-order").evaluate((node) => [...node.children].map((child) => child.className)), [
    "custom-order-check",
    "custom-order-memo-inline",
    "custom-order-status status-before_order",
  ], "picking controls must be ordered as checkbox, memo, then status badge");
  pickingCard = page.locator('.picking-item-card[data-order-group="O-P"]');
  await pickingCard.locator('[data-action="custom-order-toggle"]').click();
  await page.waitForFunction(() => document.getElementById("toast")?.textContent.includes("주문제작 탭에서 취소"));
  pickingCard = page.locator('.picking-item-card[data-order-group="O-P"]');
  assert.equal(await pickingCard.locator('[data-action="custom-order-toggle"]').isChecked(), true, "memo-bearing workflow must refuse direct uncheck");

  await page.click('[data-app-tab="custom-orders"]');
  await page.waitForFunction(() => document.getElementById("custom-orders-count")?.textContent.includes("전체 7건"));
  assert.equal(await page.locator("#custom-orders-panel").isVisible(), true);
  assert.equal(await page.locator("#picking-panel").isVisible(), false);
  assert.equal(await page.locator("#custom-orders-status").inputValue(), "active");
  assert.deepEqual(await page.locator("#custom-orders-status option").evaluateAll((nodes) => nodes.map((node) => node.value)), [
    "active", "before_order", "ordered", "received", "cancelled", "all",
  ], "waiting must not be offered as a separate status");
  assert.equal(await page.locator("#custom-orders-sort").inputValue(), "supplier_asc");
  assert.deepEqual(await page.locator("#custom-orders-sort option").evaluateAll((nodes) => nodes.map((node) => node.value)), [
    "supplier_asc", "supplier_desc", "required_desc", "manual",
  ]);
  const layout = await page.evaluate(() => {
    const panel = document.getElementById("custom-orders-panel");
    const toolbar = document.querySelector(".custom-orders-toolbar");
    const status = document.getElementById("custom-orders-status");
    const firstEntry = document.querySelector(".custom-order-supplier-group, .custom-order-row");
    return {
      panelRows: getComputedStyle(panel).gridTemplateRows.split(" ").length,
      listGridRow: getComputedStyle(document.getElementById("custom-orders-list")).gridRowStart,
      toolbarHeight: toolbar.getBoundingClientRect().height,
      statusHeight: status.getBoundingClientRect().height,
      gapToFirstRow: firstEntry.getBoundingClientRect().top - toolbar.getBoundingClientRect().bottom,
    };
  });
  assert.equal(layout.panelRows, 6, "custom-order panel must allocate header/tabs/filters/SKU-manager/summary/list rows");
  assert.equal(layout.listGridRow, "6", "workflow list must explicitly occupy the final panel row");
  assert.ok(layout.toolbarHeight >= 48 && layout.toolbarHeight <= 60, `toolbar must match existing panel density (${layout.toolbarHeight}px)`);
  assert.equal(layout.statusHeight, 32, `filter controls must match the existing 32px form-control height (${layout.statusHeight}px)`);
  assert.ok(layout.gapToFirstRow < 70, `list must start directly below its summary (${layout.gapToFirstRow}px)`);
  assert.match(await page.locator("#custom-orders-count").textContent(), /^5건 \/ 전체 7건$/);
  assert.equal(await page.locator(".custom-order-row").count(), 5);
  assert.equal(await page.locator(".custom-order-slip-card").count(), 5, "workflow rows must use the new order-slip layout");
  assert.equal(await page.locator(".custom-order-row .workflow-row-badge.danger").count(), 1);
  assert.match(await page.locator('[data-operation-id="op-missing"]').textContent(), /스냅 상품/);
  assert.match(await page.locator('[data-operation-id="op-manual-clear"]').textContent(), /수동 · 삭제됨/);
  assert.match(await page.locator('[data-operation-id="op-legacy"]').textContent(), /셀피아/);
  assert.equal(await page.locator('[data-operation-id="op-before"] .custom-order-product-photo img').count(), 1, "custom-order workflow must show the product photo");
  const ordererLabel = (operationId) => page.locator(`[data-operation-id="${operationId}"] .custom-order-orderer`);
  assert.equal(await ordererLabel("op-before").textContent(), "주문자 김주문");
  assert.equal(await ordererLabel("op-manual-clear").textContent(), `주문자 ${longOrderer}`, "same-SKU orders must retain separate current orderers from outside the selected picking date");
  assert.equal(await ordererLabel("op-missing").textContent(), "주문자 원천행없는주문자", "a missing product row must not hide the current orderer");
  assert.equal(await ordererLabel("op-legacy").textContent(), `주문자 ${maliciousOrderer}`);
  assert.equal(await ordererLabel("op-legacy").locator("*").count(), 0, "orderer markup must stay literal text");
  assert.equal(await page.evaluate(() => window.__ordererExecuted), undefined, "orderer text must never execute an event handler");
  assert.equal(await ordererLookupCount(), 1, "the initial custom workspace must batch its orderers in one request");
  await page.selectOption("#custom-orders-status", "received");
  assert.equal(await ordererLabel("op-received").textContent(), "주문자 미확인", "an absent order must stay visibly unavailable");
  await page.selectOption("#custom-orders-status", "cancelled");
  assert.equal(await ordererLabel("op-cancelled").textContent(), "주문자 미확인", "a blank orderer must stay visibly unavailable");
  await page.selectOption("#custom-orders-status", "active");

  const slipFacts = async (operationId) => page.locator(`[data-operation-id="${operationId}"] .custom-order-slip-facts`).evaluate((node) => (
    Object.fromEntries([...node.children].map((fact) => [fact.querySelector("dt").textContent.trim(), fact.querySelector("dd").textContent.trim()]))
  ));
  assert.deepEqual(await slipFacts("op-before"), { 옵션: "크리스탈/M", 바길이: "8바", 업체상품코드: "001-VENDOR-TEST", 수량: "0개" }, "the ArtPierce example must use normalized option, memo length and the shortened current code");
  assert.deepEqual(await slipFacts("op-missing"), { 옵션: "스냅 옵션", 바길이: "확인 필요", 업체상품코드: "SNAP/VENDOR//TEST", 수량: "확인 필요" }, "a missing source row must retain its vendor-code snapshot and literal generic slashes");
  assert.deepEqual(await slipFacts("op-manual-clear"), { 옵션: "골드 / 6mm 큐빅", 바길이: "4바", 업체상품코드: "미수집", 수량: "3개" }, "same-SKU siblings must retain independent memo bar lengths and quantities");
  assert.deepEqual(await slipFacts("op-legacy"), { 옵션: "반지 8호", 바길이: "확인 필요", 업체상품코드: maliciousVendorCode, 수량: "확인 필요" });
  const vendorCodeFact = (operationId) => page.locator(`[data-operation-id="${operationId}"] .custom-order-slip-facts div`).filter({ has: page.locator("dt", { hasText: "업체상품코드" }) }).locator("dd");
  assert.equal(await vendorCodeFact("op-before").getAttribute("title"), currentVendorRaw, "a shortened supplier code must retain its complete raw value in the title");
  assert.equal(await vendorCodeFact("op-missing").getAttribute("title"), snapshotVendorRaw);
  assert.equal(await vendorCodeFact("op-legacy").getAttribute("title"), maliciousVendorRaw, "malicious-looking raw text must stay literal even in its title");
  assert.equal(await page.locator('[data-operation-id="op-before"] .custom-order-slip-facts dd').first().getAttribute("title"), staffOptionRaw, "option title must preserve raw label text");
  assert.equal(await vendorCodeFact("op-before").evaluate((node) => node.classList.contains("is-unavailable")), false);
  assert.equal(await vendorCodeFact("op-missing").evaluate((node) => node.classList.contains("is-unavailable")), false);
  assert.equal(await vendorCodeFact("op-manual-clear").evaluate((node) => node.classList.contains("is-unavailable")), true);
  assert.notEqual((await slipFacts("op-manual-clear")).업체상품코드, "OWN-2", "an own code must never be inferred as the vendor code");
  assert.equal(await vendorCodeFact("op-legacy").locator("*").count(), 0, "raw vendor text containing markup must not create HTML elements");
  assert.equal(await page.evaluate(() => window.__vendorRawExecuted), undefined, "raw vendor text must never execute an event handler");
  assert.equal(await page.locator('[data-operation-id="op-before"] .custom-order-slip-quantity strong').textContent(), "0개", "a real zero quantity must not fall through to another source field or default to one");
  assert.equal(await page.locator('[data-operation-id="op-manual-clear"] .custom-order-slip-quantity strong').textContent(), "3개", "legacy o_amount quantities must remain visible");
  for (const operationId of ["op-missing", "op-legacy"]) {
    assert.match(await page.locator(`[data-operation-id="${operationId}"] .custom-order-slip-quantity`).textContent(), /수량\s+확인 필요/);
  }
  assert.equal(await page.locator(".custom-order-slip-facts dd.is-unavailable").filter({ hasText: "미수집" }).count(), 2, "only missing raw vendor codes must stay visibly uncollected");
  assert.equal(await page.locator('[data-operation-id="op-before"] .custom-order-slip-management [data-custom-order-field]').count(), 4, "management must retain three editable dates and its memo");
  assert.equal(await page.locator('[data-operation-id="op-before"] .custom-order-slip-management [data-custom-order-action]').count(), 3, "management must retain the workflow actions");
  for (const card of await page.locator(".custom-order-slip-card").all()) {
    const primary = card.locator(".custom-order-row-primary");
    const management = card.locator(".custom-order-slip-management");
    assert.equal(await primary.locator(".custom-order-product-photo, .custom-order-supplier, .custom-order-slip-facts, .custom-order-slip-quantity").count(), 4, "the left capture area must retain the photo, supplier, order facts and quantity");
    assert.equal(await primary.locator("input, button, .custom-order-status, .workflow-row-badge, .custom-order-slip-source, .custom-order-row-dates, .custom-order-row-memo, .custom-order-orderer").count(), 0, "the left capture area must exclude internal dates, memo, actions, status, source warnings and buyer names");
    assert.equal(await management.locator(".custom-order-slip-management-heading .custom-order-orderer").count(), 1, "orderer names must appear only in the right management heading");
    assert.equal(await management.locator(".custom-order-slip-management-heading .custom-order-status").count(), 1, "workflow status must be inside the right management heading");
    assert.equal(await management.locator(".custom-order-row-dates, .custom-order-row-memo, .custom-order-row-actions, .custom-order-slip-source").count(), 4, "the right management area must retain dates, memo, actions and source details");
  }
  assert.equal(await page.locator(".custom-order-slip-management-heading .workflow-row-badge.danger").count(), 1, "a missing source warning must stay on the internal management side");

  const readSupplierOrder = () => page.locator(".custom-order-slip-card .custom-order-supplier").allTextContents();
  const readSupplierGroups = () => page.locator("#custom-orders-list > .custom-order-supplier-group").evaluateAll((groups) => groups.map((group) => ({
    supplier: group.dataset.customOrderSupplier,
    name: group.querySelector(".custom-order-supplier-group-head strong").textContent.trim(),
    summary: group.querySelector(".custom-order-supplier-group-head span").textContent.trim(),
    operationIds: [...group.querySelectorAll(".custom-order-supplier-group-items > .custom-order-slip-card")].map((card) => card.dataset.operationId),
    childClasses: [...group.children].map((child) => child.className),
    headingTag: group.querySelector(".custom-order-supplier-group-head").tagName,
    labelledBy: group.getAttribute("aria-labelledby"),
    headingId: group.querySelector(".custom-order-supplier-group-head").id,
  })));
  const assertGroupSummaries = async (expected) => {
    const groups = await readSupplierGroups();
    assert.deepEqual(groups.map(({ supplier, name, summary }) => [supplier, name, summary]), expected);
    for (const group of groups) {
      assert.deepEqual(group.childClasses, ["custom-order-supplier-group-head", "custom-order-supplier-group-items"], "each supplier section must have a compact header followed by its cards");
      assert.equal(group.headingTag, "H3", "supplier names must be semantic group headings");
      assert.ok(group.headingId && group.labelledBy === group.headingId, "each supplier section must be labelled by its own heading");
    }
    assert.equal(new Set(groups.map((group) => group.headingId)).size, groups.length, "supplier headings must have unique IDs");
    return groups;
  };
  const pickingOperationId = await page.evaluate(() => window.__tables.order_item_operations.find((row) => row.ord_no === "O-P").operation_id);
  const ascendingGroupSummaries = [
    ["0-베니스톤 [ 28 ]", "0-베니스톤 [ 28 ]", "2건 · 총 0개 · 수량 미확인 1건"],
    ["0-세븐피어싱 [ 1 ]", "0-세븐피어싱 [ 1 ]", "1건 · 총 3개"],
    ["0-스냅매입처 [ 9 ]", "0-스냅매입처 [ 9 ]", "1건 · 수량 미확인 1건"],
    ["", "매입처 미확인", "1건 · 총 1개"],
  ];
  const ascendingSuppliers = ["0-베니스톤 [ 28 ]", "0-베니스톤 [ 28 ]", "0-세븐피어싱 [ 1 ]", "0-스냅매입처 [ 9 ]", "매입처 미확인"];
  assert.deepEqual(await readSupplierOrder(), ascendingSuppliers, "the default workflow list must group suppliers alphabetically and keep missing suppliers last");
  const initialGroups = await assertGroupSummaries(ascendingGroupSummaries);
  assert.deepEqual(initialGroups.map((group) => group.operationIds), [["op-before", "op-legacy"], ["op-manual-clear"], ["op-missing"], [pickingOperationId]], "grouping must preserve every order row and use the current supplier before a stale snapshot");
  assert.equal(await page.locator('[data-operation-id="op-before"] .custom-order-slip-source summary').filter({ hasText: "SAME-SKU" }).count(), 1);
  assert.equal(await page.locator('[data-operation-id="op-manual-clear"] .custom-order-slip-source summary').filter({ hasText: "SAME-SKU" }).count(), 1, "separate orders sharing a SKU must remain separate workflow cards");
  await page.selectOption("#custom-orders-sort", "supplier_desc");
  assert.deepEqual(await readSupplierOrder(), ["0-스냅매입처 [ 9 ]", "0-세븐피어싱 [ 1 ]", "0-베니스톤 [ 28 ]", "0-베니스톤 [ 28 ]", "매입처 미확인"], "descending supplier sorting must also keep missing suppliers last");
  await assertGroupSummaries([ascendingGroupSummaries[2], ascendingGroupSummaries[1], ascendingGroupSummaries[0], ascendingGroupSummaries[3]]);
  await page.selectOption("#custom-orders-sort", "required_desc");
  assert.equal(await page.locator(".custom-order-supplier-group").count(), 0, "registration-date sorting must retain a flat list in global date order");
  assert.equal(await page.locator("#custom-orders-list > .custom-order-slip-card").count(), 5, "registration-date sorting must keep every card directly in the list");
  assert.equal(await page.locator(".custom-order-slip-card").first().getAttribute("data-operation-id"), pickingOperationId, "registration-date sorting must place the newly registered order first");
  await page.selectOption("#custom-orders-sort", "supplier_asc");
  assert.deepEqual(await readSupplierOrder(), ascendingSuppliers, "returning to supplier sorting must restore the default order");
  await assertGroupSummaries(ascendingGroupSummaries);

  const originalOption = staffOptionRaw;
  const sourceDetails = page.locator('[data-operation-id="op-before"] .custom-order-slip-source');
  assert.equal(await sourceDetails.getAttribute("open"), null);
  assert.match(await sourceDetails.locator("summary").textContent(), /SAME-SKU.*OWN-1/);
  await sourceDetails.locator("summary").click();
  assert.ok((await sourceDetails.textContent()).includes(originalOption), "the source detail must preserve the complete original option");
  assert.ok((await sourceDetails.textContent()).includes(currentVendorRaw), "the source detail must preserve the shortened supplier code's full original value");
  assert.equal(await page.evaluate(() => window.__tables.order_items.find((row) => row.ord_no === "O-1").sellpia_arbitrary_field_raw), currentVendorRaw, "rendering must leave the raw vendor field unchanged");

  for (const viewport of [{ width: 1920, height: 1000 }, { width: 1240, height: 1100 }]) {
    await page.setViewportSize(viewport);
    for (const card of await page.locator(".custom-order-slip-card").all()) {
      await card.scrollIntoViewIfNeeded();
      await card.locator(".custom-order-product-photo img").evaluate((image) => (
        image.complete ? undefined : new Promise((resolve) => {
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", resolve, { once: true });
        })
      ));
    }
    await page.waitForFunction(() => {
      const image = document.querySelector('[data-operation-id="op-missing"] .custom-order-product-photo img');
      return image.complete && getComputedStyle(image).visibility === "hidden";
    });
    for (const operationId of ["op-before", "op-legacy", pickingOperationId]) {
      const photo = page.locator(`[data-operation-id="${operationId}"] .custom-order-product-photo`);
      await photo.evaluate((node) => node.scrollIntoView({ block: "center", inline: "nearest" }));
      const naturalSize = await photo.locator("img").evaluate((image) => ({ width: image.naturalWidth, height: image.naturalHeight }));
      const screenshot = await photo.screenshot();
      const pixels = await page.evaluate(async ({ png, naturalSize }) => {
        const image = new Image();
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = reject;
          image.src = `data:image/png;base64,${png}`;
        });
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0);
        const innerWidth = canvas.width - 2;
        const innerHeight = canvas.height - 2;
        const scale = Math.min(innerWidth / naturalSize.width, innerHeight / naturalSize.height);
        const contentWidth = naturalSize.width * scale;
        const contentHeight = naturalSize.height * scale;
        const top = 1 + (innerHeight - contentHeight) / 2;
        const pixel = (x, y) => [...context.getImageData(Math.floor(x), Math.floor(y), 1, 1).data].slice(0, 3);
        return {
          width: canvas.width,
          height: canvas.height,
          topStripe: pixel(canvas.width / 2, top + 12 * scale),
          bottomStripe: pixel(canvas.width / 2, top + contentHeight - 12 * scale),
          sideMargin: contentWidth < innerWidth - 10 ? pixel(5, canvas.height / 2) : null,
        };
      }, { png: screenshot.toString("base64"), naturalSize });
      const screen = `${viewport.width}x${viewport.height}`;
      assert.ok(Math.abs(pixels.width - 240) <= 1, `${screen}: ${operationId} rendered frame must have fixed width (screenshot rounds fractional coordinates)`);
      assert.ok(Math.abs(pixels.height - 180) <= 1, `${screen}: ${operationId} rendered frame must have the requested 4:3 ratio (screenshot rounds fractional coordinates)`);
      assert.deepEqual(pixels.topStripe, [37, 99, 235], `${screen}: ${operationId} must display the original image's top edge`);
      assert.deepEqual(pixels.bottomStripe, [22, 163, 74], `${screen}: ${operationId} must display the original image's bottom edge`);
      if (pixels.sideMargin) assert.deepEqual(pixels.sideMargin, [255, 255, 255], `${screen}: ${operationId} must letterbox the complete image without stretching it`);
    }
    await page.locator("#custom-orders-list").evaluate((list) => { list.scrollTop = 0; });
    const cardLayout = await page.evaluate(() => {
      const panel = document.getElementById("custom-orders-panel");
      const list = document.getElementById("custom-orders-list");
      const summary = document.querySelector(".custom-orders-summary");
      const groups = [...list.querySelectorAll(".custom-order-supplier-group")];
      const cards = [...list.querySelectorAll(".custom-order-slip-card")];
      const first = cards[0];
      const primary = first.querySelector(".custom-order-row-primary");
      const photo = first.querySelector(".custom-order-product-photo");
      const management = first.querySelector(".custom-order-slip-management");
      return {
        panelRows: getComputedStyle(panel).gridTemplateRows.split(" ").length,
        listGridRow: getComputedStyle(list).gridRowStart,
        listBottom: list.getBoundingClientRect().bottom,
        panelBottom: panel.getBoundingClientRect().bottom,
        gapFromSummary: groups[0].getBoundingClientRect().top - summary.getBoundingClientRect().bottom,
        firstWidth: first.clientWidth,
        primaryWidth: primary.getBoundingClientRect().width,
        managementWidth: management.getBoundingClientRect().width,
        primaryTop: primary.getBoundingClientRect().top,
        primaryRight: primary.getBoundingClientRect().right,
        managementTop: management.getBoundingClientRect().top,
        managementLeft: management.getBoundingClientRect().left,
        photoWidth: photo.getBoundingClientRect().width,
        photoHeight: photo.getBoundingClientRect().height,
        photoFit: getComputedStyle(photo.querySelector("img")).objectFit,
        groups: groups.map((group, index) => {
          const bounds = group.getBoundingClientRect();
          const heading = group.querySelector(".custom-order-supplier-group-head").getBoundingClientRect();
          const groupCards = [...group.querySelectorAll(".custom-order-slip-card")];
          const firstCard = groupCards[0].getBoundingClientRect();
          const lastCard = groupCards.at(-1).getBoundingClientRect();
          const previousLast = index ? groups[index - 1].getBoundingClientRect().bottom : null;
          return {
            supplier: group.dataset.customOrderSupplier,
            headingHeight: heading.height,
            headingBeforeCards: heading.bottom <= firstCard.top + 1,
            alignedWidth: Math.abs(heading.left - firstCard.left) <= 1 && Math.abs(heading.right - firstCard.right) <= 1,
            allCardsInside: groupCards.every((card) => {
              const box = card.getBoundingClientRect();
              return box.left >= bounds.left - 1 && box.right <= bounds.right + 1 && box.top >= heading.bottom - 1 && box.bottom <= bounds.bottom + 1;
            }),
            followsPreviousGroup: previousLast === null || bounds.top >= previousLast - 1,
            finalCardInside: lastCard.bottom <= bounds.bottom + 1,
            clippedWidth: group.scrollWidth - group.clientWidth,
            geometry: { group: bounds.toJSON(), heading: heading.toJSON(), firstCard: firstCard.toJSON(), lastCard: lastCard.toJSON() },
          };
        }),
        cards: cards.map((card) => {
          const bounds = card.getBoundingClientRect();
          const slip = card.querySelector(".custom-order-row-primary").getBoundingClientRect();
          const controls = card.querySelector(".custom-order-slip-management").getBoundingClientRect();
          const orderer = card.querySelector(".custom-order-orderer");
          const ordererBounds = orderer.getBoundingClientRect();
          const ordererStyle = getComputedStyle(orderer);
          const quantity = card.querySelector(".custom-order-slip-quantity").getBoundingClientRect();
          const photo = card.querySelector(".custom-order-product-photo");
          const image = photo.querySelector("img");
          const photoBounds = photo.getBoundingClientRect();
          const imageBounds = image.getBoundingClientRect();
          const imageLoaded = image.complete && image.naturalWidth > 0;
          const facts = card.querySelector(".custom-order-slip-facts");
          const factBounds = facts.getBoundingClientRect();
          const factCells = [...facts.children];
          const firstFactTop = factCells[0].getBoundingClientRect().top;
          return {
            operationId: card.dataset.operationId,
            clippedWidth: card.scrollWidth - card.clientWidth,
            clippedHeight: card.scrollHeight - card.clientHeight,
            primaryRight: slip.right,
            alignedTop: Math.abs(slip.top - controls.top) <= 1,
            separatedHorizontally: slip.right <= controls.left + 1,
            ordererInsideManagement: ordererBounds.left >= controls.left && ordererBounds.right <= controls.right + 1 && ordererBounds.top >= controls.top && ordererBounds.bottom <= controls.bottom + 1,
            ordererFontSize: parseFloat(ordererStyle.fontSize),
            ordererFits: orderer.scrollWidth <= orderer.clientWidth + 1 && orderer.scrollHeight <= orderer.clientHeight + 1,
            ordererEllipsis: ordererStyle.textOverflow === "ellipsis",
            quantityInsideSlip: quantity.left >= slip.left && quantity.right <= slip.right + 1 && quantity.top >= slip.top && quantity.bottom <= slip.bottom + 1,
            quantityBesidePhoto: quantity.left >= photoBounds.right && (!imageLoaded || quantity.top < photoBounds.bottom),
            factsDisplay: getComputedStyle(facts).display,
            factLabels: factCells.map((fact) => fact.querySelector("dt").textContent.trim()),
            factsHorizontal: factCells.every((fact, index) => {
              const box = fact.getBoundingClientRect();
              const previous = index ? factCells[index - 1].getBoundingClientRect() : null;
              return Math.abs(box.top - firstFactTop) <= 1 && (!previous || previous.right <= box.left + 1);
            }),
            factsInsideSlip: factBounds.left >= slip.left && factBounds.right <= slip.right + 1 && factBounds.top >= slip.top && factBounds.bottom <= slip.bottom + 1,
            factContentFits: factCells.every((fact) => {
              const value = fact.querySelector("dd");
              const valueBounds = value.getBoundingClientRect();
              const overflowY = getComputedStyle(value).overflowY;
              return value.scrollWidth <= value.clientWidth + 1
                && (value.scrollHeight <= value.clientHeight + 1 || !["hidden", "clip"].includes(overflowY))
                && valueBounds.top + value.scrollHeight <= slip.bottom + 1;
            }),
            factSizes: factCells.map((fact) => {
              const value = fact.querySelector("dd");
              return { label: fact.querySelector("dt").textContent.trim(), width: value.clientWidth, contentWidth: value.scrollWidth, height: value.clientHeight, contentHeight: value.scrollHeight };
            }),
            factFonts: factCells.map((fact) => ({
              label: fact.querySelector("dt").textContent.trim(),
              available: !fact.classList.contains("is-unavailable") && !fact.querySelector("dd").classList.contains("is-unavailable"),
              size: parseFloat(getComputedStyle(fact.querySelector("strong") || fact.querySelector("dd")).fontSize),
            })),
            photoWidth: photoBounds.width,
            photoHeight: photoBounds.height,
            photoClippedHeight: photo.scrollHeight - photo.clientHeight,
            photoInsideSlip: photoBounds.left >= slip.left && photoBounds.right <= slip.right + 1 && photoBounds.top >= slip.top && photoBounds.bottom <= slip.bottom + 1,
            imageLoaded,
            imageVisibility: getComputedStyle(image).visibility,
            imageWidth: imageBounds.width,
            imageHeight: imageBounds.height,
            imageNaturalWidth: image.naturalWidth,
            imageNaturalHeight: image.naturalHeight,
            imageFit: getComputedStyle(image).objectFit,
            imageInsidePhoto: imageBounds.left >= photoBounds.left && imageBounds.right <= photoBounds.right + 1 && imageBounds.top >= photoBounds.top && imageBounds.bottom <= photoBounds.bottom + 1,
            controlsOutside: [...card.querySelectorAll("input, button, summary")].some((control) => {
              const box = control.getBoundingClientRect();
              return box.width && (box.left < bounds.left || box.right > bounds.right + 1 || box.top < bounds.top || box.bottom > bounds.bottom + 1);
            }),
          };
        }),
      };
    });
    const screen = `${viewport.width}x${viewport.height}`;
    assert.equal(cardLayout.panelRows, 6, `${screen}: panel must retain its six tracks`);
    assert.equal(cardLayout.listGridRow, "6", `${screen}: list must stay in the final grid row`);
    assert.ok(cardLayout.listBottom <= cardLayout.panelBottom + 1 && cardLayout.listBottom <= viewport.height, `${screen}: the list must end inside the visible panel`);
    assert.ok(cardLayout.gapFromSummary >= 0 && cardLayout.gapFromSummary < 24, `${screen}: supplier groups must start immediately below the summary`);
    assert.ok(cardLayout.primaryWidth > cardLayout.managementWidth && cardLayout.primaryWidth < cardLayout.firstWidth, `${screen}: the left capture area must be the larger of two card columns`);
    assert.ok(Math.abs(cardLayout.primaryTop - cardLayout.managementTop) <= 1, `${screen}: the capture area and management area must start at the same height`);
    assert.ok(cardLayout.primaryRight <= cardLayout.managementLeft + 1, `${screen}: management controls must sit to the right of the order slip`);
    assert.equal(cardLayout.photoWidth, 240, `${screen}: workflow product photos must use the enlarged fixed 15rem width`);
    assert.equal(cardLayout.photoHeight, 180, `${screen}: workflow product photos must use the fixed 4:3 frame height`);
    assert.equal(cardLayout.photoFit, "contain", `${screen}: photos must preserve the full product image`);
    assert.equal(cardLayout.groups.length, 4, `${screen}: every supplier must have one group heading`);
    for (const group of cardLayout.groups) {
      assert.ok(group.headingHeight > 0 && group.headingHeight <= 64, `${screen}: ${group.supplier} heading must remain compact (${group.headingHeight}px)`);
      assert.equal(group.headingBeforeCards, true, `${screen}: ${group.supplier} heading must precede its cards`);
      assert.equal(group.alignedWidth, true, `${screen}: ${group.supplier} heading must align with its cards`);
      assert.equal(group.allCardsInside, true, `${screen}: ${group.supplier} cards must stay inside their supplier section ${JSON.stringify(group.geometry)}`);
      assert.equal(group.followsPreviousGroup, true, `${screen}: ${group.supplier} section must follow the preceding supplier section`);
      assert.equal(group.finalCardInside, true, `${screen}: ${group.supplier} final card must fit inside its section`);
      assert.ok(group.clippedWidth <= 1, `${screen}: ${group.supplier} section must not clip horizontally`);
    }
    for (const card of cardLayout.cards) {
      assert.ok(card.clippedWidth <= 1, `${screen}: ${card.operationId} must not clip horizontal content (${card.clippedWidth}px)`);
      assert.ok(card.clippedHeight <= 1, `${screen}: ${card.operationId} must size itself to all content (${card.clippedHeight}px)`);
      assert.equal(card.alignedTop, true, `${screen}: ${card.operationId} must preserve a side-by-side split`);
      assert.equal(card.separatedHorizontally, true, `${screen}: ${card.operationId} management must remain right of its capture area`);
      assert.equal(card.ordererInsideManagement, true, `${screen}: ${card.operationId} the full orderer name must stay on the management side`);
      assert.equal(card.ordererFontSize, 12, `${screen}: ${card.operationId} orderer names must use the small .75rem font`);
      assert.equal(card.ordererFits, true, `${screen}: ${card.operationId} long orderer names must wrap without clipping`);
      assert.equal(card.ordererEllipsis, false, `${screen}: ${card.operationId} orderer names must not be ellipsized`);
      assert.ok(Math.abs(card.primaryRight - cardLayout.primaryRight) <= 1, `${screen}: ${card.operationId} must share a straight capture boundary with the other cards`);
      assert.equal(card.quantityInsideSlip, true, `${screen}: ${card.operationId} quantity must fit completely inside the capture area`);
      assert.equal(card.quantityBesidePhoto, true, `${screen}: ${card.operationId} quantity must stay beside its photo without wrapping below it`);
      assert.equal(card.factsDisplay, "grid", `${screen}: ${card.operationId} production facts must retain the horizontal grid`);
      assert.deepEqual(card.factLabels, ["옵션", "바길이", "업체상품코드", "수량"], `${screen}: ${card.operationId} facts must read in the staff-requested order`);
      assert.equal(card.factsHorizontal, true, `${screen}: ${card.operationId} all four production facts must align horizontally`);
      assert.equal(card.factsInsideSlip, true, `${screen}: ${card.operationId} the complete production strip must fit in the left capture area`);
      assert.equal(card.factContentFits, true, `${screen}: ${card.operationId} enlarged fact text must not clip within its cells ${JSON.stringify(card.factSizes)}`);
      for (const fact of card.factFonts.filter(({ available }) => available)) {
        const minimum = fact.label === "수량" ? 36 : fact.label === "업체상품코드" ? 24 : 28;
        assert.ok(fact.size >= minimum, `${screen}: ${card.operationId} ${fact.label} must remain large enough to read (${fact.size}px)`);
      }
      assert.equal(card.controlsOutside, false, `${screen}: ${card.operationId} controls must remain inside its card`);
      assert.equal(card.photoWidth, 240, `${screen}: ${card.operationId} photo width must stay fixed across image ratios`);
      assert.equal(card.photoHeight, 180, `${screen}: ${card.operationId} photo height must stay fixed across image ratios`);
      assert.ok(card.photoClippedHeight <= 1, `${screen}: ${card.operationId} photo wrapper must show its complete image height`);
      assert.equal(card.photoInsideSlip, true, `${screen}: ${card.operationId} photo must fit completely inside the capture area`);
      if (card.operationId === "op-missing") {
        assert.equal(card.imageLoaded, false, `${screen}: the missing-photo fixture must exercise the existing unavailable-photo path`);
        assert.equal(card.imageVisibility, "hidden", `${screen}: the unavailable image must finish its fallbacks safely`);
      } else {
        const expected = photoFixtures[card.operationId === "op-legacy" ? "LEGACY" : card.operationId === pickingOperationId ? "PICK-SKU" : "SAME-SKU"];
        assert.equal(card.imageLoaded, true, `${screen}: ${card.operationId} must load its local photo fixture`);
        assert.equal(card.imageNaturalWidth, expected.width);
        assert.equal(card.imageNaturalHeight, expected.height);
        assert.equal(card.imageWidth, 238, `${screen}: ${card.operationId} image element must fit the frame's inner width`);
        assert.equal(card.imageHeight, 178, `${screen}: ${card.operationId} image element must fit the frame's inner height`);
        assert.equal(card.imageInsidePhoto, true, `${screen}: ${card.operationId} image must not extend beyond its wrapper`);
        assert.equal(card.imageFit, "contain", `${screen}: ${card.operationId} must retain its complete photo`);
      }
    }
    const scrolledEnd = await page.locator("#custom-orders-list").evaluate((list) => {
      list.scrollTop = list.scrollHeight;
      const last = [...list.querySelectorAll(".custom-order-slip-card")].at(-1);
      return { lastBottom: last.getBoundingClientRect().bottom, listBottom: list.getBoundingClientRect().bottom, scrollTop: list.scrollTop };
    });
    assert.ok(scrolledEnd.scrollTop > 0, `${screen}: the test must exercise scrolling through multiple full-height cards`);
    assert.ok(scrolledEnd.lastBottom <= scrolledEnd.listBottom, `${screen}: the last card bottom must be reachable by scrolling`);
    await page.locator("#custom-orders-list").evaluate((list) => { list.scrollTop = 0; });
  }
  await page.setViewportSize({ width: 1600, height: 1000 });
  await sourceDetails.locator("summary").click();
  const barFact = (operationId) => page.locator(`[data-operation-id="${operationId}"] .custom-order-slip-facts div`).filter({ has: page.locator("dt", { hasText: "바길이" }) }).locator("dd");
  const rowMemo = () => page.locator('[data-operation-id="op-before"] [data-custom-order-field="internal_memo"]');
  for (const memo of ["8바아님", "6바→8바"]) {
    await rowMemo().fill(memo);
    await rowMemo().press("Tab");
    await page.waitForFunction((value) => window.__tables.order_item_operations.find((row) => row.operation_id === "op-before").internal_memo === value, memo);
    assert.equal(await barFact("op-before").textContent(), "확인 필요", "ambiguous or negated memo length must display a warning instead of guessing");
    assert.equal(await barFact("op-before").evaluate((node) => node.classList.contains("is-unavailable")), true);
    assert.equal((await slipFacts("op-manual-clear")).바길이, "4바", "editing one same-SKU row must not change its sibling's memo display");
  }
  await rowMemo().fill("8바 입고 예정, 주문 확인");
  await rowMemo().press("Tab");
  await page.waitForFunction(() => window.__tables.order_item_operations.find((row) => row.operation_id === "op-before").internal_memo === "8바 입고 예정, 주문 확인");
  assert.equal((await slipFacts("op-before")).바길이, "8바", "unrelated schedule and confirmation text must not erase an explicit memo length");
  assert.equal(await page.evaluate(() => window.__tables.order_items.find((row) => row.ord_no === "O-1").p_option), staffOptionRaw, "memo editing must leave raw Sellpia options unchanged");

  const statusColors = {};
  const statusFills = {
    before_order: "rgb(252, 231, 243)", ordered: "rgb(254, 243, 199)",
    received: "rgb(220, 252, 231)", cancelled: "rgb(241, 245, 249)",
  };
  for (const width of [1920, 1240]) {
    await page.setViewportSize({ width, height: 1100 });
    for (const [filter, expected] of Object.entries(statusFills)) {
      await page.selectOption("#custom-orders-status", filter);
      const row = page.locator(".custom-order-row").first();
      const fill = await row.evaluate((node) => {
        const style = getComputedStyle(node);
        const sections = [".custom-order-row-primary", ".custom-order-slip-management", ".custom-order-slip-management-heading", ".custom-order-row-workflow", ".custom-order-row-side", ".custom-order-slip-source"];
        return {
          background: style.backgroundColor, image: style.backgroundImage, border: style.borderLeftColor,
          sections: sections.map((selector) => {
            const section = node.querySelector(selector);
            const layers = [];
            for (let element = section; element !== node; element = element.parentElement) {
              const layer = getComputedStyle(element);
              layers.push({ background: layer.backgroundColor, image: layer.backgroundImage });
            }
            return { selector, layers };
          }),
        };
      });
      assert.equal(fill.background, expected, `${width}px: ${filter} must fill the complete card`);
      assert.equal(fill.image, "none", "state color must not fade towards white");
      for (const section of fill.sections) {
        for (const layer of section.layers) {
          assert.ok(["rgba(0, 0, 0, 0)", expected].includes(layer.background), `${width}px: ${filter} ${section.selector} must show the card color, not an opaque white/gray overlay`);
          assert.equal(layer.image, "none");
        }
      }
      if (filter === "before_order") statusColors.before = fill.border;
      if (filter === "received") statusColors.received = fill.border;
    }
  }
  await page.setViewportSize({ width: 1600, height: 1000 });
  assert.notEqual(statusColors.before, statusColors.received, "before-order and received rows must have distinct status colors");

  await page.selectOption("#custom-orders-status", "ordered");
  assert.equal(await page.locator('[data-operation-id="op-missing"]').count(), 1, "ordered filter must include the operation with an inbound date");
  assert.equal(await page.locator('[data-operation-id="op-missing"] [data-custom-order-field="inbound_expected_date"]').inputValue(), "2026-10-05");
  assert.equal(await page.locator('[data-operation-id="op-missing"] .custom-order-status').textContent(), "주문완");

  await page.selectOption("#custom-orders-status", "received");
  assert.equal(await page.locator('.custom-order-row[data-operation-id="op-received"]').count(), 1);
  assert.match(await page.locator('[data-operation-id="op-received"] .custom-order-status').textContent(), /입고 완료/);
  await page.selectOption("#custom-orders-status", "active");
  await page.selectOption("#custom-orders-supplier", "0-스냅매입처 [ 9 ]");
  assert.equal(await page.locator(".custom-order-row").count(), 1);
  await assertGroupSummaries([ascendingGroupSummaries[2]]);
  await page.selectOption("#custom-orders-supplier", "");
  await page.fill("#custom-orders-search", "OWN-2");
  assert.equal(await page.locator('.custom-order-row[data-operation-id="op-manual-clear"]').count(), 1);
  await assertGroupSummaries([ascendingGroupSummaries[1]]);
  await page.fill("#custom-orders-search", "OWN-1");
  await assertGroupSummaries([["0-베니스톤 [ 28 ]", "0-베니스톤 [ 28 ]", "1건 · 총 0개"]]);
  await page.fill("#custom-orders-search", "no-fixture-matches-this");
  assert.equal(await page.locator(".custom-order-supplier-group").count(), 0, "empty filter results must not leave stale supplier headers");
  assert.equal(await page.locator(".custom-order-slip-card").count(), 0);
  await page.fill("#custom-orders-search", "");
  await page.fill("#custom-orders-date-from", "2026-10-01");
  await page.fill("#custom-orders-date-to", "2026-10-01");
  assert.equal(await page.locator(".custom-order-slip-card").count(), 1, "workflow date filtering must keep working with supplier sorting enabled");
  assert.equal(await page.locator(".custom-order-slip-card").first().getAttribute("data-operation-id"), pickingOperationId);
  await assertGroupSummaries([ascendingGroupSummaries[3]]);
  await page.fill("#custom-orders-date-from", "");
  await page.fill("#custom-orders-date-to", "");
  await assertGroupSummaries(ascendingGroupSummaries);

  await page.locator('[data-operation-id="op-before"] [data-custom-order-action="ordered-today"]').click();
  await page.waitForFunction(() => {
    const row = window.__tables.order_item_operations.find((entry) => entry.operation_id === "op-before");
    return row?.custom_ordered_on === "2026-10-01"
      && row?.inbound_expected_date === "2026-10-15"
      && row?.inbound_expected_source === "manual";
  });
  assert.match(await page.locator('[data-operation-id="op-before"] .custom-order-status').textContent(), /주문완/);
  const orderedColor = await page.locator('[data-operation-id="op-before"]').evaluate((node) => getComputedStyle(node).borderLeftColor);
  assert.notEqual(orderedColor, statusColors.before, "ordered rows must be visually distinct from before-order rows");
  assert.notEqual(orderedColor, statusColors.received, "ordered rows must be visually distinct from received rows");

  await page.locator('[data-operation-id="op-missing"] [data-custom-order-field="inbound_expected_date"]').fill("2026-10-06");
  await page.locator('[data-operation-id="op-missing"] [data-custom-order-field="inbound_expected_date"]').press("Tab");
  await page.waitForFunction(() => {
    const row = window.__tables.order_item_operations.find((entry) => entry.operation_id === "op-missing");
    return row?.inbound_expected_date === "2026-10-06" && row?.inbound_expected_source === "manual";
  });
  await page.locator('[data-operation-id="op-missing"] [data-custom-order-action="received-today"]').click();
  await page.waitForFunction(() => window.__tables.order_item_operations.find((row) => row.operation_id === "op-missing")?.custom_received_on);
  assert.equal(await page.locator('[data-operation-id="op-missing"]').count(), 0, "received rows must leave the default active list");
  await page.selectOption("#custom-orders-status", "received");
  assert.equal(await page.locator('[data-operation-id="op-missing"]').count(), 1);
  await page.selectOption("#custom-orders-status", "active");

  page.once("dialog", (dialog) => dialog.accept());
  await page.locator('[data-operation-id="op-legacy"] [data-custom-order-action="cancel"]').click();
  await page.waitForFunction(() => window.__tables.order_item_operations.find((row) => row.operation_id === "op-legacy")?.custom_cancelled_at);
  assert.equal(await page.locator('[data-operation-id="op-legacy"]').count(), 0, "cancelled rows must leave the default active list");
  await page.selectOption("#custom-orders-status", "cancelled");
  assert.equal(await page.locator('[data-operation-id="op-legacy"]').count(), 1);

  await page.click('[data-custom-orders-view="inbound"]');
  await page.waitForFunction(() => document.getElementById("custom-orders-count")?.textContent === "5건 / 전체 5건");
  assert.equal(await page.locator('[data-custom-orders-toolbar="workflow"]').isVisible(), false);
  assert.equal(await page.locator('[data-custom-orders-toolbar="inbound"]').isVisible(), true);
  assert.equal(await page.locator("#custom-orders-sku-schedule-panel").isVisible(), true);
  assert.match(await page.locator("#custom-orders-sku-count").textContent(), /1개 SKU/);
  assert.equal(await page.locator(".inbound-expected-row").count(), 5);
  assert.equal(await page.locator(".custom-order-slip-card").count(), 0, "the inbound view must retain its existing row layout");
  assert.equal(await page.locator(".custom-order-supplier-group").count(), 0, "supplier group headers must be limited to the order-workflow view");
  assert.equal(await page.locator("#custom-orders-sort").isVisible(), false, "workflow sorting must not appear in the inbound view");
  assert.match(await page.locator('[data-inbound-row-key="O-2::R-2"]').textContent(), /명시적 삭제/);
  assert.match(await page.locator('[data-inbound-row-key="O-M::R-M"]').textContent(), /원천 주문행 없음/);
  assert.match(await page.locator('[data-inbound-row-key="O-LONLY::R-LONLY"]').textContent(), /SKU 일정/);
  await page.selectOption("#custom-orders-inbound-sort", "desc");
  assert.equal(await page.locator('.inbound-expected-row [data-inbound-expected-field="inbound_expected_date"]').first().inputValue(), "2026-10-15");
  await page.selectOption("#custom-orders-inbound-sort", "asc");
  assert.equal(await page.locator('.inbound-expected-row [data-inbound-expected-field="inbound_expected_date"]').first().inputValue(), "2026-10-06");
  await page.selectOption("#custom-orders-inbound-source", "legacy_sellpia");
  assert.equal(await page.locator(".inbound-expected-row").count(), 1);
  await page.selectOption("#custom-orders-inbound-source", "all");

  await page.fill("#custom-orders-sku-input", "DIRECT-SKU");
  await page.fill("#custom-orders-sku-date", "2026-10-17");
  await page.fill("#custom-orders-sku-own-code", "DIRECT-OWN");
  await page.click("#custom-orders-sku-save");
  await page.waitForFunction(() => window.__tables.sku_inbound_schedules.some((row) => row.sellpia_sku === "DIRECT-SKU" && row.inbound_expected_date === "2026-10-17"));
  assert.match(await page.locator("#custom-orders-sku-count").textContent(), /2개 SKU/);

  await page.click("#custom-orders-sku-download");
  await page.waitForFunction(() => window.__xlsxDownload);
  const download = await page.evaluate(() => window.__xlsxDownload);
  assert.match(download.filename, /^SKU_입고예정일_\d{4}-\d{2}-\d{2}\.xlsx$/);
  assert.deepEqual(download.workbook.Sheets["입고예정일"].__values[0], ["셀피아 SKU", "입고예정일", "자사코드"]);

  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("#custom-orders-sku-file").setInputFiles({
    name: "schedule.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: Buffer.from("mock xlsx"),
  });
  await page.waitForFunction(() => window.__tables.sku_inbound_schedules.some((row) => row.sellpia_sku === "UPLOADED-SKU" && row.own_code === "UPLOADED-OWN"));
  assert.match(await page.locator("#custom-orders-sku-import-status").textContent(), /1개 SKU 일정을 업로드/);

  await page.fill("#custom-orders-inbound-search", "O-LONLY");
  assert.equal(await page.locator(".inbound-expected-row").count(), 1, "legacy-only rows must be searchable by order identity");
  const legacyOnly = page.locator('[data-inbound-row-key="O-LONLY::R-LONLY"]');
  await legacyOnly.locator('[data-inbound-expected-field="inbound_expected_date"]').fill("2026-10-12");
  await legacyOnly.locator('[data-inbound-expected-field="inbound_expected_date"]').press("Tab");
  await page.waitForFunction(() => window.__tables.order_item_operations.some((row) => row.ord_no === "O-LONLY" && row.inbound_expected_source === "manual" && row.inbound_expected_date === "2026-10-12"));
  assert.match(await page.locator('[data-inbound-row-key="O-LONLY::R-LONLY"]').textContent(), /수동/);
  await page.fill("#custom-orders-inbound-search", "");
  await page.click('[data-custom-orders-view="workflow"]');

  const after = await page.evaluate(() => window.__supabaseCalls.filter((entry) => entry.table === "order_item_operations" && entry.method === "not").length);
  assert.equal(after, 2, "custom-order and inbound operation queries must each lazy-load once on first tab entry");
  assert.equal(await ordererLookupCount(), 1, "view switches and workflow edits must reuse the loaded orderer map");

  await page.evaluate((supplier) => {
    window.__tables.order_item_operations.find((row) => row.operation_id === "op-missing").supplier_cell_raw_snapshot = `  ${supplier}  `;
    window.__tables.orders.find((row) => row.ord_no === "O-M").orderer = "새로고침현재주문자";
  }, maliciousSupplierRaw);
  await page.selectOption("#custom-orders-status", "received");
  await page.click("#custom-orders-refresh");
  await page.waitForFunction((supplier) => [...document.querySelectorAll(".custom-order-supplier-group")].some((group) => group.dataset.customOrderSupplier === supplier), maliciousSupplierRaw);
  const escapedSupplierGroup = page.locator(".custom-order-supplier-group").filter({ has: page.locator('[data-operation-id="op-missing"]') });
  assert.equal(await escapedSupplierGroup.getAttribute("data-custom-order-supplier"), maliciousSupplierRaw, "supplier group identity must use the trimmed effective raw supplier text");
  assert.equal(await escapedSupplierGroup.locator(".custom-order-supplier-group-head strong").textContent(), maliciousSupplierRaw, "snapshot supplier text must be preserved literally in the heading");
  assert.equal(await escapedSupplierGroup.locator(".custom-order-supplier-group-head strong *").count(), 0, "raw supplier markup must not create elements in a group heading");
  assert.equal(await page.evaluate(() => window.__supplierRawExecuted), undefined, "raw supplier text must never execute an event handler");
  assert.equal(await ordererLabel("op-missing").textContent(), "주문자 새로고침현재주문자", "refresh must re-read the current orders value");
  assert.equal(await page.locator('[data-operation-id="op-missing"] .workflow-row-badge.danger').count(), 1, "current orderer lookup must preserve the missing-source warning");
  assert.equal(await ordererLookupCount(), 2);

  for (const tab of ["dashboard", "picking", "shortage", "inspection", "cs", "completed", "custom-orders"]) {
    await page.click(`[data-app-tab="${tab}"]`);
    assert.equal(await page.locator(`[data-app-tab="${tab}"]`).evaluate((node) => node.classList.contains("active")), true);
  }
  assert.equal(await ordererLookupCount(), 2, "re-entering the loaded custom tab must reuse the current map");
  await page.click('[data-app-tab="picking"]');
  await page.click('#filter-bar [data-filter="todo"]');
  await page.fill("#search-input", "");
  const newRegistration = page.locator(`.picking-item-card[data-order-group="O-OR"][data-item-no="${orBadgeFixtureItems[0].raw.item_no}"]`);
  await newRegistration.locator('[data-action="custom-order-toggle"]').check();
  await page.waitForFunction(() => window.__tables.order_item_operations.some((row) => row.ord_no === "O-OR" && row.custom_required_at));
  const newOperationId = await page.evaluate(() => window.__tables.order_item_operations.find((row) => row.ord_no === "O-OR").operation_id);
  await page.click('[data-app-tab="custom-orders"]');
  await page.selectOption("#custom-orders-status", "active");
  assert.equal(await ordererLabel(newOperationId).textContent(), "주문자 탭조회후등록주문자", "new picking registration must seed the loaded workspace's transient name map");
  assert.equal(await ordererLookupCount(), 2, "new picking registration must reuse its current invoice name without another lookup");
  await page.evaluate(() => { window.__tables.orders.find((row) => row.ord_no === "O-OR").orderer = "   "; });
  await page.click("#custom-orders-refresh");
  await page.waitForFunction((operationId) => document.querySelector(`[data-operation-id="${operationId}"] .custom-order-orderer`)?.textContent === "주문자 미확인", newOperationId);
  await page.click('[data-app-tab="picking"]');
  await newRegistration.locator('[data-action="custom-order-toggle"]').uncheck();
  await page.waitForFunction((operationId) => window.__tables.order_item_operations.find((row) => row.operation_id === operationId)?.custom_required_at === null, newOperationId);
  await newRegistration.locator('[data-action="custom-order-toggle"]').check();
  await page.waitForFunction((operationId) => Boolean(window.__tables.order_item_operations.find((row) => row.operation_id === operationId)?.custom_required_at), newOperationId);
  await page.click('[data-app-tab="custom-orders"]');
  assert.equal(await ordererLabel(newOperationId).textContent(), "주문자 미확인", "a refreshed blank name must not be overwritten by the older picking invoice name");
  assert.equal(await ordererLookupCount(), 3, "safe toggles must preserve the refreshed name map without another request");
  assert.equal(await page.evaluate(() => window.__tables.order_item_operations.some((row) => Object.keys(row).some((key) => /orderer|buyer/i.test(key)))), false, "workflow writes must never persist buyer names in operations");
  await page.evaluate(() => window.sessionStorage.removeItem("system-v3-picking-session-v1"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector("#picking-login-form");
  await page.locator('[name="username"]').fill("demo");
  await page.locator('[name="password"]').fill("fixture-only");
  await page.locator('#picking-login-form [type="submit"]').click();
  await page.waitForSelector('[data-app-tab="custom-orders"]');
  await page.click('[data-app-tab="custom-orders"]');
  await page.waitForSelector('[data-operation-id="op-before"] .custom-order-orderer');
  assert.equal(await ordererLabel("op-before").textContent(), "주문자 김주문", "a fresh document must restore names from the independent current orders lookup");
  assert.equal(await ordererLookupCount(), 1, "a reloaded document must load its orderer map once");

  // Isolated reproduction of the reported two-order, five-item shipment.
  // All mutations below affect the in-memory adapter fixture, never production.
  await page.evaluate(() => {
    window.__tables.orders = [
      { ord_no: "TOTAL-A", inv_no: "6890999999999", receipt_date: "2026-10-01", sort_order: 1, receiver: "합배송금액테스트", seller: "스마트스토어", sellpia_order_total_amount: 9600 },
      { ord_no: "TOTAL-B", inv_no: "6890999999999", receipt_date: "2026-10-01", sort_order: 2, receiver: "합배송금액테스트", seller: "스마트스토어", sellpia_order_total_amount: 15000 },
    ];
    window.__tables.order_items = ["TOTAL-A", "TOTAL-A", "TOTAL-B", "TOTAL-B", "TOTAL-B"].map((ord_no, index) => ({
      ord_no, item_no: `${index + 1}_TOTAL-${index}`, sellpia_order_item_no: `TOTAL-${index}`,
      p_code: "PICK-SKU", p_dpcode: "PICK-OWN", p_name: "합배송 금액 확인 상품", p_option: "테스트 옵션", qty: 1,
      sellpia_item_sales_amount: ord_no === "TOTAL-A" ? 4800 : 5000,
    }));
  });
  await page.click("#refresh-btn");
  await page.click('[data-app-tab="inspection"]');
  const shipmentSelector = '[data-inspection-group="invoice:6890999999999"]';
  await page.waitForSelector(shipmentSelector);
  await page.click(shipmentSelector);
  const inspectionDetail = page.locator("#inspection-detail");
  await page.waitForFunction(() => document.querySelector("#inspection-detail .inspection-total-amount")?.textContent === "총금액 24,600원");
  assert.match(await inspectionDetail.textContent(), /합배송 2주문/);
  assert.equal(await inspectionDetail.locator(".inspection-total-amount").textContent(), "총금액 24,600원");
  assert.equal(await inspectionDetail.getByText(/^사은품확인! 기본 사은품$/).count(), 1, "12-18 사은품 셋팅 1번 세트 — 2만원 이상 기본 사은품");

  await page.evaluate(() => { window.__tables.orders[1].sellpia_order_total_amount = null; });
  await page.click("#refresh-btn");
  await page.waitForFunction(() => document.querySelector("#inspection-detail")?.textContent.includes("총금액 확인 필요"));
  assert.equal(await inspectionDetail.locator(".inspection-total-amount").count(), 0, "a partial 9,600 total must never look complete");
  assert.equal(await inspectionDetail.getByText(/^사은품확인!/).count(), 0);

  await page.evaluate(() => { window.__tables.orders[1].sellpia_order_total_amount = 10400; });
  await page.click("#refresh-btn");
  await page.waitForFunction(() => document.querySelector("#inspection-detail .inspection-total-amount")?.textContent === "총금액 20,000원");
  assert.equal(await inspectionDetail.getByText(/^사은품확인! 기본 사은품$/).count(), 1, "12-18 사은품 셋팅 1번 세트 — 2만원 이상 기본 사은품");
  await page.evaluate(() => { window.__tables.orders[1].sellpia_order_total_amount = 10399; });
  await page.click("#refresh-btn");
  await page.waitForFunction(() => document.querySelector("#inspection-detail .inspection-total-amount")?.textContent === "총금액 19,999원");
  assert.equal(await inspectionDetail.getByText(/^사은품확인!/).count(), 0);
  assert.deepEqual(pageErrors, []);
  assert.equal(supabaseNetworkAttempts.api, 0, "the browser test must never attempt production Supabase API requests");
  assert.equal(
    supabaseNetworkAttempts.blocked + supabaseNetworkAttempts.mockedPhotos,
    supabaseNetworkAttempts.storage,
    "every attempted Supabase Storage request must be intercepted and mocked or aborted before network access",
  );
  assert.ok(supabaseNetworkAttempts.mockedPhotos > 0, "photo geometry checks must use successful local image responses");
  console.log("customOrderUi.browser.test: OK");
} finally {
  try {
    await context?.close();
  } finally {
    try {
      await browser?.close();
    } finally {
      if (server.listening) {
        await new Promise((resolve) => {
          server.close(resolve);
          server.closeAllConnections();
        });
      }
    }
  }
}
