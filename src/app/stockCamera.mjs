// A_2 재고체크 사진 촬영 — 원격실행 보드(kakamail80-cell/remote-board index.html)의 촬영 화면을 그대로 옮긴 것 (2026-12-21 V3_마스터, 사장님 지시)
//   보드는 그대로 두고(양쪽 모두 작동) V3 주문-발주에서도 같은 촬영을 함: 매대 글자 AB~ST · 묶음당 4장 · 흐린 사진 버림 · 직통(PC 사진수신서버) · SEND
//   보드 코드를 고칠 때는 이 파일도 같이 고칠 것 (아래 본문은 보드 401~792줄 원문, 바깥 연결만 V3 용)
const CSS = "  /* 재고체크 카메라 (A_1 사진 촬영 → 적용, 2026-10-15 사장님 지시): 사진첩·가이드 팝업 없이 바로 촬영 화면.\n     위 = 실시간 카메라 + 셔터, 아래 = 매대 알파벳 A~T 고정 자리(2줄, 필요한 매대만 불 켜짐) + SEND.\n     알파벳을 누르고 3장 이상 연속 촬영 → 다음 알파벳 … → SEND 로 찍어 둔 사진 전부 한 번에 전송 */\n  /* 카메라 화면 — 가로(눕힌) 기본: [알파벳 세로 2열 | 화면 | 셔터]. ⇄ 로 알파벳/셔터 좌우 바꿈. 세로로 들면 알파벳이 아래로 감 */\n  #cam { position:fixed; inset:0; background:#000; z-index:60; display:none; flex-direction:row; height:100vh; height:100dvh; }\n  #cam.show { display:flex; }\n  #cam.rev { flex-direction:row-reverse; }\n  #cam .view { position:relative; flex:1; min-width:0; min-height:0; overflow:hidden; background:#000; }\n  #cam video { width:100%; height:100%; object-fit:cover; display:block; }\n  #cam .top { position:absolute; top:0; left:0; right:0; display:flex; align-items:center; gap:10px; padding:8px 10px; background:linear-gradient(rgba(0,0,0,.55), transparent); color:#fff; font-size:13px; pointer-events:none; }\n  #cam .top .x { width:34px; height:34px; border-radius:50%; border:0; background:rgba(255,255,255,.2); color:#fff; font-size:18px; cursor:pointer; pointer-events:auto; }\n  #cam .top .info { flex:1; text-align:right; text-shadow:0 1px 2px #000; }\n  #cam .top .dt { height:30px; padding:0 10px; border-radius:15px; border:1px solid rgba(255,255,255,.5); background:rgba(0,0,0,.35); color:#fff; font-size:12px; cursor:pointer; pointer-events:auto; white-space:nowrap; }\n  #cam .top .dt.on { background:#059669; border-color:#059669; }\n  #cam .top .dt.bad { background:#b45309; border-color:#b45309; }\n  #cam .flash { position:absolute; inset:0; background:#fff; opacity:0; pointer-events:none; transition:opacity .15s; }\n  #cam .flash.on { opacity:.8; transition:none; }\n  #cam .side { position:relative; width:96px; flex:none; background:#0b0f19; display:flex; align-items:center; justify-content:center; }\n  #cam .shutter { width:66px; height:66px; border-radius:50%; border:5px solid #fff; background:rgba(255,255,255,.35); cursor:pointer; padding:0; }\n  #cam .shutter:active { background:#fff; }\n  #cam .shutter.busy { background:rgba(255,255,255,.85); opacity:.6; }   /* 원본 촬영 중 — 끝나면 바로 다음 촬영 */\n  #cam .shutter.locked { background:rgba(75,85,99,.55); border-color:#6b7280; opacity:.55; }   /* 직통 안 켜짐 — 촬영 잠김 (2026-11-03) */\n  #cam .shutter.locked::after { content:'🔒'; font-size:24px; line-height:56px; }\n  #cam .swap { position:absolute; top:6px; right:6px; width:28px; height:22px; border:0; border-radius:6px; background:rgba(255,255,255,.18); color:#e5e7eb; font-size:14px; line-height:22px; cursor:pointer; padding:0; }\n  #cam.rev .swap { right:auto; left:6px; }\n  #cam .pad { flex:none; width:118px; background:#111827; display:flex; flex-direction:column; padding:6px 6px; padding-bottom:max(6px, env(safe-area-inset-bottom)); }\n  #cam .keys { flex:1; min-height:0; display:grid; grid-template-columns:1fr; grid-template-rows:repeat(10, 1fr); grid-auto-flow:row; gap:4px; margin-bottom:5px; }\n  #cam .key { position:relative; height:auto; min-height:0; border:0; border-radius:6px; background:#2b3140; color:#6b7280; font-size:15px; font-weight:700; cursor:pointer; padding:0; }\n  #cam .key.on { background:#fde047; color:#111827; }                       /* 불 켜진 알파벳 = 이번에 찍어야 할 매대 */\n  #cam .key.cur { outline:3px solid #fff; outline-offset:-3px; }            /* 지금 찍는 중인 매대 */\n  #cam .key .n { position:absolute; top:-5px; right:-3px; min-width:16px; height:16px; line-height:16px; border-radius:8px; background:#ef4444; color:#fff; font-size:10px; padding:0 3px; }\n  #cam .key .n.ok { background:#16a34a; }\n  #cam .send { flex:none; width:100%; height:42px; border:0; border-radius:8px; background:#16a34a; color:#fff; font-size:14px; font-weight:800; letter-spacing:1px; cursor:pointer; }\n  #cam .send:disabled { background:#374151; color:#9ca3af; }\n  /* 세로로 들었을 때: 화면 위, 알파벳 10열×2행 아래, 셔터는 화면 위에 겹침 */\n  @media (orientation: portrait){\n    #cam, #cam.rev { flex-direction:column; }\n    #cam .view { order:1; }\n    #cam .pad { order:2; width:auto; padding:8px 8px 10px; padding-bottom:max(10px, env(safe-area-inset-bottom)); }\n    #cam .keys { flex:none; grid-template-columns:repeat(10, 1fr); grid-template-rows:1fr; grid-auto-flow:column; gap:5px; margin-bottom:6px; }\n    #cam .key { height:42px; }\n    #cam .send { height:46px; font-size:16px; letter-spacing:2px; }\n    #cam .side { position:absolute; left:0; right:0; bottom:calc(8px + 42px*2 + 5px + 6px + 46px + max(10px, env(safe-area-inset-bottom))); width:auto; height:0; background:transparent; overflow:visible; z-index:2; }\n    #cam .shutter { position:absolute; left:50%; bottom:14px; transform:translateX(-50%); }\n    #cam .swap { display:none; }\n  }\n";
const HTML = '<div id="cam">\n  <div class="pad">\n    <div class="keys" id="camKeys"></div>\n    <button class="send" id="camSend">SEND</button>\n  </div>\n  <div class="view">\n    <video id="camVideo" autoplay playsinline muted></video>\n    <div class="flash" id="camFlash"></div>\n    <div class="top"><button class="x" id="camClose" title="닫기">✕</button><button class="dt" id="camDirect" title="직통 시험: 찍는 즉시 PC 로 바로 전송">직통 꺼짐</button><span class="info" id="camInfo"></span></div>\n  </div>\n  <div class="side">\n    <button class="swap" id="camSwap" title="알파벳/촬영 버튼 좌우 바꾸기">⇄</button>\n    <button class="shutter" id="camShot" title="촬영"></button>\n  </div>';

