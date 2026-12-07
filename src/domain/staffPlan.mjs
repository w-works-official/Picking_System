// 12-07 인원 계산 (사장님 12-07): 피킹 기록 → 하루 송장 수 · 작업 시간 · 태블릿 수 → 1인 시간당 송장 → 마무리 시각에 맞는 인원
//  · 작업 시간 = 기록 사이 간격 중 20분 이하만 더함 (점심·쉬는 시간 빼기)
//  · 태블릿 = 기록의 payload.device (12-07부터 남김). 없는 날은 화면에서 넣은 「평소 인원」으로 봄

export const GAP_MS = 20 * 60 * 1000;

export function kstDayKey(value) {
  const t = new Date(value).getTime();
  if (!Number.isFinite(t)) return "";
  return new Date(t + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export function kstClock(ms) {
  return new Date(ms + 9 * 3600 * 1000).toISOString().slice(11, 16);
}

function activeMs(times) {
  let sum = 0;
  for (let i = 1; i < times.length; i += 1) {
    const gap = times[i] - times[i - 1];
    if (gap > 0 && gap <= GAP_MS) sum += gap;
  }
  return sum;
}

// rows: [{ event_at, order_group_no, payload: { device } }] → 날짜별 [{ day, invoices, events, first, last, activeMin, devices }]
export function dailyWorkStats(rows = []) {
  const byDay = new Map();
  for (const row of rows) {
    const t = new Date(row?.event_at).getTime();
    if (!Number.isFinite(t)) continue;
    const day = kstDayKey(t);
    if (!byDay.has(day)) byDay.set(day, { times: [], invoices: new Set(), devices: new Map() });
    const d = byDay.get(day);
    d.times.push(t);
    if (row.order_group_no) d.invoices.add(String(row.order_group_no));
    const device = String(row?.payload?.device || "").trim();
    if (device) {
      if (!d.devices.has(device)) d.devices.set(device, []);
      d.devices.get(device).push(t);
    }
  }
  return [...byDay.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([day, d]) => {
      d.times.sort((a, b) => a - b);
      const deviceMin = [...d.devices.values()].reduce((s, ts) => s + activeMs(ts.sort((a, b) => a - b)), 0) / 60000;
      return {
        day,
        invoices: d.invoices.size,
        events: d.times.length,
        first: d.times[0],
        last: d.times[d.times.length - 1],
        activeMin: Math.round(activeMs(d.times) / 60000),
        devices: d.devices.size,
        deviceMin: Math.round(deviceMin),
      };
    });
}

// 하루의 1인 시간당 송장 — 태블릿 기록이 있으면 태블릿별 작업 시간 합, 없으면 작업 시간 × 평소 인원
export function personHours(stat, fallbackPersons = 2) {
  if (stat.devices > 0 && stat.deviceMin > 0) return { hours: stat.deviceMin / 60, persons: stat.devices, byDevice: true };
  const persons = Math.max(1, Number(fallbackPersons) || 1);
  return { hours: (stat.activeMin / 60) * persons, persons, byDevice: false };
}

export function perPersonRate(stat, fallbackPersons = 2) {
  const { hours } = personHours(stat, fallbackPersons);
  return hours > 0 ? stat.invoices / hours : 0;
}

// 지난 날들 합산 속도 (송장 20건 · 작업 30분 미만인 날은 뺌)
export function historyRate(stats = [], fallbackPersons = 2) {
  let inv = 0;
  let hours = 0;
  let days = 0;
  for (const s of stats) {
    if (s.invoices < 20 || s.activeMin < 30) continue;
    inv += s.invoices;
    hours += personHours(s, fallbackPersons).hours;
    days += 1;
  }
  return { rate: hours > 0 ? inv / hours : 0, days };
}

// 남은 송장 · 1인 시간당 송장 · 지금 → 마무리 시각 → 필요 인원
export function requiredPersons({ remaining, rate, nowMs, targetMs }) {
  const hours = (targetMs - nowMs) / 3600000;
  if (!(remaining > 0)) return { persons: 0, hours, needPerHour: 0 };
  if (!(hours > 0) || !(rate > 0)) return { persons: null, hours, needPerHour: null };
  const needPerHour = remaining / hours;
  return { persons: Math.ceil(needPerHour / rate - 1e-9), hours, needPerHour };
}

// "12:00" + 오늘(KST) → ms
export function targetMsFromClock(clock, nowMs = Date.now()) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(clock || "").trim());
  if (!m) return NaN;
  const day = kstDayKey(nowMs);
  return Date.parse(`${day}T${m[1].padStart(2, "0")}:${m[2]}:00+09:00`);
}

// 12-07 검품 (사장님 12-07): 완료 개념이 없어 「송장을 찍은 시각 → 같은 컴퓨터에서 다음 송장을 찍은 시각」 간격을 잼
//  · 10분 넘는 공백은 뺌 · rows: [{ pc_no, invoice_no, at }] (inspection_lookups — 같은 날·같은 컴퓨터·같은 송장은 1번)
export const INSPECT_GAP_MS = 10 * 60 * 1000;
export function inspectionDailyStats(rows = []) {
  const byDay = new Map();
  for (const r of rows) {
    const t = new Date(r?.at).getTime();
    if (!Number.isFinite(t)) continue;
    const day = kstDayKey(t);
    if (!byDay.has(day)) byDay.set(day, { invoices: new Set(), pcs: new Map(), first: t, last: t });
    const d = byDay.get(day);
    d.invoices.add(String(r.invoice_no || ""));
    d.first = Math.min(d.first, t);
    d.last = Math.max(d.last, t);
    const pc = String(r.pc_no ?? "");
    if (!d.pcs.has(pc)) d.pcs.set(pc, []);
    d.pcs.get(pc).push(t);
  }
  return [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([day, d]) => {
    let gapSum = 0;
    let gapCount = 0;
    for (const ts of d.pcs.values()) {
      ts.sort((a, b) => a - b);
      for (let i = 1; i < ts.length; i += 1) {
        const g = ts[i] - ts[i - 1];
        if (g > 0 && g <= INSPECT_GAP_MS) { gapSum += g; gapCount += 1; }
      }
    }
    return { day, invoices: d.invoices.size, pcs: d.pcs.size, first: d.first, last: d.last, gapSum, gapCount, avgSec: gapCount ? gapSum / gapCount / 1000 : 0 };
  });
}

// 여러 날 평균 (송장 1건당 초) — 간격 20개 미만인 날은 뺌
export function inspectionAvgSec(stats = []) {
  let sum = 0;
  let n = 0;
  let days = 0;
  for (const s of stats) {
    if (s.gapCount < 20) continue;
    sum += s.gapSum;
    n += s.gapCount;
    days += 1;
  }
  return { avgSec: n ? sum / n / 1000 : 0, days };
}
