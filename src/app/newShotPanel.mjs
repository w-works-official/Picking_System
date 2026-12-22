// 📷 신상 사진 등록 (2026-12-21 사장님) — 주문/상품 › 상품등록 › 신상품 등록 맨 위
//  ① 📷 촬영(여러 장) → 3장 고르기  ② AI 가 옵션·업체 읽기 → 사람 확인·수정  ③ 셀피아 대표코드의 옵션 코드와 짝짓기 → 확인
//  ④ 종합 확인 → 임시 저장(임시코드 MMDD-순번-[대표코드], CS 시트 '신상임시' 탭 · 사진은 드라이브 'V3_신상품 사진')
//  ⑤ 임시코드 찾기 → 추가 기입 · [구글 시트에 정리](업데이트 list 해당 칸) · [셀피아 등록 요청](셀피아_상품 세션)
//  · 사람 확인 체크가 모두 있어야 저장됨 (AI 결과를 그대로 쓰지 않음)
import { CS_BOARD_ENDPOINT, CS_BOARD_STORAGE_KEY, isCsBoardTokenValid } from "../domain/csBoard.mjs?v=20261105-point1";
import { REMOTE_BOARD_STORAGE_KEY, REMOTE_BOARD_URL, isRemoteBoardTokenValid } from "../domain/remoteBoard.mjs?v=20261103-autohide2";
import { INFO_CAT, INFO_DESIGN, INFO_MAT, emptyOpt, infoOf, infoSave, priceOf, SHOT_PICK, cleanNames, drivePic, filterTemps, pairOptions, readyToSave, repOf, repOptions, sellpiaCsv, sellpiaHead, sheetCells } from "../domain/newShot.mjs?v=20261222-form1";
import { CHECK_ITEMS } from "../domain/newProducts.mjs?v=20261222-chk1";

const PICK_URL = "https://vgxocngpykhlkosiaeew.supabase.co";
const PICK_KEY = "sb_publishable_XVnKGJo66GZiYTq5Ivu8dA_SjBVvX0g";
const SP_NEW = "SELLPIA_NEWPROD_REQ";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const today = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
const b64 = (text) => { const bytes = new TextEncoder().encode(text); let s = ""; bytes.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s); };

