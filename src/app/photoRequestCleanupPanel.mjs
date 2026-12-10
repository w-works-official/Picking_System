// 🧹 사진요청 정리 띠 (2026-12-09) — 사진요청보기 위에 붙는 한 줄
//  열면 시트를 읽기만 해서 "중복 n줄 · 날짜로 바뀐 코드 n건 · 사진 생긴 요청 n건" 을 보여 주고,
//  [한 번에 정리] 를 3초 안에 두 번 누르면:
//   ① 사진이 생긴 요청 → 그 상품의 모든 줄을 "완료"
//   ② 나머지 중복·날짜 코드 → 줄은 지우지 않고 "취소" 로 닫은 뒤, 글자 코드 한 줄로 다시 넣음
//  확신 못 하는 날짜 코드(셀피아에 없는 후보)는 건드리지 않고 "확인 필요" 로만 보여 줌.
//  시트 쓰기는 기존 action(add · close)만 씁니다 — Apps Script 변경 없음.
import { HUB_URL, HUB_KEY, BUCKET, FOLDER } from "../domain/subPhotos.mjs?v=20261107-finder1";
import { PHOTO_REQUEST_ENDPOINT, photoRequestAddPayload, photoRequestClosePayload } from "../domain/photoRequests.mjs?v=20261109-photoreq1";
import { photoIndex } from "../domain/productBoard.mjs?v=20261127-vs2";
import { chunkCodes, cleanupSummary, dateCandidatesOf, groupPhotoRequestRows, photoRequestCleanupPlan, photoRequestFulfilled, productOf, storageStamps } from "../domain/photoRequestCleanup.mjs?v=20261210-prc1";

const auth = { apikey: HUB_KEY, Authorization: `Bearer ${HUB_KEY}` };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function sheetGet(fetchImpl, endpoint) {
  const res = await fetchImpl(`${endpoint}?action=list&t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`사진 요청 시트 응답 오류 (${res.status})`);
  const js = await res.json();
  if (!js || js.ok !== true) throw new Error(String(js?.error || "사진 요청 시트가 요청을 거절했습니다."));
  return Array.isArray(js.requests) ? js.requests : [];
}
async function sheetPost(fetchImpl, endpoint, payload) {
  const res = await fetchImpl(endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload), cache: "no-store" });
  if (!res.ok) throw new Error(`사진 요청 시트 응답 오류 (${res.status})`);
  const js = await res.json();
  if (!js || js.ok !== true) throw new Error(String(js?.error || "사진 요청 시트가 요청을 거절했습니다."));
  return js;
}

// 셀피아에 있는 코드만 골라냄 (날짜로 바뀐 칸의 후보 확인용)
async function knownSkusOf(fetchImpl, codes) {
  const known = new Set();
  for (let i = 0; i < codes.length; i += 100) {
    const q = codes.slice(i, i + 100).map((c) => `"${String(c).replace(/"/g, "")}"`).join(",");
    const res = await fetchImpl(`${HUB_URL}/rest/v1/sellpia_stock_latest?select=sellpia_sku_code&sellpia_sku_code=in.(${encodeURIComponent(q)})`, { headers: auth });
    if (!res.ok) throw new Error(`셀피아 코드 확인 실패 (${res.status})`);
    for (const row of await res.json()) known.add(String(row.sellpia_sku_code));
  }
  return known;
}

// 요청 상품들의 사진 파일 목록 (상품코드 앞부분 검색, 상품마다 한 번)
async function photoFilesOf(fetchImpl, codes) {
  const prods = [...new Set(codes.map(productOf).filter(Boolean))];
  const files = [];
  for (let i = 0; i < prods.length; i += 6) {
    const lists = await Promise.all(prods.slice(i, i + 6).map(async (prod) => {
      const res = await fetchImpl(`${HUB_URL}/storage/v1/object/list/${BUCKET}`, {
        method: "POST", headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ prefix: FOLDER, search: prod, limit: 1000, offset: 0 }),
      });
      if (!res.ok) throw new Error(`사진 목록 읽기 실패 (${res.status})`);
      return res.json();
    }));
    for (const l of lists) files.push(...(Array.isArray(l) ? l : []));
  }
  return files;
}

// 읽기만: 정리할 것을 찾음
export async function scanPhotoRequests(fetchImpl, { endpoint = PHOTO_REQUEST_ENDPOINT } = {}) {
  const rows = await sheetGet(fetchImpl, endpoint);
  const known = await knownSkusOf(fetchImpl, dateCandidatesOf(rows));
  const groups = groupPhotoRequestRows(rows, known);
  const { names, stamps } = storageStamps(await photoFilesOf(fetchImpl, groups.map((g) => g.code)));
  const index = photoIndex(names);
  const fulfilled = [], subOnly = [];
  for (const g of groups) {
    const r = photoRequestFulfilled(g.record, index, stamps);
    if (r.done) fulfilled.push({ code: g.code, sheetCodes: g.sheetCodes, file: r.file, via: r.via });
    else if (r.subOnly) subOnly.push(g.code);
  }
  const doneCodes = new Set(fulfilled.map((f) => f.code));
  const plan = photoRequestCleanupPlan(groups.filter((g) => !doneCodes.has(g.code)));
  return { rows: rows.length, open: groups.length, groups, plan, fulfilled, subOnly, summary: cleanupSummary({ plan, fulfilled, subOnly }) };
}

