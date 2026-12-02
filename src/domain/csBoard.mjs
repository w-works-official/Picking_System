// CS 게시판 답변 (2026-10-29 대표님 요청 — G1 CS 수집기의 [📋 게시판] 답변 고르기를 웹으로)
// 수집은 지금처럼 수집기 PC가 하고, 문의·답변안·선택은 구글 시트(Apps Script 웹앱)에 모입니다.
// 이 화면은 설치 없이 브라우저에서 문의를 보고 답변안 A~J 중에서 고르고 고치고 보류합니다.
// AI 추천은 Apps Script가 대신 부릅니다(키는 스크립트 설정에만 — 이 공개 저장소에는 없음).
// 이 파일은 화면·네트워크에 손대지 않는 순수 계산만 담당합니다(그리기는 csBoardApp.mjs).

// 대표님이 시트 스크립트를 배포한 뒤 알려주시는 웹앱 주소를 넣습니다. 비어 있으면 기능이 꺼진 상태입니다.
export const CS_BOARD_ENDPOINT = "https://script.google.com/macros/s/AKfycbxnqdvAQCrWSHO6NbmJZJQJHqH8WAwhF084t3im5lY4RIdRi7pyC0pJjD03o3ryNJxd/exec";
export const CS_BOARD_STORAGE_KEY = "system_v3_cs_board";
export const CS_BOARD_SAVE_DELAY_MS = 800; // 수집기와 같은 자동 저장 간격
export const CS_BOARD_VIEW_SIZE = 2; // 화면에 보이는 답변 칸 A·B
export const CS_BOARD_TEXT_LIMIT = 2000;

const LABELS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// 수집기 업체 이름 → 칩 색(수집기 VCOLOR와 같은 계열)
export const CS_VENDOR_COLORS = {
  스마트스토어: { bg: "#dcfce7", fg: "#166534" },
  지그재그: { bg: "#fce7f3", fg: "#9d174d" },
  에이블리: { bg: "#e0e7ff", fg: "#3730a3" },
  메이크샵: { bg: "#fef3c7", fg: "#92400e" },
};

export const CS_STATUS = {
  waiting: "미답변",
  drafted: "답변안",
  picked: "채택",
  held: "보류",
  closed: "종료",
  requested: "등록요청",
  registered: "등록완료",
};

// 수집기(g1_register.SUPPORTED)가 자동 등록할 수 있는 게시판 — 나머지는 복사·바로가기로 직접 등록
export const CS_REGISTER_SUPPORTED = ["스마트스토어|상품문의", "스마트스토어|고객문의", "메이크샵|리뷰"];   // 메이크샵 리뷰 = 시트 v10 + 웹연결 1.14
// 메이크샵 리뷰 적립금 (시트 v10): 실구매금액 × pct %, unit 원 미만 버림
export const CS_POINT_DEFAULT = { pct: 0, unit: 10, msg: "[PRODUCT_NAME] 리뷰 적립금", pctPhoto: 0, msgPhoto: "[PRODUCT_NAME] 포토리뷰 적립금", max: 30, by: "", at: "" };   // 11-27 사진 리뷰 · 글 리뷰 따로 (pct·msg = 글 리뷰)

// 웹에서 수집기 PC에 보내는 요청 종류 (시트 JOB_KINDS 와 같음)
export const CS_JOB_KINDS = {
  collect: "게시판 수집", reviews: "리뷰 수집", test: "테스트 수집", testReviews: "테스트 리뷰 수집", register: "등록",
  login: "🔑 로그인", settings: "설정 저장", apiTest: "API 연결 테스트", apiKey: "API 키 저장", tossKey: "토스 API 키", ip: "공인 IP 확인", files: "수집 파일 목록", auto: "⏰ 자동 수집",
  update: "⬆ 웹연결 업데이트",
};
// 수집기 PC에 시키는 일 (수집·등록 말고) — 로그인·설정·API·IP·파일 목록
export const CS_PC_KINDS = ["login", "settings", "apiTest", "apiKey", "tossKey", "ip", "files", "update"];
// 웹연결 업데이트: 이 저장소의 정해진 커밋 파일만 (수집기 PC가 받아서 해시를 다시 확인)
export const LINK_REPO = "w-works-official/Picking_System";
export const LINK_FILE = "docs/g1_v3_link.py";
export function linkRawUrl(commit) {
  if (!/^[0-9a-f]{40}$/.test(String(commit || ""))) throw new Error("커밋 번호가 이상합니다.");
  return `https://raw.githubusercontent.com/${LINK_REPO}/${commit}/${LINK_FILE}`;
}
export function linkVersionOf(source) {
  return (String(source || "").match(/LINK_VER = "([^"]+)"/) || [])[1] || "";
}
// 11-11 새 버전에서 바뀐 것 (g1_v3_link.py 의 LINK_NOTE = "…")
export function linkNoteOf(source) {
  return (String(source || "").match(/LINK_NOTE = "([^"]+)"/) || [])[1] || "";
}
// "1.3.1 (2026-10-29)" 끼리 비교 (앞 숫자만)
export function linkVersionNewer(latest, current) {
  const nums = (v) => String(v || "").split(" ")[0].split(".").map((n) => Number(n) || 0);
  const a = nums(latest), b = nums(current);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
}
export const CS_LOGIN_VENDORS = ["스마트스토어", "지그재그", "에이블리", "메이크샵", "토스"];   // 11-17 토스: 상품 Q&A · 리뷰는 판매자센터 로그인(토스 앱 인증)

