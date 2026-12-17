// 엑셀 97-2003 (.xls, BIFF8) 쓰기 — 12-17 자사코드 자리 「라벨지 파일」 (사장님: 엑셀98 양식)
//  · 시트 1개 · 글자(문자) 칸만 · 칸마다 글자 크기·굵기 · 열 너비 · 줄 높이
//  · 바깥 상자(CFB) 도 직접 만듦 (스트림은 4096 바이트 이상으로 채워 미니 스트림 없이)
const enc16 = (s) => { const b = new Uint8Array(s.length * 2); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); b[i * 2] = c & 255; b[i * 2 + 1] = c >> 8; } return b; };

class Buf {
  constructor() { this.parts = []; this.len = 0; }
  bytes(b) { this.parts.push(b); this.len += b.length; return this; }
  u8(v) { return this.bytes(Uint8Array.of(v & 255)); }
  u16(v) { return this.bytes(Uint8Array.of(v & 255, (v >> 8) & 255)); }
  u32(v) { return this.bytes(Uint8Array.of(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255)); }
  out() { const o = new Uint8Array(this.len); let p = 0; for (const b of this.parts) { o.set(b, p); p += b.length; } return o; }
}
const rec = (w, type, body) => { w.u16(type).u16(body.length).bytes(body); };
const body = (fn) => { const b = new Buf(); fn(b); return b.out(); };

function fontRec(w, { size = 10, bold = false, name = "맑은 고딕" }) {
  rec(w, 0x0031, body((b) => {
    b.u16(Math.round(size * 20)).u16(bold ? 1 : 0).u16(0x7fff).u16(bold ? 700 : 400).u16(0).u8(0).u8(0).u8(129).u8(0);
    b.u8(name.length).u8(1).bytes(enc16(name));
  }));
}
function xfRec(w, { font = 0, style = false, center = false }) {
  rec(w, 0x00e0, body((b) => {
    b.u16(font).u16(0);
    b.u16(style ? 0xfff5 : 0x0001);
    b.u8(center ? 0x12 : 0x20);          // 가로 가운데 + 세로 가운데 / (기본) 아래
    b.u8(0).u8(0).u8(style ? 0 : 0xf8);
    b.u32(0).u32(0).u16((0x41 << 7) | 0x40);
  }));
}
const xlStr = (b, s) => { b.u16(s.length).u8(1).bytes(enc16(s)); };

// sheet = { name, cols: [{ width(글자 수) }], rows: [{ height(pt), cells: [{ text, size, bold }] }] }
export function buildXls({ name = "Sheet1", cols = [], rows = [] } = {}) {
  // 글꼴: 0~3 기본(4번은 엑셀이 건너뜀) → 5번부터 칸마다
  const fontKeys = [], fontOf = (c) => { const k = `${c.size || 10}|${c.bold ? 1 : 0}`; let i = fontKeys.indexOf(k); if (i < 0) { fontKeys.push(k); i = fontKeys.length - 1; } return i; };
  for (const r of rows) for (const c of r.cells || []) c._f = fontOf(c);
  const XF0 = 16;                                     // 0~14 스타일 XF · 15 기본 칸 XF · 16~ 칸마다

  const sheet = new Buf();
  rec(sheet, 0x0809, body((b) => b.u16(0x0600).u16(0x0010).u16(0x0dbb).u16(0x07cc).u32(0).u32(0x06)));
  rec(sheet, 0x0200, body((b) => b.u32(0).u32(rows.length).u16(0).u16(Math.max(1, cols.length)).u16(0)));
  cols.forEach((c, i) => rec(sheet, 0x007d, body((b) => b.u16(i).u16(i).u16(Math.round((c.width || 10) * 256)).u16(15).u16(0).u16(0))));
  rows.forEach((r, ri) => {
    if (r.height) rec(sheet, 0x0208, body((b) => b.u16(ri).u16(0).u16(Math.max(1, (r.cells || []).length)).u16(Math.round(r.height * 20)).u16(0).u16(0).u32(0x0100 | 0x40 | (15 << 16))));
  });
  rows.forEach((r, ri) => (r.cells || []).forEach((c, ci) => {
    const t = String(c.text ?? "");
    rec(sheet, 0x0204, body((b) => { b.u16(ri).u16(ci).u16(XF0 + c._f); xlStr(b, t); }));
  }));
  rec(sheet, 0x023e, body((b) => b.u16(0x06b6).u16(0).u16(0).u16(0x40).u16(0).u16(0).u16(0).u32(0)));
  rec(sheet, 0x000a, new Uint8Array(0));
  const sheetBytes = sheet.out();

  const glob = (sheetPos) => {
    const g = new Buf();
    rec(g, 0x0809, body((b) => b.u16(0x0600).u16(0x0005).u16(0x0dbb).u16(0x07cc).u32(0x41).u32(0x06)));
    rec(g, 0x0042, body((b) => b.u16(1200)));
    rec(g, 0x003d, body((b) => b.u16(0).u16(0).u16(0x3a5c).u16(0x2328).u16(0x0038).u16(0).u16(0).u16(1).u16(0x0258)));
    for (let i = 0; i < 4; i++) fontRec(g, { size: 10 });
    for (const k of fontKeys) { const [size, bold] = k.split("|"); fontRec(g, { size: Number(size), bold: bold === "1" }); }
    for (let i = 0; i < 15; i++) xfRec(g, { style: true });
    xfRec(g, {});
    fontKeys.forEach((_, i) => xfRec(g, { font: 5 + i, center: true }));
    rec(g, 0x0293, body((b) => b.u16(0x8000).u8(0).u8(0xff)));
    rec(g, 0x0085, body((b) => { b.u32(sheetPos).u8(0).u8(0); b.u8(name.length).u8(1).bytes(enc16(name)); }));
    rec(g, 0x000a, new Uint8Array(0));
    return g.out();
  };
  const size0 = glob(0).length;                        // 시트 시작 자리 = 앞 부분 길이
  const g = glob(size0);
  const wb = new Uint8Array(Math.max(4096, g.length + sheetBytes.length));
  wb.set(g, 0); wb.set(sheetBytes, g.length);
  return cfbWrap("Workbook", wb, g.length + sheetBytes.length);
}

