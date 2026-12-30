// 12-30 같은 고객 대화방 합치기
import assert from "node:assert/strict";
import { mergeSameCustomer } from "../src/app/chatTalkPanel.mjs";
const list = [
  { id: "a3", name: "크큭", at: "2026-12-29T07:58", unread: 1, messages: [{ who: "c", time: "2026-12-29 16:58:18", text: "감사합니다 오늘 주문하면" }] },
  { id: "b1", name: "말희", at: "2026-12-29T08:00", unread: 1, messages: [{ who: "c", time: "2026-12-29 17:00:02", text: "생각했던것보다" }] },
  { id: "a2", name: "크큭", at: "2026-12-29T07:40", unread: 2, messages: [{ who: "c", time: "2026-12-29 16:40:47", text: "큐빅버블이랑" }] },
  { id: "a1", name: "크큭", at: "2026-12-29T07:39", unread: 1, messages: [{ who: "c", time: "2026-12-29 16:39:25", text: "안녕하세요" }] },
  { id: "x", name: "", messages: [] },
];
const m = mergeSameCustomer(list);
assert.equal(m.length, 3);
const k = m.find((c) => c.name === "크큭");
assert.equal(k.id, "a3", "가장 최근 방이 대표");
assert.equal(k.merged, 3);
assert.equal(k.unread, 4);
assert.deepEqual(k.messages.map((x) => x.text), ["안녕하세요", "큐빅버블이랑", "감사합니다 오늘 주문하면"]);
assert.equal(m.find((c) => c.name === "말희").merged, undefined, "한 방은 그대로");
console.log("chatMerge: OK");
