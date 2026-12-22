// 🧠 CS 관리 › ⚙ 설정 › 말투 학습 (2026-12-22 사장님) — 시트 v49
//  · 'CS대화DB' 탭에 실제 보낸 답·상담톡 대화를 지우지 않고 쌓음 → 매일 21시 이후 하루 한 번 '말투학습' 탭 규칙 갱신
//  · 이 칸: DB 줄 수 · 최근 학습(날짜 · 바뀐 점 · AI 채택 통계) · 지금 규칙 · [지금 학습]
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function learnSummary(st = {}) {
  const h = Array.isArray(st.history) ? st.history : [];
  return { db: Number(st.dbRows) || 0, last: h[0] || null, days: h.map((x) => x.day).filter(Boolean) };
}

export function mountCsLearn({ root, post, isLive = () => true } = {}) {
  if (!root) return null;
  let busy = false, st = null, open = false;
  function render(msg = "") {
    const s = learnSummary(st || {});
    const last = s.last;
    root.innerHTML = `<fieldset class="cs-box">
      <legend>🧠 말투 학습 (CS 대화 DB)</legend>
      <p class="cs-note">게시판·리뷰에 <b>실제로 보낸 답</b>과 상담톡 대화를 <b>지우지 않고</b> 쌓고, 매일 <b>21시 이후 한 번</b> 우리 말투·대응 방식을 학습해 답변 제안(게시판 · 상담톡 · 메신저)에 반영합니다. 가게 규칙이 우선입니다.</p>
      <div class="cs-row"><b>DB ${s.db.toLocaleString()}건</b><span class="cs-flex"></span>
        <button type="button" class="cs-btn cs-btn-mini" data-learn-reload ${busy ? "disabled" : ""}>⟳</button>
        <button type="button" class="cs-btn cs-btn-mini" data-learn-now ${busy ? "disabled" : ""}>지금 학습</button></div>
      ${last ? `<p class="cs-note">최근 학습 <b>${esc(last.day)}</b> · 새 대화 ${esc(last.fresh)}건 · ${esc(last.stat)}</p>
        ${last.changes ? `<div class="cs-note" style="white-space:pre-line">바뀐 점:\n${esc(last.changes)}</div>` : ""}
        <button type="button" class="cs-btn cs-btn-mini" data-learn-rules>${open ? "규칙 닫기" : "지금 규칙 보기"}</button>
        ${open ? `<pre class="cs-note" style="white-space:pre-wrap;max-height:320px;overflow:auto">${esc(last.rules)}</pre>` : ""}
        ${s.days.length > 1 ? `<p class="cs-note">학습 기록: ${s.days.map(esc).join(" · ")}</p>` : ""}`
        : `<p class="cs-note">아직 학습 전입니다${st ? "" : " (불러오는 중)"}.</p>`}
      ${st?.learnErr ? `<p class="cs-note">마지막 오류: ${esc(st.learnErr)}</p>` : ""}
      ${msg ? `<p class="cs-note"><b>${esc(msg)}</b></p>` : ""}
    </fieldset>`;
  }
  async function load(msg = "") {
    if (!isLive()) { render("시트 연결 뒤에 보입니다"); return; }
    try { st = await post({ action: "learnStatus" }); render(msg); } catch (e) { render(`불러오기 실패: ${e?.message || e}`); }
  }
  async function learnNow() {
    if (busy) return;
    busy = true; render("학습 중… (30초~1분)");
    try {
      const r = await post({ action: "learnNow" });
      busy = false;
      await load(r.skipped ? r.skipped : `학습 완료 — 새로 쌓인 대화 ${r.added ?? 0}건 · 학습에 쓴 대화 ${r.used ?? 0}건`);
    } catch (e) { busy = false; await load(`학습 실패: ${e?.message || e}`); }
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest?.("button"); if (!b) return;
    if (b.matches("[data-learn-reload]")) load();
    else if (b.matches("[data-learn-now]")) learnNow();
    else if (b.matches("[data-learn-rules]")) { open = !open; render(); }
  });
  render(); load();
  return { load, learnNow };
}