// 간단 비밀번호로 열기 (2026-11-02, 시트 v6): 20자보다 짧으면 간단 비밀번호로 보고 시트에 긴 키를 받아 옴
export const CS_UNLOCK_MIN = 6;
export const CS_TOKEN_MIN_LONG = 20;

export function csPasswordKind(value) {
  const text = String(value ?? "").trim();
  if (!text) return "empty";
  if (text.length >= CS_TOKEN_MIN_LONG) return "token";
  return text.length >= CS_UNLOCK_MIN ? "simple" : "short";
}

export function csUnlockResult(json) {
  if (json && json.ok === true && isCsBoardTokenValid(json.token)) return String(json.token).trim();
  throw new Error(String(json?.error || "비밀번호를 확인하지 못했습니다."));
}

export function isCsBoardTokenValid(token) {
  return /^[A-Za-z0-9_-]{8,128}$/.test(String(token ?? "").trim());
}

export function draftLabel(index) {
  return index >= 0 && index < LABELS.length ? LABELS[index] : String(index + 1);
}

function text(value, limit = CS_BOARD_TEXT_LIMIT) {
  return String(value ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").slice(0, limit);
}

function line(value, limit = 300) {
  return text(value, limit).replace(/\s+/g, " ").trim();
}

function httpsUrl(value) {
  const url = String(value ?? "").trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(url) ? url : "";
}

function list(value) {
  return Array.isArray(value) ? value : [];
}

export function emptyChoice() {
  return { pick: -1, view: [], edits: {}, hold: false };
}

// 시트에 저장된 선택 값 정리 — 이상한 값은 버리고 기본값으로
export function normalizeChoice(raw, draftCount = Infinity) {
  const choice = emptyChoice();
  if (!raw || typeof raw !== "object") return choice;
  const inRange = (n) => Number.isInteger(n) && n >= 0 && n < draftCount;
  const pick = Number(raw.pick);
  choice.pick = inRange(pick) ? pick : -1;
  choice.view = [...new Set(list(raw.view).map(Number).filter(inRange))].slice(0, CS_BOARD_VIEW_SIZE);
  for (const [key, value] of Object.entries(raw.edits && typeof raw.edits === "object" ? raw.edits : {})) {
    const index = Number(key);
    if (inRange(index)) choice.edits[index] = text(value);
  }
  choice.hold = raw.hold === true;
  if (choice.hold) choice.pick = -1;
  return choice;
}

export function csStatusOf({ closed = false, drafts = [], choice = emptyChoice(), reg = null } = {}) {
  if (reg?.state === "완료") return CS_STATUS.registered;
  if (closed) return CS_STATUS.closed;
  if (reg?.state === "요청") return CS_STATUS.requested;
  if (choice.hold) return CS_STATUS.held;
  if (choice.pick >= 0) return CS_STATUS.picked;
  return drafts.length ? CS_STATUS.drafted : CS_STATUS.waiting;
}

// 시트 응답 한 줄 → 화면용 문의 1건
export function normalizeCsRow(raw = {}) {
  const inquiry = raw.inquiry && typeof raw.inquiry === "object" ? raw.inquiry : {};
  const drafts = list(raw.drafts)
    .map((draft) => ({
      text: text(typeof draft === "string" ? draft : draft?.text),
      from: line(typeof draft === "string" ? "" : draft?.from, 20) || "수집",
    }))
    .filter((draft) => draft.text.trim());
  const choice = normalizeChoice(raw.choice, drafts.length);
  const closed = raw.closed === true;
  const reg = raw.reg && typeof raw.reg === "object" && ["요청", "완료", "확인 필요", "건너뜀"].includes(raw.reg.state)
    ? { state: raw.reg.state, at: line(raw.reg.at, 40), note: line(raw.reg.note, 300), text: text(raw.reg.text) }
    : null;
  const board = line(raw.board, 40);
  return {
    key: line(raw.key, 200),
    vendor: line(raw.vendor, 40),
    board,
    kind: inquiry.kind === "리뷰" || board === "리뷰" ? "리뷰" : "문의",
    noReply: inquiry.noReply === true,
    id: line(raw.id, 120),
    date: line(raw.date, 40),
    product: line(raw.product, 300),
    productLink: httpsUrl(inquiry.productLink),
    productImage: httpsUrl(inquiry.productImage),
    title: line(inquiry.title, 300),
    question: text(inquiry.question, 6000),
    type: line(inquiry.type, 60),
    option: line(inquiry.option, 300),
    check: text(inquiry.check, 1000),
    link: httpsUrl(inquiry.link),
    photos: list(inquiry.photos).map(httpsUrl).filter(Boolean).slice(0, 12),
    context: list(inquiry.context).slice(-12).map((entry) => ({
      kind: line(entry?.kind, 30),
      date: line(entry?.date, 40),
      question: text(entry?.question, 3000),
      answer: text(entry?.answer, 3000),
    })),
    drafts,
    choice,
    closed,
    reg,
    version: Math.max(0, Math.trunc(Number(raw.version) || 0)),
    editor: line(raw.editor, 40),
    editedAt: line(raw.editedAt, 40),
    collectedAt: line(raw.collectedAt, 40),
    status: csStatusOf({ closed, drafts, choice, reg }),
  };
}

// 이 카드에서 더 고칠 수 없는 상태 (등록 요청 중·끝난 문의)
export function isCsRowLocked(row) {
  return row.closed || row.reg?.state === "요청" || row.reg?.state === "완료";
}

// 11-11 메이크샵 게시판(Q&A 등) = 시트 v25 + 웹연결 1.26 — 수집기 PC 가 1.26 전이면 직접 등록으로
export const CS_MS_BOARD_MIN_LINK = "1.26";
export function isRegisterSupported(row, linkVer = "") {
  if (CS_REGISTER_SUPPORTED.includes(`${row.vendor}|${row.board}`)) return true;
  if (row.vendor === "메이크샵" && row.board && row.board !== "리뷰") return !!linkVer && !linkVersionNewer(CS_MS_BOARD_MIN_LINK, linkVer);
  return false;
}

// 📤 등록 확인 창: 채택된 문의(또는 리뷰)를 자동 등록·직접 등록으로 나눔
export function registerCandidates(rows = [], kind = "문의", linkVer = "") {
  const picked = rows.filter((row) => row.kind === kind && !isCsRowLocked(row) && !row.choice.hold && row.choice.pick >= 0 && pickedText(row).trim());
  return { auto: picked.filter((row) => isRegisterSupported(row, linkVer)), manual: picked.filter((row) => !isRegisterSupported(row, linkVer)) };
}

export function normalizeCsJob(raw = {}) {
  const result = raw.result && typeof raw.result === "object" ? raw.result : {};
  return {
    id: line(raw.id, 40),
    kind: line(raw.kind, 20),
    label: CS_JOB_KINDS[raw.kind] || line(raw.kind, 20),
    status: line(raw.status, 10),
    by: line(raw.by, 40),
    at: line(raw.at, 40),
    started: line(raw.started, 40),
    ended: line(raw.ended, 40),
    pc: line(raw.pc, 60),
    message: line(result.message, 300),
    progress: result.progress === true,
    count: Number(raw.body?.count ?? (raw.body?.items || []).length) || 0,
    vendors: Array.isArray(raw.body?.vendors) ? raw.body.vendors.map((v) => line(v, 20)).slice(0, 6) : [],
    data: result.data && typeof result.data === "object" ? result.data : null,
  };
}

// 수집기 PC 일 요청 (로그인 비밀번호·API 키는 이미 잠근 값만 받음)
export function csPcPayload(kind, options = {}, editor = "") {
  if (!CS_PC_KINDS.includes(kind)) throw new Error("알 수 없는 요청입니다.");
  const out = { action: "request", kind, options: {}, editor: line(editor, 40) };
  if (kind === "login") {
    const vendors = [...new Set((options.vendors || []).filter((v) => CS_LOGIN_VENDORS.includes(v)))];
    if (!vendors.length) throw new Error("로그인할 업체를 고르세요.");
    const creds = {};
    for (const [v, c] of Object.entries(options.creds || {})) {
      if (vendors.includes(v) && /^[A-Za-z0-9_-]{100,700}$/.test(c?.id || "") && /^[A-Za-z0-9_-]{100,700}$/.test(c?.pw || "")) creds[v] = { id: c.id, pw: c.pw };
    }
    out.options = { vendors, creds, collectAfter: options.collectAfter === true };
  } else if (kind === "settings") {
    out.options = { settings: { ...(options.settings || {}) } };
  } else if (kind === "apiKey") {
    out.options = { clientId: String(options.clientId || ""), secret: String(options.secret || "") };
  } else if (kind === "tossKey") {             // 11-17 토스: 잠근 키 둘 다 또는 시험만(빈 값)
    out.options = options.access && options.secret ? { access: String(options.access), secret: String(options.secret) } : {};
  } else if (kind === "update") {
    if (!/^[0-9a-f]{64}$/.test(String(options.sha256 || ""))) throw new Error("업데이트 확인값이 없습니다.");
    out.options = { url: String(options.url || ""), sha256: String(options.sha256), ver: line(options.ver, 40) };
  }
  return out;
}

// 가장 최근에 끝난 그 종류 요청 (API 테스트·IP·파일 목록 결과 보여 주기)
export function latestJob(jobs = [], kind) {
  return jobs.find((job) => job.kind === kind && !isJobActive(job)) || null;
}

// 자동 수집 설정 화면 값 → 설정 저장 요청용
export function autoSettings({ on, hour, minute, interval }) {
  const hh = String(Math.min(23, Math.max(0, Math.trunc(Number(hour) || 0)))).padStart(2, "0");
  const mm = String(Math.min(59, Math.max(0, Math.trunc(Number(minute) || 0)))).padStart(2, "0");
  const iv = Math.min(1440, Math.max(10, Math.trunc(Number(interval) || 60)));
  return { auto_on: !!on, auto_start: `${hh}:${mm}`, interval: iv };
}

export function isJobActive(job) {
  return job.status === "대기" || job.status === "실행중";
}

// 수집기 PC 연결 프로그램 상태: 15초마다 알림 → 1분 안 = 켜짐, 5분 안 = 늦음, 그 밖 = 꺼짐
export function collectorStatus(raw = {}, nowMs = Date.now()) {
  const seen = new Date(raw?.seenAt || "").getTime();
  const ago = Number.isFinite(seen) ? Math.max(0, Math.round((nowMs - seen) / 1000)) : Infinity;
  const state = ago < 60 ? "on" : ago < 300 ? "late" : "off";
  const vendors = (info) => Object.entries(info?.vendors || {}).map(([vendor, v]) => ({ vendor: line(vendor, 20), state: line(v?.state, 20), count: Number(v?.count) || 0, note: line(v?.note, 200) }));
  return {
    state,
    ago,
    pc: line(raw?.pc, 60),
    version: line(raw?.version, 60),
    busy: raw?.busy === true,
    last: raw?.last ? { at: line(raw.last.at, 40), count: Number(raw.last.count) || 0, vendors: vendors(raw.last) } : null,
    reviewLast: raw?.reviewLast ? { at: line(raw.reviewLast.at, 40), count: Number(raw.reviewLast.count) || 0, vendors: vendors(raw.reviewLast) } : null,
    setup: normalizeCollectorSetup(raw?.setup),
  };
}

// 수집기 PC 처음 설정 상태 (연결 1.2 부터 보냄). 모르면 null — 안내창에서 "확인 못 함"
export function normalizeCollectorSetup(raw) {
  if (!raw || typeof raw !== "object") return null;
  const flag = (v) => (v === true ? true : v === false ? false : null);
  const num = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : 0);
  const list = (v) => (Array.isArray(v) ? v.map((x) => line(x, 20)).filter(Boolean).slice(0, 6) : []);
  return {
    dir: line(raw.dir, 200), outDir: line(raw.outDir, 200), days: num(raw.days), reviewDays: num(raw.reviewDays), zzSlug: line(raw.zzSlug, 40),
    showBrowser: flag(raw.showBrowser), autoStart: line(raw.autoStart, 10), interval: num(raw.interval),
    vendors: list(raw.vendors), reviewVendors: list(raw.reviewVendors),
    loginOk: flag(raw.loginOk), api: line(raw.api, 10), claude: flag(raw.claude), parts: flag(raw.parts), icon: flag(raw.icon),
    autostart: flag(raw.autostart), bg: flag(raw.bg), collector: line(raw.collector, 40), link: line(raw.link, 40),
    pubKey: /^[A-Za-z0-9_-]{300,800}$/.test(String(raw.pubKey || "")) ? String(raw.pubKey) : "",
    autoOn: flag(raw.autoOn), nextAuto: line(raw.nextAuto, 20), savedLogins: list(raw.savedLogins),
    toss: line(raw.toss, 10), tossOk: flag(raw.tossOk), tossNote: line(raw.tossNote, 200),   // 11-17 토스 키 상태 (시트 v38)
  };
}