// 쓰기: scan 결과대로 정리. 하나가 실패해도 나머지는 계속하고 실패 목록을 돌려줌.
export async function applyPhotoRequestCleanup(fetchImpl, scan, { endpoint = PHOTO_REQUEST_ENDPOINT } = {}) {
  const done = [], fixed = [], failed = [];
  const close = async (codes, reason) => { let n = 0; for (const part of chunkCodes(codes)) n += Number((await sheetPost(fetchImpl, endpoint, photoRequestClosePayload(part, reason))).changed) || 0; return n; };
  if (scan.fulfilled.length) {
    try { await close(scan.fulfilled.flatMap((f) => f.sheetCodes), "완료"); done.push(...scan.fulfilled.map((f) => f.code)); }
    catch (error) { failed.push(`사진 생긴 요청 완료 처리: ${error?.message || error}`); }
  }
  for (const step of scan.plan.steps) {
    try {
      if (step.addFirst) { await sheetPost(fetchImpl, endpoint, photoRequestAddPayload(step.add)); await close(step.close, "취소"); }
      else { await close(step.close, "취소"); await sheetPost(fetchImpl, endpoint, photoRequestAddPayload(step.add)); }
      fixed.push(step.code);
    } catch (error) { failed.push(`${step.code}: ${error?.message || error}`); }
  }
  return { done, fixed, failed };
}

const STYLE = `.prc{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0;padding:6px 10px;border-radius:8px;background:#fff8e1;border:1px solid #f3d27a;font-size:13px}
.prc.is-clean{background:#f1f8e9;border-color:#c5e1a5}.prc.is-bad{background:#fdecea;border-color:#f5b7b1}
.prc b{font-weight:700}.prc-msg{flex:1;min-width:180px}.prc-btn{border:1px solid #c98b00;background:#ffcc33;border-radius:6px;padding:3px 10px;font-weight:700;cursor:pointer}
.prc-btn.is-arm{background:#e53935;border-color:#b71c1c;color:#fff}.prc-btn:disabled{opacity:.5;cursor:default}
.prc-more{font-size:12px;color:#666;width:100%}`;

export function mountPhotoRequestCleanup({ document, window, root, fetchImpl = (...a) => window.fetch(...a), endpoint = PHOTO_REQUEST_ENDPOINT, onChanged = () => {}, allowWrites = true } = {}) {
  if (!root || !endpoint) return null;
  if (!document.getElementById("prc-style")) { const s = document.createElement("style"); s.id = "prc-style"; s.textContent = STYLE; document.head.appendChild(s); }
  const st = { scan: null, busy: false, armed: 0, msg: "", tone: "", detail: "" };
  const paint = () => {
    const work = st.scan && (st.scan.fulfilled.length || st.scan.plan.steps.length);
    root.className = `prc ${st.tone}`;
    root.innerHTML = `<span class="prc-msg">${esc(st.msg)}</span>`
      + (work && allowWrites ? `<button type="button" class="prc-btn${st.armed ? " is-arm" : ""}" data-prc-go${st.busy ? " disabled" : ""}>${st.armed ? "한 번 더 누르면 정리" : "한 번에 정리"}</button>` : "")
      + `<button type="button" class="pb-btn pb-btn-mini" data-prc-scan${st.busy ? " disabled" : ""}>⟳</button>`
      + (st.detail ? `<div class="prc-more">${esc(st.detail)}</div>` : "");
  };
  async function scan() {
    if (st.busy) return;
    st.busy = true; st.msg = "사진 요청 점검 중…"; st.tone = ""; st.detail = ""; paint();
    try {
      st.scan = await scanPhotoRequests(fetchImpl, { endpoint });
      const work = st.scan.fulfilled.length || st.scan.plan.steps.length;
      st.msg = work ? `정리할 것: ${st.scan.summary}` : `정리할 것 없음 · 열린 요청 ${st.scan.open}건${st.scan.summary ? ` · ${st.scan.summary}` : ""}`;
      st.tone = work ? "" : "is-clean";
      const notes = [];
      if (st.scan.plan.unsure.length) notes.push(`확인 필요(셀피아에 없는 날짜 코드): ${st.scan.plan.unsure.map((u) => u.code).join(", ")}`);
      if (st.scan.subOnly.length) notes.push(`보조사진만 있음(대표 사진으로 바꾸면 빠짐): ${st.scan.subOnly.join(", ")}`);
      if (!allowWrites && work) notes.push("읽기전용입니다. URL에 write=1을 붙여야 정리할 수 있습니다.");
      st.detail = notes.join(" / ");
    } catch (error) { st.msg = `점검 실패: ${error?.message || error}`; st.tone = "is-bad"; }
    st.busy = false; paint();
  }
  async function apply() {
    if (st.busy || !st.scan) return;
    st.busy = true; st.armed = 0; st.msg = "정리 중…"; paint();
    try {
      const r = await applyPhotoRequestCleanup(fetchImpl, st.scan, { endpoint });
      st.busy = false;
      await scan();
      st.msg = `완료 ${r.done.length}건 · 중복/날짜 정리 ${r.fixed.length}건${r.failed.length ? ` · 실패 ${r.failed.length}건` : ""} — ${st.msg}`;
      if (r.failed.length) { st.tone = "is-bad"; st.detail = r.failed.join(" / "); }
      paint();
      onChanged(r);
    } catch (error) { st.busy = false; st.msg = `정리 실패: ${error?.message || error}`; st.tone = "is-bad"; paint(); }
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.matches("[data-prc-scan]")) scan();
    else if (b.matches("[data-prc-go]")) {
      if (st.armed && Date.now() - st.armed < 3000) apply();
      else { st.armed = Date.now(); paint(); window.setTimeout(() => { if (st.armed && Date.now() - st.armed >= 3000) { st.armed = 0; paint(); } }, 3100); }
    }
  });
  scan();
  return { scan, apply, state: st };
}