let ready = null;
export function openStockCamera({ document, window, api, token, guide = null, onDone = () => {}, toastEl = null } = {}) {
  if (!ready) ready = setupCamera({ document, window });
  return ready.open({ api, token, guide, onDone, toastEl });
}

function setupCamera({ document, window }) {
  if (!document.getElementById("v3cam-css")) { const s = document.createElement("style"); s.id = "v3cam-css"; s.textContent = CSS + `
  #cam, #v3camProg, #v3camToast { font-family:system-ui,-apple-system,"Malgun Gothic",sans-serif; }
  #v3camProg { position:fixed; left:50%; bottom:64px; transform:translateX(-50%); z-index:70; background:#111827; color:#fff; padding:8px 14px; border-radius:8px; font-size:13px; display:none; }
  #v3camProg.show { display:block; }
  #v3camToast { position:fixed; bottom:20px; left:50%; transform:translateX(-50%); z-index:80; background:#111827; color:#fff; padding:10px 16px; border-radius:8px; font-size:13px; opacity:0; transition:opacity .2s; max-width:90vw; pointer-events:none; }
  #v3camToast.show { opacity:1; }`; document.head.appendChild(s); }
  const wrap = document.createElement("div"); wrap.innerHTML = HTML + '<div id="v3camProg"></div><div id="v3camToast"></div>'; while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
  const { localStorage, navigator, screen, performance, URL, Blob, Worker, Image } = window;
  const confirm = (m) => window.confirm(m);
  let ctx = { api: null, token: "", onDone: () => {} };
  const cfg = { get token() { return ctx.token; } };
  const api = (...a) => ctx.api(...a);
  function toast(m, ms) { const t = document.getElementById("v3camToast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), ms || 2500); }
  const mine = [], uploading = {}, photoErr = {};
  const MINE = "remote_board_mine", sessionStorage = { setItem() {} };
  function refreshStatus() { const p = document.getElementById("v3camProg"); p.classList.remove("show"); const err = Object.values(photoErr)[0]; if (err) toast(err, 6000); for (const k of Object.keys(photoErr)) delete photoErr[k]; try { ctx.onDone(); } catch { /* */ } }
  // 보드의 줄(버튼 칸·상태 칸) 대신: 진행 표시는 화면 아래 작은 띠
  const statStub = { set innerHTML(h) { const p = document.getElementById("v3camProg"); p.innerHTML = h; p.classList.toggle("show", !!h); }, get innerHTML() { return ""; } };
  const cell = { querySelector: () => ({ disabled: false }) }, statCell = { querySelector: () => statStub };
function toBase64(blob){
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(new Error('파일 읽기 실패')); r.readAsDataURL(blob); });
}

// 러너 생존 표시: 60초 이내 접속이면 켜짐
// 2026-10-18 2대 운영: 서버(v14)가 runners:{사무실:ms, 집:ms} 를 주면 러너별로 ● 켜짐 / ◐ 작업중 / ○ 꺼짐 을 나란히 표시

  // ===== 보드 원문 시작 =====
const PANELS = ['AB', 'CD', 'EF', 'GH', 'IJ', 'KL', 'MN', 'OP', 'QR', 'ST'];
const MIN_SHOTS = 4;   // 2026-10-27 사장님: 묶음당 4장(5번째는 겹침이 많아 애매) → 10묶음 40장
// 흐린 사진은 찍는 자리에서 바로 버린다 (2026-10-16 사장님 제안: 뭉개진 사진은 판독 전에 삭제)
//   선명도 = 긴 변 ≈1000px 로 상자 평균 축소한 흑백의 라플라시안 분산(PC stock_ai.py 와 같은 계산, 오차 0.5% 이내).
//   10/16 매대 사진 11장 1460~3460, 책상 시험샷 ≈230, 가우시안 σ3(글자 안 읽힘) 294, 흔들림 15px(안 읽힘) 748,
//   σ1.7(흐릿하지만 읽힘) 1190 → 1000 미만이면 버림. 같은 매대에서 3번 연속 흐리면(조명 등으로 기준이 안 맞는 경우)
//   보관하고 PC 판독의 2차 검사에 맡긴다
const BLUR_MIN = 1000;
async function sharpness(blob){
  try{
    let src = null;
    if(window.createImageBitmap){ try{ src = await createImageBitmap(blob); }catch(_){ src = null; } }
    if(!src){
      src = await new Promise((ok, no) => { const im = new Image(); const u = URL.createObjectURL(blob);
        im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('decode')); }; im.src = u; });
    }
    let w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
    if(!w || !h) return -1;
    // 브라우저 축소(drawImage)는 기종마다 뭉개는 정도가 달라 값이 흔들림 → 원본 화소를 받아 k×k 칸 평균(상자 평균)으로 직접 줄인다
    //   = PC 쪽 cv2.resize(INTER_AREA, 정수 배율) 과 같은 계산. 1600만 화소 넘는 원본만 먼저 절반으로(사파리 캔버스 한도)
    let cw = w, ch = h;
    if(w * h > 16e6){ cw = Math.round(w / 2); ch = Math.round(h / 2); }
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const x = c.getContext('2d', { willReadFrequently:true }); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, cw, ch);
    if(src.close) src.close();
    const d = x.getImageData(0, 0, cw, ch).data;
    const k = Math.max(1, Math.round(Math.max(cw, ch) / 1000)), tw = Math.floor(cw / k), th = Math.floor(ch / k);
    if(tw < 3 || th < 3) return -1;
    const g = new Float32Array(tw * th), kk = k * k;
    for(let y = 0; y < th * k; y++){
      const gy = Math.floor(y / k) * tw; let j = (y * cw) * 4;
      for(let xx = 0; xx < tw * k; xx++, j += 4) g[gy + Math.floor(xx / k)] += 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2];
    }
    for(let i = 0; i < g.length; i++) g[i] /= kk;
    c.width = c.height = 1;   // 큰 캔버스 메모리 바로 반납
    let n = 0, sum = 0, sq = 0;
    for(let y = 1; y < th - 1; y++){
      for(let xx = 1; xx < tw - 1; xx++){
        const i = y * tw + xx, v = g[i - tw] + g[i + tw] + g[i - 1] + g[i + 1] - 4 * g[i];
        sum += v; sq += v * v; n++;
      }
    }
    if(!n) return -1;
    const m = sum / n; return sq / n - m * m;
  }catch(_){ return -1; }   // 측정 못 하면 통과시킨다
}
let guidePanels = null;   // ['A','C',…] 또는 null
let cam = null;           // { job, cell, statCell, stream, ic, shots:[{blob,mime,cell}], cur }