export function csRequestPayload(kind, { vendors = [], reviewDays = 0 } = {}, editor = "") {
  if (!Object.hasOwn(CS_JOB_KINDS, kind) || kind === "register") throw new Error("알 수 없는 요청입니다.");
  const options = { vendors: [...new Set(vendors.map((v) => line(v, 20)).filter(Boolean))].slice(0, 6) };
  const days = Math.trunc(Number(reviewDays));
  if ((kind === "reviews" || kind === "testReviews") && days >= 1 && days <= 365) options.reviewDays = days;
  return { action: "request", kind, options, editor: line(editor, 40) };
}

export function csRegisterPayload(rows = [], editor = "") {
  return { action: "request", kind: "register", keys: rows.map((row) => row.key).slice(0, 100), editor: line(editor, 40) };
}

// AI 사용량: 그 달 날짜별 [{day, n, won}] + 합계
export function usageForMonth(usage = {}, year, month) {
  const prefix = `${year}-${String(month).padStart(2, "0")}-`;
  const days = Object.entries(usage || {})
    .filter(([day]) => day.startsWith(prefix))
    .map(([day, v]) => ({ day, n: Number(v?.n) || 0, won: Number(v?.won) || 0 }))
    .sort((a, b) => a.day.localeCompare(b.day));
  return { days, n: days.reduce((sum, d) => sum + d.n, 0), won: Math.round(days.reduce((sum, d) => sum + d.won, 0) * 10) / 10 };
}

