// 12-18 배송시스템 › 대시보드 「사은품 셋팅」 (사장님 엑셀 모양 그대로)
//  · 세트마다 [적용] · 이름 · 기간 · 금액 구간 5칸(마우스: − / + · 휠) · 판매처 6줄 칸(사은품 이름 메모) · 표시 단계(피킹 · 검품)
//  · 저장 = 피킹 DB gift_settings (모든 PC 같은 값). 저장하면 검품·피킹 화면에 바로 반영
import { GIFT_CHANNELS, GIFT_TIER_COUNT, defaultGiftSets, emptyGiftSet, normalizeGiftSets } from "../domain/giftRules.mjs?v=20261218-gift8";

const STEP = 5000;   // 12-18 사장님: 5천원 단위
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const won = (n) => (n % 10000 === 0 ? `${n / 10000}만원` : n < 10000 ? `${(n / 1000).toLocaleString("ko-KR")}천원` : `${Math.floor(n / 10000)}만${(n % 10000) / 1000}천원`);

const CSS = `
.gift-settings{grid-column:1/-1}
.gs-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.gs-top .gs-status{font-size:12px;color:#475569}
.gs-top .gs-status.is-bad{color:#dc2626}.gs-top .gs-status.is-dirty{color:#b45309;font-weight:700}
.gs-set{border:1px solid #cbd5e1;border-radius:8px;margin:0 0 10px;overflow-x:auto;background:#fff}
.gs-set.is-off{opacity:.55}
.gs-tbl{border-collapse:collapse;width:100%;min-width:860px;font-size:13px}
.gs-tbl th,.gs-tbl td{border:1px solid #e2e8f0;padding:3px 5px;text-align:center;vertical-align:middle}
.gs-tbl thead th{background:#f1f5f9;font-weight:700;padding:2px 4px}
.gs-onc{width:42px;font-size:12px;line-height:1.1}
.gs-nmc{width:296px}
.gs-period{display:flex;align-items:center;gap:2px;margin-top:2px;font-size:11px;font-weight:400}
.gs-period input[type=date]{font-size:11px;padding:0 1px;height:20px;width:108px}
.gs-period input[type=date]:disabled{opacity:.35}
.gs-unl{display:inline-flex;align-items:center;gap:2px;margin-left:4px;white-space:nowrap;font-weight:700;cursor:pointer}
.gs-stc{width:84px;font-size:12px;text-align:center}
td.gs-stc label{display:flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;font-size:14px;font-weight:700;cursor:pointer;margin:6px 0}
td.gs-merge{background:#fff;vertical-align:middle}
td.gs-onc input[type=checkbox]{width:26px;height:26px;cursor:pointer}
td.gs-stc input[type=checkbox]{width:22px;height:22px;cursor:pointer}
.gs-tbl td.ch{background:#f8fafc;font-weight:600;width:96px;white-space:nowrap}
.gs-nmrow{display:flex;gap:4px;align-items:center}
.gs-del{width:22px;height:22px;border:1px solid #fca5a5;border-radius:4px;background:#fff;color:#dc2626;cursor:pointer;padding:0;line-height:1;font-weight:800}
.gs-name{width:260px;font-weight:700;text-align:center;border:1px solid #cbd5e1;border-radius:4px;padding:1px 3px;height:22px;box-sizing:border-box}
.gs-tier{display:inline-flex;align-items:center;gap:2px;user-select:none;cursor:ns-resize}
.gs-tier button{width:18px;height:18px;border:1px solid #cbd5e1;border-radius:4px;background:#fff;cursor:pointer;line-height:1;padding:0}
.gs-tier b{min-width:62px;display:inline-block}
.gs-cell{width:100%;min-width:96px;min-height:24px;border:1px solid transparent;border-radius:4px;resize:vertical;font:inherit;text-align:center;padding:2px;background:transparent}
.gs-cell:hover{border-color:#cbd5e1}.gs-cell:focus{border-color:#60a5fa;outline:none;background:#fff}
.gs-cell.has{background:#fef3c7;font-weight:700;color:#92400e}
.gs-set:not(.is-first) .gs-cell.has{background:#fee2e2;color:#b91c1c}
`;

