// 🆕 상품 관리 › 신상품 등록 (2026-11-10) — 구글시트 '업데이트 list' › '업데이트 순서' 탭과 동기화
//  · 시트는 정보만 (CS 시트 v17 newList · newSave · newAdd) — 화면 모양은 여기서
//  · 12-08 시트 → 화면: 1분마다 · 창에 돌아올 때 자동으로 다시 읽음 (고치는 중이면 건너뜀) — 화면 → 시트는 [저장] 즉시
//  · 칸 값을 누르면 고치기 → [저장] (Ctrl+Enter) · [취소] (Esc). 시트에서 먼저 바뀐 칸이면 쓰지 않고 새 값을 보여 줌
//  · 🤖 Claude: 그 줄 정보를 복사하고 Claude 대화를 엶 (주소는 ⚙ 에서 바꿈 — 이 기기에만 저장)
//  · 비밀번호는 CS 관리 화면과 같은 것 (이 브라우저에 한 번 넣으면 같이 씀)
import { CS_BOARD_ENDPOINT, CS_BOARD_STORAGE_KEY, isCsBoardTokenValid } from "../domain/csBoard.mjs?v=20261105-point1";
import { ADD_FIELDS, CHECK_ITEMS, SELLPIA_REQ_CODE, b64utf8, sellpiaRequestText, CLAUDE_URL_DEFAULT, COL, DONE_STEPS, MAIN_FIELDS, MULTILINE, STEPS, allDone, checksText, claudeLink, claudePrompt, colName, filterRows, isHtml, labelOf, parseChecks, photoCandidates, preview, stepsOf, INFO_GROUPS, infoText, optsCells, optsOf, parseInfo, priceCalc, WEAR_ITEMS, parseWear, wearText } from "../domain/newProducts.mjs?v=20261222-wear1";
import { publicUrl } from "../domain/subPhotos.mjs?v=20261107-finder1";

import { REMOTE_BOARD_STORAGE_KEY, REMOTE_BOARD_URL, isRemoteBoardTokenValid } from "../domain/remoteBoard.mjs?v=20261103-autohide2";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const URL_KEY = "system_v3_new_claude_url";