export function parseCsBoardResponse(json) {
  if (!json || typeof json !== "object") throw new Error("CS 시트 응답을 읽지 못했습니다.");
  if (json.ok !== true) {
    const error = new Error(String(json.error || "CS 시트가 요청을 거절했습니다."));
    if (json.conflict) error.conflict = true;
    if (json.row) error.row = normalizeCsRow(json.row); // 충돌·종료·등록 중이면 시트의 최신 줄을 같이 돌려줌
    if (json.denied) error.denied = true;
    throw error;
  }
  const seen = new Set();
  const rows = [];
  for (const raw of list(json.rows)) {
    const row = normalizeCsRow(raw);
    if (!row.key || seen.has(row.key)) continue;
    seen.add(row.key);
    rows.push(row);
  }
  return {
    rows,
    row: json.row ? normalizeCsRow(json.row) : null,
    jobs: Array.isArray(json.jobs) ? json.jobs.map(normalizeCsJob) : null,
    job: json.job ? normalizeCsJob(json.job) : null,
    duplicate: json.duplicate === true,
    collector: json.collector ? json.collector : null,
    usage: json.usage && typeof json.usage === "object" ? json.usage : null,
    hasRows: Array.isArray(json.rows),
    aiEnabled: json.aiEnabled === true,
    point: json.point && typeof json.point === "object" ? normalizeCsPoint(json.point) : null,
    added: Math.max(0, Number(json.added) || 0),
    serverTime: line(json.serverTime, 40),
    shot: normalizeCsShot(json.shot),
    pending: json.pending === true,
  };
}

