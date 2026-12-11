// 👤 업무 관리 › 사용자 등록 · 🔒 관리자 (2026-12-11 사장님 요청)
//  · 사용자 등록: 피킹팀 / 검품팀 이름 등록 · 삭제 (피킹 DB work_staff — 삭제는 표시만, 지난 기록은 남음)
//  · 관리자: 비밀번호가 맞을 때만 작업 기록(시간 · 송장 · 상품)을 보여 줌 — 비밀번호는 DB 가 확인 (화면·코드에 없음)
import { STAFF_TEAMS, cleanStaffName, clock, filterLogs, minutesText, seoulDay, staffOfTeam, summarizeLogs, teamLabel } from "../domain/staffWork.mjs?v=20261211-staff1";

export const PICK_URL = "https://vgxocngpykhlkosiaeew.supabase.co";
const PICK_KEY = "sb_publishable_XVnKGJo66GZiYTq5Ivu8dA_SjBVvX0g";
const PICK_SESSION_KEY = "system-v3-picking-session-v1";   // 피킹시스템 로그인 (DB 가 이 세션이 있어야 받아 줌)
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function makeRpc(fetchImpl, storages = []) {
  const session = () => {
    for (const s of storages) {
      try { const v = JSON.parse(s?.getItem(PICK_SESSION_KEY) || "null"); if (v?.token && !(Date.parse(v.expiresAt) <= Date.now())) return v; } catch { /* 다음 */ }
    }
    return null;
  };
  return async function rpc(name, body = {}) {
    const ses = session();
    if (!ses) throw new Error("피킹시스템 로그인 필요 — 이 크롬에서 배송시스템에 로그인");
    const res = await fetchImpl(`${PICK_URL}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { apikey: PICK_KEY, Authorization: `Bearer ${PICK_KEY}`, "x-picking-session": ses.token, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const text = await res.text();
    let js = null; try { js = text ? JSON.parse(text) : null; } catch { js = text; }
    if (!res.ok) {
      const msg = js?.message || js?.hint || `(${res.status})`;
      if (res.status === 401 || res.status === 403) throw new Error(/비밀번호/.test(msg) ? msg : "피킹 로그인이 만료됨 — 배송시스템에서 다시 로그인");
      throw new Error(/function .* does not exist|Could not find the function/i.test(msg) ? "DB 준비 전 (관리자 SQL 실행 필요)" : msg);
    }
    return js;
  };
}

export function mountStaffRegister({ document, window, root, fetchImpl = (...a) => window.fetch(...a) } = {}) {
  if (!root) return null;
  const rpc = makeRpc(fetchImpl, [window.sessionStorage, window.localStorage]);
  const st = { list: [], msg: "", tone: "", armed: "" };
  const paint = () => {
    root.innerHTML = `<div class="sf-msg ${st.tone}">${esc(st.msg)}</div><div class="sf-teams">${STAFF_TEAMS.map((t) => `
      <section class="sf-team sf-${t.key}">
        <h3>${t.label} <small>${staffOfTeam(st.list, t.key).length}명</small></h3>
        <form class="sf-add" data-sf-add="${t.key}"><input type="text" maxlength="20" placeholder="이름" data-sf-name="${t.key}"><button type="submit">등록</button></form>
        <ul class="sf-list">${staffOfTeam(st.list, t.key).map((s) => `<li><b>${esc(s.name)}</b><button type="button" data-sf-del="${s.id}" class="${st.armed === String(s.id) ? "is-armed" : ""}">${st.armed === String(s.id) ? "삭제 확인" : "삭제"}</button></li>`).join("") || `<li class="sf-empty">없음</li>`}</ul>
      </section>`).join("")}</div>`;
  };
  async function load() {
    try { st.list = (await rpc("work_staff_list")) || []; st.msg = ""; st.tone = ""; }
    catch (error) { st.msg = String(error?.message || error); st.tone = "is-bad"; }
    paint();
  }
  root.addEventListener("submit", async (e) => {
    const f = e.target.closest("[data-sf-add]");
    if (!f) return;
    e.preventDefault();
    const team = f.dataset.sfAdd;
    const name = cleanStaffName(f.querySelector("input").value);
    if (!name) return;
    try { await rpc("work_staff_add", { p_team: team, p_staff: name }); st.msg = `${teamLabel(team)} ${name} 등록`; st.tone = "is-ok"; }
    catch (error) { st.msg = String(error?.message || error); st.tone = "is-bad"; }
    await load();
    root.querySelector(`[data-sf-name="${team}"]`)?.focus();
  });
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-sf-del]");
    if (!b) return;
    const id = b.dataset.sfDel;
    if (st.armed !== id) { st.armed = id; paint(); window.setTimeout(() => { if (st.armed === id) { st.armed = ""; paint(); } }, 3000); return; }
    st.armed = "";
    try { await rpc("work_staff_remove", { p_id: Number(id) }); st.msg = "삭제"; st.tone = "is-ok"; }
    catch (error) { st.msg = String(error?.message || error); st.tone = "is-bad"; }
    await load();
  });
  load();
  return { load };
}

export function mountStaffAdmin({ document, window, root, fetchImpl = (...a) => window.fetch(...a) } = {}) {
  if (!root) return null;
  const rpc = makeRpc(fetchImpl, [window.sessionStorage, window.localStorage]);
  const today = seoulDay();
  const st = { ready: null, pw: "", rows: [], from: today, to: today, team: "", name: "", q: "", msg: "", tone: "", busy: false, change: false };
  const say = (msg, tone = "") => { st.msg = msg; st.tone = tone; };

  const lockHtml = () => st.ready === false
    ? `<form class="sa-lock" data-sa-set><h3>관리자 비밀번호 정하기</h3><input type="password" placeholder="새 비밀번호 (4자 이상)" data-sa-new autocomplete="new-password"><input type="password" placeholder="한 번 더" data-sa-new2 autocomplete="new-password"><button type="submit">저장</button></form>`
    : `<form class="sa-lock" data-sa-open><h3>🔒 관리자</h3><input type="password" placeholder="비밀번호" data-sa-pw autocomplete="current-password"><button type="submit">열기</button></form>`;

  function mainHtml() {
    const rows = filterLogs(st.rows, { team: st.team, name: st.name, q: st.q });
    const sum = summarizeLogs(rows);
    const names = [...new Set(st.rows.filter((r) => !st.team || r.team === st.team).map((r) => r.staff_name))].sort((a, b) => a.localeCompare(b, "ko"));
    return `
      <form class="sa-bar" data-sa-query>
        <input type="date" value="${st.from}" data-sa-from> ~ <input type="date" value="${st.to}" data-sa-to>
        <select data-sa-team><option value="">전체 팀</option>${STAFF_TEAMS.map((t) => `<option value="${t.key}"${st.team === t.key ? " selected" : ""}>${t.label}</option>`).join("")}</select>
        <select data-sa-name><option value="">전체 이름</option>${names.map((n) => `<option${st.name === n ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>
        <input type="search" placeholder="송장 · 코드 · 상품명" value="${esc(st.q)}" data-sa-q>
        <button type="submit"${st.busy ? " disabled" : ""}>조회</button>
        <span class="sa-flex"></span>
        <button type="button" data-sa-change>비밀번호 변경</button>
        <button type="button" data-sa-lockbtn>잠그기</button>
      </form>
      ${st.change ? `<form class="sa-lock sa-change" data-sa-set><input type="password" placeholder="새 비밀번호 (4자 이상)" data-sa-new autocomplete="new-password"><input type="password" placeholder="한 번 더" data-sa-new2 autocomplete="new-password"><button type="submit">변경</button></form>` : ""}
      <h3 class="sa-h">사람별</h3>
      <div class="sa-scroll"><table class="sa-table"><thead><tr><th>날짜</th><th>팀</th><th>이름</th><th>시작</th><th>끝</th><th>작업 시간</th><th>송장</th><th>수량</th><th>상품 종류</th></tr></thead><tbody>
        ${sum.map((s) => `<tr><td>${s.day}</td><td>${teamLabel(s.team)}</td><td><b>${esc(s.name)}</b></td><td>${clock(s.first)}</td><td>${clock(s.last)}</td><td>${minutesText(s.minutes)}</td><td>${s.invoices}</td><td>${s.qty}</td><td>${s.kinds}</td></tr>`).join("") || `<tr><td colspan="9" class="sa-empty">기록 없음</td></tr>`}
      </tbody></table></div>
      <h3 class="sa-h">송장 <small>${rows.length}건</small></h3>
      <div class="sa-scroll sa-detail"><table class="sa-table"><thead><tr><th>날짜</th><th>시각</th><th>팀</th><th>이름</th><th>송장</th><th>상품</th></tr></thead><tbody>
        ${rows.slice(0, 2000).map((r) => `<tr><td>${r.day}</td><td>${clock(r.first_at)}${r.last_at && clock(r.last_at) !== clock(r.first_at) ? `~${clock(r.last_at)}` : ""}</td><td>${teamLabel(r.team)}</td><td>${esc(r.staff_name)}</td><td>${esc(r.invoice_no)}</td><td class="sa-items">${(r.items || []).map((it) => `<div>${esc(it.code)} ${esc(it.name)}${it.option ? ` / ${esc(it.option)}` : ""} <b>×${esc(it.qty)}</b></div>`).join("")}</td></tr>`).join("") || `<tr><td colspan="6" class="sa-empty">기록 없음</td></tr>`}
      </tbody></table></div>`;
  }
  const paint = () => { root.innerHTML = `<div class="sf-msg ${st.tone}">${esc(st.msg)}</div>${st.pw ? mainHtml() : lockHtml()}`; root.querySelector("[data-sa-pw],[data-sa-new]")?.focus(); };

  async function query() {
    st.busy = true; paint();
    try { st.rows = (await rpc("work_admin_logs", { p_pw: st.pw, p_from: st.from, p_to: st.to })) || []; say(""); }
    catch (error) { say(String(error?.message || error), "is-bad"); if (/비밀번호/.test(error?.message || "")) { st.pw = ""; st.rows = []; } }
    st.busy = false; paint();
  }
  root.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.matches("[data-sa-open]")) {
      st.pw = f.querySelector("[data-sa-pw]").value;
      if (!st.pw) return;
      await query();
    } else if (f.matches("[data-sa-set]")) {
      const a = f.querySelector("[data-sa-new]").value, b = f.querySelector("[data-sa-new2]").value;
      if (a.length < 4) { say("4자 이상", "is-bad"); return paint(); }
      if (a !== b) { say("두 번 넣은 비밀번호가 다릅니다", "is-bad"); return paint(); }
      try { await rpc("work_admin_set", { p_old: st.pw, p_new: a }); st.ready = true; st.pw = a; st.change = false; say("저장", "is-ok"); await query(); }
      catch (error) { say(String(error?.message || error), "is-bad"); paint(); }
    } else if (f.matches("[data-sa-query]")) {
      st.from = f.querySelector("[data-sa-from]").value || today;
      st.to = f.querySelector("[data-sa-to]").value || st.from;
      st.q = f.querySelector("[data-sa-q]").value;
      await query();
    }
  });
  root.addEventListener("change", (e) => {
    if (e.target.matches("[data-sa-team]")) { st.team = e.target.value; st.name = ""; paint(); }
    else if (e.target.matches("[data-sa-name]")) { st.name = e.target.value; paint(); }
  });
  root.addEventListener("click", (e) => {
    if (e.target.closest("[data-sa-lockbtn]")) { st.pw = ""; st.rows = []; say(""); paint(); }
    else if (e.target.closest("[data-sa-change]")) { st.change = !st.change; paint(); }
  });
  async function open() {
    if (st.ready === null) {
      try { st.ready = Boolean(await rpc("work_admin_ready")); say(""); }
      catch (error) { say(String(error?.message || error), "is-bad"); }
    }
    paint();
  }
  // 다른 메뉴로 가면 잠금
  function lock() { st.pw = ""; st.rows = []; st.change = false; say(""); }
  return { open, lock };
}
