// 업무 관리 › 👤 사용자 등록 · 🔒 관리자 시작 (2026-12-11) — 메뉴를 처음 누를 때 불러옴 · 관리자는 다른 메뉴로 가면 잠김
let reg = null, admin = null, mod = null;
const load = () => (mod ||= import("./staffAdminPanel.mjs?v=20261211-staff2"));
document.querySelectorAll("[data-work-tab]").forEach((b) => b.addEventListener("click", async () => {
  const key = b.dataset.workTab;
  if (key !== "admin") admin?.lock();
  if (key === "staff" && !reg) { const m = await load(); reg = m.mountStaffRegister({ document, window, root: document.querySelector("[data-staff-root]") }); }
  else if (key === "staff") reg.load();
  if (key === "admin") { const m = await load(); admin ||= m.mountStaffAdmin({ document, window, root: document.querySelector("[data-admin-root]") }); admin.open(); }
}));