export function mountGiftSettings({ document, host, db, by = () => "", onSaved = () => {} }) {
  if (!host || host.querySelector("[data-gift-settings]")) return null;
  if (!document.getElementById("gift-settings-css")) {
    const st = document.createElement("style"); st.id = "gift-settings-css"; st.textContent = CSS; document.head.appendChild(st);
  }
  const card = document.createElement("div");
  card.className = "dashboard-card gift-settings";
  card.dataset.giftSettings = "1";
  host.appendChild(card);
  const S = { sets: defaultGiftSets(), dirty: false, msg: "불러오는 중…", bad: false };

  const tierHtml = (si, k, t) => `<span class="gs-tier" data-gs-tier="${si}:${k}" title="− / + 또는 마우스 휠로 5천원씩">
      <button type="button" data-gs-step="${si}:${k}:-1">−</button><b>${esc(won(t))}이상</b><button type="button" data-gs-step="${si}:${k}:1">+</button></span>`;
  // 12-18 머리줄(사장님): 적용 체크 오른쪽 칸 = 사은품 세트 이름 메모 + 그 아래 기간(주문 시점 기준) · 높이는 처음의 절반쯤
  const setHtml = (s, si) => `<div class="gs-set ${s.on ? "" : "is-off"} ${si === 0 ? "is-first" : ""}">
    <table class="gs-tbl"><thead><tr>
      <th class="gs-onc">적용</th>
      <th class="gs-nmc">
        <div class="gs-nmrow"><input class="gs-name" data-gs-name="${si}" value="${esc(s.name)}" placeholder="${si + 1}번 이름"><button type="button" class="gs-del" data-gs-del="${si}" title="이 세트 지우기 ([저장]을 눌러야 반영)">✕</button></div>
        <div class="gs-period" title="주문 시점 기준 — 이 기간에 주문한 건만"><input type="date" data-gs-from="${si}" value="${esc(s.from)}" ${s.unlimited ? "disabled" : ""}>~<input type="date" data-gs-to="${si}" value="${esc(s.to)}" ${s.unlimited ? "disabled" : ""}><label class="gs-unl"><input type="checkbox" data-gs-unl="${si}" ${s.unlimited ? "checked" : ""}>무제한</label></div>
      </th>
      ${s.tiers.map((t, k) => `<th>${tierHtml(si, k, t)}</th>`).join("")}
      <th class="gs-stc">표시 단계</th>
    </tr></thead>
    <tbody>${GIFT_CHANNELS.map((c, ci) => `<tr>${ci === 0 ? `<td class="gs-onc gs-merge" rowspan="${GIFT_CHANNELS.length}"><input type="checkbox" data-gs-on="${si}" ${s.on ? "checked" : ""} title="적용"></td>` : ""}<td class="ch">${esc(c)}</td>${Array.from({ length: GIFT_TIER_COUNT }, (_, k) => {
      const v = s.cells[c][k] || "";
      return `<td><textarea class="gs-cell ${v.trim() ? "has" : ""}" rows="1" data-gs-cell="${si}:${esc(c)}:${k}">${esc(v)}</textarea></td>`;
    }).join("")}${ci === 0 ? `<td class="gs-stc gs-merge" rowspan="${GIFT_CHANNELS.length}"><label><input type="checkbox" data-gs-stage="${si}:picking" ${s.picking ? "checked" : ""}> 피킹</label><label><input type="checkbox" data-gs-stage="${si}:inspection" ${s.inspection ? "checked" : ""}> 검품</label></td>` : ""}</tr>`).join("")}</tbody></table></div>`;

  function render() {
    card.innerHTML = `<h3>사은품 셋팅 <small>세트 여러 개 함께 적용 · 칸에 사은품 이름(여러 개는 줄바꿈·쉼표) · 한 세트에서는 넘은 가장 높은 구간 하나 · 기간은 주문 시점 기준</small></h3>
      <div class="gs-top">
        <button class="btn" type="button" data-gs-save title="바꾸면 1.5초 뒤 저절로 저장됩니다 — 바로 저장하려면 누르기">지금 저장</button>
        <button class="btn" type="button" data-gs-add>+ 세트 추가</button>
        <button class="btn" type="button" data-gs-reload>다시 불러오기</button>
        <span class="gs-status ${S.bad ? "is-bad" : S.dirty ? "is-dirty" : ""}" data-gs-status>${esc(S.dirty ? "바뀐 내용 저장 대기…" : S.msg)}</span>
      </div>
      ${S.sets.map(setHtml).join("")}`;
  }
  const status = (msg, bad = false) => { S.msg = msg; S.bad = bad; const el = card.querySelector("[data-gs-status]"); if (el) { el.textContent = msg; el.className = `gs-status ${bad ? "is-bad" : ""}`; } };
  // 12-18 사장님: [저장]을 안 눌러도 마지막 셋팅이 적용 — 바꾸고 1.5초 지나면 저절로 저장
  let autoTimer = 0;
  const dirty = () => {
    S.dirty = true;
    const el = card.querySelector("[data-gs-status]");
    if (el) { el.textContent = "바뀐 내용 저장 대기…"; el.className = "gs-status is-dirty"; }
    globalThis.clearTimeout(autoTimer);
    autoTimer = globalThis.setTimeout(() => { save(); }, 1500);
  };
  const stepTier = (si, k, dir) => {
    const t = S.sets[si].tiers;
    t[k] = Math.max(STEP, Math.min(990000, Math.round((t[k] + dir * STEP) / STEP) * STEP));
    const span = card.querySelector(`[data-gs-tier="${si}:${k}"] b`);
    if (span) span.textContent = `${won(t[k])}이상`;
    dirty();
  };

  async function load() {
    try {
      const { data, error } = await db.rpc("gift_settings_get");
      if (error) throw error;
      const saved = Array.isArray(data?.sets) && data.sets.length;
      S.sets = normalizeGiftSets(saved ? data.sets : defaultGiftSets());
      S.dirty = false;
      const kst = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : new Date(d.getTime() + 9 * 3600000).toISOString().slice(5, 16).replace("T", " "); };
      S.msg = saved ? `지금 적용 중인 셋팅 (${kst(data.updated_at)}${data.updated_by ? ` · ${data.updated_by}` : ""})` : "처음 값입니다 (1번 기존 셋팅 · 2번 크리스마스) — 지금 이대로 적용 중";
      S.bad = false;
      onSaved(S.sets, { saved: !!saved });
    } catch (e) {
      S.msg = `불러오지 못했습니다: ${e.message || e} (피킹 로그인 확인)`; S.bad = true;
    }
    render();
  }
  async function save() {
    globalThis.clearTimeout(autoTimer);
    const sets = normalizeGiftSets(S.sets);
    status("저장 중…");
    try {
      const { data, error } = await db.rpc("gift_settings_save", { p_sets: sets, p_by: String(by() || "") });
      if (error) throw error;
      S.dirty = false;                     // 화면은 다시 그리지 않음 (입력 중 커서 유지)
      S.msg = `✓ 자동 저장 (${new Date(Date.now() + 9 * 3600000).toISOString().slice(11, 19)}) — 검품·피킹에 반영`; S.bad = false;
      status(S.msg);
      onSaved(normalizeGiftSets(sets), { saved: true });
    } catch (e) { status(`저장하지 못했습니다: ${e.message || e}`, true); }
  }

  card.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.matches("[data-gs-save]")) return void save();
    if (b.matches("[data-gs-reload]")) return void load();
    if (b.dataset.gsDel !== undefined) {
      const si = +b.dataset.gsDel;
      const nm = S.sets[si]?.name || `${si + 1}번`;
      b.textContent = "?"; if (!b.dataset.sure) { b.dataset.sure = "1"; b.title = `한 번 더 누르면 「${nm}」 세트를 지웁니다`; globalThis.setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = "✕"; } }, 3000); return; }
      S.sets.splice(si, 1); S.sets = normalizeGiftSets(S.sets.length ? S.sets : [emptyGiftSet(1)]); render(); dirty(); return;
    }
    if (b.matches("[data-gs-add]")) { S.sets.push(emptyGiftSet(S.sets.length + 1)); S.sets = normalizeGiftSets(S.sets); render(); dirty(); return; }
    if (b.dataset.gsStep) { const [si, k, d] = b.dataset.gsStep.split(":").map(Number); stepTier(si, k, d); }
  });
  card.addEventListener("wheel", (e) => {
    const t = e.target.closest("[data-gs-tier]");
    if (!t) return;
    e.preventDefault();
    const [si, k] = t.dataset.gsTier.split(":").map(Number);
    stepTier(si, k, e.deltaY < 0 ? 1 : -1);
  }, { passive: false });
  card.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.gsCell) {
      const [si, ch, k] = t.dataset.gsCell.split(":");
      S.sets[+si].cells[ch][+k] = t.value;
      t.classList.toggle("has", !!t.value.trim());
    } else if (t.dataset.gsName !== undefined) S.sets[+t.dataset.gsName].name = t.value;
    else if (t.dataset.gsFrom !== undefined) S.sets[+t.dataset.gsFrom].from = t.value;
    else if (t.dataset.gsTo !== undefined) S.sets[+t.dataset.gsTo].to = t.value;
    else return;
    dirty();
  });
  card.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.gsOn !== undefined) { S.sets[+t.dataset.gsOn].on = t.checked; t.closest(".gs-set")?.classList.toggle("is-off", !t.checked); }
    else if (t.dataset.gsStage) { const [si, stage] = t.dataset.gsStage.split(":"); S.sets[+si][stage] = t.checked; }
    else if (t.dataset.gsUnl !== undefined) {
      S.sets[+t.dataset.gsUnl].unlimited = t.checked;
      t.closest(".gs-period")?.querySelectorAll("input[type=date]").forEach((d) => { d.disabled = t.checked; });
    }
    else return;
    dirty();
  });

  render();
  load();
  return { load, refresh: () => (S.dirty ? null : load()), sets: () => S.sets };
}