// 가로 화면 기본: 알파벳 세로 2열(AB/CD/…)이 왼쪽, 셔터가 오른쪽. 오른쪽 위 ⇄ 로 좌우를 바꾸고 그 선택은 기억한다
function camApplySide(){ let rev = false; try{ rev = localStorage.getItem('camRev') === '1'; }catch(_){} document.getElementById('cam').classList.toggle('rev', rev); }
document.getElementById('camSwap').onclick = () => { let rev = false; try{ rev = localStorage.getItem('camRev') === '1'; localStorage.setItem('camRev', rev ? '0' : '1'); }catch(_){} camApplySide(); };
async function camLockLandscape(){   // 가능한 기기에서만(안드로이드 전체화면) 가로로 고정 — 안 되면 그냥 지나감
  try{ const el = document.getElementById('cam'); if(el.requestFullscreen) await el.requestFullscreen({ navigationUI:'hide' }); }catch(_){}
  try{ if(screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); }catch(_){}
}
function camUnlock(){ try{ screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); }catch(_){} try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(_){} }

async function openCamera(job, cell, statCell){
  const box = document.getElementById('cam'), v = document.getElementById('camVideo');
  cam = { job, cell, statCell, stream:null, ic:null, shots:[], cur:'', direct:null };
  camApplySide(); camRenderKeys(); camInfo();
  directPrepare();
  box.classList.add('show');
  camLockLandscape();
  try{
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('이 브라우저는 카메라를 지원하지 않습니다');
    const stream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:{ ideal:'environment' }, width:{ ideal:4096 }, height:{ ideal:3072 } }, audio:false });
    cam.stream = stream; v.srcObject = stream;
    try{ await v.play(); }catch(_){}
    if(window.ImageCapture){ try{ cam.ic = new ImageCapture(stream.getVideoTracks()[0]); }catch(_){ cam.ic = null; } }   // 안드로이드: 원본 해상도 촬영
  }catch(e){
    camStop(); box.classList.remove('show'); cam = null;
    toast('카메라를 열 수 없어 사진첩에서 고릅니다 (' + e.message + ')');
    shootPhoto(job, cell, statCell);
  }
}
function camStop(){ try{ cam && cam.stream && cam.stream.getTracks().forEach(t => t.stop()); }catch(_){} const v = document.getElementById('camVideo'); if(v) v.srcObject = null; camUnlock(); }
function camRenderKeys(){
  const k = document.getElementById('camKeys'); if(!cam) return;
  const lit = new Set((guidePanels || []).map(p => String(p).toUpperCase()));   // 안내 매대 글자가 하나라도 들어 있는 묶음에 불
  k.innerHTML = PANELS.map(p => {
    const n = cam.shots.filter(s => s.cell === p).length;
    return `<button type="button" class="key${[...p].some(ch => lit.has(ch)) ? ' on' : ''}${cam.cur === p ? ' cur' : ''}" data-p="${p}">${p}${n ? `<span class="n${n >= MIN_SHOTS ? ' ok' : ''}">${n}</span>` : ''}</button>`;
  }).join('');
  k.querySelectorAll('.key').forEach(b => b.onclick = () => { cam.cur = b.dataset.p; camRenderKeys(); camInfo(); });
}
function camInfo(){
  if(!cam) return;
  const n = cam.shots.filter(s => s.cell === cam.cur).length, total = cam.shots.length;
  let dt = '';
  if(cam.direct){ const ok = cam.shots.filter(s => s.dst === 'ok').length, bad = cam.shots.filter(s => s.dst === 'fail').length;
    dt = ` · PC ${ok}/${total}` + (bad ? ` (실패 ${bad})` : ''); }
  const pend = cam.shots.filter(s => s.pending).length;
  const cap = (pend ? ` · 촬영 중 ${pend}` : '') + (cam.lastCapMs ? ` · 촬영 ${(cam.lastCapMs / 1000).toFixed(1)}초` : '');
  shutterLock();
  if(!cam.direct){ document.getElementById('camInfo').textContent = '🔒 직통이 켜져야 촬영됩니다 — 위 [직통] 버튼 확인'; }
  else document.getElementById('camInfo').textContent = (cam.cur ? `매대 ${cam.cur}: ${n}장 (${MIN_SHOTS}장 이상)` : '매대를 누르고 찍으세요') + ` · 전체 ${total}장` + cap + dt;
  document.getElementById('camSend').textContent = total ? `SEND  (${total}장)` : 'SEND';
}
// 2026-10-22 사장님 지시 "카메라 반응이 너무 느리다":
//   ① 셔터를 누르면 바로 번쩍·진동하고, 원본 촬영(takePhoto)이 끝나면 곧바로 다음 촬영 가능
//   ② 선명도 검사·직통 전송은 뒤에서 따로(별도 일꾼 Worker) — 화면이 멈추지 않음. 흐린 사진은 검사 뒤 빠지고 알림
//   ③ 촬영 중에 또 누르면 무시(전에는 겹쳐 눌리면 저화질 동영상 프레임으로 저장되던 문제)
let _sharpWorker = null;
function sharpnessAsync(blob){
  try{
    if(!window.Worker || typeof OffscreenCanvas === 'undefined') return sharpness(blob);
    if(!_sharpWorker){
      const src = `self.onmessage = async e => { const { id, blob } = e.data; let v = -1;
        try{
          const bm = await createImageBitmap(blob); let w = bm.width, h = bm.height, cw = w, ch = h;
          if(w * h > 16e6){ cw = Math.round(w / 2); ch = Math.round(h / 2); }
          const c = new OffscreenCanvas(cw, ch); const x = c.getContext('2d', { willReadFrequently:true });
          x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, cw, ch); bm.close && bm.close();
          const d = x.getImageData(0, 0, cw, ch).data;
          const k = Math.max(1, Math.round(Math.max(cw, ch) / 1000)), tw = Math.floor(cw / k), th = Math.floor(ch / k);
          if(tw >= 3 && th >= 3){
            const g = new Float32Array(tw * th), kk = k * k;
            for(let y = 0; y < th * k; y++){ const gy = Math.floor(y / k) * tw; let j = (y * cw) * 4;
              for(let xx = 0; xx < tw * k; xx++, j += 4) g[gy + Math.floor(xx / k)] += 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]; }
            for(let i = 0; i < g.length; i++) g[i] /= kk;
            let n = 0, sum = 0, sq = 0;
            for(let y = 1; y < th - 1; y++) for(let xx = 1; xx < tw - 1; xx++){ const i = y * tw + xx, q = g[i - tw] + g[i + tw] + g[i - 1] + g[i + 1] - 4 * g[i]; sum += q; sq += q * q; n++; }
            if(n){ const m = sum / n; v = sq / n - m * m; }
          }
        }catch(_){ v = -1; }
        self.postMessage({ id, v }); };`;
      _sharpWorker = new Worker(URL.createObjectURL(new Blob([src], { type:'text/javascript' })));
      _sharpWorker._n = 0; _sharpWorker._cb = {};
      _sharpWorker.onmessage = e => { const cb = _sharpWorker._cb[e.data.id]; delete _sharpWorker._cb[e.data.id]; cb && cb(e.data.v); };
      _sharpWorker.onerror = () => { _sharpWorker = null; };
    }
    const w = _sharpWorker, id = ++w._n;
    return new Promise(res => { w._cb[id] = res; w.postMessage({ id, blob }); setTimeout(() => { if(w._cb[id]){ delete w._cb[id]; res(-1); } }, 20000); });
  }catch(_){ return sharpness(blob); }
}
// 2026-10-26 사장님 지시 "찍을 때 딜레이가 심해 헷갈린다":
//   ① 셔터를 누르면 그 자리에서 장수가 올라가고(자리 먼저 확보), 원본 촬영은 뒤에서 차례로 진행 — 눌렀는데 반응 없는 느낌 제거
//   ② 촬영 중에 또 눌러도 버리지 않고 줄 세워 차례로 찍는다 (최대 4장 대기). 누른 순간의 매대 글자가 그 사진에 붙는다
//   ③ 원본 촬영은 최대 해상도를 명시해 요청(getPhotoCapabilities) — 기기가 미리보기 크기로 줄여 찍는 것 방지
//   ④ 마지막 촬영에 걸린 시간을 안내줄에 표시 — 기기별 실측용
const CAP_QUEUE_MAX = 4;
async function camCaptureOne(me, shot){
  const v = document.getElementById('camVideo'), btn = document.getElementById('camShot');
  me.capturing = true; btn.classList.add('busy');
  const t0 = performance.now(); let blob = null;
  try{
    if(me.ic){
      if(me.photoOpt === undefined){   // 첫 촬영 때 한 번: 기기 최대 사진 크기
        me.photoOpt = null;
        try{ const c = await me.ic.getPhotoCapabilities();
          if(c && c.imageWidth && c.imageHeight) me.photoOpt = { imageWidth: c.imageWidth.max, imageHeight: c.imageHeight.max }; }catch(_){}
      }
      if(me.photoOpt){ try{ blob = await me.ic.takePhoto(me.photoOpt); }catch(_){ blob = null; } }
      if(!blob){ try{ blob = await me.ic.takePhoto(); }catch(_){ blob = null; } }
    }
    if(!blob){
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
      if(c.width){ c.getContext('2d').drawImage(v, 0, 0); blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92)); c.width = c.height = 1; }
    }
  } finally { me.capturing = false; btn.classList.remove('busy'); }
  me.lastCapMs = Math.round(performance.now() - t0);
  if(!blob){
    const i = me.shots.indexOf(shot); if(i >= 0) me.shots.splice(i, 1);
    if(cam === me){ toast('카메라 준비 중입니다. 잠시 뒤 다시 누르세요'); camRenderKeys(); camInfo(); }
    return;
  }
  shot.blob = blob; shot.mime = blob.type || 'image/jpeg'; shot.pending = false;
  if(cam === me) camInfo();
  // 뒤에서: 선명도 검사 → 흐리면 빼고 알림, 아니면 직통 전송 대기열로
  const task = (async () => {
    const sc = await sharpnessAsync(blob);
    shot.sharp = sc; shot.checking = false;
    if(sc >= 0 && sc < BLUR_MIN){
      me.blur = (me.blur || 0) + 1;
      if(me.blur < 3){
        const i = me.shots.indexOf(shot); if(i >= 0) me.shots.splice(i, 1);
        try{ navigator.vibrate && navigator.vibrate([80, 60, 80]); }catch(_){}
        if(cam === me) toast(`방금 사진이 흐려서 버렸습니다 (선명도 ${Math.round(sc)}) — 다시 찍어 주세요`);
        if(cam === me){ camRenderKeys(); camInfo(); }
        return;
      }
      if(cam === me) toast(`흐림 의심이지만 보관합니다 (${Math.round(sc)}) — PC 판독에서 다시 거릅니다`);
    } else me.blur = 0;
    if(me.direct) directQueue(me.direct, shot);
    if(cam === me) camInfo();
  })();
  (me.tasks = me.tasks || []).push(task);
}
function camShoot(){
  if(!cam || !cam.stream) return;
  if(!cam.direct){   // 2026-11-03 사장님 지시: 직통이 안 켜졌거나 꺼져 있으면 촬영 버튼이 안 눌리게
    try{ navigator.vibrate && navigator.vibrate([15, 40, 15]); }catch(_){}
    toast(directWanted() ? '직통이 아직 안 켜졌습니다 — 위 [직통] 버튼을 눌러 다시 확인하세요 (PC 사진수신서버 확인)' : '직통이 꺼져 있습니다 — 위 [직통 꺼짐] 버튼을 눌러 켜 주세요');
    return;
  }
  const me = cam, f = document.getElementById('camFlash');
  const waiting = me.shots.filter(s => s.pending).length;
  if(waiting >= CAP_QUEUE_MAX){ try{ navigator.vibrate && navigator.vibrate([15, 40, 15]); }catch(_){} toast('촬영이 밀려 있습니다 — 잠시만요'); return; }
  f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 120);
  try{ navigator.vibrate && navigator.vibrate(30); }catch(_){}
  const shot = { blob:null, mime:'image/jpeg', cell: me.cur, sharp:null, checking:true, pending:true };
  me.shots.push(shot); camRenderKeys(); camInfo();           // 누른 즉시 장수 반영
  me.capChain = (me.capChain || Promise.resolve()).then(() => camCaptureOne(me, shot)).catch(() => {});
}
document.getElementById('camShot').onclick = camShoot;
document.getElementById('camClose').onclick = () => {
  if(!cam) return;
  if(cam.shots.length && !confirm(`찍어 둔 ${cam.shots.length}장을 버리고 닫을까요?`)) return;
  camStop(); document.getElementById('cam').classList.remove('show'); cam = null;
};
document.getElementById('camSend').onclick = async () => {
  if(!cam) return;
  if(cam.capturing || cam.shots.some(s => s.pending) || (cam.tasks && cam.tasks.length)){   // 뒤에서 하던 촬영·선명도 검사가 끝나야 보낼 목록이 확정됨
    const me = cam; toast('사진 정리 중… 잠시만요');
    try{ await (me.capChain || Promise.resolve()); }catch(_){}
    while(me.capturing || me.shots.some(s => s.pending)) await new Promise(r => setTimeout(r, 100));
    await Promise.all(me.tasks || []); if(cam !== me) return;
  }
  if(!cam.shots.length){ toast('찍은 사진이 없습니다'); return; }
  const short = PANELS.filter(p => { const n = cam.shots.filter(s => s.cell === p).length; return n && n < MIN_SHOTS; });
  if(short.length && !confirm(`매대 ${short.join(', ')} 은 ${MIN_SHOTS}장이 안 됩니다. 그래도 전송할까요?`)) return;
  if(!confirm(`${cam.shots.length}장을 전송할까요?`)) return;
  const { job, cell, statCell, shots, direct } = cam;
  camStop(); document.getElementById('cam').classList.remove('show'); cam = null;
  if(direct) await directSend(job, cell, statCell, shots, direct);
  else await uploadStockPhotos(job, cell, statCell, shots);
};

