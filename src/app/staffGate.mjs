// 👤 피킹·검품 작업자 선택 · 작업 기록 (2026-12-11 사장님 요청)
//  · 피킹(미송피킹 포함): 주문서·상품을 처음 고르면 이름 팝업 (이 기기 · 오늘만 기억)
//  · 검품(12-16): 검품 메뉴를 고르면 바로 팝업, 이 기기에 계속 기억 — 이미 정해져 있으면 넘어감 · 검품창 검색칸 옆에 이름
//  · 탭 줄에 「👤 이름」 — 누르면 다시 고름
//  · 처리한 송장마다 피킹 DB work_staff_log 에 기록 (이름 · 시각 · 송장 · 상품 목록은 DB 가 주문에서 읽음)
import { pickedName, seoulDay, staffOfTeam, teamLabel, teamOfTab } from "../domain/staffWork.mjs?v=20261216-insp1";

const KEY = "system_v3_staff_pick";
const STYLE = `
.sg-chip{margin-left:8px;padding:4px 12px;border:1px solid #cbd5e1;border-radius:999px;background:#fff;font:inherit;font-size:13px;font-weight:800;color:#0f172a;cursor:pointer;white-space:nowrap;align-self:center}
.sg-chip.is-empty{background:#fef3c7;border-color:#f59e0b;color:#92400e}
.sg-back{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:rgba(15,23,42,.45)}
.sg-card{width:min(720px,92vw);max-height:84vh;overflow:auto;padding:18px 20px;border-radius:14px;background:#fff;box-shadow:0 20px 50px rgba(15,23,42,.35)}
.sg-head{display:flex;align-items:center;gap:8px;margin-bottom:14px}.sg-head h3{margin:0;font-size:20px}.sg-head .sg-x{margin-left:auto;border:0;background:#f1f5f9;border-radius:8px;padding:6px 12px;font:inherit;cursor:pointer}
.sg-names{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.sg-name{padding:18px 10px;border:2px solid #cbd5e1;border-radius:12px;background:#f8fafc;font:inherit;font-size:20px;font-weight:800;cursor:pointer}
.sg-name:hover,.sg-name.is-on{border-color:#2563eb;background:#eff6ff;color:#1d4ed8}
.sg-none{margin:6px 0;color:#64748b;font-weight:700}
.sg-insp{margin-left:6px;padding:2px 10px;border:1px solid #86efac;border-radius:999px;background:#f0fdf4;color:#166534;font:inherit;font-size:12px;font-weight:800;white-space:nowrap;align-self:center;cursor:pointer}
.sg-insp.is-empty{border-color:#f59e0b;background:#fef3c7;color:#92400e}`;

