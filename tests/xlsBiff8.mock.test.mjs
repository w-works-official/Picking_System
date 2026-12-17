// 12-17 라벨지 파일 (엑셀 97-2003 .xls) — 바깥 상자(CFB) · 시트 이름 · 글자 · 글자 크기
import assert from "node:assert/strict";
import { labelXls, buildXls } from "../src/domain/xlsBiff8.mjs";

const b = labelXls([{ from: "XX[P] B-17-01 ]", to: "[P] B-30-01_1 ]" }]);
assert.deepEqual([...b.slice(0, 8)], [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1], "CFB 머리");
assert.ok(b.length >= 512 * 9, "스트림 4096 이상 + 목록 + FAT");
const dv = new DataView(b.buffer);
const dirSec = dv.getUint32(48, true);
const dirAt = 512 * (dirSec + 1) + 128;
const nm = String.fromCharCode(...new Uint16Array(b.slice(dirAt, dirAt + 16).buffer));
assert.equal(nm, "Workbook");
const wb = b.slice(512, 512 + dv.getUint32(dirAt + 120, true));
assert.equal(new DataView(wb.buffer).getUint16(0, true), 0x0809, "BIFF BOF");
const u16 = (t) => { const o = []; for (const c of t) o.push(c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8); return o; };
const has = (arr, sub) => { outer: for (let i = 0; i + sub.length <= arr.length; i++) { for (let j = 0; j < sub.length; j++) if (arr[i + j] !== sub[j]) continue outer; return true; } return false; };
for (const t of ["라벨지", "기존코드", "변경코드", "[P] B-30-01_1 ]", "XX[P] B-17-01 ]"]) assert.ok(has(wb, u16(t)), t);
// 글꼴 9pt(180) · 20pt(400) 둘 다
const fonts = []; for (let p = 0; p + 4 <= wb.length;) { const ty = wb[p] | (wb[p + 1] << 8), ln = wb[p + 2] | (wb[p + 3] << 8); if (ty === 0x0031) fonts.push(wb[p + 4] | (wb[p + 5] << 8)); if (ty === 0x000a) break; p += 4 + ln; }
assert.ok(fonts.includes(180) && fonts.includes(400), `글꼴 크기 ${fonts}`);
assert.ok(buildXls({ rows: Array.from({ length: 500 }, (_, i) => ({ cells: [{ text: `줄${i}` }] })) }).length > 4096 * 2);
console.log("xlsBiff8 ok");