const CSS = `
.ns{border:2px solid #f59e0b;border-radius:12px;background:#fffbeb;padding:10px 12px;margin:0 0 14px}
.ns-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ns-top h3{margin:0;font-size:16px}
.ns-btn{border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:8px 14px;font-weight:700;cursor:pointer;font-size:14px}
.ns-btn:disabled{opacity:.45;cursor:not-allowed}
.ns-go{background:#2563eb;border-color:#2563eb;color:#fff}
.ns-big{font-size:17px;padding:12px 20px}
.ns-ok{background:#16a34a;border-color:#16a34a;color:#fff}
.ns-q{flex:1;min-width:200px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px}
.ns-msg{font-size:13px;color:#475569;margin:6px 0}.ns-msg.is-bad{color:#dc2626;font-weight:700}
.ns-step{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-top:10px}
.ns-step h4{margin:0 0 8px;font-size:15px}
.ns-shots{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}
.ns-shot{position:relative;border:3px solid transparent;border-radius:8px;overflow:hidden;cursor:pointer;aspect-ratio:1;background:#f1f5f9}
.ns-shot img{width:100%;height:100%;object-fit:cover;display:block}
.ns-shot.is-pick{border-color:#2563eb}
.ns-shot b{position:absolute;top:4px;left:4px;background:#2563eb;color:#fff;border-radius:50%;width:26px;height:26px;display:flex;align-items:center;justify-content:center;font-size:14px}
.ns-shot .ns-x{position:absolute;top:4px;right:4px;background:#0009;color:#fff;border:0;border-radius:6px;width:26px;height:26px;cursor:pointer}
.ns-row{display:flex;gap:6px;align-items:center;margin:4px 0;flex-wrap:wrap}
.ns-row input[type=text],.ns-row input[type=date],.ns-row select{padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:14px}
.ns-opt{flex:1;min-width:140px}
.ns-note{font-size:12px;color:#64748b}
.ns-chk{display:inline-flex;align-items:center;gap:6px;font-weight:800;color:#b45309;font-size:15px;margin-top:6px;cursor:pointer}
.ns-chk input{width:22px;height:22px}
.ns-tbl{border-collapse:collapse;width:100%;font-size:13px}.ns-tbl th,.ns-tbl td{border:1px solid #e2e8f0;padding:4px 6px;text-align:left}
.ns-tbl th{background:#f8fafc}.ns-warn{color:#dc2626;font-weight:700}
.ns-sum{display:grid;grid-template-columns:120px 1fr;gap:4px 10px;font-size:14px}.ns-sum b{color:#475569}
.ns-pics{display:flex;gap:6px;flex-wrap:wrap}.ns-pics img{width:90px;height:90px;object-fit:cover;border-radius:6px;border:1px solid #e2e8f0}
.ns-card{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-top:6px}
.ns-card.is-open{border-color:#2563eb}
.ns-form{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-top:8px}
.ns-frow{display:flex;gap:10px;flex-wrap:wrap}
.ns-fl{display:flex;flex-direction:column;gap:3px;font-size:13px;font-weight:700;color:#475569;margin-bottom:8px}
.ns-fl input{padding:7px 9px;border:1px solid #cbd5e1;border-radius:6px;font-size:14px;min-width:150px}
.ns-fl.ns-wide input{width:100%;box-sizing:border-box}
.ns-ro{background:#f1f5f9;color:#1d4ed8;font-weight:800}
.ns-ai input,.ns-ai textarea,input.ns-ai,td.ns-ai input,.ns-fl.ns-ai input{background:#fef9c3}
th.ns-ai{background:#fde68a !important}
.ns-otbl{border-collapse:collapse;width:100%;font-size:13px;margin:4px 0}
.ns-otbl th{background:#f8fafc;border:1px solid #e2e8f0;padding:5px;text-align:center;white-space:nowrap}
.ns-otbl td{border:1px solid #e2e8f0;padding:3px}.ns-otbl td.c{text-align:center}
.ns-otbl input[type=text]{width:100%;box-sizing:border-box;border:0;padding:6px;font-size:14px;background:transparent}
.ns-otbl td.ns-ai{background:#fef9c3}
.ns-code-in{font-family:ui-monospace,monospace;font-size:12px !important;color:#64748b}
.ns-mini{padding:3px 10px;font-size:13px}
.ns-cgrid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:8px}
.ns-ccol{display:flex;flex-direction:column;gap:4px;border:1px solid #e2e8f0;border-radius:8px;padding:8px;font-size:13px}
.ns-ccol.ns-ai{background:#fefce8;border-color:#fde68a}
.ns-ccol b{font-size:13px;margin-bottom:2px}
.ns-ccol textarea{width:100%;box-sizing:border-box;border:1px solid #fde68a;border-radius:6px;padding:6px;font-size:13px;background:#fef9c3}
.ns-ck{display:flex;align-items:center;gap:5px;cursor:pointer}.ns-ck input{width:18px;height:18px}
@media (max-width:700px){.ns-cgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.ns-code{font-weight:800;font-family:ui-monospace,monospace;color:#1d4ed8}
`;