export function createStaffGate({ document, window, db, storage = window.localStorage, device = () => "", onLogged = () => {}, anchor = () => document.querySelector("[data-app-tab]")?.parentElement } = {}) {
  let list = null, loading = null, team = "", modal = null;
  const sent = new Map();
  const read = () => { try { return JSON.parse(storage.getItem(KEY) || "{}") || {}; } catch { return {}; } };
  const write = (v) => { try { storage.setItem(KEY, JSON.stringify(v)); } catch { /* 저장소 없음 */ } };
  if (!document.getElementById("sg-style")) { const s = document.createElement("style"); s.id = "sg-style"; s.textContent = STYLE; document.head.appendChild(s); }
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function load(force = false) {
    if (list && !force) return Promise.resolve(list);
    if (!loading) {
      loading = db.rpc("work_staff_list").then(({ data, error }) => { if (error) throw error; list = data || []; return list; })
        .finally(() => { loading = null; });
    }
    return loading;
  }
  const current = (t) => pickedName(read(), t);
  function choose(t, name) {
    const v = read(); v[t] = { day: seoulDay(), name }; write(v);
    paintChip();
  }

  // 12-16 검품창 검색칸 옆 「👤 검품자: 성수님」 (누르면 다시 고름)
  function paintInspector() {
    const pcBadge = document.getElementById("inspection-pc-badge");
    if (!pcBadge) return;
    let b = document.getElementById("inspection-staff-badge");
    if (!b) {
      b = document.createElement("button");
      b.type = "button"; b.id = "inspection-staff-badge"; b.className = "sg-insp";
      b.title = "이 컴퓨터의 검품자 — 누르면 바꿈";
      b.addEventListener("click", () => popup("inspection"));
      pcBadge.insertAdjacentElement("afterend", b);
    }
    const name = current("inspection");
    b.classList.toggle("is-empty", !name);
    b.textContent = name ? `👤 검품자: ${name}` : "👤 검품자 선택";
  }

  let chip = null;
  function paintChip() {
    if (!chip) {
      const host = anchor();
      if (!host) return;
      chip = document.createElement("button");
      chip.type = "button"; chip.className = "sg-chip"; chip.dataset.staffChip = "";
      chip.addEventListener("click", () => { if (team) popup(team); });
      host.appendChild(chip);
    }
    chip.hidden = !team;
    const name = team ? current(team) : "";
    chip.classList.toggle("is-empty", !name);
    chip.textContent = name ? `👤 ${name}` : `👤 ${teamLabel(team)} 작업자`;
    paintInspector();
  }

  async function popup(t) {
    if (modal) modal.remove();
    modal = document.createElement("div");
    modal.className = "sg-back";
    modal.innerHTML = `<div class="sg-card" role="dialog" aria-modal="true"><div class="sg-head"><h3>${esc(teamLabel(t))} 작업자</h3><button type="button" class="sg-x" data-sg-x>닫기</button></div><div class="sg-names" data-sg-names><p class="sg-none">불러오는 중…</p></div></div>`;
    document.body.appendChild(modal);
    const close = () => { modal?.remove(); modal = null; };
    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.closest("[data-sg-x]")) return close();
      const b = e.target.closest("[data-sg-name]");
      if (b) { choose(t, b.dataset.sgName); close(); }
    });
    const box = modal.querySelector("[data-sg-names]");
    try {
      const names = staffOfTeam(await load(true), t);
      const now = current(t);
      box.innerHTML = names.length
        ? names.map((s) => `<button type="button" class="sg-name${s.name === now ? " is-on" : ""}" data-sg-name="${esc(s.name)}">${esc(s.name)}</button>`).join("")
        : `<p class="sg-none">등록된 이름 없음 — 업무 관리 › 사용자 등록</p>`;
    } catch (error) {
      box.innerHTML = `<p class="sg-none">이름을 못 불러옴: ${esc(error?.message || error)}</p>`;
    }
  }

  // 12-14: 탭을 열 때가 아니라 주문서·상품을 처음 고를 때 이름 팝업 (프로그램이 피킹 탭으로 시작하므로)
  function need() {
    if (team && !current(team) && !modal && !window.navigator?.webdriver) popup(team);   // 자동 시험 브라우저에서는 띄우지 않음 (칩은 보임)
  }
  document.addEventListener("pointerdown", (e) => {
    if (!team || current(team) || modal) return;
    if (e.target?.closest?.("[data-slot-key],[data-tray-key],[data-order-group],[data-inspection-group]")) need();
  }, true);

  // 12-16: 검품 메뉴를 고르면 바로 검품자 선택 (이미 정해져 있으면 넘어감 · 기억이 풀렸으면 다시)
  function onTab(tab) {
    const t = teamOfTab(tab);
    const changed = t !== team;
    team = t;
    paintChip();
    if (t === "inspection" && changed) need();
  }

  // 처리한 송장 기록 — 같은 송장은 30초에 한 번만 보냄 (DB 가 같은 날 같은 송장을 1줄로 합침)
  // 12-16: 이름을 안 골랐으면 이 기기 PC 번호(「컴퓨터3」)로 기록 · 기록이 끝나면 onLogged(송장) 알림
  function log(t, invoice) {
    const inv = String(invoice?.invoiceNo || "").replace(/\D/g, "");
    if (!t || inv.length < 8) return;
    const picked = current(t);
    const k = `${t}|${inv}|${picked}`;
    if (Date.now() - (sent.get(k) || 0) < 30000) return;
    sent.set(k, Date.now());
    Promise.resolve(device())
      .catch(() => "")
      .then((dev) => {
        const d = String(dev || "");
        return Promise.resolve(db.rpc("work_staff_log", { p_team: t, p_staff: picked || d, p_invoice: inv, p_order_group: invoice.orderGroupNo || "", p_device: d }));
      })
      .then((res) => { if (res?.error) throw res.error; onLogged(inv); })
      .catch((error) => { sent.delete(k); console.warn("작업 기록 실패", error); });
  }

  // 12-16: 송장 하나의 오늘 피킹·검품 기록 (처음 한 순서대로)
  function trail(invoiceNo, orderGroupNo = "") {
    const inv = String(invoiceNo || "").replace(/\D/g, "");
    const og = String(orderGroupNo || "").trim();
    if (inv.length < 8 && !og) return Promise.resolve([]);
    return Promise.resolve(db.rpc("work_invoice_trail", { p_invoice: inv, p_order_group: og })).then((res) => {
      if (res?.error) throw res.error;
      return Array.isArray(res?.data) ? res.data : [];
    });
  }

  return { onTab, log, current, popup, load, need, trail, paintInspector };
}
