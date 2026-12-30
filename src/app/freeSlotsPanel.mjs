// 🗄 상품 관리 › 자사코드 자리 (2026-11-27) — 피어싱 매대(A~T) 정리 · 신상품 자리 추천
//  · 12-17 (사장님): 두 칸을 확실히 나눔 — 「뺄 상품 · 단종코드 정리」 분홍 / 「신상품 자리 · 신상코드 찾기」 파랑 · 사이 빈칸
//    간격 막대 · 기간 · 출고량 줄 뺌 (출고량 = 안 봄) · 💻 PC 작업(다운로드·업로드·셀피아) / 📱 패드 작업(체크 → 완료 저장) 칸 나눔
//  · 11-27 3차: 표 칸 너비 끌기 · 매대 여러 개 · 요약 빼기 · 전달사항/임의필드 칸 · 상품 사이 빈 줄 · [엑셀 다운로드](☐/☑ 완료 칸)
//    · [엑셀 업로드](끌어다 놓기) · [✓ 완료 저장] → CS 시트 '자사코드이동' 탭 (slotSave/slotList) · [⬇ 매칭엑셀다운로드] 셀피아 자사코드 일괄 CSV
//    · 완료 저장한 이동은 셀피아에 올리기 전이라도 옮긴 것으로 계산 (서랍 자리 겹치지 않게)
//  · 11-27 2차: 대표코드가 같은 상품은 옵션 전부 같이 움직임 · 한 번에 찾을 상품 수(기본 5) · 간격·목록 높이(끌어서 조절)
//  · ① 뺄 상품 찾기: 단종·삭제(전달사항 · 임의필드 XXX) · 판매부진(기간 × 출고 개수) → 상품마다 박스(20개 미만 1 · 20개 이상 2 …)에 담아
//    아랫칸(B·D·F…) 30열 서랍 자리(1자리 = 1박스)로 옮길 목록
//  · ② 신상품 자리: 옵션 갯수 → 빈 칸(통합)에서 연결된 코드(한 줄) 또는 분리된 코드(가까운 2~3 블럭) 추천 (12-02)
//  · 데이터: 운영 허브 sellpia_stock_latest(자사코드 · 재고) · CS 시트 'XX표시' 탭(xxList) · 피킹 주문(출고)
//    또는 [📥 셀피아 엑셀] (상품코드 · 자사코드 · 재고 · 임의필드 칸) 한 파일로
//  · 셀피아에는 쓰지 않음 — 완료 기록만 CS 시트에 더함 · 셀피아 반영은 매칭 CSV 를 사람이(또는 셀피아 세션이) 올림
import { CS_BOARD_ENDPOINT, CS_BOARD_STORAGE_KEY, isCsBoardTokenValid } from "../domain/csBoard.mjs?v=20261111-msqa1";
import { buildSales, salesSum } from "../domain/productBoard.mjs?v=20261127-vs2";
import { buildXlsx } from "../domain/xlsxWriter.mjs?v=20261127-slots5";
import { labelXls } from "../domain/xlsBiff8.mjs?v=20261217-label1";
import { REMOTE_BOARD_STORAGE_KEY, REMOTE_BOARD_URL, isRemoteBoardTokenValid } from "../domain/remoteBoard.mjs?v=20261103-autohide2";
import { isVirtualStock, realStock } from "../domain/virtualStock.mjs?v=20261127-vs2";
import { buyDiscon, FS_DONE, FS_DRAWER, csvChunks, changedLatest, FS_SHEET_COLUMNS, FS_SHELVES, FS_TODO, applySaved, doneFromRows, freeCells, stockChange, stockCsv, parseCount, hasXxx, latestBySku, ownXx, lowerShelf, matchingCsv, planRetire, sheetLines, sheetRows, shelfSummary, suggestSlots } from "../domain/freeSlots.mjs?v=20261229-discon1";

const HUB_URL = "https://bpgvqmtsjgegnrdzmpep.supabase.co";
const HUB_KEY = "sb_publishable__NVp6Ra227_e1TQqQE40oA_O2PVwv5C";
const PICK_URL = "https://vgxocngpykhlkosiaeew.supabase.co";
const PICK_KEY = "sb_publishable_XVnKGJo66GZiYTq5Ivu8dA_SjBVvX0g";
const PICK_SESSION_KEY = "system-v3-picking-session-v1";
const PAGE = 1000;
const DAYS = [30, 60, 90, 180];
const MAXQ = [0, 1, 2, 3, 5];
const LIST_MAX = 300;
// 한 번에 찾을 상품 수 (0 = 전체) — 11-27 기본 5상품 · 12-02 버튼(5·10·20·50) 대신 직접 입력
const GAP_KEY = "system_v3_fs_gap";          // 11-27: 간격 · 목록 높이 — 끌어서 조절, 이 브라우저에 기억
const LIST_KEY = "system_v3_fs_list";
const COLS_KEY = "system_v3_fs_cols";
// 11-27 마지막 정보 기억 — 셀피아 엑셀(DB1 · DB2)이나 허브로 읽은 옵션을 이 브라우저(IndexedDB)에 두고, 다음에 열면 바로 그것으로 조회
const LAST_DB = "system_v3_fs", LAST_STORE = "kv", LAST_KEY = "last";
function lastDb(window) {
  return new Promise((ok, bad) => {
    const idb = window?.indexedDB;
    if (!idb) return bad(new Error("이 브라우저는 저장소가 없습니다"));
    const rq = idb.open(LAST_DB, 1);
    rq.onupgradeneeded = () => { try { rq.result.createObjectStore(LAST_STORE); } catch { /* 있음 */ } };
    rq.onsuccess = () => ok(rq.result);
    rq.onerror = () => bad(rq.error || new Error("저장소를 열지 못했습니다"));
  });
}
export async function lastGet(window) {
  try {
    const db = await lastDb(window);
    return await new Promise((ok) => { const rq = db.transaction(LAST_STORE, "readonly").objectStore(LAST_STORE).get(LAST_KEY); rq.onsuccess = () => ok(rq.result || null); rq.onerror = () => ok(null); });
  } catch { return null; }
}
export async function lastPut(window, value) {
  try {
    const db = await lastDb(window);
    return await new Promise((ok) => { const tx = db.transaction(LAST_STORE, "readwrite"); tx.objectStore(LAST_STORE).put(value, LAST_KEY); tx.oncomplete = () => ok(true); tx.onerror = () => ok(false); });
  } catch { return false; }
}
const SP_CHECK = "SELLPIA_DPCODE_CHECK", SP_APPLY = "SELLPIA_DPCODE_APPLY", SP_STOCK = "SELLPIA_STOCK_REQ";   // 12-17 재고 수정 요청 → PC: 원격실행_러너\셀피아_재고수정_V3요청.py → 작업센터 멘트보내기 「셀피아_상품」
// 11-27 원격 실행 보드 작업코드 (PC: 원격실행_러너\셀피아_자사코드_V3적용.py → 셀피아 세션 sellpia_dpcode_apply.py)
const SP_ACTIVE = ["대기", "실행중", "중지요청"];        // 11-27 3차: 표 칸 너비 (머리줄 경계선을 끌어서)
const COL_W = [90, 220, 150, 52, 120, 110, 130, 130, 62, 66];   // FS_SHEET_COLUMNS 기본 너비(px)

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const loose = (s) => { const h = esc(s).replace(/낱/g, '<mark class="fs-loose">낱</mark>'); return !/낱/.test(String(s || "")) && /(^|[^A-Z])E[EF]\s*-\s*\d/i.test(String(s || "")) ? `<mark class="fs-loose">낱</mark>${h}` : h; };   // 12-28 EE·EF(은피어싱류)도 낱 표시   // 11-27 자사코드 '낱' 글자만 밝은 노랑
const fmt = (n) => Number(n || 0).toLocaleString("ko-KR");
const LOWER = FS_SHELVES.filter((s) => lowerShelf(s) === s);   // B D F … T

