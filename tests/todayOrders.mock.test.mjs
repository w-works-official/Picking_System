import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { todayOrdersText } from "../src/app/todayOrders.mjs";

assert.equal(todayOrdersText({ total: 100, k14: 10 }), "오늘 주문 100건 (14K 10건)");
assert.equal(todayOrdersText({ total: 1234, k14: 0 }), "오늘 주문 1,234건 (14K 0건)");
assert.equal(todayOrdersText(null), "");

const boot = readFileSync(new URL("../src/app/pickingNoticeBoot.mjs", import.meta.url), "utf8");
assert.match(boot, /mountTodayOrders\(/);
assert.match(boot, /col\.append\(today, notice\)/, "오늘 주문이 위, 공지가 아래");
for (const f of ["../index.html", "../cs/index.html", "../purchase/index.html", "../task/index.html"]) {
  const html = readFileSync(new URL(f, import.meta.url), "utf8");
  assert.match(html, /pickingNoticeBoot\.mjs\?v=20261211-today1/, f);
  assert.match(html, /pickingNotice\.css\?v=20261211-today2/, f);
}
const sql = readFileSync(new URL("../supabase/pr_system_migrations/20261211150000_today_order_summary.sql", import.meta.url), "utf8");
assert.match(sql, /ilike '%14k%'/);
console.log("todayOrders ok");
// 12-14 v2: 오늘 접수 주문의 송장 수 (송장번호는 picking)
const sql2 = readFileSync(new URL("../supabase/pr_system_migrations/20261214170000_today_order_summary_v2.sql", import.meta.url), "utf8");
assert.match(sql2, /oi\.receipt_date = d/);
assert.match(sql2, /from public\.picking p/);