// 사진첩 선택 (카메라를 못 열 때의 대체 경로). 여러 장 선택 가능, 매대 글자는 안 붙음
function shootPhoto(job, cell, statCell){
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.style.display = 'none';
  document.body.appendChild(inp);
  inp.onchange = async () => {
    const files = [...(inp.files || [])]; inp.remove();
    if(!files.length) return;
    await uploadStockPhotos(job, cell, statCell, files.map(f => ({ blob: f, mime: f.type || 'image/jpeg', cell: '' })));
  };
  inp.click();
}

// 찍어 둔 사진을 순차 업로드("n/N" 칩) → 드라이브 4_재고체크사진 + [재고체크사진] 탭 → 끝나면 STOCK_AI 등록
async function uploadStockPhotos(job, cell, statCell, shots){
  const btn = cell.querySelector('button.btn'); btn.disabled = true;
  const stat = statCell.querySelector('.stat'); uploading[job['작업코드']] = true; delete photoErr[job['작업코드']];
  const prev = stat.innerHTML; let okN = 0; const fails = [];
  for(let i = 0; i < shots.length; i++){
    const s = shots[i];
    stat.innerHTML = `<span class="chip"><span class="st 실행중">업로드 ${i + 1}/${shots.length}</span></span>` + prev;
    try{
      const data = await toBase64(s.blob);   // 원본 그대로. 15MB 넘으면 서버가 거절
      const res = await api({}, { action:'upload', code: job['작업코드'], mime: s.mime, data, cell: s.cell || '' });
      if(res.ok){ okN++; mine.push(res.id); sessionStorage.setItem(MINE, JSON.stringify(mine)); }
      else fails.push(`${i + 1}번째: ${res.error || '알 수 없는 오류'}`);
    }catch(e){ fails.push(`${i + 1}번째: 전송 실패 (${e.message})`); }
  }
  if(fails.length) photoErr[job['작업코드']] = fails.join(' / ');
  toast(fails.length ? `${okN}장 저장, ${fails.length}장 실패 — ${fails[0]}` : `${okN}장 저장 완료 — PC 에 AI 판독을 요청합니다`);
  sentMark(okN, '드라이브', fails.length ? `${fails.length}장 실패` : 'PC 로 내려가는 중 — 1~2분 뒤 A_3 판독', !okN);
  if(okN) await enqueueAI();   // PC 러너가 사진을 정리·판정 → [빈칸코드]. 결과 칩은 「A_2 빈칸 판독 및 적용」 줄
  delete uploading[job['작업코드']]; btn.disabled = false;
  refreshStatus();
}