const CSS = `
.fs-wrap{display:flex;flex-direction:column;gap:14px;font-size:14px}
.fs-box{border:1px solid #d9dee5;border-radius:10px;padding:12px 14px;background:#fff}
.fs-box h3{margin:0 0 10px;font-size:15px}
.fs-row[hidden]{display:none}
.fs-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:6px 0}
.fs-lab{color:#556;min-width:52px}
.fs-limit{display:inline-flex;align-items:center;gap:5px;margin-right:6px}
.fs-limit input{width:74px;padding:5px 8px;border:1px solid #c8ced6;border-radius:8px;font:inherit;text-align:right}
.fs-seg{display:inline-flex;border:1px solid #c8ced6;border-radius:8px;overflow:hidden}
.fs-seg button{border:0;background:#fff;padding:5px 10px;cursor:pointer;font:inherit}
.fs-seg button+button{border-left:1px solid #e1e5ea}
.fs-seg button.is-on{background:#2f6fde;color:#fff}
.fs-btn{border:1px solid #c8ced6;background:#f6f8fa;border-radius:8px;padding:5px 12px;cursor:pointer;font:inherit}
.fs-btn:disabled{opacity:.5;cursor:default}
.fs-btn-main{background:#2f6fde;border-color:#2f6fde;color:#fff}
.fs-status{color:#556;font-size:13px}
.fs-guide{display:grid;gap:3px;padding:8px 12px;border:1px solid #e5e7eb;border-radius:8px;background:#fffbeb;color:#556;font-size:12.5px}
.fs-guide b{color:#111827;font-size:13px}
.fs-guide i{font-style:normal;font-weight:800;color:#b91c1c;font-family:ui-monospace,Consolas,monospace;margin-right:5px}
.fs-guide u{text-decoration:none;font-weight:700;color:#111827}
.fs-loose{background:#ffeb3b;color:inherit;padding:0 2px;border-radius:3px;font-weight:800}
.fs-status.is-bad{color:#c0392b}
.fs-tbl{border-collapse:collapse;width:100%;font-size:13px}
.fs-tbl th,.fs-tbl td{border-bottom:1px solid #eef0f3;padding:4px 6px;text-align:left;white-space:nowrap}
.fs-tbl th{background:#f6f8fa;font-weight:600}
.fs-tbl td.n{text-align:right}
.fs-count{width:46px;padding:2px 4px;border:1px solid #cbd5e1;border-radius:4px;text-align:center;font-size:13px}.fs-count:focus{outline:2px solid #60a5fa;border-color:#60a5fa}.fs-count.is-bad{border-color:#dc2626;background:#fef2f2}
.fs-tbl.is-sum{width:auto}
.fs-tbl.is-sum td,.fs-tbl.is-sum th{min-width:70px}
.fs-bad{color:#c0392b;font-weight:600}
.fs-scroll{height:var(--fs-list,320px);overflow:auto;border:1px solid #eef0f3;border-radius:8px}
.fs-cards{display:flex;flex-wrap:wrap;gap:10px}
.fs-card{border:1px solid #d9dee5;border-radius:10px;padding:10px 12px;min-width:220px;background:#fbfcfe}
.fs-card b{font-size:15px}
.fs-card .fs-codes{font-family:ui-monospace,Consolas,monospace;font-size:12px;color:#334;margin:6px 0;white-space:pre-line}
.fs-tag{display:inline-block;font-size:11px;border-radius:6px;padding:1px 6px;margin-left:6px;background:#eef3ff;color:#2f6fde}
.fs-tag.is-near{background:#fff4e5;color:#b26a00}
.fs-num{display:inline-flex;align-items:center;gap:4px}
.fs-num b{min-width:28px;text-align:center;font-size:16px}
.fs-wrap{--g:14px;gap:var(--g)}.fs-wrap .fs-box{padding:calc(var(--g)*.85) calc(var(--g)*1)}.fs-wrap .fs-row{margin:calc(var(--g)*.4) 0;gap:calc(var(--g)*.4) calc(var(--g)*.7)}
.fs-wrap .fs-box h3{margin:0 0 calc(var(--g)*.7)}.fs-wrap .fs-tbl th,.fs-wrap .fs-tbl td{padding:calc(2px + var(--g)*.15) 6px}.fs-wrap .fs-seg button{padding:calc(2px + var(--g)*.2) 10px}
.fs-gap{display:inline-flex;align-items:center;gap:6px;color:#556}.fs-gap input{width:140px;cursor:ew-resize}
.fs-grip{height:10px;margin-top:2px;border-radius:5px;background:repeating-linear-gradient(90deg,#d9dee5 0 6px,transparent 6px 10px);cursor:ns-resize;touch-action:none}
.fs-tbl.is-list{table-layout:fixed;width:auto}
.fs-tbl.is-list th{position:relative;overflow:hidden;text-overflow:ellipsis}
.fs-tbl.is-list td{overflow:hidden;text-overflow:ellipsis}
.fs-tbl td.c,.fs-tbl th.c{text-align:center}
.fs-tbl td.to,.fs-tbl th.to{background:#f1f3f5}
.fs-tbl tr.fs-blank td{border-bottom:0;height:10px;padding:0}
.fs-rz{position:absolute;top:0;right:-3px;width:7px;height:100%;cursor:col-resize;z-index:1;touch-action:none}
.fs-rz:hover,.fs-rz.is-drag{background:#2f6fde55}
.fs-drop{display:inline-flex;align-items:center;gap:6px;border:2px dashed #9fb3d1;border-radius:8px;padding:5px 14px;color:#2f6fde;cursor:pointer;background:#f7faff}
.fs-sp{border:1px solid #d9dee5;border-radius:8px;padding:8px 10px;background:#fbfcfe;margin:6px 0}
.fs-sp pre{max-height:220px;overflow:auto;background:#f6f8fa;border-radius:6px;padding:6px 8px;font-size:12px;white-space:pre-wrap;margin:6px 0 0}
.fs-btn-go{background:#1f9d55;border-color:#1f9d55;color:#fff}
.fs-drop.is-over{background:#e3edff;border-color:#2f6fde}
.fs-acts{margin:6px 0}.fs-acts .fs-row{margin:4px 0}.fs-acts .fs-lab{min-width:60px;font-weight:600}
.fs-act{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:32px;min-width:150px;padding:0 12px;border-radius:8px;font-size:13px;line-height:1;white-space:nowrap}
.fs-act small{font-size:11px;opacity:.75}.fs-drop.fs-act{border-width:1px}
.fs-cnt{color:#dc2626;font-weight:700}
.fs-wrap .fs-tbl.is-list tbody tr:not(.fs-blank) td{height:26px;padding-top:0;padding-bottom:0;line-height:26px;vertical-align:middle}
.fs-tbl.is-list td input[type=checkbox],.fs-tbl.is-list th input[type=checkbox]{margin:0;vertical-align:middle}
.fs-grip:hover{background:repeating-linear-gradient(90deg,#2f6fde 0 6px,transparent 6px 10px)}
/* 12-17 두 칸 구분: 뺄 상품(분홍) · 신상품 자리(파랑) · 사이 빈칸 */
.fs-part{border-width:2px;border-radius:14px}
.fs-part-out{border-color:#f9a8d4;background:#fff7fb}
.fs-part-new{border-color:#93c5fd;background:#f5f9ff}
.fs-wrap .fs-box h3.fs-part-h{display:flex;align-items:baseline;gap:10px;margin:0 0 12px;padding:0 0 10px;font-size:24px;font-weight:900;letter-spacing:-.3px}
.fs-part-h small{font-size:14px;font-weight:700}
.fs-part-out .fs-part-h{color:#be185d;border-bottom:2px solid #fbcfe8}.fs-part-out .fs-part-h small{color:#db2777}
.fs-part-new .fs-part-h{color:#1d4ed8;border-bottom:2px solid #bfdbfe}.fs-part-new .fs-part-h small{color:#2563eb}
.fs-part-out .fs-seg button.is-on{background:#db2777}
.fs-part-new .fs-seg button.is-on{background:#2563eb}
.fs-part-gap{height:78px}
/* 12-17 신상품 자리 매대: 위 A C E … / 아래 B D F … */
.fs-shelf2{display:inline-grid;grid-template-rows:auto auto;grid-auto-flow:row;grid-template-columns:repeat(10,minmax(34px,auto));border:1px solid #c8ced6;border-radius:8px;overflow:hidden;background:#fff}
.fs-shelf2 button{border:0;border-right:1px solid #e1e5ea;border-bottom:1px solid #e1e5ea;background:#fff;padding:5px 10px;cursor:pointer;font:inherit}
.fs-shelf2 button:nth-child(10n){border-right:0}.fs-shelf2 button:nth-child(n+11){border-bottom:0}
.fs-part-new .fs-shelf2 button.is-on{background:#2563eb;color:#fff}
.fs-part-out .fs-scroll{background:#fff}
/* 12-17 💻 PC 작업 / 📱 패드 작업 */
.fs-split{display:flex;flex-wrap:wrap;gap:10px}
.fs-zone{flex:1 1 320px;border:1px dashed #cbd5e1;border-radius:10px;padding:6px 10px;background:#fff}
.fs-zone-h{display:block;font-size:13px;color:#334155;margin-bottom:2px}
.fs-zone-pad{border-color:#f472b6}
.fs-pad-tip{color:#64748b;font-size:12.5px}
.fs-pad-save{min-width:180px;height:44px;font-size:16px;font-weight:800}
/* 12-17 단계 ①②③… */
.fs-step{display:grid;grid-template-columns:26px 104px 1fr;align-items:center;gap:6px;margin:5px 0}
.fs-step-n{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#334155;color:#fff;font-weight:900;font-size:13px}
.fs-zone-pad .fs-step-n{background:#db2777}
.fs-step-t{font-weight:700;color:#334155;font-size:13px}
.fs-step-b{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.fs-load-btn{min-width:130px;font-weight:800}
.fs-label-btn{background:#fef3c7;border-color:#f59e0b;color:#92400e;font-weight:800}
.fs-drop.is-off{opacity:.5;pointer-events:none}
.fs-need-load{margin:10px 2px;font-weight:800;color:#be185d}
/* 패드(손가락)에서는 체크칸 · 줄을 크게 */
@media (pointer:coarse){
  .fs-wrap .fs-tbl.is-list tbody tr:not(.fs-blank) td{height:40px;line-height:40px}
  .fs-tbl.is-list td input[type=checkbox],.fs-tbl.is-list th input[type=checkbox]{width:26px;height:26px}
  .fs-seg button{padding:9px 14px}
}
`;