// 🧩 원격 로그인 (시트 v11): 수집기 PC 로그인 창 그림 — data:image(jpeg|png) 만
export function normalizeCsShot(raw) {
  if (!raw || typeof raw !== "object") return null;
  const image = String(raw.image || "");
  if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(image)) return null;
  return { vendor: line(raw.vendor, 20), note: line(raw.note, 200), at: line(raw.at, 40), w: Math.max(0, Number(raw.w) || 0), h: Math.max(0, Number(raw.h) || 0), image };
}

// 화면에서 누른 자리 → 수집기 PC 창 좌표 (그림이 줄어 보여도 원래 크기로)
export function csShotPoint(offsetX, offsetY, shownW, shownH, naturalW, naturalH) {
  if (!(shownW > 0 && shownH > 0 && naturalW > 0 && naturalH > 0)) return null;
  const x = Math.round((offsetX * naturalW) / shownW), y = Math.round((offsetY * naturalH) / shownH);
  return x >= 0 && y >= 0 && x < naturalW && y < naturalH ? [x, y] : null;
}

// 지금 보이는 문안(고친 문안 우선)
export function draftText(row, index) {
  if (Object.hasOwn(row.choice.edits, index)) return row.choice.edits[index];
  return row.drafts[index]?.text ?? "";
}