export function mountNewProducts({ document, window, root, storages = [], fetchImpl = (...a) => window.fetch(...a), navigator = window.navigator } = {}) {
  if (!root) return null;
  const st = { drafts: new Map(), rows: [], labels: [], sheetUrl: "", loaded: false, loading: false, error: "", q: "", todo: false, open: new Set(), edit: null, saving: false, adding: false, note: "", claudeUrl: "", picsAsked: new Set(), picsGen: 0 };
  for (const s of storages) { try { const v = s?.getItem?.(URL_KEY); if (v) { st.claudeUrl = v; break; } } catch { /* 없음 */ } }

  const token = () => {
    for (const s of storages) {
      try { const raw = JSON.parse(s?.getItem?.(CS_BOARD_STORAGE_KEY) || "null"); if (raw && isCsBoardTokenValid(raw.token)) return { token: String(raw.token).trim(), editor: String(raw.editor || "").slice(0, 20) }; } catch { /* 다음 */ }
    }
    return null;
  };
  async function post(body) {
    const t = token();
    if (!t) throw new Error("이 브라우저가 CS 시트에 연결되어 있지 않습니다 — CS 관리에서 한 번 연결해 주세요");
    const res = await fetchImpl(CS_BOARD_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...body, token: t.token, editor: t.editor }) });
    if (!res.ok) throw new Error(`시트 응답 오류 (${res.status})`);
    const js = await res.json();
    if (js?.denied) throw new Error("비밀번호가 맞지 않습니다");
    return js;
  }

  // 12-22 [🏷 셀피아 등록 요청] — 원격 실행 보드(사무실 PC 러너)로 셀피아_상품 세션에 요청
  const boardToken = () => {
    for (const s of storages) { try { const v = JSON.parse(s?.getItem?.(REMOTE_BOARD_STORAGE_KEY) || "null"); if (isRemoteBoardTokenValid(v?.token)) return String(v.token).trim(); } catch { /* 다음 */ } }
    return "";
  };
  const armed = { r: 0, at: 0 };
  const sentReq = new Map();   // 줄 → 보낸 시각 (이 화면에서)
  async function sellpiaReq(r) {
    const row = st.rows.find((x) => x.r === r);
    if (!row) return;
    if (armed.r !== r || Date.now() - armed.at > 3000) { armed.r = r; armed.at = Date.now(); msg(`🏷 ${r}줄 — 3초 안에 한 번 더 누르면 셀피아_상품 세션에 등록 요청을 보냅니다`, "is-ok"); render(); return; }
    armed.r = 0;
    const tk = boardToken();
    if (!tk) { msg("⚠ 원격 실행 보드 연결 필요 — 주문 › 발주 화면에서 보드 토큰을 한 번 넣어 주세요", "is-bad"); render(); return; }
    msg(`🏷 ${r}줄 셀피아 등록 요청을 올리는 중…`);
    try {
      const res = await fetchImpl(`${REMOTE_BOARD_URL}?token=${encodeURIComponent(tk)}`, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ token: tk, action: "enqueue", code: SELLPIA_REQ_CODE, params: { text64: b64utf8(sellpiaRequestText(row, st.labels)) } }) });
      const js = await res.json();
      if (!js?.ok) throw new Error(js?.error || "요청 등록 실패");
      sentReq.set(r, new Date().toTimeString().slice(0, 5));
      msg(`✓ ${r}줄 셀피아 등록 요청을 올렸습니다 — 사무실 PC 가 1~2분 안에 셀피아_상품 세션에 보냅니다 (드라이브 수정 · 셀피아 셋팅 · 메이크샵 배포)`, "is-ok");
    } catch (error) { msg(`⚠ 셀피아 요청 실패: ${error?.message || error}`, "is-bad"); }
    render();
  }

  root.innerHTML = `
    <div class="np-bar">
      <input type="search" class="np-q" data-np-q placeholder="찾기 — 제품폴더 · 제품명 · 매입처 · 코드 · 메모 (띄어쓰기로 여러 낱말)" aria-label="찾기">
      <span class="np-seg" role="group" aria-label="보기"><button type="button" data-np-todo="0" class="is-on">전체</button><button type="button" data-np-todo="1">등록 안 끝남</button></span>
      <span class="np-flex"></span>
      <button type="button" class="np-btn np-btn-main" data-np-add>＋ 새 상품</button>
      <button type="button" class="np-btn" data-np-reload>⟳ 새로고침</button>
      <a class="np-btn" data-np-sheet target="_blank" rel="noopener">시트 열기 ↗</a>
      <button type="button" class="np-btn np-btn-ghost" data-np-cfg title="🤖 Claude 연결 주소">⚙</button>
    </div>
    <div class="np-cfg" data-np-cfgbox hidden>
      <label>🤖 Claude 연결 주소 <input type="url" data-np-url placeholder="${CLAUDE_URL_DEFAULT}" spellcheck="false"></label>
      <small>비워 두면 새 대화를 열고 그 줄 정보를 미리 넣습니다. 쓰던 대화·프로젝트 주소를 넣으면 그 주소를 열고 정보는 복사만 합니다 (붙여넣기). 이 기기에만 저장.</small>
      <button type="button" class="np-btn" data-np-urlsave>저장</button>
    </div>
    <p class="np-msg" data-np-msg></p>
    <div class="np-addbox" data-np-addbox hidden></div>
    <div class="np-list" data-np-list></div>`;
  const $ = (s) => root.querySelector(s);
  const msg = (t, tone = "") => { const el = $("[data-np-msg]"); el.textContent = t || ""; el.className = `np-msg ${tone}`; };

  // 12-08 자동으로 다시 읽기 (사장님 12-08): 화면이 보일 때 1분마다 · 다른 창에서 돌아올 때 — 조용히 읽어 바뀐 게 있을 때만 다시 그림
  //  · 고치는 중 · 새 상품 넣는 중 · 저장 중이면 건너뜀 · 이미 받은 사진은 그대로 씀
  async function quietLoad() {
    if (!st.loaded || st.loading || st.edit || st.adding || st.saving) return;
    const box = root.querySelector("[data-np-addbox]");
    if (box && !box.hidden) return;
    st.loading = true;
    try {
      const js = await post({ action: "newList" });
      if (!js?.ok) return;
      if (st.edit || st.adding || st.saving) return;
      const next = js.rows || [];
      const sig = (rows) => JSON.stringify(rows.map((r) => [r.r, r.cells]));
      if (sig(next) === sig(st.rows) && JSON.stringify(js.labels || []) === JSON.stringify(st.labels)) return;
      const imgs = new Map(st.rows.map((r) => [r.r, r.img]));
      for (const r of next) if (imgs.has(r.r) && imgs.get(r.r) !== undefined) r.img = imgs.get(r.r);
      const known = new Set(next.filter((r) => imgs.has(r.r)).map((r) => r.r));
      st.picsAsked = new Set([...st.picsAsked].filter((r) => known.has(r)));
      st.rows = next; st.labels = js.labels || []; st.sheetUrl = js.sheetUrl || st.sheetUrl;
      const y = window.scrollY;
      render();
      if (typeof window.scrollTo === "function") window.scrollTo(0, y);
      msg(`시트에서 바뀐 내용을 불러왔습니다 (${new Date().toTimeString().slice(0, 5)})`, "is-ok");
      loadPics();
    } catch { /* 다음 번에 다시 */ } finally {
      st.loading = false;
    }
  }

  async function load() {
    if (st.loading) return;
    st.loading = true; st.error = ""; render();
    try {
      const js = await post({ action: "newList" });
      if (!js.ok) throw new Error(/알 수 없는 요청/.test(js.error || "") ? "CS 시트가 아직 신상품 등록(v17) 전입니다 — 시트 새 버전 배포 뒤 다시" : js.error || "시트 오류");
      st.rows = js.rows || []; st.labels = js.labels || []; st.sheetUrl = js.sheetUrl || ""; st.loaded = true;
      st.picsAsked = new Set(); st.picsGen += 1;
    } catch (error) {
      st.error = error?.message || String(error);
    }
    st.loading = false; render();
    if (st.loaded) loadPics();
  }

  // 시트 C열 사진: 목록이 뜬 뒤 보이는 순서대로 40줄씩 · 3묶음 동시 (시트가 3시간 기억 → 다음엔 빠름)
  async function loadPics() {
    const gen = st.picsGen;
    const order = [...filterRows(st.rows, { q: st.q, todo: st.todo }), ...st.rows].map((r) => r.r).filter((r) => !st.picsAsked.has(r));
    const queue = [];
    for (const r of order) { if (st.picsAsked.has(r)) continue; st.picsAsked.add(r); if (!queue.length || queue[queue.length - 1].length >= 40) queue.push([]); queue[queue.length - 1].push(r); }
    const worker = async () => {
      while (queue.length && gen === st.picsGen) {
        const batch = queue.shift();
        let pics = {};
        try { const js = await post({ action: "newPics", rows: batch }); if (js.ok) pics = js.pics || {}; } catch { /* 허브 사진으로 */ }
        if (gen !== st.picsGen) return;
        for (const r of batch) {
          const row = st.rows.find((x) => x.r === r);
          if (!row) continue;
          row.img = String(pics[r] || "");
          const el = root.querySelector(`[data-np-pic="${r}"]`);
          if (el && (row.img || el.classList.contains("is-none"))) el.outerHTML = photoHtml(row);
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }

  // ---------- 고치기 ----------
  async function saveCell(row, c, value) {
    st.saving = true; render();
    try {
      const js = await post({ action: "newSave", r: row.r, c, expect: row.cells[c], value });
      if (js.ok) { row.cells[c] = js.value; msg(`${colName(c)}${row.r} 저장했습니다`, "is-ok"); }
      else if (js.conflict) { row.cells[c] = js.current; msg(`⚠ ${colName(c)}${row.r} — 시트에서 먼저 바뀌었습니다. 다시 눌러 주세요`, "is-bad"); }
      else msg(`⚠ ${js.error || "저장 못 함"}`, "is-bad");
    } catch (error) { msg(`⚠ ${error?.message || error}`, "is-bad"); }
    st.saving = false; render();
  }
  async function saveEdit() {
    const e = st.edit;
    if (!e || st.saving) return;
    const box = root.querySelector("[data-np-editval]");
    const value = box ? box.value : e.value;
    const row = st.rows.find((x) => x.r === e.r);
    if (!row) { st.edit = null; render(); return; }
    if (value === row.cells[e.c]) { st.edit = null; render(); return; }
    st.saving = true; render();
    try {
      const js = await post({ action: "newSave", r: e.r, c: e.c, expect: row.cells[e.c], value });
      if (js.ok) { row.cells[e.c] = js.value; st.edit = null; msg(`${colName(e.c)}${e.r} 저장했습니다`, "is-ok"); }
      else if (js.conflict) { row.cells[e.c] = js.current; st.edit = { ...e, value }; msg(`⚠ ${colName(e.c)}${e.r} — 시트에서 먼저 바뀌었습니다. 시트 값을 보여 드립니다 (내가 쓴 글은 입력 칸에 그대로 · 다시 [저장]하면 덮어씀)`, "is-bad"); }
      else msg(`⚠ ${js.error || "저장 못 함"}`, "is-bad");
    } catch (error) {
      msg(`⚠ ${error?.message || error}`, "is-bad");
    }
    st.saving = false; render();
    if (st.edit) root.querySelector("[data-np-editval]")?.focus();
  }

  async function addRow() {
    if (st.adding) return;
    const cells = {};
    root.querySelectorAll("[data-np-new]").forEach((el) => { if (el.value.trim()) cells[el.dataset.npNew] = el.value; });
    const chk = {}; root.querySelectorAll("[data-np-newchk]").forEach((el) => { chk[el.dataset.npNewchk] = el.checked; });
    if (Object.keys(chk).length && Object.keys(cells).length) cells[COL.check] = checksText(chk);   // 12-22 체크 항목 (다른 칸을 하나라도 넣었을 때)
    if (!Object.keys(cells).length) { msg("⚠ 넣을 내용이 없습니다", "is-bad"); return; }
    st.adding = true; render();
    try {
      const js = await post({ action: "newAdd", cells });
      if (!js.ok) throw new Error(js.error || "추가 못 함");
      msg(`시트 ${js.r}줄에 새 상품을 넣었습니다`, "is-ok");
      $("[data-np-addbox]").hidden = true;
      st.adding = false;
      await load();
      st.open.add(js.r); render();
      return;
    } catch (error) {
      msg(`⚠ ${error?.message || error}`, "is-bad");
    }
    st.adding = false; render();
  }

  async function toClaude(r) {
    const row = st.rows.find((x) => x.r === r);
    if (!row) return;
    const prompt = claudePrompt(row, st.labels);
    try { await navigator.clipboard?.writeText(prompt); } catch { /* 복사 못 해도 엶 */ }
    window.open(claudeLink(st.claudeUrl, prompt), "_blank", "noopener");
    msg(`🤖 ${r}줄 정보를 복사하고 Claude 를 열었습니다${st.claudeUrl ? " — 대화 칸에 붙여넣기(Ctrl+V)" : ""}`, "is-ok");
  }

  // ---------- 그리기 ----------
  const fieldHtml = (row, c) => {
    const v = String(row.cells[c] ?? "");
    // 12-22 체크 항목(E열): 체크박스 — 누르면 바로 시트에 (ㅇ / x)
    if (c === COL.check && !(st.edit && st.edit.r === row.r && st.edit.c === c)) {
      const p = parseChecks(v);
      if (p.form) {
        return `<div class="np-f np-checks"><span class="np-k">${esc(labelOf(st.labels, c))} <small>${colName(c)}</small></span>
          <span class="np-chkrow">${CHECK_ITEMS.map((k) => `<label class="np-chk${p.checks[k] == null ? " is-unset" : ""}" title="${p.checks[k] == null ? "아직 안 정함 — 누르면 ㅇ" : p.checks[k] ? "ㅇ" : "x"}"><input type="checkbox" data-np-chk="${row.r}:${esc(k)}" ${p.checks[k] ? "checked" : ""} ${st.saving ? "disabled" : ""}> ${esc(k)}</label>`).join("")}
          <button type="button" class="np-btn np-btn-mini" data-np-edit="${row.r}:${c}" title="글자로 직접 고치기">✎</button></span></div>`;
      }
    }
    const label = labelOf(st.labels, c);
    const formula = (row.formulas || []).includes(c);
    const editing = st.edit && st.edit.r === row.r && st.edit.c === c;
    if (editing) {
      const multi = MULTILINE.has(c) || v.includes("\n") || v.length > 60;
      const val = st.edit.value ?? v;
      return `<div class="np-f is-edit"><span class="np-k">${esc(label)} <small>${colName(c)}</small></span>
        ${multi ? `<textarea class="np-in" data-np-editval rows="${Math.min(12, Math.max(3, val.split("\n").length + 1))}">${esc(val)}</textarea>` : `<input class="np-in" data-np-editval value="${esc(val)}">`}
        <span class="np-editbtns"><button type="button" class="np-btn np-btn-main" data-np-save ${st.saving ? "disabled" : ""}>${st.saving ? "저장 중…" : "저장"}</button><button type="button" class="np-btn" data-np-cancel>취소</button></span></div>`;
    }
    const shown = v.trim() ? esc(preview(v, MULTILINE.has(c) ? 400 : 160)) : '<i class="np-empty">비어 있음</i>';
    return `<div class="np-f${MULTILINE.has(c) ? " is-multi" : ""}"><span class="np-k">${esc(label)} <small>${colName(c)}</small></span>
      ${formula ? `<span class="np-v is-formula" title="수식 칸 — 시트에서 직접">${shown}</span>` : `<button type="button" class="np-v" data-np-edit="${row.r}:${c}" title="눌러서 고치기">${shown}</button>`}</div>`;
  };
  // 사진: 시트 C열 → 허브(셀피아코드). 안 나오면 다음 후보로, 다 없으면 "사진 없음"
  const photoHtml = (row) => {
    const list = photoCandidates(row).map((p) => ({ src: p.src || publicUrl(p.hub), from: p.from }));
    const waiting = row.img === undefined; // 시트 사진 주소를 아직 받는 중
    if (!list.length) return `<span class="np-pic is-none" data-np-pic="${row.r}">${waiting ? "사진 불러오는 중…" : "사진 없음"}</span>`;
    const [first, ...rest] = list;
    return `<a class="np-pic" data-np-pic="${row.r}" href="${esc(first.src)}" target="_blank" rel="noopener" title="${esc(first.from)} 사진 — 크게 보기"><img src="${esc(first.src)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-np-next="${esc(JSON.stringify(rest))}"><small>${esc(first.from)}</small></a>`;
  };
  // ---------- 12-22 옵션표 · 체크항목 (고친 것은 이 기기 초안에 두었다가 [💾 저장] 한 번에) ----------
  const TABLE_COLS = [COL.option, COL.cost, COL.price, COL.ratio, COL.check, COL.model];
  const CARD_FIELDS = MAIN_FIELDS.filter((c) => !TABLE_COLS.includes(c));
  const draftOf = (row) => {
    if (!st.drafts.has(row.r)) st.drafts.set(row.r, { opts: optsOf(row.cells), info: parseInfo(row.cells[COL.check], `${row.cells[COL.name] || ""} ${row.cells[COL.folder] || ""}`), wear: parseWear(row.cells[COL.model], `${row.cells[COL.name] || ""} ${row.cells[COL.folder] || ""}`), dirty: false });
    return st.drafts.get(row.r);
  };
  const optsHtml = (row) => {
    const d = draftOf(row);
    const cell = (i, k, o, ph) => `<input class="np-in np-oin${o.ai?.[k] ? " np-ai" : ""}" data-np-o="${row.r}:${i}:${k}" value="${esc(o[k] ?? "")}" placeholder="${ph}"${k === "name" ? "" : ' inputmode="decimal"'}>`;
    return `<div class="np-f np-opts"><span class="np-k">옵션 <small>F · 매입가 M · 배율 O · 소비자가 N — 한 줄씩 짝</small></span>
      <table class="np-otable"><thead><tr><th>#</th><th>옵션명</th><th>매입가</th><th>배율</th><th>소비자가</th><th></th></tr></thead><tbody>
      ${d.opts.map((o, i) => `<tr><td class="np-onum">${i + 1}</td><td>${cell(i, "name", o, "옵션명")}</td><td>${cell(i, "cost", o, "매입가")}</td><td>${cell(i, "ratio", o, "배율")}</td><td>${cell(i, "price", o, "자동")}</td><td><button type="button" class="np-btn np-btn-mini" data-np-orm="${row.r}:${i}" title="이 옵션 빼기" ${d.opts.length < 2 ? "disabled" : ""}>−</button></td></tr>`).join("")}
      </tbody></table>
      <button type="button" class="np-btn np-btn-mini" data-np-oadd="${row.r}">＋ 옵션 추가</button> <button type="button" class="np-btn np-btn-mini" data-np-rerec="${row.r}" title="지운 추천(노랑)을 다시 채움 — 옵션 빈칸 · 체크항목 · 착용부위">↺ 추천 다시 채우기</button> <small class="np-hint"><span class="np-ai-dot"></span> 노랑 = 추천(자동으로 채움) — 맞으면 그대로, 틀리면 고치기</small></div>`;
  };
  const infoHtml = (row) => {
    const d = draftOf(row), info = d.info;
    const box = (g, item, on) => `<label class="np-chk${info.ai[g.k]?.has(item) ? " np-ai" : ""}"><input type="checkbox" data-np-ic="${row.r}|${esc(g.k)}|${esc(item)}" ${on ? "checked" : ""}> ${esc(item)}</label>`;
    return `<section class="np-info"><b class="np-k">체크 항목 <small>E열 · 모델 착용 H열</small></b>
      <div class="np-igrid">${INFO_GROUPS.map((g) => `<div class="np-igroup"><span class="np-ig">${esc(g.k)}</span>${g.items.map((it) => box(g, it, g.yn ? info.디자인[it] === true : info[g.k].includes(it))).join("")}</div>`).join("")}
      <div class="np-igroup"><span class="np-ig">모델 착용부위 <small>H · 여러 개</small></span>${WEAR_ITEMS.map((it) => `<label class="np-chk${d.wear.ai.has(it) ? " np-ai" : ""}"><input type="checkbox" data-np-ic="${row.r}|착용부위|${esc(it)}" ${d.wear.items.includes(it) ? "checked" : ""}> ${esc(it)}</label>`).join("")}${d.wear.extra.length ? `<small class="np-hint">그 밖: ${esc(d.wear.extra.join(", "))}</small>` : ""}</div></div>
      ${info.extra.length ? `<small class="np-hint">예전 글 (저장해도 그대로 둠): ${esc(info.extra.join(" / "))}</small>` : ""}</section>`;
  };
  const saveBarHtml = (row) => `<div class="np-savebar" data-np-bar="${row.r}" ${draftOf(row).dirty ? "" : "hidden"}><span>옵션·체크항목·착용부위를 고쳤습니다 — 시트에 아직 안 들어감</span><button type="button" class="np-btn np-btn-main" data-np-dsave="${row.r}" ${st.saving ? "disabled" : ""}>💾 시트에 저장</button><button type="button" class="np-btn" data-np-dcancel="${row.r}">되돌리기</button></div>`;
  // 12-22 [↺ 추천 다시 채우기] — 실수로 지운 추천(노랑)을 다시: 빈 매입가·배율은 첫 옵션 값, 빈 소비자가는 계산, 체크·착용부위는 상품명에서 찾은 것 더함
  function reRecommend(r) {
    const row = st.rows.find((x) => x.r === r); if (!row) return;
    const d = draftOf(row);
    const hint = `${row.cells[COL.name] || ""} ${row.cells[COL.folder] || ""} ${d.info.extra.join(" ")}`;
    const first = d.opts.find((o) => String(o.cost || "").trim()) || {}, firstR = d.opts.find((o) => String(o.ratio || "").trim()) || {};
    for (const o of d.opts) {
      o.ai ||= {};
      if (!String(o.cost || "").trim() && first.cost) { o.cost = first.cost; o.ai.cost = true; }
      if (!String(o.ratio || "").trim() && firstR.ratio) { o.ratio = firstR.ratio; o.ai.ratio = true; }
      if (!String(o.price || "").trim()) { o.price = priceCalc(o.cost, o.ratio); o.ai.price = !!o.price; }
    }
    const g = parseInfo("", hint);
    for (const k of ["소재", "카테고리"]) for (const it of g[k]) if (!d.info[k].includes(it)) { d.info[k].push(it); d.info.ai[k].add(it); }
    for (const it of g.ai.디자인) if (d.info.디자인[it] !== true) { d.info.디자인[it] = true; d.info.ai.디자인.add(it); }
    const w = parseWear("", hint);
    for (const it of w.items) if (!d.wear.items.includes(it)) { d.wear.items.push(it); d.wear.ai.add(it); }
    d.dirty = true; render();
    msg(`${r}줄 추천을 다시 채웠습니다 (노랑) — 맞으면 [💾 시트에 저장]`, "is-ok");
  }
  const markDirty = (r) => { const d = st.drafts.get(r); if (d) d.dirty = true; const bar = root.querySelector(`[data-np-bar="${r}"]`); if (bar) bar.hidden = false; };
  async function saveDraft(r) {
    const row = st.rows.find((x) => x.r === r), d = st.drafts.get(r);
    if (!row || !d || st.saving) return;
    const want = { ...optsCells(d.opts), [COL.check]: infoText(d.info), [COL.model]: wearText(d.wear) };
    const skipped = [];
    for (const [k, v] of Object.entries(want)) {
      const c = Number(k);
      if (String(row.cells[c] ?? "") === v) continue;
      if ((row.formulas || []).includes(c)) { skipped.push(colName(c)); continue; }   // 수식 칸은 안 건드림
      await saveCell(row, c, v);
      if (String(row.cells[c] ?? "") !== v) return;   // 충돌·실패 → 멈춤 (메시지는 saveCell 이)
    }
    st.drafts.delete(r); render();
    msg(`${r}줄 옵션·체크항목 저장했습니다${skipped.length ? ` (수식 칸 ${skipped.join("·")} 은 그대로)` : ""}`, "is-ok");
  }
  const cardHtml = (row) => {
    const c = row.cells;
    const steps = stepsOf(c);
    const open = st.open.has(row.r);
    const rest = c.map((_, i) => i).filter((i) => i >= 1 && !MAIN_FIELDS.includes(i) && !TABLE_COLS.includes(i) && ![COL.folder, COL.vendor, COL.sellpia, COL.own].includes(i) && !STEPS.some((s) => s.c === i));
    const codes = [[COL.sellpia, "셀피아"], [COL.own, "자사"]].filter(([i]) => String(c[i] || "").trim() && !isHtml(c[i])).map(([i, k]) => `<span class="np-chip">${k} ${esc(c[i])}</span>`).join("");
    return `<article class="np-card${allDone(c) ? " is-done" : ""}">
      <header class="np-head">
        <span class="np-row">${row.r}줄</span>
        <button type="button" class="np-folder" data-np-edit="${row.r}:${COL.folder}" title="제품폴더 고치기">${esc(String(c[COL.folder] || "").trim() || "(제품폴더 없음)")}</button>
        ${String(c[COL.vendor] || "").trim() ? `<span class="np-chip is-vendor">${esc(c[COL.vendor])}</span>` : ""}${codes}
        <span class="np-flex"></span>
        <span class="np-steps">${allDone(c) ? '<span class="np-step is-done is-all" title="HTML 메이크샵 · 스스 · 에이블리 ✓ = 등록 끝">✅ 등록 끝</span>' : ""}${steps.map((s, i) => `<span class="np-step${s.done ? " is-done" : ""}${i >= DONE_STEPS ? " is-opt" : ""}" title="${esc(s.label)} ${s.done ? "끝" : i >= DONE_STEPS ? "비어 있어도 등록 끝으로 봄" : "아직"}">${s.done ? "✓" : "·"} ${esc(s.label)}</span>`).join("")}</span>
        <button type="button" class="np-btn np-btn-ai" data-np-claude="${row.r}" title="이 줄 정보를 복사하고 Claude 대화를 엶">🤖 Claude</button>
      </header>
      ${st.edit && st.edit.r === row.r && st.edit.c === COL.folder ? `<div class="np-grid">${fieldHtml(row, COL.folder)}</div>` : ""}
      <div class="np-body">${photoHtml(row)}<div class="np-grid">${CARD_FIELDS.map((i) => fieldHtml(row, i)).join("")}${optsHtml(row)}</div></div>
      ${infoHtml(row)}
      ${saveBarHtml(row)}
      <div class="np-grid is-rest">${[...rest, ...STEPS.map((s) => s.c)].map((i) => fieldHtml(row, i)).join("")}</div>
    </article>`;
  };
  // 12-22 사장님: 로그인(연결)을 CS 관리에서만 하던 것을 여기서도 — 같은 저장 칸(system_v3_cs_board)이라 한 번 연결하면 CS·신상품·자사코드 자리 모두 됨
  const loginHtml = () => `<div class="np-login"><b>🔑 CS 시트 연결</b> <small>V3 공용 연결 — 한 번 연결하면 이 기기의 CS 관리 · 신상품 등록 · 자사코드 자리가 모두 같이 씁니다</small>
    <span class="np-editbtns"><input class="np-in" type="password" data-np-pw placeholder="CS 시트 비밀번호" autocomplete="current-password"><button type="button" class="np-btn np-btn-main" data-np-login ${st.loading ? "disabled" : ""}>${st.loading ? "확인 중…" : "연결"}</button></span>
    ${st.loginMsg ? `<p class="np-empty-msg is-bad">${esc(st.loginMsg)}</p>` : ""}</div>`;
  async function login() {
    const pw = String(root.querySelector("[data-np-pw]")?.value || "").trim();
    if (!isCsBoardTokenValid(pw)) { st.loginMsg = "비밀번호 모양이 맞지 않습니다 (영문·숫자 8자 이상)"; render(); return; }
    let old = {}; try { old = JSON.parse(storages[0]?.getItem?.(CS_BOARD_STORAGE_KEY) || "{}") || {}; } catch { old = {}; }
    const keep = (v) => { for (const s of storages) { try { if (v == null) s?.removeItem?.(CS_BOARD_STORAGE_KEY); else s?.setItem?.(CS_BOARD_STORAGE_KEY, JSON.stringify(v)); } catch { /* 다음 */ } } };
    keep({ ...old, token: pw });
    st.loginMsg = ""; st.error = "";
    await load();
    if (/비밀번호가 맞지 않/.test(st.error)) { keep(null); st.loginMsg = "비밀번호가 맞지 않습니다"; render(); }
    else if (st.loaded) msg("🟢 연결했습니다 — 이 기기의 V3 전체가 같이 씁니다", "is-ok");
  }
  function render() {
    for (const [r, d] of st.drafts) if (!d.dirty) st.drafts.delete(r);   // 안 고친 초안은 시트 최신값으로 다시
    root.querySelectorAll("[data-np-todo]").forEach((b) => b.classList.toggle("is-on", (b.dataset.npTodo === "1") === st.todo));
    const sheet = $("[data-np-sheet]");
    if (st.sheetUrl) sheet.href = st.sheetUrl; else sheet.removeAttribute("href");
    $("[data-np-reload]").disabled = st.loading;
    $("[data-np-add]").disabled = !st.loaded;
    const list = $("[data-np-list]");
    if (st.error && !token()) { list.innerHTML = loginHtml(); return; }   // 12-22 여기서도 연결 (CS 관리와 같은 연결 — 한 번이면 V3 전체)
    if (st.error) { list.innerHTML = `<p class="np-empty-msg is-bad">${esc(st.error)}</p>`; return; }
    if (!st.loaded) { list.innerHTML = `<p class="np-empty-msg">${st.loading ? "시트 읽는 중…" : "[⟳ 새로고침]을 누르면 시트를 읽습니다."}</p>`; return; }
    const rows = filterRows(st.rows, { q: st.q, todo: st.todo });
    const done = st.rows.filter((r) => allDone(r.cells)).length;
    list.innerHTML = `<p class="np-count">업데이트 순서 ${st.rows.length}줄 · 등록 끝 ${done} · 안 끝남 ${st.rows.length - done}${rows.length !== st.rows.length ? ` · 찾은 것 ${rows.length}` : ""}${st.loading ? " · 다시 읽는 중…" : ""}</p>`
      + (rows.length ? rows.map(cardHtml).join("") : '<p class="np-empty-msg">맞는 줄이 없습니다.</p>');
  }
  function renderAdd() {
    const box = $("[data-np-addbox]");
    box.innerHTML = `<b>＋ 새 상품</b> <small>시트 맨 아래 빈 줄에 넣습니다 (다른 칸은 시트에서)</small>
      <div class="np-grid">${ADD_FIELDS.map((c) => c === COL.check ? `<div class="np-f np-checks"><span class="np-k">${esc(labelOf(st.labels, c))} <small>${colName(c)}</small></span><span class="np-chkrow">${CHECK_ITEMS.map((k) => `<label class="np-chk"><input type="checkbox" data-np-newchk="${esc(k)}"> ${esc(k)}</label>`).join("")}</span></div>` : `<label class="np-f"><span class="np-k">${esc(labelOf(st.labels, c))} <small>${colName(c)}</small></span>${MULTILINE.has(c) ? `<textarea class="np-in" rows="3" data-np-new="${c}"></textarea>` : `<input class="np-in" data-np-new="${c}">`}</label>`).join("")}</div>
      <span class="np-editbtns"><button type="button" class="np-btn np-btn-main" data-np-addgo>시트에 넣기</button><button type="button" class="np-btn" data-np-addcancel>취소</button></span>`;
  }

  // ---------- 누르기 ----------
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.npEdit) {
      const [r, c] = b.dataset.npEdit.split(":").map(Number);
      const row = st.rows.find((x) => x.r === r);
      st.edit = { r, c, value: row ? row.cells[c] : "" }; render();
      const box = root.querySelector("[data-np-editval]"); box?.focus(); box?.setSelectionRange?.(box.value.length, box.value.length);
    } else if (b.dataset.npOadd) { const d = st.drafts.get(Number(b.dataset.npOadd)); if (d) { const last = d.opts[d.opts.length - 1] || {}; d.opts.push({ name: "", cost: last.cost || "", ratio: last.ratio || "", price: priceCalc(last.cost, last.ratio), ai: { cost: true, ratio: true, price: true } }); d.dirty = true; render(); root.querySelector(`[data-np-o="${b.dataset.npOadd}:${d.opts.length - 1}:name"]`)?.focus(); }
    } else if (b.dataset.npOrm) { const [r, i] = b.dataset.npOrm.split(":").map(Number); const d = st.drafts.get(r); if (d && d.opts.length > 1) { d.opts.splice(i, 1); d.dirty = true; render(); }
    } else if (b.matches("[data-np-login]")) login();
    else if (b.dataset.npRerec) reRecommend(Number(b.dataset.npRerec));
    else if (b.dataset.npDsave) saveDraft(Number(b.dataset.npDsave));
    else if (b.dataset.npDcancel) { st.drafts.delete(Number(b.dataset.npDcancel)); render(); }
    else if (b.matches("[data-np-save]")) saveEdit();
    else if (b.matches("[data-np-cancel]")) { st.edit = null; render(); }
    else if (b.dataset.npOpen) { const r = Number(b.dataset.npOpen); if (st.open.has(r)) st.open.delete(r); else st.open.add(r); render(); }
    else if (b.dataset.npClaude) toClaude(Number(b.dataset.npClaude));
    else if (b.dataset.npTodo) { st.todo = b.dataset.npTodo === "1"; render(); }
    else if (b.matches("[data-np-reload]")) load();
    else if (b.matches("[data-np-add]")) { renderAdd(); $("[data-np-addbox]").hidden = false; root.querySelector("[data-np-new]")?.focus(); }
    else if (b.matches("[data-np-addgo]")) addRow();
    else if (b.matches("[data-np-addcancel]")) $("[data-np-addbox]").hidden = true;
    else if (b.matches("[data-np-cfg]")) { const box = $("[data-np-cfgbox]"); box.hidden = !box.hidden; $("[data-np-url]").value = st.claudeUrl; }
    else if (b.matches("[data-np-urlsave]")) {
      const v = $("[data-np-url]").value.trim();
      st.claudeUrl = /^https:\/\//.test(v) ? v : "";
      for (const s of storages) { try { if (st.claudeUrl) s?.setItem?.(URL_KEY, st.claudeUrl); else s?.removeItem?.(URL_KEY); } catch { /* 이번만 */ } }
      $("[data-np-cfgbox]").hidden = true;
      msg(st.claudeUrl ? "🤖 Claude 주소를 저장했습니다" : "🤖 새 대화로 엽니다", "is-ok");
    }
  });
  root.addEventListener("error", (e) => {
    const img = e.target;
    if (img?.tagName !== "IMG" || !img.dataset.npNext) return;
    let rest = [];
    try { rest = JSON.parse(img.dataset.npNext); } catch { rest = []; }
    const link = img.closest(".np-pic");
    if (!rest.length) { if (link) link.outerHTML = '<span class="np-pic is-none">사진 없음</span>'; return; }
    const [next, ...more] = rest;
    img.dataset.npNext = JSON.stringify(more);
    img.src = next.src;
    if (link) { link.href = next.src; link.title = `${next.from} 사진 — 크게 보기`; const tag = link.querySelector("small"); if (tag) tag.textContent = next.from; }
  }, true);
  root.addEventListener("keydown", (e) => {
    if (e.target.matches?.("[data-np-pw]") && e.key === "Enter") { e.preventDefault(); login(); return; }
    if (e.target.matches?.("[data-np-editval]")) {
      if (e.key === "Escape") { st.edit = null; render(); }
      else if (e.key === "Enter" && (e.ctrlKey || e.metaKey || e.target.tagName === "INPUT")) { e.preventDefault(); saveEdit(); }
    }
  });
  root.addEventListener("change", (e) => {
    const t = e.target;
    if (t.matches?.("[data-np-ic]")) {
      const [r, g, item] = t.dataset.npIc.split("|"); const d = st.drafts.get(Number(r)); if (!d) return;
      if (g === "착용부위") { d.wear.items = t.checked ? [...new Set([...d.wear.items, item])] : d.wear.items.filter((x) => x !== item); d.wear.ai.delete(item); t.closest("label")?.classList.remove("np-ai"); markDirty(Number(r)); return; }
      if (g === "디자인") d.info.디자인[item] = t.checked;
      else d.info[g] = t.checked ? [...new Set([...d.info[g], item])] : d.info[g].filter((x) => x !== item);
      d.info.ai[g]?.delete(item); t.closest("label")?.classList.remove("np-ai"); markDirty(Number(r)); return;
    }
    if (!t.matches?.("[data-np-chk]")) return;
    const [r, k] = t.dataset.npChk.split(":");
    const row = st.rows.find((x) => x.r === Number(r));
    if (!row || st.saving) return;
    const p = parseChecks(row.cells[COL.check]);
    // 하나라도 누르면 세 칸 모두 정해짐 (안 누른 칸 = x)
    const next = {}; for (const key of CHECK_ITEMS) next[key] = key === k ? t.checked : !!p.checks[key];
    saveCell(row, COL.check, checksText(next));
  });
  root.addEventListener("input", (e) => {
    if (e.target.matches?.("[data-np-o]")) {
      const [r, i, k] = e.target.dataset.npO.split(":"); const d = st.drafts.get(Number(r)); const o = d?.opts[Number(i)]; if (!o) return;
      o[k] = e.target.value; if (o.ai) o.ai[k] = false; e.target.classList.remove("np-ai");
      if ((k === "cost" || k === "ratio") && o.ai?.price !== false) { o.price = priceCalc(o.cost, o.ratio); const pe = root.querySelector(`[data-np-o="${r}:${i}:price"]`); if (pe) pe.value = o.price; }
      markDirty(Number(r)); return;
    }
    if (e.target.matches?.("[data-np-q]")) { st.q = e.target.value; render(); }
    else if (e.target.matches?.("[data-np-editval]") && st.edit) st.edit.value = e.target.value;
  });

  render();
  // 탭을 처음 열 때 읽음
  const panel = root.closest("[data-purchase-panel]");
  const onPanel = () => { if (panel && !panel.hidden && !st.loaded && !st.loading && !st.error) load(); };
  onPanel();
  if (panel && window.MutationObserver) new window.MutationObserver(onPanel).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  const shown = () => (!panel || !panel.hidden) && document.visibilityState !== "hidden";
  if (typeof window.setInterval === "function") window.setInterval(() => { if (shown()) quietLoad(); }, 60000);
  document.addEventListener?.("visibilitychange", () => { if (shown()) quietLoad(); });
  window.addEventListener?.("focus", () => { if (shown()) quietLoad(); });
  return { state: st, load, quietLoad, saveEdit, addRow, toClaude };
}

if (typeof document !== "undefined" && document.querySelector("[data-new-products]")) {
  const safe = (k) => { try { return window[k]; } catch { return null; } };
  mountNewProducts({ document, window, root: document.querySelector("[data-new-products]"), storages: [safe("localStorage"), safe("sessionStorage")] });
}
