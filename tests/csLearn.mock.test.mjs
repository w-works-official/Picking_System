import assert from "node:assert/strict";
import fs from "node:fs";
import { learnSummary } from "../src/app/csLearnPanel.mjs";

// 12-22 CS 대화 DB · 말투 학습 (시트 v49)
const gs = fs.readFileSync(new URL("../docs/cs-board-sheet.gs", import.meta.url), "utf8");
for (const k of ["function csdbCollect_", "function learnRun_", "function learnMaybe_", "function learnedBlock_", "function csdbChatExamples_", "'learnStatus', 'learnNow'"]) assert.ok(gs.includes(k), k);
assert.ok(/action === 'poll'\) \{ var pr = withLock_\(function \(\) \{ return poll_\(body\); \}\); learnMaybe_\(\); return pr; \}/.test(gs), "poll 뒤 learnMaybe_");
assert.equal((gs.match(/\.concat\(learnedBlock_\(\)/g) || []).length, 3, "게시판·메신저·상담톡 세 곳에 학습 규칙");
assert.ok(!/CSDB_SHEET[\s\S]{0,4000}deleteRows/.test(gs), "DB 는 지우지 않음");
const s = learnSummary({ dbRows: 1234, history: [{ day: "2026-12-22", fresh: 40, stat: "x", changes: "a", rules: "- r" }, { day: "2026-12-21" }] });
assert.equal(s.db, 1234); assert.equal(s.last.day, "2026-12-22"); assert.deepEqual(s.days, ["2026-12-22", "2026-12-21"]);
assert.equal(learnSummary({}).last, null);
console.log("csLearn ok");