// ---------- 직통 시험 (2026-10-20) ----------
// PC(사무실)의 사진 수신 서버(photo_server.py)가 Cloudflare 터널 주소를 시트에 알려 두면(jobs 응답 tunnel),
// 카메라에서 찍는 즉시 그 주소로 원본을 올린다 → PC 가 찍는 동안 판독을 시작 → SEND 하면 남은 것만 마무리.
// 스위치가 꺼져 있거나 PC 가 안 보이면 예전 그대로(드라이브 업로드 → STOCK_AI). 직통이 실패한 사진만 드라이브로 다시 보낸다
let tunnelInfo = null;
function directWanted(){ try{ return localStorage.getItem('camDirect') === '1'; }catch(_){ return false; } }
function directBtn(state, text){
  const b = document.getElementById('camDirect'); if(!b) return;
  b.classList.toggle('on', state === 'on'); b.classList.toggle('bad', state === 'bad'); b.textContent = text;
  shutterLock();
}
// 2026-11-03: 직통 켜짐(cam.direct)일 때만 셔터가 눌림. 꺼짐·확인 중·안 됨이면 잠금 표시
function shutterLock(){
  const btn = document.getElementById('camShot'); if(!btn) return;
  const locked = !(cam && cam.direct);
  btn.classList.toggle('locked', locked);
  btn.setAttribute('aria-disabled', locked ? 'true' : 'false');
  btn.title = locked ? '직통이 켜져야 촬영됩니다' : '촬영';
}
async function fetchT(url, opt, ms){
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
  try{ return await fetch(url, Object.assign({}, opt || {}, { signal: ac.signal })); } finally { clearTimeout(t); }
}
async function directPrepare(){
  if(!cam) return;
  cam.direct = null;
  if(!directWanted()){ directBtn('', '직통 꺼짐'); return; }
  directBtn('', '직통 확인 중…');
  const me = cam;
  try{
    const res = await api({ action:'jobs' });            // 터널 주소는 PC 를 다시 켜면 바뀌므로 카메라 열 때 새로 읽음
    if(res && res.ok) tunnelInfo = res.tunnel || null;
  }catch(_){}
  const url = tunnelInfo && tunnelInfo.url ? String(tunnelInfo.url).replace(/\/+$/, '') : '';
  if(!url){ if(me === cam) directBtn('bad', '직통 안 됨 (PC 주소 없음)'); return; }
  try{
    const r = await fetchT(url + '/ping', {}, 5000); const j = await r.json();
    if(!j.ok) throw new Error(j.error || 'ping');
    if(me !== cam || me.shots.length) return;           // 확인하는 사이 닫았거나 이미 찍기 시작했으면 이번엔 드라이브 경로
    cam.direct = { url, sid: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), chain: Promise.resolve() };
    directBtn('on', '직통 켜짐 (PC ' + (j.runner || '') + ')');
  }catch(e){ if(me === cam) directBtn('bad', '직통 안 됨 (PC 응답 없음)'); }
  camInfo();
}
document.getElementById('camDirect').onclick = () => {
  if(!cam) return;
  if(cam.shots.length){ toast('찍기 시작한 뒤에는 바꿀 수 없습니다 (닫고 다시 여세요)'); return; }
  // 켜기를 원하는데 아직 안 붙었으면(확인 중·안 됨) 끄지 않고 다시 확인 — 실수로 꺼지는 일 줄이기 (2026-11-03)
  if(!(directWanted() && !cam.direct)){ try{ localStorage.setItem('camDirect', directWanted() ? '0' : '1'); }catch(_){} }
  directPrepare();
};
async function toJpeg(blob){   // 일부 기기는 PNG 로 찍힘 → 같은 해상도 JPEG(0.95)로 바꿔 보낸다 (PC 는 jpg 만 받음)
  const bm = await createImageBitmap(blob);
  const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
  c.getContext('2d').drawImage(bm, 0, 0); if(bm.close) bm.close();
  const out = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.95)); c.width = c.height = 1;
  if(!out) throw new Error('jpg 변환 실패'); return out;
}
async function directUpOne(d, s){
  s.dst = 'up';
  try{
    if(!s.jpg) s.jpg = /jpe?g/i.test(s.mime || 'image/jpeg') ? s.blob : await toJpeg(s.blob);
    const r = await fetchT(d.url + '/upload', { method:'POST', body: s.jpg,
      headers:{ 'Content-Type':'image/jpeg', 'X-Token': cfg.token, 'X-Session': d.sid, 'X-Panel': s.cell || '' } }, 90000);
    const j = await r.json();
    if(j.ok){ s.dst = 'ok'; s.dname = j.name; } else { s.dst = 'fail'; s.derr = j.error || ('HTTP ' + r.status); }
  }catch(e){ s.dst = 'fail'; s.derr = e.name === 'AbortError' ? '시간 초과' : e.message; }
}
function directQueue(d, s){   // 한 장씩 차례로 (찍는 동안 휴대폰 회선을 나눠 쓰지 않게)
  s.dst = 'wait';
  d.chain = d.chain.then(() => directUpOne(d, s)).then(() => { if(cam && cam.direct === d) camInfo(); });
}
async function directSend(job, cell, statCell, shots, d){
  const code = job['작업코드'], btn = cell.querySelector('button.btn'), stat = statCell.querySelector('.stat');
  btn.disabled = true; uploading[code] = true; delete photoErr[code];
  const prev = stat.innerHTML;
  const chip = t => { stat.innerHTML = `<span class="chip"><span class="st 실행중">${t}</span></span>` + prev; };
  const t0 = Date.now();
  try{
    chip('직통 전송 마무리…');
    await d.chain;
    for(const s of shots.filter(s => s.dst !== 'ok')){ chip('직통 다시 보내기…'); await directUpOne(d, s); }   // 실패분 한 번 더
    const left = shots.filter(s => s.dst !== 'ok'), okN = shots.length - left.length;
    let finished = false;
    if(okN){
      try{
        const r = await fetchT(d.url + '/finish', { method:'POST', body:'{}', headers:{ 'Content-Type':'text/plain', 'X-Token': cfg.token, 'X-Session': d.sid } }, 20000);
        const j = await r.json(); finished = !!j.ok; if(!j.ok) photoErr[code] = '직통 마무리 실패: ' + (j.error || '');
      }catch(e){ photoErr[code] = '직통 마무리 실패: ' + e.message; }
    }
    if(left.length || !finished){
      // 직통 못 한 사진은 드라이브로 → STOCK_AI. 직통으로 이미 PC 에 간 사진도 마무리가 안 됐으면 STOCK_AI 가 시트 목록에서 이어 받는다
      toast(left.length ? `직통 실패 ${left.length}장 — 드라이브로 보냅니다 (${left[0].derr || ''})` : '직통 마무리 실패 — PC 러너 판독으로 넘깁니다');
      delete uploading[code]; btn.disabled = false; stat.innerHTML = prev;
      if(left.length) await uploadStockPhotos(job, cell, statCell, left);
      else { await enqueueAI(); refreshStatus(); }
      return;
    }
    toast(`${okN}장 직통 전송 완료 — PC 가 라벨 위치 파악 중`);
    sentMark(okN, '직통', 'PC 위치 파악 중');
    for(let guard = 0; guard < 400; guard++){   // 3초 간격, 최대 20분
      await new Promise(r => setTimeout(r, 3000));
      let j = null;
      try{ const r = await fetchT(d.url + '/status?session=' + encodeURIComponent(d.sid), { headers:{ 'X-Token': cfg.token } }, 15000); j = await r.json(); }catch(_){ j = null; }
      const sec = Math.round((Date.now() - t0) / 1000);
      if(!j){ chip(`직통 판독 확인 중… ${sec}초`); continue; }
      if(!j.ok){ photoErr[code] = '직통: ' + (j.error || ''); break; }
      if(j.stage === '완료'){
        const usable = j.result && typeof j.result.ok === 'number' ? j.result.ok : null;
        sentMark(okN, '직통', usable === 0 ? '쓸 수 있는 사진 없음(흐림) — 다시 찍어 주세요' : 'PC 위치 파악 완료 — A_3 판독 자동 시작');
        if(usable > 0) autoJudge();   // 12-22 사장님: SEND 끝나면 A_3 판독 자동 시작
        const n = (j.result && j.result.n) || {};
        // 2026-10-27 사장님 확정 흐름: 사진 서버는 위치만 파악하고 멈춤 → 판정은 A_3 「파일 판독」 버튼 (result.hint 에 안내문)
        if(j.result && j.result.hint) toast(`사진 ${j.photos || 0}장 위치 파악 완료 (SEND 후 ${sec}초) — ${j.result.hint}`, 6000);
        else toast(`직통 판독 완료 (SEND 후 ${sec}초) — 빈칸 ${n.empty || 0} / 있음 ${n.filled || 0} / 불확실 ${n.unsure || 0}`);
        break;
      }
      if(String(j.stage || '').startsWith('실패')){ photoErr[code] = '직통 ' + j.stage + ' — 사진을 다시 찍어 보내 주세요'; toast(photoErr[code]); break; }
      chip(`직통 ${j.stage || ''} ${j.done || 0}/${j.photos || 0} · ${sec}초`);
    }
  }finally{
    delete uploading[code]; btn.disabled = false; refreshStatus();
  }
}