export function mountFreeSlots({ document, window, root, storages = [], autoLoad = false, fetchImpl = (...a) => window.fetch(...a), today = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10) } = {}) {
  if (!root) return null;
  const st = {
    options: [], source: "", loading: false, note: "", xxNote: "", salesNote: "", sales: null,
    xxx: true, xxxMode: "both", slowOn: false, days: 90, maxQ: 0, only: new Set(), limit: 5, raw: [], sp: { step: "", ids: [], rows: {}, chunks: [], lines: 0, error: "" }, saved: new Map(), savedNote: "", checked: new Set(), counts: new Map(), colW: COL_W.slice(), gap: 14, listH: 320,
    n: 3, shelf: "", mode: "line", plan: null, free: [], copied: "", fresh: false,   // 12-17 fresh = 이번에 [불러오기]를 눌렀는지 (단계 ②부터 열림)
  };
  const getNum = (k) => { for (const s of storages) { try { const v = Number(s?.getItem?.(k)); if (v) return v; } catch { /* 없음 */ } } return 0; };
  const setNum = (k, v) => { for (const s of storages) { try { s?.setItem?.(k, String(Math.round(v))); } catch { /* 없음 */ } } };
  st.gap = Math.min(30, Math.max(2, getNum(GAP_KEY) || st.gap));
  st.listH = Math.min(1200, Math.max(120, getNum(LIST_KEY) || st.listH));
  for (const s of storages) { try { const v = JSON.parse(s?.getItem?.(COLS_KEY) || "null"); if (Array.isArray(v) && v.length === COL_W.length) { st.colW = v.map((x, i) => Math.max(30, Number(x) || COL_W[i])); break; } } catch { /* 없음 */ } }
  if (!document.getElementById("fs-style")) { const s = document.createElement("style"); s.id = "fs-style"; s.textContent = CSS; document.head.appendChild(s); }
  const $ = (q) => root.querySelector(q);

  const csToken = () => {
    for (const s of storages) {
      try { const raw = JSON.parse(s?.getItem?.(CS_BOARD_STORAGE_KEY) || "null"); if (raw && isCsBoardTokenValid(raw.token)) return { token: String(raw.token).trim(), editor: String(raw.editor || "").slice(0, 20) }; } catch { /* 다음 */ }
    }
    return null;
  };
  async function csPost(body) {
    const t = csToken();
    if (!t) throw new Error("CS 시트 연결 필요");
    const res = await fetchImpl(CS_BOARD_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...body, token: t.token, editor: t.editor }) });
    if (!res.ok) throw new Error(`시트 응답 오류 (${res.status})`);
    const js = await res.json();
    if (js?.denied) throw new Error("비밀번호가 맞지 않습니다");
    return js;
  }
  async function pagedRest(base, path, headers, onPage) {
    const rows = [];
    for (let from = 0; ; from += PAGE) {
      const res = await fetchImpl(`${base}/rest/v1/${path}`, { headers: { ...headers, "Range-Unit": "items", Range: `${from}-${from + PAGE - 1}` }, cache: "no-store" });
      if (res.status === 401 || res.status === 403) { const e = new Error("로그인 필요"); e.auth = true; throw e; }
      if (!res.ok && res.status !== 206) throw new Error(`읽기 실패 (${res.status})`);
      const page = await res.json();
      rows.push(...page);
      onPage?.(rows.length);
      if (page.length < PAGE) break;
    }
    return rows;
  }

  root.innerHTML = `
    <div class="fs-wrap">
      <div class="fs-guide" title="2026-12-02 사장님 정리">
        <b>자사코드 X 규칙</b>
        <span><i>X[자사코드]</i> 재고가 어느 정도 남음 — 판매 유지 + 재고 소진 후 단종 &gt; <u>자사코드 변경 불가</u></span>
        <span><i>XX[자사코드]</i> 재고가 거의 없음 — 판매는 유지 + 재고 소진 후 단종 &gt; <u>자사코드 변경 가능</u></span>
        <span><i>XXX[30열 자사코드]</i> XX[30열 코드] + 재고 소진 없음 &gt; <u>사은품 대상</u></span>
      </div>
      <div class="fs-row"><span class="fs-status" data-fs-status></span></div>
      <div class="fs-box fs-part fs-part-out">
        <h3 class="fs-part-h">내릴 상품 <small>단종코드 정리</small></h3>
        <div class="fs-row"><span class="fs-lab">기준</span>
          <span class="fs-seg"><button type="button" data-fs-xxx title="자사코드 모든 옵션에 XX · 또는 셀피아 매입상품명에 핑크로켓_단종">단종 (자사코드 XX · 매입상품명 단종)</button></span>
        </div>
        <div class="fs-row" data-fs-xxxrow hidden></div>   <!-- 12-02: XXX 둘 다/하나 고르기 없앰 (자사코드 XX 만) -->
        <!-- 12-02 (사장님): [판매부진] 버튼 없앰 → 출고량을 고르면 그 기준이 켜짐 ('안 봄' = 끔) · 순서 = 기간 → 출고량 → 상품 수 -->
        <!-- 12-17 (사장님): 기간 · 출고량 줄 뺌 (출고량 = 안 봄) -->
        <div class="fs-row"><span class="fs-lab">내릴 상품 갯수</span>
          <span class="fs-limit"><input type="number" min="1" max="9999" step="1" inputmode="numeric" data-fs-limit-in aria-label="한 번에 찾을 상품 수" placeholder="전체"> 상품</span>
          <span class="fs-seg"><button type="button" data-fs-limit="0" title="갯수 제한 없이 조건에 맞는 상품 전부">전체</button></span>
        </div>
        <div class="fs-row"><span class="fs-lab">매대</span>
          <span class="fs-seg" title="여러 개 고를 수 있음"><button type="button" data-fs-only="">전체</button>${LOWER.map((s) => `<button type="button" data-fs-only="${s}">${FS_SHELVES[FS_SHELVES.indexOf(s) - 1]}·${s}</button>`).join("")}</span>
        </div>
        <div data-fs-plan></div>
      </div>
      <div class="fs-part-gap" aria-hidden="true"></div>
      <div class="fs-box fs-part fs-part-new">
        <h3 class="fs-part-h">올릴 상품 <small>신상코드 찾기</small></h3>
        <div class="fs-row"><span class="fs-lab">올릴 상품 옵션 갯수</span>
          <span class="fs-seg">${[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => `<button type="button" data-fs-nset="${n}">${n}</button>`).join("")}</span>
        </div>
        <div class="fs-row"><span class="fs-lab">매대</span>
          <span class="fs-seg"><button type="button" data-fs-shelf="">전체</button></span>
          <span class="fs-shelf2" title="위 줄 = 윗칸(A C E …) · 아래 줄 = 아랫칸(B D F …)">${FS_SHELVES.filter((s) => lowerShelf(s) !== s).map((s) => `<button type="button" data-fs-shelf="${s}">${s}</button>`).join("")}${LOWER.map((s) => `<button type="button" data-fs-shelf="${s}">${s}</button>`).join("")}</span>
        </div>
        <div class="fs-row"><span class="fs-lab">코드</span>
          <span class="fs-seg"><button type="button" data-fs-mode="line" title="끊기지 않고 한 줄로 이어진 자사코드만 보여 줍니다">연결된 코드</button><button type="button" data-fs-mode="split" title="한 줄이 아니어도 됩니다 — 같은 매대에서 가까운 2~3 블럭으로 나눠 보여 줍니다">분리된 코드</button></span>
        </div>
        <div data-fs-suggest></div>
      </div>
    </div>`;

  function status(text, cls = "") { const el = $("[data-fs-status]"); el.textContent = text; el.className = `fs-status ${cls}`; }
  const salesOf = (sku, days) => (st.sales ? salesSum(st.sales, sku, days, today()) : 0);

  function compute() {
    const slow = st.slowOn && st.sales ? { days: st.days, max: st.maxQ } : null;
    const ap = applySaved(st.raw, st.saved);              // 11-27 3차: 완료 저장한 이동은 셀피아에 올리기 전이라도 옮긴 것으로 계산
    st.options = ap.options; st.applied = ap.applied;
    st.plan = (st.xxx || slow) ? planRetire(st.options, { xxx: st.xxx, xxxMode: st.xxxMode, slow }, { salesOf, drawer: FS_DRAWER, only: [...st.only], limit: st.limit }) : null;
    st.free = freeCells(st.options, { vacated: st.plan?.vacated || new Set() });
    const live = new Set((st.plan?.moves || []).map((m) => m.sku));
    for (const k of [...st.checked]) if (!live.has(k)) st.checked.delete(k);
  }

  // 12-17 오늘 완료 저장한 것 → 라벨지
  const todayLabels = () => [...st.saved.values()].filter((r) => String(r.at || "").startsWith(today()))
    .sort((a, b) => String(a.at).localeCompare(String(b.at)) || String(a.to).localeCompare(String(b.to), "en", { numeric: true }));
  function stepsHtml(nCheck, hasList) {
    const off = st.fresh ? "" : "disabled";
    const nLab = todayLabels().length;
    const step = (n, title, inner) => `<div class="fs-step"><span class="fs-step-n">${n}</span><span class="fs-step-t">${title}</span><span class="fs-step-b">${inner}</span></div>`;
    const load = `<button type="button" class="fs-btn fs-btn-main fs-act fs-load-btn" data-fs-load ${st.loading ? "disabled" : ""}>⟳ 불러오기</button>`;
    const label = `<button type="button" class="fs-btn fs-act fs-label-btn" data-fs-label ${st.fresh && nLab ? "" : "disabled"} title="오늘 완료 저장한 자사코드 — 1열 기존코드(작게) · 2열 변경코드(크게) · 엑셀 97-2003(.xls)">🏷 라벨지 파일 <small>(오늘 ${fmt(nLab)}개 · 엑셀97)</small></button>`;
    return `
      <div class="fs-acts fs-split">
        <div class="fs-zone fs-zone-pc"><b class="fs-zone-h">💻 PC 작업</b>
          ${step("①", "불러오기", `${load}<label class="fs-btn fs-act" title="DB1 PC LIST · DB2 AC-LIST 파일 그대로 (둘 다 한 번에 골라도 됨)">📥 셀피아 엑셀 <small>(DB1 · DB2)</small><input type="file" accept=".xlsx,.xlsm,.xls" multiple data-fs-file hidden></label>`)}
          ${step("②", "정리 목록 받기", `<button type="button" class="fs-btn fs-act" data-fs-excel ${st.fresh && hasList ? "" : "disabled"} title="화면의 정리 목록 그대로 — 옮긴 줄의 완료 칸에 0 · o · ㅇ 을 치면 완료">📄 엑셀다운로드 <small>(정리 목록)</small></button>`)}
          ${step("③", "완료 엑셀 올리기", `<label class="fs-drop fs-act ${off ? "is-off" : ""}" data-fs-drop title="완료 칸에 0 · o · ㅇ (또는 ☑) 을 친 엑셀을 여기에 끌어다 놓거나 눌러서 고르기">📤 엑셀 업로드 <small>(끌어다 놓기)</small><input type="file" accept=".xlsx,.xlsm,.xls" data-fs-up hidden ${off}></label>`)}
          ${step("④", "셀피아 반영", `<button type="button" class="fs-btn fs-act" data-fs-csv ${off} title="V3에 저장된 완료 기록 중 바뀐 것 → 셀피아 자사코드 일괄 CSV (옵션코드,자사코드 · 머리줄 없음)">📄 셀피아 CSV</button><button type="button" class="fs-btn fs-btn-main fs-act" data-fs-sp-check ${st.fresh && !spBusy() ? "" : "disabled"} title="완료 저장한 자사코드를 사무실 PC 가 셀피아와 비교 (업로드 안 함) → 확인 뒤 [셀피아에 적용]">🔄 셀피아 업데이트</button>`)}
          ${step("⑤", "라벨지", label)}
        </div>
        <div class="fs-zone fs-zone-pad"><b class="fs-zone-h">📱 패드 작업</b>
          ${step("①", "불러오기", load)}
          ${step("②", "완료 체크", `<span class="fs-pad-tip">${st.fresh ? "옮긴 상품: 센 개수를 실재고 칸에 적고(다를 때만) 완료 체크" : "① 불러오기를 먼저 누르세요"}</span>`)}
          ${step("③", "완료 저장", `<button type="button" class="fs-btn fs-btn-main fs-act fs-pad-save" data-fs-save ${st.fresh && nCheck ? "" : 'aria-disabled="true" style="opacity:.55"'}>✓ 완료 저장${nCheck ? ` (${fmt(nCheck)})` : ""}</button>`)}
          ${step("④", "라벨지", label)}
          <div class="fs-row"><span class="fs-status">${esc(st.savedNote)}</span></div>
        </div>
      </div>`;
  }

  function renderPlan() {
    const box = $("[data-fs-plan]");
    const p = st.plan;
    if (!st.fresh || !st.options.length || !p) {
      box.innerHTML = `${stepsHtml(0, false)}<p class="fs-status fs-need-load">${!st.fresh ? "① [⟳ 불러오기] 를 먼저 누르세요 — 누르면 목록이 나옵니다" : !p ? "기준을 하나 이상 고르세요" : ""}</p>`;
      return;
    }
    const all = [...p.moves, ...p.overflow];
    const lines = sheetLines(all.slice(0, LIST_MAX));
    const nCheck = st.checked.size;
    const head = FS_SHEET_COLUMNS.map((t, i) => `<th class="${i === 7 ? "to" : i === 3 || i >= 8 ? "c" : ""}">${i === 9 ? `<input type="checkbox" data-fs-checkall title="모두 체크" ${all.length && all.every((m) => !m.to || st.checked.has(m.sku)) ? "checked" : ""}> 완료` : i === 2 ? `${esc(t)} <b class="fs-cnt">(${fmt(all.length)}개)</b>` : esc(t)}<span class="fs-rz" data-fs-rz="${i}"></span></th>`).join("");
    const row = (m) => m ? `<tr><td>${esc(m.sku)}</td><td title="${esc(m.product)}">${esc(m.product)}</td><td title="${esc(m.option)}">${esc(m.option)}</td><td class="c">${fmt(m.stock)}</td><td title="${esc(m.note)}">${esc(m.note)}</td><td title="${esc(m.memo)}">${esc(m.memo)}</td><td>${loose(m.from)}</td><td class="to">${m.to ? loose(m.to) : '<span class="fs-bad">자리 없음</span>'}</td><td class="c">${m.to ? `<input type="text" inputmode="numeric" class="fs-count" data-fs-count="${esc(m.sku)}" value="${st.counts.has(m.sku) ? st.counts.get(m.sku) : ""}" placeholder="-" title="옮기면서 센 실제 개수 — 비우면 재고 그대로">` : ""}</td><td class="c">${m.to ? `<input type="checkbox" data-fs-check="${esc(m.productCode)}" ${st.checked.has(m.sku) ? "checked" : ""}>` : ""}</td></tr>`
      : `<tr class="fs-blank"><td colspan="${FS_SHEET_COLUMNS.length}"></td></tr>`;
    box.innerHTML = `
      ${stepsHtml(nCheck, all.length > 0)}
      ${spHtml()}
      ${lines.length ? `<div class="fs-scroll"><table class="fs-tbl is-list" style="width:${st.colW.reduce((a, x) => a + x, 0)}px"><colgroup>${st.colW.map((w) => `<col style="width:${w}px">`).join("")}</colgroup><thead><tr>${head}</tr></thead><tbody>
        ${lines.map(row).join("")}
      </tbody></table></div><div class="fs-grip" data-fs-grip title="끌어서 목록 높이 조절"></div>${all.length > LIST_MAX ? `<p class="fs-status">앞 ${LIST_MAX}줄만 보임 — 전체는 엑셀로</p>` : ""}` : `<p class="fs-status">해당 상품 없음 — 내릴 상품: <b>모든 옵션</b> 자사코드에 XX · 또는 매입상품명에 「핑크로켓_단종」 (DB1·DB2 단종상품 탭). 셀피아 정리 뒤 다시 [⟳ 불러오기]</p>`}`;
  }

  // ---------- 11-27 [셀피아 업데이트]: CSV 만들기 + 원격 실행 보드로 PC 배치 (① 점검 → ② 적용) ----------
  const spBusy = () => st.sp.step === "checking" || st.sp.step === "applying";
  function spHtml() {
    const sp = st.sp;
    if (!sp.step) return "";
    const rows = sp.ids.map((id) => sp.rows[id]).filter(Boolean);
    const stat = rows.map((r) => r["상태"]).join(" · ") || "요청 중";
    const log = rows.map((r) => String(r["로그"] || "").split("\n").filter((l) => l.trim()).slice(-14).join("\n")).join("\n—\n");
    const title = { checking: `① 셀피아 점검 중 (${sp.lines}옵션) — 사무실 PC`, checked: `① 점검 끝 (${sp.lines}옵션) — 아래 목록을 보고 적용하세요`, applying: `② 셀피아에 적용 중 (${sp.lines}옵션)`, applied: `② 적용 끝 (${sp.lines}옵션) — 결과는 아래와 진행중 파일 보관\\셀피아_자사코드_결과_*.csv`, error: "셀피아 업데이트 실패" }[sp.step] || "";
    const okCheck = sp.step === "checked" && rows.length && rows.every((r) => r["상태"] === "완료");
    return `<div class="fs-sp"><b>${esc(title)}</b> <span class="fs-status">${esc(stat)}</span>${sp.error ? ` <span class="fs-bad">${esc(sp.error)}</span>` : ""}
      ${okCheck ? ` <button type="button" class="fs-btn fs-btn-go" data-fs-sp-apply>✅ 셀피아에 적용</button>` : ""} <button type="button" class="fs-btn" data-fs-sp-close>닫기</button>
      ${log ? `<pre>${esc(log)}</pre>` : ""}</div>`;
  }
  const boardToken = () => {
    for (const s of storages) { try { const v = JSON.parse(s?.getItem?.(REMOTE_BOARD_STORAGE_KEY) || "null"); if (isRemoteBoardTokenValid(v?.token)) return String(v.token).trim(); } catch { /* 다음 */ } }
    return "";
  };
  async function boardApi(query = {}, body = null) {
    const token = boardToken();
    if (!token) throw new Error("원격 실행 보드 연결 필요 — 상품 관리 › 발주 화면에서 보드 토큰을 한 번 넣어 주세요");
    const url = new URL(REMOTE_BOARD_URL);
    Object.entries(query).forEach(([k, v]) => url.searchParams.set(k, v));
    url.searchParams.set("token", token);
    const res = await fetchImpl(url.toString(), body ? { method: "POST", body: JSON.stringify({ token, ...body }), headers: { "Content-Type": "text/plain;charset=utf-8" } } : {});
    if (!res.ok) throw new Error(`보드 응답 오류 (${res.status})`);
    return res.json();
  }
  async function spRun(code, stepRun, stepDone) {
    const sp = st.sp;
    sp.step = stepRun; sp.ids = []; sp.rows = {}; sp.error = ""; renderPlan();
    try {
      for (const part of sp.chunks) {
        const r = await boardApi({}, { action: "enqueue", code, params: { csv64: part } });
        if (!r?.ok) throw new Error(r?.error || "요청 등록 실패");
        sp.ids.push(String(r.id));
      }
      status(`작업센터(원격 실행 보드)에 올렸습니다 — 사무실 PC 가 곧 시작합니다 (1~3분)`);
      for (let t = 0; t < 120; t++) {            // 5초마다, 최대 10분
        await new Promise((ok) => window.setTimeout(ok, 5000));
        const q = await boardApi({ action: "queue", n: 50 });
        for (const row of q?.queue || []) if (sp.ids.includes(String(row.ID))) sp.rows[String(row.ID)] = row;
        renderPlan();
        const rows = sp.ids.map((id) => sp.rows[id]);
        if (rows.every((r) => r && !SP_ACTIVE.includes(r["상태"]))) break;
      }
      const rows = sp.ids.map((id) => sp.rows[id]);
      if (!rows.every((r) => r && !SP_ACTIVE.includes(r["상태"]))) throw new Error("10분 안에 끝나지 않았습니다 — 원격 실행 보드에서 상태를 확인해 주세요");
      sp.step = stepDone;
      if (!rows.every((r) => r["상태"] === "완료")) sp.error = "PC 배치가 실패했습니다 — 아래 로그 확인";
      status(sp.error ? sp.error : stepDone === "checked" ? "셀피아 점검 끝 — 목록을 보고 [✅ 셀피아에 적용]" : "✓ 셀피아에 적용 끝", sp.error ? "is-bad" : "");
    } catch (error) {
      sp.step = "error"; sp.error = error.message; status(`셀피아 업데이트: ${error.message}`, "is-bad");
    }
    renderPlan();
  }
  async function spCheck() {
    if (spBusy()) return;
    await loadSaved();
    const latest = changedLatest(st.saved, st.raw);
    if (!latest.size) { status(st.saved.size ? "셀피아에 올릴 바뀐 자사코드가 없습니다 (완료 저장한 것이 이미 같음)" : "완료 저장한 기록이 없습니다", "is-bad"); render(); return; }
    st.sp.lines = latest.size;
    st.sp.chunks = csvChunks(matchingCsv(latest));
    await spRun(SP_CHECK, "checking", "checked");
  }
  async function spApply() {
    if (st.sp.step !== "checked" || !st.sp.chunks.length) return;
    await spRun(SP_APPLY, "applying", "applied");
  }

  function renderSuggest() {
    const box = $("[data-fs-suggest]");
    if (!st.options.length) { box.innerHTML = ""; return; }
    // 12-02 (사장님): 빈 칸은 '비운 칸 · 원래 빈 칸' 구분 없이 통합 · 고르는 것은 연결된 코드(끊기지 않은 한 줄) / 분리된 코드(가까운 2~3 블럭)
    const free = st.free;
    const list = suggestSlots(free, st.n, { shelf: st.shelf, mode: st.mode });
    const nFree = free.filter((f) => !st.shelf || f.shelf === st.shelf).length;
    const codesHtml = (s) => (s.blocks ? s.blocks.map((b) => b.map(loose).join("\n")).join("\n\n") : s.codes.map(loose).join("\n"));
    const none = st.mode === "split"
      ? (st.n < 2 ? "분리된 코드는 옵션 2개부터입니다" : `${fmt(st.n)}칸을 2~3 블럭으로 나눠 둘 자리가 없습니다 — [연결된 코드]를 보거나 매대를 바꿔 보세요`)
      : `한 줄로 이어진 ${fmt(st.n)}칸이 없습니다 — [분리된 코드]를 눌러 보세요`;
    box.innerHTML = `
      <p class="fs-status">빈 칸 ${fmt(nFree)}개</p>
      ${list.length ? `<div class="fs-cards">${list.map((s, i) => `
        <div class="fs-card"><b>${esc(s.label)}</b><span class="fs-tag ${s.kind === "line" ? "" : "is-near"}">${s.kind === "line" ? "연결" : `분리 ${s.blocks ? s.blocks.length : 2}블럭`}</span>
          <div class="fs-codes">${codesHtml(s)}</div>
          <button type="button" class="fs-btn" data-fs-copy="${i}">${st.copied === s.label ? "✓ 복사됨" : "📋 복사"}</button></div>`).join("")}</div>`
        : `<p class="fs-status">${none}</p>`}`;
    box._list = list;
  }

  function render() {
    for (const b of root.querySelectorAll("[data-fs-days]")) b.classList.toggle("is-on", Number(b.dataset.fsDays) === st.days);
    for (const b of root.querySelectorAll("[data-fs-maxq]")) b.classList.toggle("is-on", st.slowOn ? Number(b.dataset.fsMaxq) === st.maxQ : b.dataset.fsMaxq === "-1");
    for (const b of root.querySelectorAll("[data-fs-only]")) b.classList.toggle("is-on", b.dataset.fsOnly ? st.only.has(b.dataset.fsOnly) : !st.only.size);
    for (const b of root.querySelectorAll("[data-fs-shelf]")) b.classList.toggle("is-on", b.dataset.fsShelf === st.shelf);
    for (const b of root.querySelectorAll("[data-fs-nset]")) b.classList.toggle("is-on", Number(b.dataset.fsNset) === st.n);
    for (const b of root.querySelectorAll("[data-fs-mode]")) b.classList.toggle("is-on", b.dataset.fsMode === st.mode);
    $("[data-fs-xxx]").classList.toggle("is-on", st.xxx);
    for (const b of root.querySelectorAll("[data-fs-xmode]")) b.classList.toggle("is-on", b.dataset.fsXmode === st.xxxMode);
    for (const b of root.querySelectorAll("[data-fs-limit]")) b.classList.toggle("is-on", Number(b.dataset.fsLimit) === st.limit);
    { const li = $("[data-fs-limit-in]"); const want = st.limit > 0 ? String(st.limit) : ""; if (li && root.ownerDocument.activeElement !== li && li.value !== want) li.value = want; }
    applySize();
    $("[data-fs-xxxrow]").hidden = !st.xxx;
    { const dr = $("[data-fs-daysrow]"); if (dr) dr.style.opacity = st.slowOn ? "" : "0.45"; }   // 12-17 기간 줄 없음
    renderPlan();
    renderSuggest();
    if (st.options.length && !st.loading) {
      status(`${st.source} · 자사코드 ${fmt(st.options.length)}옵션 · 단종: ${st.xxNote}${st.applied ? ` · 완료 저장 반영 ${fmt(st.applied)}옵션` : ""}${st.slowOn ? ` · 출고: ${st.salesNote}` : ""}`, st.slowOn && !st.sales ? "is-bad" : "");
    }
  }
  const refresh = () => { compute(); render(); };

  async function loadSales() {
    let session = null;
    for (const s of storages) {
      try { const v = JSON.parse(s?.getItem(PICK_SESSION_KEY) || "null"); if (v?.token && !(Date.parse(v.expiresAt) <= Date.now())) { session = v; break; } } catch { /* 다음 */ }
    }
    if (!session?.token) { st.sales = null; st.salesNote = "피킹 로그인 필요 — 피킹시스템에서 로그인한 탭에서 오면 보입니다"; return; }
    const headers = { apikey: PICK_KEY, Authorization: `Bearer ${PICK_KEY}`, "x-picking-session": session.token };
    try {
      const orders = await pagedRest(PICK_URL, "orders?select=ord_no,receipt_date&order=ord_no.asc", headers);
      const items = await pagedRest(PICK_URL, "order_items?select=ord_no,p_code,qty&order=ord_no.asc", headers, (n) => status(`출고 수량 계산 중… ${fmt(n)}줄`));
      st.sales = buildSales(orders, items);
      st.salesNote = st.sales.first ? `${st.sales.first} ~ ${st.sales.last}` : "피킹 주문 데이터 없음";
    } catch (error) {
      st.sales = null;
      st.salesNote = error.auth ? "피킹 로그인이 만료됐습니다" : `못 읽음 (${error.message})`;
    }
  }

  // 12-17 아침 셀피아 DB1·DB2 — 사무실 PC 가 매일 아침 피킹 DB 에 올려 둔 것 (PC · 패드 모두, 로그인 필요 없음)
  //  · 없거나 못 읽으면 false → 예전처럼 운영 허브
  async function loadMorningDb() {
    const rpc = async (name, body) => {
      const res = await fetchImpl(`${PICK_URL}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: PICK_KEY, Authorization: `Bearer ${PICK_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(body || {}), cache: "no-store" });
      if (!res.ok) throw new Error(`${name} ${res.status}`);
      return res.json();
    };
    let info;
    try { info = await rpc("sellpia_snapshot_info"); } catch { return false; }
    if (!info?.rows || !info?.completed_at) return false;
    status("셀피아 DB(아침) 불러오는 중…");
    const rows = [];
    for (let after = ""; ;) {
      const page = await rpc("sellpia_snapshot_page", { p_after: after, p_limit: PAGE });
      rows.push(...page);
      status(`셀피아 DB(아침) 불러오는 중… ${fmt(rows.length)}줄`);
      if (page.length < PAGE) break;
      after = page[page.length - 1].sku;
    }
    if (!rows.length) return false;
    st.raw = rows.filter((r) => String(r.own_sku || "").trim()).map((r) => {
      const raw = Number(r.stock_raw) || 0;
      const memo = r.memo == null ? undefined : String(r.memo);
      const note = r.note == null ? undefined : String(r.note);
      return { sku: String(r.sku), ownSku: String(r.own_sku).trim(), stock: realStock(raw), raw, virtual: isVirtualStock(raw), memo, note, xxx: hasXxx(memo) && (note === undefined || hasXxx(note)), product: String(r.product || ""), option: String(r.option || "") };
    });
    const at = new Date(new Date(info.completed_at).getTime() + 9 * 3600000).toISOString().slice(5, 16).replace("T", " ");
    const today = new Date(Date.now() + 9 * 3600000).toISOString().slice(5, 10);
    st.source = `셀피아 DB ${info.files || ""} (${at}${at.slice(0, 5) === today ? "" : " · 오늘 것 아님"})`;
    st.xxNote = `자사코드 XX ${fmt(st.raw.filter((o) => ownXx(o.ownSku)).length)}옵션 · 매입상품명 단종 ${fmt(st.raw.filter(buyDiscon).length)}옵션 · 가상재고 ${fmt(st.raw.filter((o) => o.virtual).length)}옵션 (1000 단위 뺌)`;
    await Promise.all([loadSales(), loadSaved()]);
    compute();
    remember();
    st.fresh = true;
    return true;
  }

  async function load() {
    if (st.loading) return;
    st.loading = true; render();
    try {
      if (await loadMorningDb()) return;
      status("셀피아 재고 불러오는 중…");
      const hub = { apikey: HUB_KEY, Authorization: `Bearer ${HUB_KEY}` };
      const rows = await pagedRest(HUB_URL, "sellpia_stock_latest?select=sellpia_sku_code,sellpia_product_code,sellpia_product_name,sellpia_option_name,own_sku,stock,note:raw_payload->>note,memo:raw_payload->>memo&order=sellpia_sku_code.asc", hub, (n) => status(`셀피아 재고 불러오는 중… ${fmt(n)}줄`));
      st.raw = rows.filter((r) => String(r.own_sku || "").trim()).map((r) => ({
        sku: String(r.sellpia_sku_code || ""), productCode: String(r.sellpia_product_code || ""), product: String(r.sellpia_product_name || ""), option: String(r.sellpia_option_name || ""),
        ownSku: String(r.own_sku || "").trim(), stock: realStock(r.stock), raw: Number(r.stock) || 0, virtual: isVirtualStock(r.stock),
        ...(r.note == null && r.memo == null ? {} : { note: String(r.note ?? ""), memo: String(r.memo ?? "") }),   // 12-02 허브 업로드가 전달사항·임의필드도 저장 → 두 칸 그대로 (예전 스냅샷은 XX표시 탭)
      }));
      const withMemo = st.raw.filter((o) => o.note !== undefined).length;
      st.xxNote = `자사코드 XX ${fmt(st.raw.filter((o) => ownXx(o.ownSku)).length)}옵션${withMemo ? ` · 전달사항·임의필드 ${fmt(withMemo)}옵션` : ""}`;   // 12-02: XX표시 탭 대신 자사코드 XX
      st.source = "운영 허브";
      await Promise.all([loadSales(), loadSaved()]);
      compute();
      remember();
      st.fresh = true;
    } catch (error) {
      status(`불러오지 못했습니다: ${error.message}`, "is-bad");
    } finally { st.loading = false; render(); }
  }

  function loadSheetJs() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise((ok, bad) => {
      const sc = document.createElement("script");
      sc.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
      sc.onload = () => ok(window.XLSX); sc.onerror = () => bad(new Error("엑셀 읽기 도구를 받지 못했습니다"));
      document.head.appendChild(sc);
    });
  }
  // 11-27 DB1 PC LIST · DB2 AC-LIST (.xlsm) 그대로 — 여러 파일을 한 번에 · 파일마다 자사코드 머리줄이 있는 시트(Sheet1)를 찾음
  async function loadFile(fileOrList) {
    const files = [...(fileOrList?.length !== undefined && typeof fileOrList !== "string" ? fileOrList : [fileOrList])].filter(Boolean);
    if (!files.length || st.loading) return;
    st.loading = true; render(); status(`${files.map((f) => f.name).join(" · ")} 읽는 중…`);
    try {
      const XLSX = await loadSheetJs();
      const seen = new Set(), opts = [], names = [];
      for (const file of files) {
        const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
        let got = [];
        for (const name of wb.SheetNames) {
          got = optionsFromRows(XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: "" }));
          if (got.length) break;
        }
        if (wb.SheetNames.includes("단종상품")) got = got.concat(optionsFromRows(XLSX.utils.sheet_to_json(wb.Sheets["단종상품"], { header: 1, raw: false, defval: "" })));   // 12-29 주문서가 넣는 단종 탭
        if (!got.length) throw new Error(`${file.name}: 머리줄에 상품코드 · 자사코드 칸이 있어야 합니다`);
        for (const o of got) if (!seen.has(o.sku)) { seen.add(o.sku); opts.push(o); }
        names.push(`${file.name.replace(/\.[^.]+$/, "")} ${fmt(got.length)}`);
      }
      st.raw = opts;
      st.source = names.join(" + ");
      await loadSaved();
      st.xxNote = `엑셀 자사코드 XX ${fmt(opts.filter((o) => ownXx(o.ownSku)).length)}옵션 · 매입상품명 단종 ${fmt(opts.filter(buyDiscon).length)}옵션 · 가상재고 ${fmt(opts.filter((o) => o.virtual).length)}옵션 (1000 단위 뺌)`;
      if (!st.sales) await loadSales();
      compute();
      remember();
      st.fresh = true;
    } catch (error) {
      status(`엑셀을 읽지 못했습니다: ${error.message}`, "is-bad");
    } finally { st.loading = false; render(); }
  }

  const stamp = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(2, 16).replace(/[-T:]/g, "").replace(/^(\d{6})(\d{4})$/, "$1_$2");
  function download(data, name, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  // 엑셀 다운로드: 화면 표 그대로 (상품 사이 빈 줄 · 완료 칸은 ☐/☑ 고르기 목록)
  function exportExcel() {
    const p = st.plan;
    if (!p) return;
    const moves = [...p.moves, ...p.overflow];
    const rows = sheetRows(moves, st.checked, st.counts);
    // 12-17: 고르기 목록(마우스 선택) 없앰 — 완료 칸에 0 · o · ㅇ 을 치면 완료
    const bytes = buildXlsx({ sheetName: "자사코드 옮길 목록", columns: FS_SHEET_COLUMNS.map((title, i) => ({ title, width: Math.max(4, Math.round(st.colW[i] / 7)) })), rows });
    download(bytes, `자사코드_옮길목록_${stamp()}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  }
  // 완료 기록 (CS 시트 '자사코드이동' 탭)
  const kst = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(5, 16).replace("T", " ");
  function remember() {                                   // 11-27 마지막 정보 — 다음에 열 때 DB 를 다시 안 넣어도 되게
    if (!st.raw?.length) return;
    lastPut(window, { raw: st.raw, source: st.source.replace(/ · 마지막 정보 .*$/, ""), xxNote: st.xxNote, at: kst() });
  }
  async function restore() {
    const c = await lastGet(window);
    if (!c?.raw?.length || st.raw?.length || st.loading) return false;
    st.loading = true; render();
    try {
      st.raw = c.raw;
      st.source = `${c.source} · 마지막 정보 ${c.at}`;
      st.xxNote = c.xxNote || "";
      await Promise.all([loadSales(), loadSaved()]);
      compute();
    } catch (error) {
      status(`마지막 정보를 열지 못했습니다: ${error.message}`, "is-bad");
    } finally { st.loading = false; render(); }
    return true;
  }

  async function loadSaved() {
    if (!csToken()) { st.savedNote = "완료 기록: CS 시트 연결 필요"; return; }
    try {
      const js = await csPost({ action: "slotList" });
      if (js?.ok === false) throw new Error(js.error || "읽기 실패");
      st.saved = latestBySku(js.items || []);
      st.savedNote = `완료 기록 ${fmt(st.saved.size)}옵션`;
    } catch (error) { st.savedNote = `완료 기록 못 읽음 (${error.message})`; }
  }
  async function saveDone(items, how) {
    if (!items.length) { status(`${how}: 완료(☑) 표시한 줄이 없습니다`, "is-bad"); return; }
    status(`${how}: ${fmt(items.length)}옵션 저장 중…`);
    const byId = new Map((st.raw || []).map((o) => [o.sku, o]));
    const changes = items.filter((it) => it.count !== undefined).map((it) => stockChange({ ...(byId.get(it.sku) || {}), sku: it.sku, product: it.product, option: it.option }, it.count)).filter(Boolean);
    try {
      const js = await csPost({ action: "slotSave", items: items.map(({ count, ...rest }) => rest) });
      if (js?.ok === false) throw new Error(js.error || "저장 실패");
      st.checked.clear();
      await loadSaved();
      compute(); render();
      for (const it of items) st.counts.delete(it.sku);
      const msg = `✓ ${how}: ${fmt(js.saved)}옵션 완료 저장 (${String(js.at || "").slice(5, 16)})`;
      status(changes.length ? `${msg} · 재고 수정 ${fmt(changes.length)}옵션 셀피아에 요청 중…` : `${msg} — [엑셀다운로드 (셀피아 CSV)]로 셀피아에 올리세요`);
      if (changes.length) await sendStock(changes, msg);
    } catch (error) { status(`${how} 실패: ${error.message}`, "is-bad"); }
  }
  // 12-17 실재고가 다른 옵션 → 원격 실행 보드 → 사무실 PC 가 작업센터 「셀피아_상품」 세션에 메신저로 재고 수정 요청
  async function sendStock(changes, msg = "") {
    try {
      const ids = [];
      for (const part of csvChunks(stockCsv(changes))) {
        const r = await boardApi({}, { action: "enqueue", code: SP_STOCK, params: { csv64: part } });
        if (!r?.ok) throw new Error(r?.error || "요청 등록 실패");
        ids.push(String(r.id));
      }
      status(`${msg} · 재고 수정 ${fmt(changes.length)}옵션 → 셀피아_상품 세션에 요청을 올렸습니다 (사무실 PC 1~2분)`);
      for (let t = 0; t < 36; t++) {            // 5초마다, 최대 3분
        await new Promise((ok) => window.setTimeout(ok, 5000));
        const q = await boardApi({ action: "queue", n: 50 });
        const rows = ids.map((id) => (q?.queue || []).find((row) => String(row.ID) === id));
        if (rows.every((r) => r && !SP_ACTIVE.includes(r["상태"]))) {
          const ok = rows.every((r) => r["상태"] === "완료");
          status(ok ? `${msg} · ✓ 재고 수정 ${fmt(changes.length)}옵션 셀피아_상품 세션에 보냄` : `${msg} · 재고 수정 요청 실패 — 원격 실행 보드 로그 확인`, ok ? "" : "is-bad");
          return;
        }
      }
      status(`${msg} · 재고 수정 요청이 아직 처리 중입니다 — 원격 실행 보드에서 확인`);
    } catch (error) {
      status(`${msg} · 재고 수정 요청 못 보냄: ${error.message} (${changes.map((c) => `${c.sku} ${c.before}→${c.after}`).join(", ").slice(0, 200)})`, "is-bad");
    }
  }
  function saveChecked() {
    // 12-30 태블릿: 회색이라 눌러도 반응이 없던 것 → 왜 안 되는지 알려 줌
    if (st.loading) { status("불러오는 중입니다 — 끝나면 다시 눌러 주세요", "is-bad"); return; }
    if (!st.fresh) { status("① [⟳ 불러오기] 를 먼저 눌러 주세요 — 지금 화면은 지난번 정보입니다", "is-bad"); return; }
    if (!st.checked.size) { status("② 옮긴 상품 줄의 「완료」 칸(표 오른쪽 끝)을 먼저 체크해 주세요", "is-bad"); return; }
    const moves = (st.plan?.moves || []).filter((m) => st.checked.has(m.sku) && m.to);
    saveDone(moves.map((m) => ({ sku: m.sku, from: m.from, to: m.to, product: m.product, option: m.option, ...(st.counts.has(m.sku) ? { count: st.counts.get(m.sku) } : {}) })), "화면 체크");
  }
  async function uploadDone(file) {
    if (!file) return;
    status(`${file.name} 읽는 중…`);
    try {
      const XLSX = await loadSheetJs();
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      let items = [];
      for (const name of wb.SheetNames) {
        items = doneFromRows(XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: "" }));
        if (items.length) break;
      }
      await saveDone(items, file.name);
    } catch (error) { status(`엑셀 업로드 실패: ${error.message}`, "is-bad"); }
  }
  // 매칭엑셀다운로드: 저장된 기록 중 옵션마다 최신 자사코드 → 상품코드,자사코드 (머리줄 없음)
  async function exportCsv() {
    await loadSaved();
    if (!st.saved.size) { status(st.savedNote.includes("못") || st.savedNote.includes("필요") ? st.savedNote : "완료 저장한 기록이 없습니다", "is-bad"); render(); return; }
    const latest = changedLatest(st.saved, st.raw);
    if (!latest.size) { status("셀피아에 올릴 바뀐 자사코드가 없습니다", "is-bad"); render(); return; }
    download(matchingCsv(latest), `자사코드매칭_${stamp()}.csv`, "text/csv");   // 셀피아 세션 규격: 이름에 「자사코드」·「매칭」 · 옵션코드,자사코드 · 머리줄 없음
    status(`⬇ 셀피아 CSV ${fmt(latest.size)}옵션 — 다운로드 폴더 · 작업센터 「셀피아_자사코드적용_점검」으로 확인 가능`);
    render();
  }

  // 12-17 라벨지 파일: 오늘 완료 저장한 자사코드 — 1열 기존코드(작게) · 2열 변경코드(크게) · 엑셀 97-2003(.xls)
  async function exportLabels() {
    await loadSaved();
    const rows = todayLabels();
    if (!rows.length) { status("오늘 완료 저장한 자사코드가 없습니다", "is-bad"); render(); return; }
    download(labelXls(rows), `자사코드_라벨지_${stamp()}.xls`, "application/vnd.ms-excel");
    status(`🏷 라벨지 파일 ${fmt(rows.length)}개 — 다운로드 폴더 (자사코드_라벨지_….xls)`);
    render();
  }

  async function copy(i) {
    const s = $("[data-fs-suggest]")._list?.[i];
    if (!s) return;
    try { await window.navigator.clipboard.writeText(s.codes.join("\n")); st.copied = s.label; } catch { st.copied = ""; status("복사하지 못했습니다 — 코드를 직접 골라 복사해 주세요", "is-bad"); }
    renderSuggest();
  }

  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !root.contains(b)) return;
    const d = b.dataset;
    if (d.fsLoad !== undefined) load();
    else if (d.fsXxx !== undefined) { st.xxx = !st.xxx; refresh(); }
    else if (d.fsSlow !== undefined) { st.slowOn = !st.slowOn; refresh(); }
    else if (d.fsXmode) { st.xxxMode = d.fsXmode; refresh(); }
    else if (d.fsLimit !== undefined) { st.limit = Number(d.fsLimit); refresh(); }

    else if (d.fsDays) { st.days = Number(d.fsDays); refresh(); }   // 출고량이 '안 봄'이면 기간만 바꿔 둠
    else if (d.fsMaxq !== undefined) { const q = Number(d.fsMaxq); st.slowOn = q >= 0; if (q >= 0) st.maxQ = q; refresh(); }
    else if (d.fsOnly !== undefined) { if (!d.fsOnly) st.only.clear(); else if (st.only.has(d.fsOnly)) st.only.delete(d.fsOnly); else st.only.add(d.fsOnly); refresh(); }
    else if (d.fsNset) { st.n = Number(d.fsNset); st.copied = ""; render(); }
    else if (d.fsShelf !== undefined) { st.shelf = d.fsShelf; st.copied = ""; render(); }
    else if (d.fsMode) { st.mode = d.fsMode === "split" ? "split" : "line"; st.copied = ""; render(); }
    else if (d.fsExcel !== undefined) exportExcel();
    else if (d.fsSave !== undefined) saveChecked();
    else if (d.fsCsv !== undefined) exportCsv();
    else if (d.fsLabel !== undefined) exportLabels();
    else if (d.fsSpCheck !== undefined) spCheck();
    else if (d.fsSpApply !== undefined) spApply();
    else if (d.fsSpClose !== undefined) { if (!spBusy()) st.sp.step = ""; renderPlan(); }
    else if (d.fsCopy !== undefined) copy(Number(d.fsCopy));
  });
  function applySize() {
    const w = $(".fs-wrap");
    w.style.setProperty("--g", `${st.gap}px`);
    w.style.setProperty("--fs-list", `${st.listH}px`);
    const r = $("[data-fs-gap]"); if (r && Number(r.value) !== st.gap) r.value = String(st.gap);
  }
  // 간격: 막대를 끌어서 (2~30px)
  root.querySelector("[data-fs-gap]")?.addEventListener("input", (e) => { st.gap = Number(e.target.value) || 14; applySize(); });   // 12-17 간격 막대 뺌
  root.querySelector("[data-fs-gap]")?.addEventListener("change", () => setNum(GAP_KEY, st.gap));
  // 목록 높이: 목록 아래 줄무늬를 위아래로 끌어서
  root.addEventListener("pointerdown", (e) => {
    const g = e.target.closest?.("[data-fs-grip]");
    if (!g) return;
    e.preventDefault();
    const y0 = e.clientY, h0 = st.listH;
    const move = (ev) => { st.listH = Math.min(1200, Math.max(120, h0 + ev.clientY - y0)); applySize(); };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); setNum(LIST_KEY, st.listH); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  });
  // 완료 체크: 상품(대표코드) 단위로 같이 · 머리줄 = 모두
  // 12-02 상품 수 = 직접 입력 (사장님: 5개 단위 버튼 말고 주관식) — 비우거나 0 이면 전체
  root.querySelector("[data-fs-limit-in]").addEventListener("change", (e) => {
    const n = Math.floor(Number(String(e.target.value).replace(/[^\d]/g, "")) || 0);
    st.limit = Math.max(0, Math.min(9999, n));
    refresh();
  });
  root.querySelector("[data-fs-limit-in]").addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur(); });
  root.addEventListener("input", (e) => {           // 12-17 실재고 칸 — 다시 그리지 않음(입력 중 커서 유지)
    const t = e.target;
    if (!t.matches?.("[data-fs-count]")) return;
    const n = parseCount(t.value);
    if (n === null) st.counts.delete(t.dataset.fsCount); else st.counts.set(t.dataset.fsCount, n);
    t.classList.toggle("is-bad", !!t.value.trim() && n === null);
  });
  root.addEventListener("change", (e) => {
    const t = e.target;
    if (t.matches?.("[data-fs-up]")) { uploadDone(t.files?.[0]); t.value = ""; return; }
    if (t.matches?.("[data-fs-file]")) { loadFile([...(t.files || [])]); t.value = ""; return; }
    const moves = (st.plan?.moves || []).filter((m) => m.to);
    if (t.matches?.("[data-fs-check]")) { for (const m of moves) if (m.productCode === t.dataset.fsCheck) { if (t.checked) st.checked.add(m.sku); else st.checked.delete(m.sku); } renderPlan(); }
    else if (t.matches?.("[data-fs-checkall]")) { if (t.checked) for (const m of moves) st.checked.add(m.sku); else st.checked.clear(); renderPlan(); }
  });
  // 엑셀 업로드: 끌어다 놓기
  root.addEventListener("dragover", (e) => { const z = e.target.closest?.("[data-fs-drop]"); if (!z) return; e.preventDefault(); z.classList.add("is-over"); });
  root.addEventListener("dragleave", (e) => { e.target.closest?.("[data-fs-drop]")?.classList.remove("is-over"); });
  root.addEventListener("drop", (e) => { const z = e.target.closest?.("[data-fs-drop]"); if (!z) return; e.preventDefault(); z.classList.remove("is-over"); if (!st.fresh) { status("① [⟳ 불러오기] 를 먼저 누르세요", "is-bad"); return; } uploadDone(e.dataTransfer?.files?.[0]); });
  // 칸 너비: 머리줄 칸 경계선을 좌우로 끌어서
  root.addEventListener("pointerdown", (e) => {
    const h = e.target.closest?.("[data-fs-rz]");
    if (!h) return;
    e.preventDefault(); e.stopPropagation();
    const i = Number(h.dataset.fsRz), x0 = e.clientX, w0 = st.colW[i];
    const tbl = h.closest("table"), col = tbl?.querySelectorAll("col")[i];
    h.classList.add("is-drag");
    const move = (ev) => { st.colW[i] = Math.max(30, Math.min(800, w0 + ev.clientX - x0)); if (col) col.style.width = `${st.colW[i]}px`; if (tbl) tbl.style.width = `${st.colW.reduce((a, x) => a + x, 0)}px`; };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); h.classList.remove("is-drag"); for (const s of storages) { try { s?.setItem?.(COLS_KEY, JSON.stringify(st.colW)); } catch { /* 없음 */ } } };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  });
  // 12-17 셀피아 엑셀 고르기는 PC ① 단계 안 (다시 그려지므로 root 에서 받음)

  render();
  status("① [⟳ 불러오기] 를 누르세요");
  if (autoLoad) {                                       // 11-27 자사코드 자리 화면이 처음 보일 때 마지막 정보로 바로 (다른 메뉴에 있을 땐 안 읽음)
    // 12-30 태블릿: 마지막 정보만 보이고 [불러오기]를 안 눌러 완료 저장이 막히던 것 → 화면이 보이면 오늘 아침 DB 를 바로 불러옴
    const go = () => restore().then((ok) => { if (!ok && !st.raw?.length) status("[⟳ 불러오기] (운영 허브) 또는 [📥 셀피아 엑셀] — 한 번 읽으면 다음부터는 마지막 정보로 바로 열립니다"); }).then(() => { if (!st.fresh && !st.loading) load(); });
    const IO = window?.IntersectionObserver;
    if (IO) { const io = new IO((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }); io.observe(root); } else go();
  }
  return { state: st, load, loadFile, render, restore, remember, setOptions: (opts, source = "견본") => { st.raw = opts; st.options = opts; st.source = source; st.xxNote = `자사코드 XX ${fmt(opts.filter((o) => ownXx(o.ownSku)).length)}옵션`; compute(); render(); } };
}

// 셀피아 엑셀 표(행 배열) → 옵션 목록 — 머리줄(앞 6줄 안)의 상품코드 · 자사코드 · 재고 · 임의필드 · 상품명 · 옵션명 칸
const c2 = (opts) => `전달사항·임의필드 둘 다 ${fmt(opts.filter((o) => hasXxx(o.note) && hasXxx(o.memo)).length)}옵션 · 둘 중 하나 ${fmt(opts.filter((o) => hasXxx(o.note) || hasXxx(o.memo)).length)}옵션`;
export function optionsFromRows(rows = []) {
  const headAt = rows.slice(0, 6).findIndex((r) => (r || []).some((c) => String(c ?? "").replace(/\s+/g, "") === "자사코드"));
  if (headAt < 0) return [];
  const head = rows[headAt].map((c) => String(c ?? "").replace(/\s+/g, ""));
  const body = rows.slice(headAt + 1, headAt + 201);
  const at = (name) => {                                   // 12-17 같은 이름 머리줄이 여럿이면(DB1 A열·D열 상품코드) 값이 많이 찬 칸
    const idx = head.flatMap((h, i) => (h === name ? [i] : []));
    if (!idx.length) return -1;
    const filled = (i) => body.filter((r) => String(r?.[i] ?? "").trim()).length;
    return idx.reduce((a, b) => (filled(b) > filled(a) ? b : a));
  };
  const c = { sku: at("상품코드"), own: at("자사코드"), stock: at("재고"), memo: at("임의필드"), note: at("전달사항"), product: at("상품명"), option: at("옵션명"), buy: at("매입상품명") };
  if (c.sku < 0 || c.own < 0) return [];
  const out = [];
  for (const r of rows.slice(headAt + 1)) {
    const own = String(r?.[c.own] ?? "").trim();
    const sku = String(r?.[c.sku] ?? "").trim();
    if (!own || !sku) continue;
    const memo = c.memo >= 0 ? String(r[c.memo] ?? "") : undefined;
    const note = c.note >= 0 ? String(r[c.note] ?? "") : undefined;
    const raw = Number(String(r?.[c.stock] ?? "").replace(/[^\d.-]/g, "")) || 0;   // 11-27 가상재고(500 이상)는 1000 단위를 빼고
    out.push({ sku, ownSku: own, stock: realStock(raw), raw, virtual: isVirtualStock(raw), memo, note, xxx: hasXxx(memo) && (note === undefined || hasXxx(note)), product: c.product >= 0 ? String(r[c.product] ?? "") : "", option: c.option >= 0 ? String(r[c.option] ?? "") : "", ...(c.buy >= 0 ? { buyName: String(r[c.buy] ?? "") } : {}) });
  }
  return out;
}
