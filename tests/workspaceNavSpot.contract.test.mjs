import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), "utf8");
const [navCss, csHtml, index, purchase, boot, loginCss, manifest] = await Promise.all([
  read("src/styles/workspaceNavigation.css"), read("cs/legacy.html"), read("index.html"), read("purchase/index.html"),
  read("src/app/pickingBootstrap.mjs"), read("src/styles/pickingLogin.css"), read("cs/artifact-manifest.json"),
]);

// 2026-10-29: 세 화면 상위 업무 버튼 같은 자리 = 제목 칸 252px + 12px 간격 (721px 이상)
assert.match(navCss, /\.topbar > \.brand,\s*\.purchase-topbar > \.purchase-brand \{\s*flex: 0 0 252px;\s*width: 252px;/);
assert.match(navCss, /\.topbar,\s*\.purchase-topbar \{\s*justify-content: flex-start;\s*column-gap: 12px;/);
assert.match(navCss, /\.app-shell > \.topbar \{\s*contain: inline-size;/, "toolbar never widens the top bar");
const cssName = csHtml.match(/\.\/assets\/(index-[^"]+\.css)/)[1];
const csCss = await read(`cs/assets/${cssName}`);
assert.match(csCss, /\.company-sample \.topbar>\.app-heading\{flex:0 0 252px;width:252px;/);
assert.match(csCss, /\.company-sample \.topbar\{justify-content:flex-start;column-gap:12px;padding-left:12px;padding-right:12px;/);
assert.match(csCss, /company-workspace-nav a\[aria-current=page\]\{background:#be185d;/, "CS 관리 = 진한 핑크 유지");
assert.ok(JSON.parse(manifest).files.some((f) => f.path === `assets/${cssName}`), "manifest points at the served CSS");
// 같은 글꼴
// 2026-10-29: CS 관리 첫 화면 = CS 자동화(cs/index.html), 기존 화면은 cs/legacy.html 로 보관
const csNew = await read("cs/index.html");
assert.match(csNew, /href="\.\/legacy\.html"/);
assert.ok(JSON.parse(manifest).files.some((f) => f.path === "legacy.html"), "manifest records the kept entry");
for (const html of [index, csHtml, csNew, purchase]) assert.match(html, /pretendard\/1\.3\.9\/static\/pretendard\.css/);
assert.match(index, /workspaceNavigation\.css\?v=20261125-work1/);
assert.match(purchase, /workspaceNavigation\.css\?v=20261125-work1/);
assert.match(csNew, /workspaceNavigation\.css\?v=20261125-work1/);
// 2026-11-25 업무 관리(task/) = 네 번째 버튼, 네 화면 모두 같은 순서
const work = readFileSync("task/index.html", "utf8");
for (const html of [index, csNew, purchase, work]) assert.match(html, /id="workspace-purchase-link"[^>]*>주문\/상품<\/a>\s*<a id="workspace-work-link"[^>]*>업무 관리<\/a>/);
assert.match(work, /id="workspace-work-link" class="workspace-link is-current"[^>]*aria-current="page"/);
// 2026-11-02: 연결 상태(러너·수집기 PC·CS 시트) = 두 화면 상단 오른쪽 끝 같은 자리, 150% 크기(16px)
assert.match(navCss, /\.workspace-status > span \{[^}]*font-size: 16px;/);
assert.match(csNew, /<span class="workspace-status" data-ws-status="cs"[^>]*>\s*<span class="ws-pill is-off" data-ws-runner[^>]*>러너 —<\/span>\s*<span id="cs-collector"[^>]*>수집기 PC —<\/span>\s*<span id="cs-connection"/);
assert.match(purchase, /<div class="purchase-toolbar">\s*<!--[^>]*-->\s*<span class="workspace-status" data-ws-status="purchase"/);
for (const html of [csNew, purchase]) assert.match(html, /src\/app\/workspaceStatus\.mjs\?v=20261105-point1/);
assert.ok(csNew.indexOf('id="cs-connection"') > csNew.lastIndexOf('cs-legend'), "상태가 도구줄 맨 오른쪽 끝");
// 세 버튼 같은 폭
assert.match(navCss, /\.workspace-navigation \.workspace-link \{\s*box-sizing: border-box;\s*width: 80px;/);
assert.match(csCss, /\.company-sample \.company-workspace-nav a\{box-sizing:border-box;width:80px;/);

// 로그인 화면 반짝임 방지: 저장된 세션 확인 중에만 숨김, 실패하면 lock() 이 다시 보이게, 8초 안전장치
assert.match(index, /sessionStorage\.getItem\("system-v3-picking-session-v1"\)/);
assert.match(index, /classList\.add\("picking-auth-restoring"\)/);
assert.match(index, /setTimeout\(function \(\) \{ root\.classList\.remove\("picking-auth-restoring"\); \}, 8000\)/);
assert.ok(index.indexOf('classList.add("picking-auth-restoring")') < index.indexOf('<body>'), "runs before the gate is painted");
assert.match(loginCss, /\.picking-auth-restoring #picking-login-gate \{ visibility: hidden; \}/);
assert.match(boot, /function lock\(\) \{\s*document\.documentElement\.classList\.remove\("picking-auth-restoring"\);/);
assert.match(boot, /app\.inert = false;\s*document\.documentElement\.classList\.remove\("picking-auth-restoring"\);/);
assert.match(index, /pickingBootstrap\.mjs\?v=20261231-insphead1/);

// 11-09: PC 화면 기본 90% (휴대폰은 100%) · vh·vw 보정 · 메신저 슬롯 100%
{
  const nav = readFileSync("src/styles/workspaceNavigation.css", "utf8");
  assert.match(nav, /@media \(min-width: 900px\) \{\s*:root \{ --uiz: 0\.9; zoom: 0\.9; \}/);
  for (const f of ["picking.css", "purchase.css", "csBoard.css", "pickingLogin.css", "workspaceNavigation.css"]) {
    const css = readFileSync(`src/styles/${f}`, "utf8").split("\n").filter((l) => !l.trim().startsWith("@supports")).join("\n");
    assert.ok(!/(?<!calc\()\b\d+(\.\d+)?[ds]?v[hw]\b(?! \/ var\(--uiz)/.test(css), `${f}: vh·vw 는 calc(… / var(--uiz, 1))`);
  }
  assert.match(readFileSync("src/styles/csBoard.css", "utf8"), /\.msn-slots \{ zoom: calc\(1 \/ var\(--uiz, 1\)\); \}/);
}
console.log("workspaceNavSpot.contract.test: OK");
