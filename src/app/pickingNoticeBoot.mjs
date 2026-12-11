// 피킹시스템 맨 위 ★ 공지 메모장 붙이기 (2026-11-11)
import { mountNotice } from "./pickingNotice.mjs?v=20261125-roll1";
import { mountTodayOrders } from "./todayOrders.mjs?v=20261211-today1";

const store = (name) => { try { return window[name]; } catch { return null; } };
// 11-25: 다른 화면(업무 관리 달력 옆 공지사항)이 같은 공지를 보고 고칠 수 있게 내놓음
// 12-11 머리: 공지 위에 「오늘 주문 N건 (14K M건)」 — 공지와 같은 폭으로 위아래 (네 화면 공통)
{
  const notice = document.getElementById("pk-notice");
  if (notice && !document.getElementById("pk-today")) {
    const col = document.createElement("div");
    col.className = "pk-headmid";
    notice.parentNode.insertBefore(col, notice);
    const today = document.createElement("div");
    today.id = "pk-today"; today.className = "pk-today"; today.setAttribute("aria-label", "오늘 주문");
    col.append(today, notice);
    mountTodayOrders({ document, window, host: today, storages: [store("localStorage"), store("sessionStorage")].filter(Boolean) });
  }
}
window.SystemV3Notice = mountNotice({ document, window, host: document.getElementById("pk-notice"), storages: [store("localStorage"), store("sessionStorage")].filter(Boolean) });
window.dispatchEvent(new Event("system-v3-notice-ready"));