// 내용 있는 답변안 번호들(비운 칸은 제외 — 수집기 pool 과 같음)
export function draftPool(row) {
  return row.drafts.map((_, index) => index).filter((index) => draftText(row, index).trim());
}

// 처음 보일 두 칸: 저장된 보기 → 선택한 안 포함 → 앞에서부터 채우기 (수집기와 같은 규칙)
export function initialView(row) {
  const pool = draftPool(row);
  let view = row.choice.view.filter((index) => pool.includes(index)).slice(0, CS_BOARD_VIEW_SIZE);
  const pick = row.choice.pick;
  if (pool.includes(pick) && !view.includes(pick)) view = [pick, ...view].slice(0, CS_BOARD_VIEW_SIZE);
  for (const index of pool) {
    if (view.length >= CS_BOARD_VIEW_SIZE) break;
    if (!view.includes(index)) view.push(index);
  }
  return view;
}

// ⟳ 새로고침: 그 칸만 다음 답변안으로(다른 칸에 보이는 안은 건너뜀)
export function nextDraftInView(row, view, box) {
  const pool = draftPool(row);
  if (pool.length <= 1 || box < 0 || box >= view.length) return view;
  const other = view[1 - box];
  let position = pool.indexOf(view[box]);
  for (let step = 0; step < pool.length; step += 1) {
    position = (position + 1) % pool.length;
    if (pool[position] !== other) break;
  }
  const next = [...view];
  next[box] = pool[position];
  return next;
}

export function canCycleBox(row, view) {
  const pool = draftPool(row);
  return pool.length > 2 || (pool.length === 2 && view.length === 1);
}

// 문안 고치기 — 원래 문안과 같아지면 고친 기록을 지움
export function withEdit(row, index, value) {
  const edits = { ...row.choice.edits };
  const next = text(value);
  if (next === (row.drafts[index]?.text ?? "")) delete edits[index];
  else edits[index] = next;
  return { ...row.choice, edits };
}

export function withPick(row, index) {
  return { ...row.choice, pick: index, hold: index >= 0 ? false : row.choice.hold };
}

export function withHold(row, hold) {
  return { ...row.choice, hold: Boolean(hold), pick: hold ? -1 : row.choice.pick };
}

export function pickedText(row) {
  return row.choice.pick >= 0 ? draftText(row, row.choice.pick) : "";
}

export function csSavePayload(row, choice, editor = "") {
  return {
    action: "save",
    key: row.key,
    baseVersion: row.version,
    choice: normalizeChoice(choice, row.drafts.length),
    editor: line(editor, 40),
  };
}

export function csSuggestPayload(row) {
  return { action: "suggest", key: row.key };
}

export function csBoardSummary(rows = [], kind = "문의") {
  const open = rows.filter((row) => !row.closed && (!kind || row.kind === kind));
  return {
    total: open.length,
    picked: open.filter((row) => row.status === CS_STATUS.picked).length,
    held: open.filter((row) => row.status === CS_STATUS.held).length,
    waiting: open.filter((row) => row.status === CS_STATUS.waiting || row.status === CS_STATUS.drafted).length,
  };
}

export const CS_BOARD_FILTERS = ["전체", "미선택", "채택", "보류"];

export function filterCsRows(rows = [], { vendor = "", status = "전체", search = "", kind = "문의" } = {}) {
  const needle = String(search || "").trim().toLowerCase();
  return rows.filter((row) => {
    if (kind && row.kind !== kind) return false;
    if (row.closed && row.reg?.state !== "완료") return false;
    if (vendor && row.vendor !== vendor) return false;
    if (status === "미선택" && !(row.status === CS_STATUS.waiting || row.status === CS_STATUS.drafted)) return false;
    if (status === "채택" && row.status !== CS_STATUS.picked) return false;
    if (status === "보류" && row.status !== CS_STATUS.held) return false;
    if (!needle) return true;
    return [row.product, row.question, row.title, row.id, row.board].some((value) => value.toLowerCase().includes(needle));
  });
}

// 최신 문의가 위로, 시각이 같으면 업체·번호 순
export function sortCsRows(rows = []) {
  return [...rows].sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.vendor.localeCompare(b.vendor, "ko") || a.id.localeCompare(b.id, "en", { numeric: true }));
}

export function csVendors(rows = [], kind = "문의") {
  return [...new Set(rows.filter((row) => !row.closed && (!kind || row.kind === kind)).map((row) => row.vendor).filter(Boolean))];
}

