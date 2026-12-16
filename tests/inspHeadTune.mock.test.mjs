// 12-16 검품 주문창 머리 간격 조정 — 값 다듬기 · CSS · 저장(이 컴퓨터)
import assert from "node:assert/strict";
import { cleanHeadTune, headTuneCss, HEAD_TUNE_DEFAULT, HEAD_TUNE_KEY, mountHeadTune } from "../src/app/inspHeadTune.mjs";

assert.deepEqual(cleanHeadTune({}), HEAD_TUNE_DEFAULT);
assert.deepEqual(cleanHeadTune({ pad: 99, gap: -5, below: "7", size: 300 }), { pad: 40, gap: 0, below: 7, size: 150 });
assert.match(headTuneCss({ pad: 4, gap: 20, below: 2, size: 90 }), /padding-top:4px;padding-bottom:4px;margin-bottom:2px;zoom:0\.9/);
assert.match(headTuneCss({ gap: 20 }), /gap:20px/);

const els = {};
const mk = (tag) => ({ tag, id: "", textContent: "", style: {}, dataset: {}, children: [], appendChild(c) { this.children.push(c); if (c.id) els[c.id] = c; return c; }, addEventListener() {}, insertAdjacentElement(_, c) { els[c.id] = c; }, remove() {} });
const document = { head: mk("head"), body: mk("body"), createElement: mk, getElementById: (id) => els[id] || null };
const store = { [HEAD_TUNE_KEY]: JSON.stringify({ pad: 3, gap: 30, below: 5, size: 120 }) };
const storage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
const anchor = mk("span");
const t = mountHeadTune({ document, storage, anchor: () => anchor });
assert.deepEqual(t.get(), { pad: 3, gap: 30, below: 5, size: 120 }, "저장된 값을 다시 켜도 그대로 읽음");
assert.match(els["iht-live"].textContent, /zoom:1\.2/);
t.paint();
assert.ok(els["iht-btn"], "[🎚 머리] 버튼");
const app = (await import("node:fs")).readFileSync(new URL("../src/app/pickingApp.mjs", import.meta.url), "utf8");
assert.match(app, /import\("\.\/inspHeadTune\.mjs\?v=20261216-tune1"\)/);
console.log("inspHeadTune ok");