export function mountNewShot({ document, window, root, storages = [], fetchImpl = (...a) => window.fetch(...a) } = {}) {
  if (!root) return null;
  if (!document.getElementById("new-shot-css")) { const s = document.createElement("style"); s.id = "new-shot-css"; s.textContent = CSS; document.head.appendChild(s); }
  const st = { mode: "", shots: [], pick: [], ai: null, busy: "", msg: "", bad: false, d: null, vendors: [], temps: [], loaded: false, q: "", open: "", edit: null };

  const csToken = () => {
    for (const s of storages) { try { const raw = JSON.parse(s?.getItem?.(CS_BOARD_STORAGE_KEY) || "null"); if (raw && isCsBoardTokenValid(raw.token)) return { token: String(raw.token).trim(), editor: String(raw.editor || "").slice(0, 20) }; } catch { /* 다음 */ } }
    return null;
  };
  async function post(body) {
    const t = csToken();
    if (!t) throw new Error("이 기기가 CS 시트에 연결되어 있지 않습니다 — CS 관리에서 한 번 연결해 주세요");
    const res = await fetchImpl(CS_BOARD_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...body, token: t.token, editor: t.editor }) });
    if (!res.ok) throw new Error(`시트 응답 오류 (${res.status})`);
    const js = await res.json();
    if (js?.denied) throw new Error("비밀번호가 맞지 않습니다");
    if (js?.error && !js.ok && !js.conflict) throw new Error(js.error);
    return js;
  }
  const boardToken = () => {
    for (const s of storages) { try { const v = JSON.parse(s?.getItem?.(REMOTE_BOARD_STORAGE_KEY) || "null"); if (isRemoteBoardTokenValid(v?.token)) return String(v.token).trim(); } catch { /* 다음 */ } }
    return "";
  };
  async function boardPost(body) {
    const token = boardToken();
    if (!token) throw new Error("원격 실행 보드 연결 필요 — 주문 › 발주 화면에서 보드 토큰을 한 번 넣어 주세요");
    const res = await fetchImpl(`${REMOTE_BOARD_URL}?token=${encodeURIComponent(token)}`, { method: "POST", body: JSON.stringify({ token, ...body }), headers: { "Content-Type": "text/plain;charset=utf-8" } });
    if (!res.ok) throw new Error(`보드 응답 오류 (${res.status})`);
    return res.json();
  }
  // 셀피아 대표코드의 옵션 — 아침 셀피아 DB(피킹 DB 스냅샷)에서 대표코드- 다음부터 읽음
  async function sellpiaOptions(rep) {
    const res = await fetchImpl(`${PICK_URL}/rest/v1/rpc/sellpia_snapshot_page`, { method: "POST", headers: { apikey: PICK_KEY, Authorization: `Bearer ${PICK_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_after: `${rep}-`, p_limit: 1000 }) });
    if (!res.ok) throw new Error(`셀피아 DB 응답 오류 (${res.status})`);
    return repOptions(await res.json(), rep);
  }
  // 사진 줄이기 (긴 변 px · JPEG)
  function shrink(file, max = 1280, q = 0.82) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", q));
      };
      img.onerror = () => { URL.revokeObjectURL(url); no(new Error("사진을 읽지 못했습니다")); };
      img.src = url;
    });
  }

  const say = (t, bad = false) => { st.msg = t; st.bad = bad; const el = root.querySelector("[data-ns-msg]"); if (el) { el.textContent = t; el.className = `ns-msg ${bad ? "is-bad" : ""}`; } };

  // ---------- 그리기 ----------
  function shotStep() {
    const n = st.pick.length;
    return `<div class="ns-step"><h4>① 사진 촬영 → ${SHOT_PICK}장 고르기 <span class="ns-note">(여러 장 찍고 눌러서 고르기 · 고른 순서 번호)</span></h4>
      <div class="ns-row">
        <label class="ns-btn ns-go ns-big">📷 촬영<input type="file" accept="image/*" capture="environment" data-ns-cam hidden></label>
        <label class="ns-btn">🖼 사진첩에서<input type="file" accept="image/*" multiple data-ns-cam hidden></label>
        <span class="ns-note">찍은 사진 ${st.shots.length}장 · 고른 사진 ${n}/${SHOT_PICK}</span>
      </div>
      <div class="ns-shots">${st.shots.map((s, i) => { const k = st.pick.indexOf(i); return `<div class="ns-shot ${k >= 0 ? "is-pick" : ""}" data-ns-pick="${i}"><img src="${s}" alt="">${k >= 0 ? `<b>${k + 1}</b>` : ""}<button type="button" class="ns-x" data-ns-del="${i}" title="이 사진 빼기">✕</button></div>`; }).join("")}</div>
      <div class="ns-row"><button type="button" class="ns-btn ns-go ns-big" data-ns-ai ${n ? "" : "disabled"}>다음: AI 로 옵션·업체 읽기 (${n}장)</button>
      ${n && n < SHOT_PICK ? `<span class="ns-note">${SHOT_PICK}장을 고르면 더 정확합니다</span>` : ""}</div></div>`;
  }
  function checkStep() {
    const d = st.d; const names = d.options;
    return `<div class="ns-step"><h4>② 옵션·업체 확인 <span class="ns-note">AI 가 읽은 것 — 사람이 꼭 확인·수정</span></h4>
      ${d.aiMemo ? `<div class="ns-note">AI 메모: ${esc(d.aiMemo)}</div>` : ""}
      <div class="ns-row"><b>상품 이름</b><input type="text" class="ns-opt" data-ns-f="name" value="${esc(d.name)}"></div>
      <div><b>옵션 ${names.length}개</b> <span class="ns-note">${d.aiSure === false ? "AI 가 확실하지 않다고 함 — 사진과 꼭 비교" : ""}</span></div>
      ${names.map((o, i) => `<div class="ns-row"><span>${i + 1}.</span><input type="text" class="ns-opt" data-ns-opt="${i}" value="${esc(o.name)}"><span class="ns-note">${esc(o.note || "")}</span><button type="button" class="ns-btn" data-ns-up="${i}" title="위로">↑</button><button type="button" class="ns-btn" data-ns-rm="${i}" title="빼기">✕</button></div>`).join("")}
      <div class="ns-row"><button type="button" class="ns-btn" data-ns-add>＋ 옵션 더하기</button></div>
      <label class="ns-chk"><input type="checkbox" data-ns-ok="okOptions" ${d.okOptions ? "checked" : ""}> 옵션 ${names.length}개 맞음 (확인함)</label>
      <div class="ns-row" style="margin-top:10px"><b>업체</b>
        <input type="text" list="ns-vendors" data-ns-f="vendor" value="${esc(d.vendor)}" placeholder="거래처 검색 — 글자 넣으면 목록">
        <datalist id="ns-vendors">${st.vendors.map((v) => `<option value="${esc(v)}">`).join("")}</datalist>
        <span class="ns-note">${d.vendorText ? `사진 속 글자: ${esc(d.vendorText)}` : "사진에 업체 글자 없음 — 검색해서 고르기"}</span></div>
      <label class="ns-chk"><input type="checkbox" data-ns-ok="okVendor" ${d.okVendor ? "checked" : ""}> 업체 맞음 (확인함)</label></div>`;
  }
  function matchStep() {
    const d = st.d;
    const p = pairOptions(cleanNames(d.options), d.codes || []);
    return `<div class="ns-step"><h4>③ 셀피아 코드 짝짓기 <span class="ns-note">미리 만들어 둔 대표코드의 옵션 코드를 순서대로</span></h4>
      <div class="ns-row"><b>셀피아 대표코드</b><input type="text" inputmode="numeric" data-ns-f="repIn" value="${esc(d.repIn || "")}" placeholder="예: 54321" style="width:120px">
        <button type="button" class="ns-btn ns-go" data-ns-find>찾기</button>
        <b style="margin-left:12px">입고일</b><input type="date" data-ns-f="day" value="${esc(d.day)}"></div>
      ${d.rep ? (d.codes?.length ? `<table class="ns-tbl"><tr><th>#</th><th>사진에서 읽은 옵션</th><th>셀피아 코드</th><th>셀피아 옵션명</th></tr>
        ${p.rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name) || '<span class="ns-warn">(없음)</span>'}</td><td>${esc(r.code) || '<span class="ns-warn">(코드 없음)</span>'}</td><td class="ns-note">${esc(r.sellpiaOption)}</td></tr>`).join("")}</table>
        ${p.same ? `<div class="ns-note">갯수 맞음: 옵션 ${p.names}개 = 셀피아 코드 ${p.codes}개</div>` : `<div class="ns-warn">갯수가 다릅니다: 옵션 ${p.names}개 · 셀피아 코드 ${p.codes}개 — ②에서 옵션을 고치거나 셀피아에 코드를 더 만든 뒤 다시 [찾기]</div>`}`
        : `<div class="ns-warn">셀피아 DB(오늘 아침 것)에 ${esc(d.rep)}- 옵션이 없습니다 — 오늘 만든 코드면 내일 아침에 보입니다. 그래도 저장하면 코드는 비워 둡니다.</div>`) : ""}
      <label class="ns-chk"><input type="checkbox" data-ns-ok="okMatch" ${d.okMatch ? "checked" : ""} ${d.rep ? "" : "disabled"}> 짝짓기 맞음 (확인함)</label></div>`;
  }
  function sumStep() {
    const d = st.d; const missing = readyToSave(d);
    const p = pairOptions(cleanNames(d.options), d.codes || []);
    return `<div class="ns-step"><h4>④ 종합 확인 → 임시 저장</h4>
      <div class="ns-pics">${d.photos.map((s) => `<img src="${s}" alt="">`).join("")}</div>
      <div class="ns-sum" style="margin-top:8px"><b>상품 이름</b><span>${esc(d.name) || "-"}</span><b>업체</b><span>${esc(d.vendor) || "-"}</span>
        <b>대표코드</b><span>${esc(d.rep) || "-"}</span><b>입고일</b><span>${esc(d.day)}</span>
        <b>옵션</b><span>${p.rows.map((r) => `${esc(r.name)} → ${esc(r.code || "코드 없음")}`).join("<br>")}</span></div>
      ${missing.length ? `<div class="ns-warn" style="margin-top:6px">확인이 남았습니다: ${missing.join(" · ")}</div>` : ""}
      <div class="ns-row"><button type="button" class="ns-btn ns-ok ns-big" data-ns-save ${missing.length || st.busy ? "disabled" : ""}>✓ 확인했습니다 — 임시 저장</button>
        <button type="button" class="ns-btn" data-ns-cancel>처음부터</button></div></div>`;
  }
  function tempCard(r) {
    const open = st.open === r.code;
    const e = open ? st.edit : null;
    const head = `<div class="ns-row"><span class="ns-code">${esc(r.code)}</span><b>${esc(r.name)}</b><span class="ns-note">${esc(r.vendor)} · 옵션 ${r.options.length}개 · ${esc(r.at)}${r.sheetRow ? ` · 시트 ${esc(r.sheetRow)}줄` : ""}</span>
      <button type="button" class="ns-btn" data-ns-open="${esc(r.code)}">${open ? "닫기" : "열기·기입"}</button></div>`;
    if (!open) return `<div class="ns-card">${head}</div>`;
    const f = e.info;
    const ai = (k) => " ns-ai";   // 노랑 = 사진 AI 가 채우는 칸 (사람이 수정)
    const boxList = (key, list) => list.map((v) => `<label class="ns-ck"><input type="checkbox" data-ns-in="${key}" value="${esc(v)}" ${f[key].includes(v) ? "checked" : ""}> ${esc(v)}</label>`).join("");
    return `<div class="ns-card is-open">${head}
      <div class="ns-pics">${r.photos.map((id) => `<a href="${drivePic(id, 1600)}" target="_blank" rel="noopener"><img src="${drivePic(id, 300)}" alt="" referrerpolicy="no-referrer"></a>`).join("")}</div>
      <div class="ns-form">
        <div class="ns-frow">
          <label class="ns-fl"><span>임시코드</span><input type="text" value="${esc(r.code)}" readonly class="ns-ro"></label>
          <label class="ns-fl${ai("vendor")}"><span>업체</span><input type="text" list="ns-vendors" data-ns-e="vendor" value="${esc(e.vendor)}" placeholder="거래처 검색"><datalist id="ns-vendors">${st.vendors.map((v) => `<option value="${esc(v)}">`).join("")}</datalist></label>
          <label class="ns-fl"><span>셀피아 상품코드</span><input type="text" inputmode="numeric" data-ns-e="rep" value="${esc(e.rep)}" placeholder="대표코드"></label>
        </div>
        <label class="ns-fl ns-wide${ai("name")}"><span>제품명</span><input type="text" data-ns-e="name" value="${esc(e.name)}"></label>
        <table class="ns-otbl">
          <tr><th>옵션</th><th>대표옵션</th><th class="ns-ai">옵션명</th><th>매입가</th><th>배율</th><th>판매가</th><th>셀피아 코드</th><th></th></tr>
          ${f.opts.map((o, i) => `<tr>
            <td class="c">${i + 1}</td>
            <td class="c"><input type="radio" name="ns-main-${esc(r.code)}" data-ns-main="${i}" ${o.main ? "checked" : ""}></td>
            <td class="ns-ai"><input type="text" data-ns-oi="${i}:name" value="${esc(o.name)}"></td>
            <td><input type="text" inputmode="numeric" data-ns-oi="${i}:cost" value="${esc(o.cost)}" placeholder="ㅡ"></td>
            <td><input type="text" inputmode="decimal" data-ns-oi="${i}:ratio" value="${esc(o.ratio)}" placeholder="ㅡ"></td>
            <td><input type="text" inputmode="numeric" data-ns-oi="${i}:price" value="${esc(o.price)}" placeholder="ㅡ"></td>
            <td><input type="text" data-ns-oi="${i}:code" value="${esc(o.code)}" class="ns-code-in"></td>
            <td><button type="button" class="ns-btn ns-mini" data-ns-orm="${i}" title="이 옵션 빼기">−</button></td></tr>`).join("")}
        </table>
        <div class="ns-row"><button type="button" class="ns-btn ns-mini" data-ns-oadd>＋ 옵션</button><span class="ns-note">판매가 = 매입가 × 배율 (100원 단위) · 직접 고치면 그 값</span></div>
        <div class="ns-cgrid">
          <div class="ns-ccol ns-ai"><b>소재</b>${boxList("mat", INFO_MAT)}</div>
          <div class="ns-ccol ns-ai"><b>카테고리</b>${boxList("cat", INFO_CAT)}</div>
          <div class="ns-ccol ns-ai"><b>디자인</b>${boxList("design", INFO_DESIGN)}</div>
          <div class="ns-ccol ns-ai"><b>모델 착용부위</b><textarea data-ns-in="wear" rows="5" placeholder="예: 귓볼, 귓바퀴">${esc(f.wear)}</textarea></div>
          <div class="ns-ccol ns-ai"><b>사이즈</b><textarea data-ns-in="size" rows="5" placeholder="예: 6mm바, 8mm바">${esc(f.size)}</textarea></div>
        </div>
        <p class="ns-note">노랑 칸 = 사진을 AI 가 판독해 채우는 칸 (사람이 확인·수정) · 매입옵션명은 제품명을 따라가므로 따로 안 넣음</p>
      </div>
      <div class="ns-row"><button type="button" class="ns-btn ns-go" data-ns-esave>저장</button>
        <button type="button" class="ns-btn ns-ok" data-ns-sheet title="업데이트 list › 업데이트 순서 에 새 줄 (사진 정보 포함) — 셀피아_상품 세션이 그 줄을 보고 작업">📄 구글 시트에 정리</button></div></div>`;
  }
  function render() {
    const list = filterTemps(st.temps, st.q).slice(0, 30);
    root.innerHTML = `<div class="ns">
      <div class="ns-top"><h3>📷 신상 사진 등록</h3>
        <button type="button" class="ns-btn ns-go ns-big" data-ns-start>${st.mode === "new" ? "새로 시작" : "📷 사진 촬영 시작"}</button>
        <input type="search" class="ns-q" data-ns-q placeholder="임시코드 찾기 — 1221-01 · 대표코드 · 상품명 · 업체" value="${esc(st.q)}">
        <button type="button" class="ns-btn" data-ns-reload>⟳</button></div>
      <p class="ns-msg ${st.bad ? "is-bad" : ""}" data-ns-msg>${esc(st.msg)}</p>
      ${st.mode === "new" ? (st.d ? checkStep() + matchStep() + sumStep() : shotStep()) : ""}
      ${st.q || st.open ? (list.length ? list.map(tempCard).join("") : '<div class="ns-note">찾은 임시코드가 없습니다</div>') : (st.temps.length ? `<div class="ns-note">임시코드 ${st.temps.length}개 — 위 칸에 찾을 글자를 넣으세요 (최근: ${filterTemps(st.temps).slice(0, 3).map((r) => esc(r.code)).join(" · ")})</div>` : "")}
    </div>`;
  }

  // ---------- 동작 ----------
  async function loadTemps() {
    try { const js = await post({ action: "newTempList" }); st.temps = js.rows || []; st.loaded = true; }
    catch (e) { say(`임시코드 목록을 못 읽었습니다: ${e.message}`, true); }
  }
  async function loadVendors() {
    try { const js = await post({ action: "vendorBook" }); st.vendors = (js.vendors || []).map((v) => v.name).filter(Boolean).sort((a, b) => a.localeCompare(b, "ko")); } catch { /* 업체 목록 없이 직접 입력 */ }
  }
  async function runAi() {
    const photos = st.pick.map((i) => st.shots[i]);
    st.busy = "ai"; say(`AI 가 사진 ${photos.length}장을 보고 있습니다… (10~30초)`);
    try {
      if (!st.vendors.length) await loadVendors();
      const js = await post({ action: "newShotAi", images: photos, vendors: st.vendors });
      st.d = { photos, options: (js.options || []).map((o) => ({ name: o.name, note: o.note })), aiSure: js.sure, aiMemo: js.memo, name: js.product || "",
        vendor: js.vendor || "", vendorText: js.vendorText || "", okOptions: false, okVendor: false, okMatch: false, repIn: "", rep: "", codes: [], day: today() };
      if (!st.d.options.length) st.d.options = [{ name: "", note: "" }];
      say(`AI 가 옵션 ${js.options?.length || 0}개를 찾았습니다 — 사진과 비교해 확인·수정해 주세요`);
    } catch (e) { say(`AI 읽기 실패: ${e.message}`, true); }
    st.busy = ""; render();
  }
  async function findCodes() {
    const d = st.d; const rep = repOf(d.repIn);
    if (!rep) { say("셀피아 대표코드를 넣어 주세요", true); return; }
    d.rep = rep; d.okMatch = false; say(`셀피아 ${rep} 옵션을 찾는 중…`);
    try { d.codes = await sellpiaOptions(rep); say(d.codes.length ? `셀피아 ${rep} 옵션 ${d.codes.length}개` : `셀피아 ${rep} 옵션이 오늘 아침 DB에 없습니다`, !d.codes.length); }
    catch (e) { d.codes = []; say(`셀피아 코드를 못 읽었습니다: ${e.message}`, true); }
    render();
  }
  async function saveNew() {
    const d = st.d; if (readyToSave(d).length || st.busy) return;
    const names = cleanNames(d.options);
    const p = pairOptions(names, d.codes || []);
    st.busy = "save"; say("임시 저장 중… (사진 올리는 중)"); render();
    try {
      const small = await Promise.all(d.photos.map((src) => fetchImpl(src).then((r) => r.blob()).then((b) => shrink(b, 1024, 0.8))));
      const js = await post({ action: "newTempSave", rep: d.rep, day: d.day, vendor: d.vendor, name: d.name, photos: small,
        options: p.rows.filter((r) => r.name).map((r) => ({ name: r.name, code: r.code })), extra: {} });
      if (!js.ok) throw new Error(js.error || "저장 실패");
      st.temps.push(js.row); st.mode = ""; st.d = null; st.shots = []; st.pick = [];
      st.open = js.row.code; st.edit = editOf(js.row); st.q = js.row.code;
      say(`✓ 임시 저장 — 임시코드 ${js.row.code}`);
    } catch (e) { say(`저장 실패: ${e.message}`, true); }
    st.busy = ""; render();
  }
  const editOf = (r) => ({ name: r.name, vendor: r.vendor, rep: (r.extra && r.extra.info && r.extra.info.rep) || r.rep || "", options: r.options.map((o) => ({ ...o })), extra: { ...(r.extra || {}) }, info: infoOf(r), ver: r.ver });
  const rowOf = (code) => st.temps.find((r) => r.code === code);
  async function saveEdit(extra = {}) {
    const r = rowOf(st.open); if (!r || !st.edit) return null;
    say("저장 중…");
    try {
      const sv = infoSave(st.edit.info);   // 12-22 양식 → 옵션(이름·셀피아코드) + extra.info
      sv.info.rep = String(st.edit.rep || "").trim();
      const js = await post({ action: "newTempSave", code: r.code, ver: r.ver, name: st.edit.name, vendor: st.edit.vendor, options: sv.options, extra: { ...st.edit.extra, info: sv.info }, ...extra });
      if (js.conflict) { Object.assign(r, js.row); st.edit = editOf(js.row); say(js.error, true); render(); return null; }
      Object.assign(r, js.row); st.edit = editOf(js.row); say(`✓ 저장 (${r.code})`); render(); return r;
    } catch (e) { say(`저장 실패: ${e.message}`, true); return null; }
  }
  async function toSheet() {
    const r = await saveEdit(); if (!r) return;
    if (r.sheetRow && !window.confirm?.(`이미 시트 ${r.sheetRow}줄에 정리했습니다. 새 줄로 한 번 더 넣을까요?`)) return;
    say("구글 시트(업데이트 list)에 정리 중…");
    try {
      const js = await post({ action: "newAdd", cells: sheetCells(r) });
      if (!js.ok) throw new Error(js.error || "시트 쓰기 실패");
      await saveEdit({ sheetRow: String(js.r) });
      say(`✓ 구글 시트 ${js.r}줄에 정리했습니다 (업데이트 list › 업데이트 순서)`);
    } catch (e) { say(`시트 정리 실패: ${e.message}`, true); }
  }
  root.addEventListener("click", (e) => {
    const t = e.target;
    const del = t.closest?.("[data-ns-del]");
    if (del) { e.stopPropagation(); const i = +del.dataset.nsDel; st.shots.splice(i, 1); st.pick = st.pick.filter((k) => k !== i).map((k) => (k > i ? k - 1 : k)); render(); return; }
    const pk = t.closest?.("[data-ns-pick]");
    if (pk) { const i = +pk.dataset.nsPick; const k = st.pick.indexOf(i); if (k >= 0) st.pick.splice(k, 1); else if (st.pick.length < SHOT_PICK) st.pick.push(i); else say(`${SHOT_PICK}장까지 고를 수 있습니다 — 고른 것을 한 번 더 눌러 빼세요`, true); render(); return; }
    const b = t.closest?.("button"); if (!b) return;
    if (b.matches("[data-ns-start]")) { st.mode = "new"; st.d = null; st.shots = []; st.pick = []; say("📷 촬영을 눌러 샘플 사진을 찍으세요 (여러 장 → 3장 고르기)"); render(); if (!st.vendors.length) loadVendors(); return; }
    if (b.matches("[data-ns-cancel]")) { if (window.confirm?.("지금까지 한 것을 버리고 처음부터 할까요?")) { st.mode = ""; st.d = null; st.shots = []; st.pick = []; say(""); render(); } return; }
    if (b.matches("[data-ns-ai]")) { runAi(); return; }
    if (b.matches("[data-ns-add]")) { st.d.options.push({ name: "", note: "" }); st.d.okOptions = false; st.d.okMatch = false; render(); return; }
    if (b.dataset.nsRm !== undefined) { st.d.options.splice(+b.dataset.nsRm, 1); st.d.okOptions = false; st.d.okMatch = false; render(); return; }
    if (b.dataset.nsUp !== undefined) { const i = +b.dataset.nsUp; if (i > 0) { const o = st.d.options; [o[i - 1], o[i]] = [o[i], o[i - 1]]; st.d.okMatch = false; render(); } return; }
    if (b.matches("[data-ns-find]")) { findCodes(); return; }
    if (b.matches("[data-ns-save]")) { saveNew(); return; }
    if (b.matches("[data-ns-reload]")) { loadTemps().then(render); return; }
    if (b.dataset.nsOpen !== undefined) { const c = b.dataset.nsOpen; if (st.open === c) { st.open = ""; st.edit = null; } else { st.open = c; st.edit = editOf(rowOf(c)); } render(); return; }
    if (b.matches("[data-ns-esave]")) { saveEdit(); return; }
    if (b.matches("[data-ns-sheet]")) { toSheet(); return; }
    if (b.matches("[data-ns-oadd]") && st.edit) { st.edit.info.opts.push(emptyOpt()); render(); return; }
    if (b.dataset.nsOrm !== undefined && st.edit) { const o = st.edit.info.opts; const wasMain = o[+b.dataset.nsOrm]?.main; o.splice(+b.dataset.nsOrm, 1); if (!o.length) o.push(emptyOpt()); if (wasMain) o[0].main = true; render(); return; }
  });
  root.addEventListener("change", async (e) => {
    const t = e.target;
    if (t.matches?.("[data-ns-cam]")) {
      const files = [...(t.files || [])]; t.value = "";
      say(`사진 ${files.length}장 넣는 중…`);
      for (const f of files) { try { st.shots.push(await shrink(f, 1280, 0.82)); if (st.pick.length < SHOT_PICK) st.pick.push(st.shots.length - 1); } catch (err) { say(err.message, true); } }
      say(`찍은 사진 ${st.shots.length}장 — 고른 사진은 파란 테두리·번호 (눌러서 바꾸기)`); render(); return;
    }
    if (t.dataset.nsMain !== undefined && st.edit) { st.edit.info.opts.forEach((o, i) => { o.main = i === +t.dataset.nsMain; }); return; }
    if (t.dataset.nsIn && st.edit && t.type === "checkbox") { const arr = st.edit.info[t.dataset.nsIn]; const k = arr.indexOf(t.value); if (t.checked && k < 0) arr.push(t.value); if (!t.checked && k >= 0) arr.splice(k, 1); return; }
    if (t.dataset.nsCk && st.edit) { const c = { ...(st.edit.extra.checks || {}) }; for (const k of CHECK_ITEMS) if (!(k in c)) c[k] = false; c[t.dataset.nsCk] = t.checked; st.edit.extra.checks = c; return; }   // 12-22 체크 항목
    if (t.dataset.nsOk && st.d) { st.d[t.dataset.nsOk] = t.checked; render(); return; }
    if (t.dataset.nsF === "day" && st.d) { st.d.day = t.value; }
  });
  root.addEventListener("input", (e) => {
    const t = e.target;
    if (t.matches?.("[data-ns-q]")) { st.q = t.value; const pos = t.selectionStart; render(); const q = root.querySelector("[data-ns-q]"); q.focus(); try { q.setSelectionRange(pos, pos); } catch { /* */ } return; }
    if (st.d && t.dataset.nsOpt !== undefined) { st.d.options[+t.dataset.nsOpt].name = t.value; st.d.okOptions = false; st.d.okMatch = false; const c = root.querySelector('[data-ns-ok="okOptions"]'); if (c) c.checked = false; return; }
    if (st.d && t.dataset.nsF) { st.d[t.dataset.nsF] = t.value; if (t.dataset.nsF === "vendor") { st.d.okVendor = false; const c = root.querySelector('[data-ns-ok="okVendor"]'); if (c) c.checked = false; } return; }
    if (st.edit && t.dataset.nsOi) {
      const [i, k] = t.dataset.nsOi.split(":"); const o = st.edit.info.opts[+i]; o[k] = t.value;
      if (k === "price") o.priceManual = !!t.value.trim();
      if ((k === "cost" || k === "ratio") && !o.priceManual) { o.price = priceOf(o.cost, o.ratio); const pe = root.querySelector(`[data-ns-oi="${i}:price"]`); if (pe) pe.value = o.price; }
      if (k === "ratio" && +i === 0) st.edit.info.opts.forEach((x, j) => { if (j > 0 && !String(x.ratio).trim() && String(x.name).trim()) { x.ratio = t.value; if (!x.priceManual) x.price = priceOf(x.cost, x.ratio); } });   // 첫 줄 배율을 아래 빈 배율에
      return;
    }
    if (st.edit && t.dataset.nsIn && t.tagName === "TEXTAREA") { st.edit.info[t.dataset.nsIn] = t.value; return; }
    if (st.edit && t.dataset.nsE) { st.edit[t.dataset.nsE] = t.value; return; }
    if (st.edit && t.dataset.nsX) { st.edit.extra[t.dataset.nsX] = t.value; return; }
    if (st.edit && t.dataset.nsEo) { const [i, k] = t.dataset.nsEo.split(":"); st.edit.options[+i][k] = t.value; }
  });
  root.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches?.('[data-ns-f="repIn"]')) { e.preventDefault(); findCodes(); } });

  render();
  const panel = root.closest("[data-purchase-panel]");
  const onPanel = () => { if ((!panel || !panel.hidden) && !st.loaded) loadTemps().then(render); };
  onPanel();
  if (panel && window.MutationObserver) new window.MutationObserver(onPanel).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  return { state: st, render, loadTemps, runAi, findCodes, saveNew, saveEdit, toSheet };
}

if (typeof document !== "undefined" && document.querySelector("[data-new-shot]")) {
  const safe = (k) => { try { return window[k]; } catch { return null; } };
  mountNewShot({ document, window, root: document.querySelector("[data-new-shot]"), storages: [safe("localStorage"), safe("sessionStorage")] });
}
