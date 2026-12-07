// 12-07 대시보드 「인원 계산」 칸 (사장님 12-07) — 마무리 시각을 넣으면 피킹 인원을 계산 (읽기만)
//  · 기록: workflow_item_events 의 picked (최근 21일)
//  · 검품: 검품 화면 송장 조회 기록(inspection_lookups, 11/18부터) — 같은 컴퓨터에서 다음 송장까지 간격(10분 넘는 공백 뺌) 평균
//    읽기 함수 inspection_scan_times 가 DB 에 있어야 함 (없으면 안내만)
import { dailyWorkStats, historyRate, inspectionAvgSec, inspectionDailyStats, kstClock, kstDayKey, perPersonRate, personHours, requiredPersons, targetMsFromClock } from "../domain/staffPlan.mjs?v=20261207-staff2";

const PREF_KEY = "v3_staff_planner";
const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(PREF_KEY) || "{}") || {}; } catch { return {}; } };
const savePrefs = (p) => { try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch { /* 저장 못 해도 계산은 됨 */ } };
const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const n1 = (v) => (Math.round(v * 10) / 10).toLocaleString("ko-KR");

export function mountStaffPlanner({ db, host, getCounts }) {
  if (!host || host.querySelector("[data-staff-planner]")) return;
  const prefs = { target: "12:00", persons: 2, inspectTarget: "15:00", ...loadPrefs() };
  const card = document.createElement("div");
  card.className = "dashboard-card staff-planner";
  card.dataset.staffPlanner = "1";
  card.innerHTML = `
    <h3>인원 계산 <small>마무리 시각에 맞는 피킹 · 검품 인원 (대략)</small></h3>
    <div class="sp-inputs">
      <label>피킹 마무리 <input type="time" data-sp-target value="${esc(prefs.target)}"></label>
      <label title="오늘·지난 날 피킹을 몇 명이 했다고 볼지 (대략)">피킹 인원(평소) <input type="number" min="1" max="20" data-sp-persons value="${esc(prefs.persons)}"> 명</label>
      <label>검품 마무리 <input type="time" data-sp-inspect-target value="${esc(prefs.inspectTarget)}"></label>
      <button class="btn primary" type="button" data-sp-run>계산</button>
    </div>
    <div class="sp-result" data-sp-result>[계산]을 누르면 오늘 남은 송장과 최근 피킹 기록으로 계산합니다.</div>`;
  host.prepend(card);
  const $ = (s) => card.querySelector(s);
  $("[data-sp-run]").addEventListener("click", () => run().catch((e) => { $("[data-sp-result]").textContent = `계산하지 못했습니다: ${e.message}`; }));

  async function fetchPicked(sinceIso) {
    let out = [];
    for (let from = 0; from < 60000; from += 1000) {
      const { data, error } = await db.from("workflow_item_events")
        .select("event_at,order_group_no,payload")
        .eq("event_type", "picked").gte("event_at", sinceIso)
        .order("event_at", { ascending: true }).range(from, from + 999);
      if (error) throw error;
      out = out.concat(data || []);
      if (!data || data.length < 1000) break;
    }
    return out;
  }

  async function run() {
    const target = $("[data-sp-target]").value || "12:00";
    const persons = Math.max(1, Number($("[data-sp-persons]").value) || 2);
    const inspectTarget = $("[data-sp-inspect-target]").value || "15:00";
    savePrefs({ target, persons, inspectTarget });
    const out = $("[data-sp-result]");
    out.textContent = "피킹 기록 불러오는 중…";
    const now = Date.now();
    const rows = await fetchPicked(new Date(now - 21 * 86400000).toISOString());
    const stats = dailyWorkStats(rows);
    const todayKey = kstDayKey(now);
    const today = stats.find((s) => s.day === todayKey);
    const past = stats.filter((s) => s.day !== todayKey);
    const hist = historyRate(past, persons);
    const counts = getCounts?.() || {};
    const total = Number(counts.total) || 0;
    const left = Number.isFinite(counts.pickLeft) ? counts.pickLeft : Math.max(0, total - (today?.invoices || 0));

    // 오늘 속도: 오늘 송장 20건 · 15분 이상이면 오늘 기록, 아니면 지난 날 평균
    let rate = hist.rate;
    let rateNote = `최근 ${hist.days}일 평균`;
    if (today && today.invoices >= 20 && today.activeMin >= 15) {
      const ph = personHours(today, persons);
      rate = perPersonRate(today, persons);
      rateNote = `오늘 ${kstClock(today.first)}~${kstClock(today.last)} ${today.invoices}건 · ${ph.byDevice ? `태블릿 ${ph.persons}대` : `${ph.persons}명으로 봄`}`;
    }
    const targetMs = targetMsFromClock(target, now);
    const need = requiredPersons({ remaining: left, rate, nowMs: now, targetMs });
    const needText = need.persons === 0 ? "남은 송장이 없습니다"
      : need.persons == null ? (need.hours <= 0 ? "마무리 시각이 이미 지났습니다" : "속도 기록이 없어 계산할 수 없습니다")
      : `<b>${need.persons}명</b> 필요 (시간당 ${n1(need.needPerHour)}건 · ${Math.round(need.hours * 60)}분 남음)`;

    const dayRows = past.slice(-10).reverse().map((s) => {
      const ph = personHours(s, persons);
      return `<tr><td>${esc(s.day.slice(5))}</td><td>${s.invoices}</td><td>${kstClock(s.first)}~${kstClock(s.last)}</td><td>${s.activeMin}분</td><td>${ph.byDevice ? `${ph.persons}대` : `(${ph.persons}명)`}</td><td>${n1(perPersonRate(s, persons))}</td></tr>`;
    }).join("");
    out.innerHTML = `
      <div class="sp-big">피킹: 남은 송장 <b>${left.toLocaleString("ko-KR")}</b>건 / 오늘 ${total.toLocaleString("ko-KR")}건 → ${target} 마무리에 ${needText}</div>
      <div class="sp-sub">1인 시간당 ${n1(rate)}건 (${esc(rateNote)})</div>
      <details class="sp-days"><summary>최근 피킹 기록</summary>
        <table><thead><tr><th>날짜</th><th>송장</th><th>시작~끝</th><th>작업</th><th>인원</th><th>1인 시간당</th></tr></thead><tbody>${dayRows || '<tr><td colspan="6">기록 없음</td></tr>'}</tbody></table>
        <p class="muted">작업 = 기록 사이 20분 넘는 쉬는 시간은 뺀 시간 · 인원 (괄호) = 위에 넣은 「피킹 인원(평소)」으로 본 날 (대략)</p>
      </details>
      ${await inspectionHtml({ now, total, inspectTarget })}`;
  }

  async function inspectionHtml({ now, total, inspectTarget }) {
    const { data, error } = await db.rpc("inspection_scan_times", { p_days: 21 });
    if (error) return `<div class="sp-sub muted">검품: 검품 조회 기록을 읽는 DB 함수(inspection_scan_times)가 아직 없어 계산하지 못했습니다.</div>`;
    const stats = inspectionDailyStats(data || []);
    const todayKey = kstDayKey(now);
    const today = stats.find((s) => s.day === todayKey);
    const recent = stats.filter((s) => s.day >= kstDayKey(now - 7 * 86400000));
    const { avgSec, days } = inspectionAvgSec(recent);
    const left = Math.max(0, total - (today?.invoices || 0));
    const rate = avgSec > 0 ? 3600 / avgSec : 0;
    const need = requiredPersons({ remaining: left, rate, nowMs: now, targetMs: targetMsFromClock(inspectTarget, now) });
    const needText = need.persons === 0 ? "남은 송장이 없습니다"
      : need.persons == null ? (need.hours <= 0 ? "마무리 시각이 이미 지났습니다" : "속도 기록이 없어 계산할 수 없습니다")
      : `<b>${need.persons}명</b> 필요 (${Math.round(need.hours * 60)}분 남음)`;
    const rows = stats.slice(-10).reverse().map((s) => `<tr><td>${esc(s.day.slice(5))}</td><td>${s.invoices}</td><td>${kstClock(s.first)}~${kstClock(s.last)}</td><td>${s.pcs}대</td><td>${s.avgSec ? `${Math.round(s.avgSec)}초` : "-"}</td></tr>`).join("");
    return `
      <div class="sp-big">검품: 남은 송장 <b>${left.toLocaleString("ko-KR")}</b>건 (오늘 조회 ${today?.invoices || 0}건) → ${esc(inspectTarget)} 마무리에 ${needText}</div>
      <div class="sp-sub">송장 1건 평균 ${avgSec ? `${Math.round(avgSec)}초` : "-"} = 1인 시간당 ${n1(rate)}건 (최근 ${days}일, 같은 컴퓨터에서 다음 송장까지 · 10분 넘는 공백 뺌)</div>
      <details class="sp-days"><summary>최근 검품 기록</summary>
        <table><thead><tr><th>날짜</th><th>송장</th><th>처음~끝</th><th>컴퓨터</th><th>1건 평균</th></tr></thead><tbody>${rows || '<tr><td colspan="5">기록 없음</td></tr>'}</tbody></table>
      </details>`;
  }
}

// 12-07 태블릿(브라우저)마다 한 번 만든 번호 — 피킹·검품 기록 payload.device 에 남겨 인원 수를 셈
export function v3DeviceId() {
  try {
    let id = localStorage.getItem("v3_device_id");
    if (!id) {
      id = `D${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
      localStorage.setItem("v3_device_id", id);
    }
    return id;
  } catch {
    return "";
  }
}