// CFB(복합 문서) v3 · 512 바이트 칸 · 스트림 하나
function cfbWrap(streamName, data, realLen) {
  const SEC = 512, ENDC = 0xfffffffe, FREE = 0xffffffff, FATS = 0xfffffffd;
  const nData = Math.ceil(data.length / SEC);
  let nFat = 1;
  while (Math.ceil((nData + 1 + nFat) / 128) > nFat) nFat++;
  const dirSec = nData, fatStart = nData + 1, total = nData + 1 + nFat;
  const out = new Uint8Array(SEC * (total + 1));
  const dv = new DataView(out.buffer);
  // 머리
  [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1].forEach((v, i) => { out[i] = v; });
  dv.setUint16(24, 0x003e, true); dv.setUint16(26, 3, true); dv.setUint16(28, 0xfffe, true); dv.setUint16(30, 9, true); dv.setUint16(32, 6, true);
  dv.setUint32(44, nFat, true); dv.setUint32(48, dirSec, true); dv.setUint32(56, 4096, true);
  dv.setUint32(60, ENDC, true); dv.setUint32(64, 0, true); dv.setUint32(68, ENDC, true); dv.setUint32(72, 0, true);
  for (let i = 0; i < 109; i++) dv.setUint32(76 + i * 4, i < nFat ? fatStart + i : FREE, true);
  const sec = (n) => SEC * (n + 1);
  out.set(data, sec(0));
  // 목록(디렉터리)
  const dirAt = sec(dirSec);
  const entry = (i, nm, type, child, start, size) => {
    const o = dirAt + i * 128;
    const n16 = enc16(nm);
    out.set(n16, o); dv.setUint16(o + 64, nm ? n16.length + 2 : 0, true);
    out[o + 66] = type; out[o + 67] = 1;
    dv.setUint32(o + 68, FREE, true); dv.setUint32(o + 72, FREE, true); dv.setUint32(o + 76, child, true);
    dv.setUint32(o + 116, start, true); dv.setUint32(o + 120, size, true);
  };
  entry(0, "Root Entry", 5, 1, ENDC, 0);
  entry(1, streamName, 2, FREE, 0, data.length);
  entry(2, "", 0, FREE, 0, 0); entry(3, "", 0, FREE, 0, 0);
  // FAT
  const fat = new Uint32Array(nFat * 128).fill(FREE);
  for (let i = 0; i < nData; i++) fat[i] = i + 1 < nData ? i + 1 : ENDC;
  fat[dirSec] = ENDC;
  for (let i = 0; i < nFat; i++) fat[fatStart + i] = FATS;
  for (let i = 0; i < fat.length; i++) dv.setUint32(sec(fatStart) + i * 4, fat[i], true);
  void realLen;
  return out;
}

// 자사코드 라벨지: 1열 기존코드(작게) · 2열 변경코드(크게)
export function labelXls(rows = [], { small = 9, big = 20 } = {}) {
  return buildXls({
    name: "라벨지",
    cols: [{ width: 20 }, { width: 30 }],
    rows: [
      { height: 18, cells: [{ text: "기존코드", size: small, bold: true }, { text: "변경코드", size: small, bold: true }] },
      ...rows.map((r) => ({ height: 32, cells: [{ text: String(r.from ?? ""), size: small }, { text: String(r.to ?? ""), size: big, bold: true }] })),
    ],
  });
}
