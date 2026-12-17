import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";

// 2026-12-17 아침 셀피아 DB1·DB2 스냅샷 — 토큰 있어야 쓰기 · 끝내기에서 사라진 옵션 지움 · 적으면 거절
const db = new PGlite();
try {
  await db.exec(`create role anon; create role authenticated; grant usage on schema public to anon, authenticated;`);
  await db.exec(await fs.readFile(new URL("../supabase/pr_system_migrations/20261217130000_sellpia_option_snapshot.sql", import.meta.url), "utf8"));
  const token = "test-token-1234";
  await db.query("update public.sellpia_snapshot_meta set token_hash=$1 where id=1", [createHash("sha256").update(token).digest("hex")]);
  const rows = (n, own = "[P] A-01-01 ]") => JSON.stringify(Array.from({ length: n }, (_, i) => ({ sku: `S${String(i).padStart(5, "0")}`, own, stock: "1003", product: "상품", option: "옵션", memo: "", src: "DB1" })));

  await assert.rejects(db.query("select public.sellpia_snapshot_put('wrong','b1',$1::jsonb)", [rows(2)]), /not allowed/);
  assert.equal((await db.query("select public.sellpia_snapshot_put($1,'b1',$2::jsonb) n", [token, rows(1200)])).rows[0].n, 1200);
  const fin = (await db.query("select public.sellpia_snapshot_finish($1,'b1','DB1',1200) r", [token])).rows[0].r;
  assert.equal(fin.rows, 1200);

  // 다음 날: 1100 줄만 → 100 줄 지워짐 · 값 갱신
  await db.query("select public.sellpia_snapshot_put($1,'b2',$2::jsonb)", [token, rows(1100, "XX[P] A-01-02 ]")]);
  await assert.rejects(db.query("select public.sellpia_snapshot_finish($1,'b2','DB1',5000)", [token]), /too few/);
  const fin2 = (await db.query("select public.sellpia_snapshot_finish($1,'b2','DB1+DB2',1100) r", [token])).rows[0].r;
  assert.deepEqual(fin2, { rows: 1100, removed: 100 });

  await db.exec("set role anon");
  const info = (await db.query("select public.sellpia_snapshot_info() i")).rows[0].i;
  assert.equal(info.rows, 1100);
  assert.equal(info.files, "DB1+DB2");
  const page = (await db.query("select * from public.sellpia_snapshot_page('S01095', 1000)")).rows;
  assert.equal(page.length, 4);
  assert.equal(page[0].own_sku, "XX[P] A-01-02 ]");
  assert.equal(Number(page[0].stock_raw), 1003);
  await assert.rejects(db.query("select * from public.sellpia_option_snapshot"), /permission denied/);
  await assert.rejects(db.query("update public.sellpia_snapshot_meta set token_hash='x'"), /permission denied/);
  console.log("sellpiaSnapshot.db ok");
} finally {
  await db.close();
}