// 바로가기: 수집기가 준 글 주소 우선, 없으면 업체 관리 화면(가게 주소가 필요 없는 공통 화면만)
export function csAdminLink(row) {
  if (row.link) return row.link;
  if (row.vendor === "스마트스토어") {
    return row.board === "상품문의" ? "https://sell.smartstore.naver.com/#/comment/" : "https://sell.smartstore.naver.com/#/inquiry/";
  }
  if (row.vendor === "에이블리") {
    return /^[A-Za-z0-9_-]+$/.test(row.id) ? `https://seller-admin.a-bly.com/inquiry/${row.id}?iframe=true` : "https://my.a-bly.com/inquiry";
  }
  if (row.vendor === "지그재그") return "https://partners.kakaostyle.com/";
  if (row.vendor === "토스") return "https://shopping-seller.toss.im";
  return "";
}

export function csSavedLabel({ dirty = false, saving = false, savedAt = "", error = "" } = {}) {
  if (error) return `저장 안 됨 — ${error}`;
  if (saving) return "저장 중…";
  if (dirty) return "저장 대기";
  return savedAt ? `자동 저장됨 ${savedAt}` : "";
}

// 2026-11-03 대표님 요청: 업체별 로그인 상태 — "지난 수집"이 로그인 필요였어도 그 뒤 웹 [🔑 로그인]이 성공했으면 "해결"로 표시
// (지난 수집 결과는 다음 수집 때까지 그대로라 헷갈림). 바뀌었을 때만 메모(note)를 붙임.
function csWhen(value) {
  const text = String(value ?? "").trim();
  if (!text) return NaN;
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{1,2}:\d{2}(:\d{2})?$/.test(text)) return new Date(`${text.replace(" ", "T")}+09:00`).getTime(); // 수집기 시각 = 한국 시간
  return new Date(text).getTime();
}

function csShortTime(ms) {
  if (!Number.isFinite(ms)) return "";
  const k = new Date(ms + 9 * 3600 * 1000).toISOString();
  return `${Number(k.slice(5, 7))}/${Number(k.slice(8, 10))} ${k.slice(11, 16)}`;
}

// 2026-11-04: 메인보드 로그인 현황 — 게시판·리뷰 로그인을 함께 봄 (하나라도 풀리면 false)
//  각각: 그 뒤 로그인 요청 결과가 더 새것이면 그 결과, 아니면 지난 수집 상태 (로그인·인증 문제만 false, 그 밖의 오류는 모름)
export function csLoginBoth(vendor, { jobs = [], last = null, reviewLast = null } = {}) {
  let login = null;
  for (const job of jobs || []) {
    const res = job?.kind === "login" ? job.data?.login?.[vendor] : null;
    if (!res) continue;
    login = { ok: res.state === "ok", at: csWhen(job.ended || job.at) };
    break;
  }
  const part = (info, useLogin = true) => {
    const c = (info?.vendors || []).find((v) => v.vendor === vendor) || null;
    const at = csWhen(info?.at);
    if (useLogin && login && (!c || !Number.isFinite(at) || !Number.isFinite(login.at) || login.at >= at)) return login.ok;
    if (!c) return null;
    if (c.state === "ok") return true;
    return /로그인|인증/.test(String(c.state || "")) ? false : null;
  };
  const board = part(last, vendor !== "스마트스토어");   // 스마트스토어 게시판 = 커머스 API (판매자센터 로그인과 상관없음)
  const review = part(reviewLast);
  const ok = board === false || review === false ? false : board === true || review === true ? true : null;
  const mark = (v) => (v === true ? "✓" : v === false ? "✕" : "—");
  return { ok, board, review, text: `게시판 ${mark(board)} · 리뷰 ${mark(review)}` };
}

export function csLoginStatus(vendor, { jobs = [], last = null, saved = false } = {}) {
  const collected = (last?.vendors || []).find((v) => v.vendor === vendor) || null;
  const collectedAt = csWhen(last?.at);
  let login = null;
  for (const job of jobs || []) {   // 새 요청이 앞 (시트 recentJobs_)
    const res = job?.kind === "login" ? job.data?.login?.[vendor] : null;
    if (!res) continue;
    login = { ok: res.state === "ok", at: csWhen(job.ended || job.at), note: String(res.note || "") };
    break;
  }
  const loginNewer = login && (!Number.isFinite(collectedAt) || !Number.isFinite(login.at) || login.at >= collectedAt);
  const collectOk = collected ? collected.state === "ok" : null;
  const ok = loginNewer ? login.ok : collectOk;
  let note = "";
  if (loginNewer && collected && collectOk !== login.ok) {
    note = login.ok
      ? `지난 수집: ${collected.state} → ${csShortTime(login.at)} 로그인 ✓ (해결 — 다음 수집부터 반영)`
      : `지난 수집: ✓ → ${csShortTime(login.at)} 로그인 실패${login.note ? ` (${login.note})` : ""}`;
  }
  const text = loginNewer
    ? (login.ok ? `✓ 로그인됨 (${csShortTime(login.at)})` : `로그인 실패 (${csShortTime(login.at)})`)
    : collected ? (collectOk ? "✓ 로그인 상태 (지난 수집)" : `지난 수집: ${collected.state}`) : "수집 기록 없음";
  return { ok, resolved: ok === true || (ok === null && saved), changed: !!note, note, text, saved: !!saved };
}

