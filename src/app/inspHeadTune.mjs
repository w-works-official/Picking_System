// 🎚 검품 주문창 머리 간격 조정 (2026-12-16 사장님 요청)
//  · 검품창 검색칸 옆 [🎚 머리] → 위아래 여백 · 칸 사이 간격 · 아래 간격 · 크기 조절
//  · 이 컴퓨터(localStorage)에 저장 → PC 를 껐다 켜도 그대로
export const HEAD_TUNE_KEY = "system_v3_insp_head_tune";
export const HEAD_TUNE_DEFAULT = Object.freeze({ pad: 10, gap: 10, below: 12, size: 100 });
export const HEAD_TUNE_RANGE = Object.freeze({
  pad: { min: 0, max: 40, label: "위아래 여백" },
  gap: { min: 0, max: 48, label: "칸 사이 간격" },
  below: { min: 0, max: 40, label: "아래 간격" },
  size: { min: 70, max: 150, label: "크기 %" },
});

export function cleanHeadTune(v = {}) {
  const out = { ...HEAD_TUNE_DEFAULT };
  for (const [k, r] of Object.entries(HEAD_TUNE_RANGE)) {
    const n = Math.round(Number(v?.[k]));
    if (Number.isFinite(n)) out[k] = Math.min(r.max, Math.max(r.min, n));
  }
  return out;
}

export function headTuneCss(t) {
  const v = cleanHeadTune(t);
  return `.inspection-header-skeleton{padding-top:${v.pad}px;padding-bottom:${v.pad}px;margin-bottom:${v.below}px;zoom:${v.size / 100}}`
    + `.inspection-header-skeleton .inspection-title-line,.inspection-header-skeleton .inspection-actions,.inspection-header-skeleton .inspection-header-controls{gap:${v.gap}px}`
    + `.inspection-header-skeleton{gap:${Math.max(v.gap, 4)}px}`;
}

const STYLE = `
.iht-btn{margin-left:6px;padding:2px 10px;border:1px solid #cbd5e1;border-radius:999px;background:#fff;font:inherit;font-size:12px;font-weight:800;color:#334155;cursor:pointer;white-space:nowrap;align-self:center}
.iht-pop{position:fixed;z-index:9100;width:280px;padding:12px 14px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;box-shadow:0 14px 36px rgba(15,23,42,.25);font-size:13px}
.iht-pop h4{margin:0 0 8px;font-size:14px}
.iht-row{display:grid;grid-template-columns:88px 1fr 34px;align-items:center;gap:6px;margin:6px 0}
.iht-row b{text-align:right;font-variant-numeric:tabular-nums}
.iht-foot{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}
.iht-foot button{padding:4px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;font:inherit;font-weight:800;cursor:pointer}`;

export function mountHeadTune({ document, storage, anchor }) {
  const read = () => { try { return cleanHeadTune(JSON.parse(storage?.getItem(HEAD_TUNE_KEY) || "{}")); } catch { return { ...HEAD_TUNE_DEFAULT }; } };
  const save = (v) => { try { storage?.setItem(HEAD_TUNE_KEY, JSON.stringify(v)); } catch { /* 저장소 없음 */ } };
  if (!document.getElementById("iht-style")) { const s = document.createElement("style"); s.id = "iht-style"; s.textContent = STYLE; document.head.appendChild(s); }
  let live = document.getElementById("iht-live");
  if (!live) { live = document.createElement("style"); live.id = "iht-live"; document.head.appendChild(live); }
  let tune = read();
  const apply = () => { live.textContent = headTuneCss(tune); };
  apply();

  let pop = null;
  function close() { pop?.remove(); pop = null; }
  function open(btn) {
    if (pop) return close();
    pop = document.createElement("div");
    pop.className = "iht-pop";
    pop.innerHTML = `<h4>🎚 검품 주문창 머리</h4>${Object.entries(HEAD_TUNE_RANGE).map(([k, r]) => `<label class="iht-row"><span>${r.label}</span><input type="range" min="${r.min}" max="${r.max}" value="${tune[k]}" data-iht="${k}"><b data-iht-v="${k}">${tune[k]}</b></label>`).join("")}<div class="iht-foot"><button type="button" data-iht-reset>기본값</button><button type="button" data-iht-close>닫기</button></div>`;
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect?.() || { left: 20, bottom: 60 };
    pop.style.left = `${Math.max(8, Math.min(r.left, (document.documentElement?.clientWidth || 1200) - 300))}px`;
    pop.style.top = `${r.bottom + 6}px`;
    pop.addEventListener("input", (e) => {
      const k = e.target?.dataset?.iht;
      if (!k) return;
      tune = cleanHeadTune({ ...tune, [k]: e.target.value });
      pop.querySelector(`[data-iht-v="${k}"]`).textContent = tune[k];
      apply(); save(tune);
    });
    pop.addEventListener("click", (e) => {
      if (e.target.closest("[data-iht-close]")) return close();
      if (e.target.closest("[data-iht-reset]")) {
        tune = { ...HEAD_TUNE_DEFAULT }; apply(); save(tune);
        pop.querySelectorAll("[data-iht]").forEach((i) => { i.value = tune[i.dataset.iht]; pop.querySelector(`[data-iht-v="${i.dataset.iht}"]`).textContent = tune[i.dataset.iht]; });
      }
    });
  }
  function paint() {
    const host = anchor();
    if (!host || document.getElementById("iht-btn")) return;
    const b = document.createElement("button");
    b.type = "button"; b.id = "iht-btn"; b.className = "iht-btn"; b.textContent = "🎚 머리";
    b.title = "검품 주문창 머리 간격·크기 조정 (이 컴퓨터에 저장)";
    b.addEventListener("click", () => open(b));
    host.insertAdjacentElement("afterend", b);
  }
  return { paint, get: () => ({ ...tune }) };
}
