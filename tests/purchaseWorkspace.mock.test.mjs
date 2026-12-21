import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { safeWorkspaceSearch, workspaceHref } from "../src/app/workspaceNavigation.mjs";
import { PURCHASE_TABS, purchaseTabFromHash, showPurchaseTab } from "../src/app/purchaseApp.mjs";

// Existing links are unchanged; 사입 관리 is a new sibling document (2026-10-28).
assert.equal(workspaceHref("picking", "?write=1&events=0"), "./?write=1&events=0");
assert.equal(workspaceHref("cs", "?write=1"), "./cs/?write=1");
assert.equal(workspaceHref("purchase", "?write=1&token=x"), "./purchase/?write=1");
assert.equal(workspaceHref("picking", "", "../"), "../");
assert.equal(workspaceHref("cs", "?events=1", "../"), "../cs/?events=1");
assert.equal(workspaceHref("purchase", "", "../"), "../purchase/");
assert.equal(workspaceHref("purchase", "", "https://evil.invalid/"), "./purchase/", "base is limited to ./ or ../");
assert.equal(workspaceHref("work", "?write=1", "../"), "../task/?write=1", "11-25 업무 관리");
assert.throws(() => workspaceHref("hub"));
assert.equal(safeWorkspaceSearch("?write=1&write=0&returnUrl=x"), "?write=0");

assert.deepEqual(PURCHASE_TABS, ["order", "receiving", "naming", "slots", "finder", "products", "price", "receipt"]);
assert.equal(purchaseTabFromHash("#price"), "price");
assert.equal(purchaseTabFromHash("#receipt"), "receipt");
assert.equal(purchaseTabFromHash("#finder"), "finder");
assert.equal(purchaseTabFromHash("#products"), "products");
assert.equal(purchaseTabFromHash("#naming"), "naming");
assert.equal(purchaseTabFromHash("#receiving"), "receiving");
assert.equal(purchaseTabFromHash("#nope"), "order");
assert.equal(purchaseTabFromHash(""), "order");

// Tab switching against a tiny fake DOM.
const make = (data) => ({ dataset: data, hidden: false, attrs: {}, classList: { set: new Set(), toggle(name, on) { on ? this.set.add(name) : this.set.delete(name); } }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } });
const buttons = [make({ purchaseTab: "order" }), make({ purchaseTab: "receiving" }), make({ purchaseTab: "naming" })];
const panels = [make({ purchasePanel: "order" }), make({ purchasePanel: "receiving" }), make({ purchasePanel: "naming" })];
const doc = { querySelectorAll: (sel) => (sel === "[data-purchase-tab]" ? buttons : panels) };
assert.equal(showPurchaseTab(doc, "receiving"), "receiving");
assert.deepEqual(panels.map((p) => p.hidden), [true, false, true]);
assert.equal(showPurchaseTab(doc, "naming"), "naming");
assert.deepEqual(panels.map((p) => p.hidden), [true, true, false]);
showPurchaseTab(doc, "receiving");
assert.ok(buttons[1].classList.set.has("active") && buttons[1].attrs["aria-current"] === "page" && !buttons[0].classList.set.has("active"));

const page = await readFile(new URL("../purchase/index.html", import.meta.url), "utf8");
for (const ref of page.matchAll(/(?:src|href)="(\.\.\/[^"?#]+)/g)) {
  assert.ok(existsSync(new URL(`../purchase/${ref[1]}`, import.meta.url)), `missing ${ref[1]}`);
}
assert.match(page, /data-workspace-base="\.\.\/"/);
assert.match(page, /id="workspace-purchase-link" class="workspace-link is-current"[^>]*aria-current="page">주문\/상품</);
assert.match(page, /data-purchase-tab="order"[^>]*>발주</);
assert.match(page, /data-purchase-tab="receiving">입고</);
assert.match(page, /data-purchase-tab="naming">신상품 등록</, "11-10 상품명 요청 → 신상품 등록");
assert.match(page, /data-purchase-tab="products">상품 현황</);
assert.match(page, /data-purchase-panel="products"[\s\S]*data-product-board/);
assert.match(page, />주문<\/h3>\s*<button[^>]*data-purchase-tab="order"[^>]*>발주<\/button>\s*<button[^>]*data-purchase-tab="receiving">입고<\/button>\s*<!--[^>]*-->\s*<h3[^>]*>상품등록<\/h3>\s*<button[^>]*data-purchase-tab="products">상품 현황<\/button>\s*<button[^>]*data-purchase-tab="naming">신상품 등록<\/button>\s*<h3[^>]*>상품관리<\/h3>\s*<button[^>]*data-purchase-tab="finder">상품찾기<\/button>\s*<button[^>]*is-mock[^>]*data-purchase-tab="price">상품 가격 수정<\/button>\s*<button[^>]*is-mock[^>]*data-purchase-tab="receipt">영수증 정리<\/button>\s*<button[^>]*data-purchase-tab="slots">자사코드 자리</, "12-21 메뉴 묶음 셋: 주문(발주 · 입고) · 상품등록(현황 · 신상품) · 상품관리(나머지)");
assert.equal((page.match(/class="purchase-tab-group"/g) || []).length, 3, "묶음 제목은 주문 · 상품등록 · 상품관리 (12-21)");
assert.match(page, /data-purchase-panel="price"[\s\S]*purchase-mock[\s\S]*data-purchase-panel="receipt"[\s\S]*purchase-mock/);
assert.match(page, /data-purchase-panel="finder"[\s\S]*data-product-finder/);
assert.match(page, /<\/nav>\s*<!--[^>]*-->\s*<a class="purchase-hub-link"[^>]*href="https:\/\/w-works-official\.github\.io\/Operation_Hub\/mockups\/operations-hub\/"[^>]*target="_blank"/, "사이드바 맨 아래 운영 허브 바로가기 (새 탭)");
assert.doesNotMatch(page, /supabase|pickingAuth|pickingApp\.mjs/, "screen frame only: no data access yet");

const index = await readFile(new URL("../index.html", import.meta.url), "utf8");
assert.match(index, /id="workspace-cs-link"[^\n]*\n\s*<a id="workspace-purchase-link" class="workspace-link" href="\.\/purchase\/\?write=0&amp;events=0">주문\/상품<\/a>/);
const build = await readFile(new URL("../scripts/build-pages.mjs", import.meta.url), "utf8");
assert.match(build, /"cs","purchase","task"\]/);

const css = await readFile(new URL("../src/styles/purchase.css", import.meta.url), "utf8");
assert.match(css, /--purchase-bg: #fff8dc;/, "light yellow background");
assert.match(css, /\.purchase-tab\.active \{[^}]*background: var\(--purchase-green\);/, "green active menu");
assert.match(css, /\.workspace-link\.is-current \{[^}]*background: #111827;[^}]*color: #ffffff;/, "current 사입 관리 = black + white (2026-10-28)");
assert.match(css, /\.workspace-navigation \.workspace-link \{\s*box-sizing: border-box;/, "same 32px buttons as the other screens");
assert.doesNotMatch(css, /\.workspace-navigation \{[^}]*background/, "nav frame keeps the shared gray design");

console.log("purchaseWorkspace.mock.test: OK");