// 12-02 로그 한 줄 = 머릿글 + 세부내용 (사장님: 세부내용이 머릿글만큼 눈에 띄면 정신없음 → 세부는 작고 흐리게 · 한 줄만)
//   첫 구분자(": " · " — " · " → " · " · ") 앞이 머릿글, 구분자부터가 세부. 구분자가 없거나 머릿글이 너무 길면 통째로 머릿글
export function csLogParts(message) {
  const text = String(message ?? "").replace(/\s+/g, " ").trim();
  let cut = -1;
  for (const sep of [": ", " — ", " → ", " · "]) {
    const i = text.indexOf(sep);
    if (i >= 2 && i <= 40 && (cut < 0 || i < cut)) cut = i;
  }
  return cut < 0 ? { title: text, detail: "" } : { title: text.slice(0, cut), detail: text.slice(cut) };
}

// 메이크샵 리뷰 적립금 설정 (시트 v10 point)
export function normalizeCsPoint(raw = {}) {
  const pct = Number(raw.pct);
  const unit = Math.max(1, Math.trunc(Number(raw.unit)) || CS_POINT_DEFAULT.unit);
  // 12-02 사진 리뷰 값(시트 v46 pctPhoto · msgPhoto)을 여기서 버려서, 저장해도 화면이 글 리뷰 값으로 되돌아가던 것 고침
  //   시트가 사진 값을 안 주면(옛 시트) 글 리뷰와 같게
  const rawPhoto = raw.pctPhoto;
  const pp = rawPhoto === undefined || rawPhoto === null || rawPhoto === "" ? NaN : Number(rawPhoto);
  const pctOk = pct >= 0 && pct <= 100 ? Math.round(pct * 10) / 10 : 0;
  return {
    pct: pctOk,
    unit,
    msg: line(raw.msg, 60) || CS_POINT_DEFAULT.msg,
    pctPhoto: pp >= 0 && pp <= 100 ? Math.round(pp * 10) / 10 : pctOk,
    msgPhoto: line(raw.msgPhoto, 60) || CS_POINT_DEFAULT.msgPhoto,
    max: Math.max(1, Number(raw.max) || CS_POINT_DEFAULT.max),
    by: line(raw.by, 40),
    at: line(raw.at, 40),
  };
}

// 적립금 = 실구매금액 × pct % → unit 원 미만 버림 (웹연결 1.14 와 같은 계산)
export function csPointAmount(price, pct, unit = CS_POINT_DEFAULT.unit) {
  const won = Math.max(0, Number(String(price ?? "").replace(/[^0-9.]/g, "")) || 0);
  const p = Math.max(0, Number(pct) || 0);
  if (!won || !p) return 0;
  const u = Math.max(1, Math.trunc(unit) || 1);
  const pct10 = Math.round(p * 10);                       // 소수 한 자리 → 정수 계산 (부동소수 오차 없이)
  return Math.floor(Math.floor((Math.trunc(won) * pct10) / 1000) / u) * u;
}

export function csPointPayload(set, editor = "") {
  const pct = Number(set?.pct);
  if (!(pct >= 0 && pct <= CS_POINT_DEFAULT.max)) throw new Error(`적립률은 0 ~ ${CS_POINT_DEFAULT.max}% 사이로 넣어 주세요.`);
  const out = { pct: Math.round(pct * 10) / 10, msg: String(set?.msg ?? "").trim().slice(0, 60) };
  if (set?.pctPhoto !== undefined) {
    const pp = Number(set.pctPhoto);
    if (!(pp >= 0 && pp <= CS_POINT_DEFAULT.max)) throw new Error(`사진 리뷰 적립률은 0 ~ ${CS_POINT_DEFAULT.max}% 사이로 넣어 주세요.`);
    out.pctPhoto = Math.round(pp * 10) / 10;
    out.msgPhoto = String(set?.msgPhoto ?? "").trim().slice(0, 60);
  }
  return { action: "point", set: out, editor: line(editor, 40) };
}