const STOCK_AI_CODE = 'STOCK_AI';
// 2026-12-22 사장님: 사진 전송이 성공했는지 계속 보이게 — 오늘 마지막 전송 결과를 이 기기에 기억해 초록(성공)·빨강(실패) 띠로 표시
//   (보드·V3 주문-발주 각각 그 화면에서 보낸 것만 보임)
const SENT_KEY = 'stockSentLast';
function sentMark(n, how, note, fail){
  const v = { n, how, note: note || '', fail: !!fail, at: Date.now(), day: new Date().toDateString() };
  try{ localStorage.setItem(SENT_KEY, JSON.stringify(v)); }catch(_){}
  sentShow();
}
function sentRead(){
  try{ const v = JSON.parse(localStorage.getItem(SENT_KEY) || 'null'); return v && v.day === new Date().toDateString() ? v : null; }catch(_){ return null; }
}
function sentHtml(v){
  if(!v) return '';
  const t = new Date(v.at), hm = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
  return `<div class="sentBadge${v.fail ? ' bad' : ''}">${v.fail ? '✕ 사진 전송 실패' : `✓ 사진 ${v.n}장 전송 성공`} · ${hm} (${v.how}${v.note ? ' · ' + v.note : ''})</div>`;
}
function sentShow(){
  if(!document.getElementById('sentBadgeCss')){ const s = document.createElement('style'); s.id = 'sentBadgeCss';
    s.textContent = '.sentBadge{margin:6px 0 8px;padding:10px 12px;border-radius:8px;background:#dcfce7;border:2px solid #16a34a;color:#14532d;font-weight:800;font-size:15px}.sentBadge.bad{background:#fee2e2;border-color:#dc2626;color:#7f1d1d}';
    document.head.appendChild(s); }
  const board = document.getElementById('board');
  if(board){   // 원격실행 보드 화면: 맨 위 띠
    let el = document.getElementById('sentBadgeBox'); if(!el){ el = document.createElement('div'); el.id = 'sentBadgeBox'; board.prepend(el); }
    el.innerHTML = sentHtml(sentRead());
  } else if(typeof ctx !== 'undefined' && ctx && ctx.onDone){ try{ ctx.onDone(); }catch(_){} }   // V3: 원격 실행 칸을 다시 그림
}
// 12-22 사장님: SEND 뒤 A_3 「파일 판독」(STOCK_JUDGE) 자동 시작 — 이미 대기·실행 중이면 또 넣지 않음
async function autoJudge(){
  try{
    const q = await api({ action:'queue', n:30 });
    const busy = (q && q.queue || []).some(x => x['작업코드'] === 'STOCK_JUDGE' && ['대기', '실행중'].includes(String(x['상태'])));
    if(busy){ toast('A_3 판독이 이미 대기·실행 중입니다', 5000); return; }
    const r = await api({}, { action:'enqueue', code:'STOCK_JUDGE', params:{} });
    toast(r && r.ok ? 'A_3 판독을 자동으로 시작했습니다 — 보통 1분 안에 F_4 이름에 _판독' : '자동 판독 요청 실패 — A_3 「파일 판독」을 눌러 주세요 (' + ((r && r.error) || '') + ')', 7000);
  }catch(e){ toast('자동 판독 요청 실패 — A_3 「파일 판독」을 눌러 주세요', 7000); }
}
async function enqueueAI(){
  // 2026-10-27 사장님 확정 흐름: 업로드 뒤 자동 판독 없음 — 사진은 드라이브로 PC 에 내려가고, 판독은 A_3 「파일 판독」 버튼으로 (STOCK_AI 자동 등록 폐지)
  toast('사진을 드라이브로 올렸습니다 — 재고체크 파일을 만든 뒤 A_3 「파일 판독」을 누르면 판독합니다', 6000);
}

  // ===== 보드 원문 끝 =====

  return {
    open({ api: a, token: t, guide, onDone, toastEl }) {
      ctx = { api: a, token: t, onDone: onDone || (() => {}) };
      guidePanels = guide;
      void toastEl;
      return openCamera({ "작업코드": "STOCK_PHOTO" }, cell, statCell);
    },
  };
}
