// 📦 머리 「오늘 주문 N건 (14K M건)」 (2026-12-11 사장님 요청) — 공지 메모 위 같은 폭
//  · 피킹 DB today_order_summary() — 오늘 처음 주문 목록에 송장번호가 생긴 송장 수 · 그중 14K 상품이 있는 송장 수
//  · 피킹시스템 로그인(이 크롬)이 있어야 읽음 · 5분마다 + 화면으로 돌아올 때 · 누르면 바로 다시
const PICK_URL = "https://vgxocngpykhlkosiaeew.supabase.co";
const PICK_KEY = "sb_publishable_XVnKGJo66GZiYTq5Ivu8dA_SjBVvX0g";
const PICK_SESSION_KEY = "system-v3-picking-session-v1";
const EVERY_MS = 5 * 60 * 1000;

export function todayOrdersText(js) {
  if (!js || typeof js !== "object") return "";
  const total = Math.max(0, Number(js.total) || 0), k14 = Math.max(0, Number(js.k14) || 0);
  return `오늘 주문 ${total.toLocaleString("ko-KR")}건 (14K ${k14.toLocaleString("ko-KR")}건)`;
}

export function mountTodayOrders({ document, window, host, storages = [], fetchImpl = (...a) => window.fetch(...a) } = {}) {
  if (!host) return null;
  const session = () => {
    for (const s of storages) {
      try { const v = JSON.parse(s?.getItem(PICK_SESSION_KEY) || "null"); if (v?.token && !(Date.parse(v.expiresAt) <= Date.now())) return v; } catch { /* 다음 */ }
    }
    return null;
  };
  host.innerHTML = `<button type="button" class="pk-today-box" title="누르면 다시 읽기"><b data-today-text>오늘 주문 …</b><small data-today-at></small></button>`;
  const text = host.querySelector("[data-today-text]"), at = host.querySelector("[data-today-at]");
  let busy = false, last = 0;
  async function load() {
    if (busy) return;
    const ses = session();
    if (!ses) { text.textContent = "오늘 주문 — 배송시스템 로그인 필요"; at.textContent = ""; return; }
    busy = true;
    try {
      const res = await fetchImpl(`${PICK_URL}/rest/v1/rpc/today_order_summary`, {
        method: "POST", cache: "no-store",
        headers: { apikey: PICK_KEY, Authorization: `Bearer ${PICK_KEY}`, "x-picking-session": ses.token, "Content-Type": "application/json" },
        body: "{}",
      });
      if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? "로그인 만료" : res.status === 404 ? "DB 준비 전" : `(${res.status})`);
      const js = await res.json();
      text.textContent = todayOrdersText(js);
      const d = new Date(js.at || Date.now());
      at.textContent = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      last = Date.now();
    } catch (error) {
      text.textContent = `오늘 주문 — ${error?.message || error}`;
    } finally { busy = false; }
  }
  host.addEventListener("click", () => load());
  window.setInterval(() => { if (document.visibilityState !== "hidden") load(); }, EVERY_MS);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - last > 60000) load(); });
  load();
  return { load };
}
