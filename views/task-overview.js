/**
 * 任务总览 — 工作面板视图（独立标签）
 *
 * 只读插件主进程里的实时快照（ovsTasks.snapshot），渲染当前会话的：
 * 任务进度（粒子球 + 点阵）、快捷入口、审批、子智能体、待办、后台任务、会话上下文。
 *
 * 所有动作（停止任务 / 子智能体、读取任务输出、快捷入口 / 转发上下文点击）都写入主进程
 * 的命令队列，由宿主渲染层执行（ovsTasks.stopTask / stopSubagent / requestOutput / nav /
 * contextClick）。点击上下文中的文档行或文档预览按钮时调用 ovsTasks.openPreview，由主进程
 * 排队命令、渲染层派发跨插件事件，交给独立的文档预览插件打开。
 *
 * 本视图不访问网络、不读写文件、不发起任何模型请求。
 */

const $ = (id) => document.getElementById(id);
const POLL_MS = 700;
const TICK_MS = 1000;

const els = {
  sessionBadge: $("sessionBadge"),
  openPreviewBtn: $("openPreviewBtn"),
  openPreviewLabel: $("openPreviewLabel"),
  refreshBtn: $("refreshBtn"),
  body: $("body"),
  stateView: $("stateView"),
  progressCard: $("progressCard"),
  orb: $("orb"),
  progressState: $("progressState"),
  progressSub: $("progressSub"),
  progressTime: $("progressTime"),
  dots: $("dots"),
  progressTools: $("progressTools"),
  progressCurrent: $("progressCurrent"),
  nav: $("nav"),
  approvSec: $("secApprovals"),
  subSec: $("secSubagents"),
  todoSec: $("secTodos"),
  taskSec: $("secTasks"),
  ctxSec: $("secContext"),
  todoBar: $("todoBar"),
  todoBarFill: $("todoBarFill"),
  ctxHost: $("ctxHost"),
  noSession: $("noSession"),
  toast: $("toast"),
};

const SECTIONS = {
  approvals: els.approvSec,
  subagents: els.subSec,
  todos: els.todoSec,
  tasks: els.taskSec,
  context: els.ctxSec,
};

const state = {
  snapshot: null,
  lastJson: "",
  openTaskId: null,
  expanded: { approvals: true, subagents: true, todos: true, tasks: true, context: true },
  stoppingTasks: new Set(),
  stoppingSubs: new Set(),
  ctxHtml: null,
  ctxKey: null,
  orb: null,
  dots: [],
  toastTimer: 0,
  pollTimer: 0,
  tickTimer: 0,
  unsubs: [],
  polling: false,
  bridgeError: "",
};

const ICON = {
  review:
    '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="2" width="10" height="12" rx="2"/><path d="M5.4 6h5.2M5.4 8.4h5.2M5.4 10.8h3"/></svg>',
  book:
    '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3.4A1.4 1.4 0 0 1 4.4 2H13v9.4H4.4A1.4 1.4 0 0 0 3 12.8V3.4z"/><path d="M3 12.8A1.4 1.4 0 0 1 4.4 11.4H13V14H4.4A1.4 1.4 0 0 1 3 12.8z"/><path d="M5.6 4.6h5M5.6 6.8h3.4"/></svg>',
  file:
    '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2h5l3 3v9H4z"/><path d="M9 2v3h3"/></svg>',
  terminal:
    '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="2"/><path d="M5 6.5l2 1.5-2 1.5M8.5 10h2.5"/></svg>',
  browser:
    '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="M2.6 8h10.8M8 2.4c1.7 1.7 1.7 9.5 0 11.2M8 2.4c-1.7 1.7-1.7 9.5 0 11.2"/></svg>',
  plugins:
    '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2.6a1.6 1.6 0 0 1 3.2 0V3.6h2.4a.8.8 0 0 1 .8.8v2.4h1a1.6 1.6 0 0 1 0 3.2h-1v2.4a.8.8 0 0 1-.8.8H3.6a.8.8 0 0 1-.8-.8V3.4a.8.8 0 0 1 .8-.8H6z"/></svg>',
  check:
    '<svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 6.3l2.5 2.5 5-5.6"/></svg>',
  chevron:
    '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>',
  alert:
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4l9 16H3L12 4z"/><path d="M12 10v4M12 17h.01"/></svg>',
};

const NAV_DEFS = [
  ["review", "审查", "review"],
  ["docs", "文档预览", "book"],
  ["files", "文件", "file"],
  ["terminal", "终端", "terminal"],
  ["browser", "浏览器", "browser"],
  ["plugins", "插件", "plugins"],
];

// ── 工具函数 ─────────────────────────────────────────────────────────────────

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function errorText(err) {
  if (!err) return "未知错误";
  if (typeof err === "string") return err;
  const msg = typeof err.message === "string" && err.message ? err.message : String(err);
  return msg.replace(/^Error:\s*/i, "").slice(0, 300) || "未知错误";
}

async function invoke(channel, payload = {}) {
  if (!window.pluginBridge || typeof window.pluginBridge.invoke !== "function") {
    throw new Error("pluginBridge 不可用：请从 PI-Desktop 工作面板打开此视图");
  }
  return await window.pluginBridge.invoke(channel, payload);
}

function setTheme(base) {
  if (base === "light" || base === "dark") document.documentElement.dataset.theme = base;
}

function toast(text, ms = 2400) {
  els.toast.textContent = String(text);
  els.toast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, ms);
}

function fmtElapsed(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "—";
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const two = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${two(m)}:${two(sec)}` : `${two(m)}:${two(sec)}`;
}

function shortSession(id) {
  const s = String(id || "");
  if (s.length <= 12) return s;
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

function stateText(t, status) {
  switch (status) {
    case "running":
      return t.subRunning;
    case "completed":
      return t.subCompleted;
    case "failed":
      return t.subFailed;
    case "cancelled":
      return t.subCancelled;
    case "interrupted":
      return t.subInterrupted;
    default:
      return status;
  }
}

function taskStatusText(t, task) {
  const st = String(task.state ?? "");
  const code = typeof task.exitCode === "number" ? task.exitCode : null;
  const codeSuffix = code !== null ? ` · ${t.exitCode(code)}` : "";
  if (st === "running") return t.taskRunning;
  if (st === "failed") return `${t.taskFailed}${codeSuffix}`;
  if (st === "stopped") return `${t.taskStopped}${codeSuffix}`;
  if (code !== null) return `${t.taskExited} · ${t.exitCode(code)}`;
  return st === "exited" ? t.taskExited : st;
}

const STRINGS = {
  zh: {
    approvals: "审批",
    subagents: "子智能体",
    context: "会话上下文",
    todos: "待办",
    tasks: "后台任务",
    progressStateRunning: "进行中",
    progressStateDone: "已完成",
    progressStateIdle: "待命中",
    toolCalls: (n) => `工具调用 ${n}`,
    elapsed: (t) => `用时 ${t}`,
    noSession: "暂无活动会话",
    taskRunning: "运行中",
    taskExited: "已退出",
    taskFailed: "失败",
    taskStopped: "已停止",
    exitCode: (c) => `退出码 ${c}`,
    subRunning: "运行中",
    subCompleted: "已完成",
    subFailed: "失败",
    subCancelled: "已取消",
    subInterrupted: "已中断",
    todoCompleted: "已完成",
    todoInProgress: "进行中",
    todoCancelled: "已取消",
    stop: "停止",
    stopping: "停止中",
    taskOutputLoading: "加载输出…",
    taskOutputEmpty: "暂无输出",
    taskOutputError: "读取输出失败",
    output: "输出",
    approvalHint: "在对话中处理",
    approvalKinds: { permission: "权限请求", ask: "需要回答", plan: "计划待审批" },
    docPreview: "文档预览",
    refreshed: "已刷新",
    openPreviewFailed: "无法打开文档预览（请确认已安装文档预览插件）",
    actionFailed: "操作失败",
    bridgeUnavailable: "无法连接插件主进程",
  },
  en: {
    approvals: "Approvals",
    subagents: "Subagents",
    context: "Session context",
    todos: "Todos",
    tasks: "Background tasks",
    progressStateRunning: "Working",
    progressStateDone: "Completed",
    progressStateIdle: "Idle",
    toolCalls: (n) => `Tool calls ${n}`,
    elapsed: (t) => `Elapsed ${t}`,
    noSession: "No active session",
    taskRunning: "Running",
    taskExited: "Exited",
    taskFailed: "Failed",
    taskStopped: "Stopped",
    exitCode: (c) => `exit ${c}`,
    subRunning: "Running",
    subCompleted: "Completed",
    subFailed: "Failed",
    subCancelled: "Cancelled",
    subInterrupted: "Interrupted",
    todoCompleted: "Completed",
    todoInProgress: "In progress",
    todoCancelled: "Cancelled",
    stop: "Stop",
    stopping: "Stopping",
    taskOutputLoading: "Loading output…",
    taskOutputEmpty: "No output",
    taskOutputError: "Failed to load output",
    output: "Output",
    approvalHint: "Resolve in chat",
    approvalKinds: { permission: "Permission", ask: "Question", plan: "Plan approval" },
    docPreview: "Document preview",
    refreshed: "Refreshed",
    openPreviewFailed: "Could not open Document Preview (is the plugin installed?)",
    actionFailed: "Action failed",
    bridgeUnavailable: "Cannot reach the plugin main process",
  },
};

function t() {
  const nav = String(navigator?.language ?? "").toLowerCase();
  return nav.startsWith("zh") ? STRINGS.zh : STRINGS.en;
}

// ── 粒子球 ───────────────────────────────────────────────────────────────────

function orbShape() {
  const snap = state.snapshot;
  if (!snap) return "thinking";
  const p = snap.progress || {};
  const runningSubs = (snap.subagents || []).some((x) => String(x?.status ?? "") === "running");
  const runningTasks = (snap.tasks || []).some((x) => String(x?.state ?? "") === "running");
  if (p.running || runningSubs || runningTasks) {
    if (runningSubs) return "connecting";
    if (runningTasks) return "working";
    return (p.toolCalls || 0) > 0 ? "working" : "searching";
  }
  if (p.hasMessages) return "composing";
  return "thinking";
}

function colorToRgba(value, alpha) {
  const v = String(value || "").trim();
  let r = 236;
  let g = 236;
  let b = 236;
  const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(v);
  if (m) {
    r = Number(m[1]);
    g = Number(m[2]);
    b = Number(m[3]);
  } else if (/^#[0-9a-f]{6}$/i.test(v)) {
    r = parseInt(v.slice(1, 3), 16);
    g = parseInt(v.slice(3, 5), 16);
    b = parseInt(v.slice(5, 7), 16);
  } else if (/^#[0-9a-f]{3}$/i.test(v)) {
    r = parseInt(v.slice(1, 2) + v.slice(1, 2), 16);
    g = parseInt(v.slice(2, 3) + v.slice(2, 3), 16);
    b = parseInt(v.slice(3, 4) + v.slice(3, 4), 16);
  }
  return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${Math.max(0, Math.min(1, alpha))})`;
}

function initOrb() {
  const canvas = els.orb;
  if (!canvas) return;
  const dots = [];
  const N = 92;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = i * Math.PI * (3 - Math.sqrt(5));
    dots.push({
      x: Math.cos(phi) * r,
      y,
      z: Math.sin(phi) * r,
      seed: (i * 1.61803398875) % (Math.PI * 2),
      size: 0.72 + ((i * 37) % 10) / 14,
    });
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(54 * dpr);
  canvas.height = Math.round(54 * dpr);
  let reduced = false;
  try {
    reduced = !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  } catch {
    reduced = false;
  }
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--tv-accent").trim() || "#7fd88f";
  state.orb = {
    canvas,
    ctx: canvas.getContext("2d"),
    dots,
    shape: orbShape(),
    raf: 0,
    t0: performance.now(),
    reduced,
    fg: getComputedStyle(canvas).color || "#ececec",
    accent,
  };
  drawOrbFrame(state.orb, 0);
  if (reduced) return;
  const loop = (now) => {
    const orb = state.orb;
    if (!orb) return;
    orb.raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    drawOrbFrame(orb, (now - orb.t0) / 1000);
  };
  state.orb.raf = requestAnimationFrame(loop);
}

function refreshOrbStyle() {
  const orb = state.orb;
  if (!orb) return;
  try {
    orb.fg = getComputedStyle(orb.canvas).color || orb.fg;
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--tv-accent").trim();
    if (accent) orb.accent = accent;
  } catch {
    // ignore
  }
  if (orb.reduced) drawOrbFrame(orb, 0);
}

function syncOrbShape() {
  const orb = state.orb;
  if (!orb) return;
  const shape = orbShape();
  if (orb.shape !== shape) {
    orb.shape = shape;
    refreshOrbStyle();
  }
}

function drawOrbFrame(o, time) {
  const ctx = o.ctx;
  const W = o.canvas.width;
  const H = o.canvas.height;
  if (!ctx || !W || !H) return;
  ctx.clearRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H / 2;
  const R = W * 0.35;
  const shape = o.shape;
  let speed = 0.26;
  let radius = 0.82;
  let pulse = 0;
  if (shape === "searching") {
    speed = 0.95;
    radius = 0.84;
    pulse = 0.075;
  } else if (shape === "working") {
    speed = 1.55;
    radius = 1.0;
  } else if (shape === "composing") {
    speed = 0.58;
    radius = 1.04;
    pulse = 0.03;
  } else if (shape === "connecting") {
    speed = 0.72;
    radius = 1.0;
  }
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.45);
  glow.addColorStop(0, colorToRgba(o.accent, shape === "thinking" ? 0.04 : 0.13));
  glow.addColorStop(1, colorToRgba(o.accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const rot = time * speed;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const tilt = 0.34 + (shape === "searching" ? Math.sin(time * 0.65) * 0.18 : 0);
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const pts = [];
  for (let i = 0; i < o.dots.length; i++) {
    const d = o.dots[i];
    const rr = R * radius * (1 + (pulse ? Math.sin(time * 2.2 + d.seed) * pulse : 0));
    const x1 = d.x * cosR + d.z * sinR;
    const z1 = -d.x * sinR + d.z * cosR;
    const y2 = d.y * cosT - z1 * sinT;
    const z2 = d.y * sinT + z1 * cosT;
    const persp = 1 / (1.9 - z2 * 0.55);
    pts.push({
      sx: cx + x1 * rr * persp,
      sy: cy + y2 * rr * persp,
      z: z2,
      alpha: 0.3 + Math.max(0, (z2 + 1) / 2) * 0.52,
      i,
    });
  }
  if (shape === "connecting") {
    ctx.lineWidth = Math.max(1, W * 0.008);
    for (let i = 0; i < pts.length; i += 9) {
      const a = pts[i];
      const b = pts[(i + 5) % pts.length];
      ctx.strokeStyle = colorToRgba(o.accent, 0.2 + 0.16 * Math.max(0, a.z));
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
  }
  const unit = (W / 108) * 1.35;
  for (const pt of pts) {
    const d = o.dots[pt.i];
    const highlight =
      (shape === "working" && (pt.i % 7 === 0 || Math.sin(time * 4 + d.seed) > 0.72)) ||
      (shape === "composing" && Math.sin(time * 1.6 - d.y * 3) > 0.76) ||
      (shape === "connecting" && pt.i % 9 === 0) ||
      (shape === "thinking" && pt.i % 13 === 0);
    const r = (pt.i % 9 === 0 ? 1.75 : unit) * d.size * (0.76 + 0.26 * Math.max(0, pt.z));
    ctx.beginPath();
    ctx.fillStyle = highlight ? colorToRgba(o.accent, 0.95) : colorToRgba(o.fg, pt.alpha * 0.82);
    ctx.arc(pt.sx, pt.sy, Math.max(0.7, r), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.fillStyle = shape === "thinking" ? colorToRgba(o.fg, 0.35) : colorToRgba(o.accent, 0.9);
  ctx.arc(cx, cy, Math.max(1.4, W * 0.026), 0, Math.PI * 2);
  ctx.fill();
}

// ── 静态结构 ─────────────────────────────────────────────────────────────────

function buildNav() {
  els.nav.replaceChildren();
  for (const [key, label, iconKey] of NAV_DEFS) {
    const btn = el("button", "tv-nav-btn");
    btn.type = "button";
    btn.dataset.nav = key;
    btn.title = label;
    const icon = el("span", "tv-nav-icon");
    icon.innerHTML = ICON[iconKey];
    btn.append(icon, el("span", "", label));
    btn.addEventListener("click", () => void runNav(key));
    els.nav.append(btn);
  }
}

function buildDots() {
  els.dots.replaceChildren();
  state.dots = [];
  for (let i = 0; i < 28; i++) {
    const dot = document.createElement("i");
    dot.style.setProperty("--i", String(i));
    els.dots.append(dot);
    state.dots.push(dot);
  }
}

function wireSectionHeads() {
  for (const [key, sec] of Object.entries(SECTIONS)) {
    const head = sec.querySelector(".tv-sec-head");
    if (!head) continue;
    head.addEventListener("click", () => {
      state.expanded[key] = !state.expanded[key];
      applyExpanded();
    });
  }
}

function applyExpanded() {
  for (const [key, sec] of Object.entries(SECTIONS)) {
    const open = state.expanded[key] !== false;
    sec.dataset.open = open ? "true" : "false";
    const head = sec.querySelector(".tv-sec-head");
    if (head) head.setAttribute("aria-expanded", open ? "true" : "false");
  }
}

// ── 渲染 ─────────────────────────────────────────────────────────────────────

function showState(title, desc, actions = []) {
  els.stateView.replaceChildren();
  els.stateView.hidden = false;
  const icon = el("div", "tv-state-icon");
  icon.innerHTML = ICON.alert;
  els.stateView.append(icon, el("div", "tv-state-title", title));
  if (desc) els.stateView.append(el("div", "tv-state-desc", desc));
  if (actions.length) {
    const row = el("div", "tv-state-actions");
    for (const a of actions) {
      const b = el("button", `tv-btn${a.primary ? " tv-btn-primary" : ""}`, a.label);
      b.type = "button";
      b.addEventListener("click", a.onClick);
      row.append(b);
    }
    els.stateView.append(row);
  }
}

function hideState() {
  els.stateView.hidden = true;
  els.stateView.replaceChildren();
}

function renderEmptyIfNeeded(snap) {
  if (snap && snap.sessionId) {
    els.noSession.hidden = true;
    return;
  }
  els.noSession.hidden = false;
  els.noSession.textContent = t().noSession;
}

function renderProgress(snap) {
  const tz = t();
  const p = snap.progress || {};
  const running = !!p.running;
  const hasMessages = !!p.hasMessages;
  const stateKey = running ? "running" : hasMessages ? "done" : "idle";
  els.progressState.textContent =
    stateKey === "running" ? tz.progressStateRunning : stateKey === "done" ? tz.progressStateDone : tz.progressStateIdle;
  const subs = snap.subagents || [];
  const tasks = snap.tasks || [];
  const runningSubs = subs.filter((x) => String(x?.status ?? "") === "running").length;
  const runningTasks = tasks.filter((x) => String(x?.state ?? "") === "running").length;
  const subParts = [];
  if (runningSubs) subParts.push(`${tz.subagents} ${runningSubs}`);
  if (runningTasks) subParts.push(`${tz.tasks} ${runningTasks}`);
  if (p.currentTool) subParts.push(p.currentTool);
  els.progressSub.textContent = subParts.join(" · ");
  els.progressSub.title = subParts.join(" · ");
  els.progressTools.textContent = tz.toolCalls(Number(p.toolCalls) || 0);
  els.progressCurrent.textContent = p.currentTool ? String(p.currentTool) : "";
  els.progressCurrent.title = p.currentTool ? String(p.currentTool) : "";

  const elapsed = computeElapsed(p);
  els.progressTime.textContent = Number.isFinite(elapsed) ? tz.elapsed(fmtElapsed(elapsed)) : "";

  // 点阵进度
  const todos = snap.todos || [];
  const total = todos.filter((x) => String(x?.status ?? "") !== "cancelled").length;
  const done = todos.filter((x) => String(x?.status ?? "") === "completed").length;
  let frac = 0;
  let indeterminate = false;
  if (total > 0) frac = done / total;
  else if (running) indeterminate = true;
  else if (hasMessages) frac = 1;
  els.dots.dataset.indeterminate = indeterminate ? "true" : "false";
  const lit = Math.round(frac * state.dots.length);
  for (let i = 0; i < state.dots.length; i++) {
    state.dots[i].classList.toggle("on", !indeterminate && i < lit);
  }
}

function computeElapsed(p) {
  if (!p) return NaN;
  if (Number.isFinite(p.elapsedMs) && !p.running) return Number(p.elapsedMs);
  if (p.firstTs === null || p.firstTs === undefined) {
    return Number.isFinite(p.elapsedMs) ? Number(p.elapsedMs) : NaN;
  }
  const end = p.running ? Date.now() : p.lastTs ?? p.firstTs;
  return end - p.firstTs;
}

function setSectionHead(sec, label, countText) {
  const labelEl = sec.querySelector("[data-label]");
  if (labelEl) labelEl.textContent = label;
  const countEl = sec.querySelector("[data-count]");
  if (countEl) countEl.textContent = countText ?? "";
}

function renderApprovals(snap) {
  const tz = t();
  const sec = els.approvSec;
  const list = Array.isArray(snap.approvals) ? snap.approvals : [];
  sec.hidden = list.length === 0;
  setSectionHead(sec, tz.approvals, String(list.length));
  const body = sec.querySelector("[data-body]");
  body.replaceChildren();
  for (const item of list.slice(0, 30)) {
    const row = el("div", "tv-item tv-approval");
    row.dataset.kind = String(item.kind ?? "");
    const dot = el("span", "tv-dot");
    const main = el("span", "tv-item-main");
    main.append(el("span", "tv-item-text", item.title || tz.approvalKinds[item.kind] || "审批"));
    const kind = tz.approvalKinds[item.kind] || item.kind || "";
    const detail = item.detail ? ` · ${item.detail}` : "";
    const sub = el("span", "tv-item-sub", `${kind}${detail}`);
    sub.title = `${kind}${detail}`;
    main.append(sub);
    row.append(dot, main, el("span", "tv-approval-hint", tz.approvalHint));
    body.append(row);
  }
}

function renderSubagents(snap) {
  const tz = t();
  const sec = els.subSec;
  const list = Array.isArray(snap.subagents) ? snap.subagents : [];
  sec.hidden = list.length === 0;
  setSectionHead(sec, tz.subagents, String(list.length));
  const body = sec.querySelector("[data-body]");
  body.replaceChildren();
  for (const sub of list.slice(0, 40)) {
    const status = String(sub.status ?? "");
    const row = el("div", "tv-item");
    row.dataset.state = status;
    const dot = el("span", "tv-dot");
    const main = el("span", "tv-item-main");
    const name = String(sub.agentName || sub.delegationId || "");
    const nameEl = el("span", "tv-item-text", name);
    nameEl.title = name;
    main.append(nameEl);
    const parts = [stateText(tz, status)];
    if (sub.modelId) parts.push(String(sub.modelId));
    if (status === "running" && sub.activeTool) parts.push(String(sub.activeTool));
    const subline = el("span", "tv-item-sub", parts.filter(Boolean).join(" · "));
    subline.title = subline.textContent;
    main.append(subline);
    const meta = el("span", "tv-item-meta", subagentElapsed(sub));
    if (Number.isFinite(Number(sub.startedAt)) && Number(sub.startedAt) > 0) {
      meta.dataset.subStart = String(sub.startedAt);
      meta.dataset.subCompleted = sub.completedAt ? String(sub.completedAt) : "";
      meta.dataset.subStatus = status;
    }
    row.append(dot, main, meta);
    if (status === "running" && sub.delegationId) {
      const id = String(sub.delegationId);
      const stopping = state.stoppingSubs.has(id);
      const actions = el("span", "tv-item-actions");
      const btn = el("button", "tv-row-btn", stopping ? tz.stopping : tz.stop);
      btn.type = "button";
      btn.disabled = stopping;
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        void stopSubagent(id);
      });
      actions.append(btn);
      row.append(actions);
    }
    body.append(row);
  }
}

function subagentElapsed(sub) {
  const start = Number(sub?.startedAt);
  if (!Number.isFinite(start) || start <= 0) return "";
  const status = String(sub?.status ?? "");
  let end;
  if (sub?.completedAt !== undefined && sub?.completedAt !== null && Number(sub.completedAt) > 0) {
    end = Number(sub.completedAt);
  } else if (status === "running") {
    end = Date.now();
  } else {
    return "";
  }
  if (!Number.isFinite(end) || end < start) return "";
  return fmtElapsed(end - start);
}

function renderTodos(snap) {
  const tz = t();
  const sec = els.todoSec;
  const list = Array.isArray(snap.todos) ? snap.todos : [];
  sec.hidden = list.length === 0;
  const done = list.filter((x) => String(x?.status ?? "") === "completed").length;
  const cancelled = list.filter((x) => String(x?.status ?? "") === "cancelled").length;
  const total = Math.max(0, list.length - cancelled);
  setSectionHead(sec, tz.todos, list.length ? `${Math.min(done, total)}/${total}` : "0");
  els.todoBar.hidden = list.length === 0;
  els.todoBarFill.style.width = total > 0 ? `${Math.round((done / total) * 100)}%` : "0%";
  const body = sec.querySelector("[data-body]");
  body.replaceChildren();
  for (const todo of list.slice(0, 80)) {
    const status = String(todo.status ?? "");
    const st =
      status === "completed"
        ? "completed"
        : status === "in_progress"
          ? "in_progress"
          : status === "cancelled"
            ? "cancelled"
            : "pending";
    const row = el("div", "tv-item");
    row.dataset.state = st;
    const box = el("span", "tv-todo-box");
    if (st === "completed") box.innerHTML = ICON.check;
    const text = el("span", "tv-item-text", String(todo.content ?? ""));
    text.title = text.textContent;
    const main = el("span", "tv-item-main");
    main.append(text);
    row.append(box, main);
    const metaText = st === "in_progress" ? tz.todoInProgress : st === "cancelled" ? tz.todoCancelled : "";
    if (metaText) row.append(el("span", "tv-item-meta", metaText));
    body.append(row);
  }
}

function renderTasks(snap) {
  const tz = t();
  const sec = els.taskSec;
  const list = Array.isArray(snap.tasks) ? snap.tasks : [];
  sec.hidden = list.length === 0;
  setSectionHead(sec, tz.tasks, String(list.length));
  const outputs = snap.taskOutputs && typeof snap.taskOutputs === "object" ? snap.taskOutputs : {};
  const body = sec.querySelector("[data-body]");
  body.replaceChildren();
  if (state.openTaskId !== null && !list.some((x) => String(x?.id ?? "") === state.openTaskId)) {
    state.openTaskId = null;
  }
  for (const task of list.slice(0, 40)) {
    const st = String(task.state ?? "");
    const taskId = String(task.id ?? "");
    const isOpen = state.openTaskId !== null && state.openTaskId === taskId;
    const wrap = el("div", "tv-item tv-task-item");
    wrap.dataset.state = st;
    wrap.dataset.expanded = isOpen ? "true" : "false";
    const row = el("div", "tv-task-row");
    row.setAttribute("role", "button");
    row.tabIndex = 0;
    row.setAttribute("aria-expanded", isOpen ? "true" : "false");
    const dot = el("span", "tv-dot");
    const main = el("span", "tv-item-main");
    const cmd = String(task.command ?? "").replace(/\s+/g, " ").trim() || taskId;
    const text = el("span", "tv-item-text", cmd);
    text.title = cmd;
    main.append(text, el("span", "tv-item-sub", taskStatusText(tz, task)));
    const metaMs = Number(task.elapsedMs);
    const meta = el("span", "tv-item-meta", Number.isFinite(metaMs) ? fmtElapsed(metaMs) : "");
    const chev = el("span", "tv-chevron");
    chev.innerHTML = ICON.chevron;
    row.append(dot, main, meta, chev);
    if (st === "running" && taskId) {
      const stopping = state.stoppingTasks.has(taskId);
      const actions = el("span", "tv-item-actions");
      const stopBtn = el("button", "tv-row-btn", stopping ? tz.stopping : tz.stop);
      stopBtn.type = "button";
      stopBtn.disabled = stopping;
      stopBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        void stopTask(taskId);
      });
      actions.append(stopBtn);
      row.append(actions);
    }
    const toggle = () => {
      if (!taskId) return;
      if (state.openTaskId === taskId) {
        state.openTaskId = null;
        renderTasks(state.snapshot);
        return;
      }
      state.openTaskId = taskId;
      renderTasks(state.snapshot);
      if (!(taskId in outputs)) void requestOutput(taskId);
    };
    row.addEventListener("click", toggle);
    row.addEventListener("keydown", (ev) => {
      if (ev.target !== row) return;
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        toggle();
      }
    });
    wrap.append(row);
    if (isOpen) {
      const outMeta = el("div", "tv-task-out-meta");
      outMeta.append(el("span", "", tz.output));
      wrap.append(outMeta);
      const pre = el("pre", "tv-task-out");
      pre.setAttribute("role", "log");
      pre.textContent = taskId in outputs ? outputs[taskId] || tz.taskOutputEmpty : tz.taskOutputLoading;
      wrap.append(pre);
    }
    body.append(wrap);
  }
}

function renderContext(snap) {
  const tz = t();
  const sec = els.ctxSec;
  const ctx = snap.context || {};
  const html = typeof ctx.html === "string" ? ctx.html : "";
  const has = !!ctx.hasContext && !!html;
  sec.hidden = !has;
  setSectionHead(sec, tz.context, "");
  if (!has) {
    els.ctxHost.replaceChildren();
    state.ctxHtml = null;
    state.ctxKey = null;
    return;
  }
  if (state.ctxHtml === html) return;
  const prevKey = state.ctxKey;
  state.ctxHtml = html;
  const scrollBody = els.body.scrollTop;
  els.ctxHost.innerHTML = html;
  if (prevKey && prevKey !== html) {
    // 保留外层滚动位置；上下文整体刷新时尽量不跳动
    els.body.scrollTop = scrollBody;
  } else {
    state.ctxKey = html;
  }
  state.ctxKey = html;
}

function renderAll(snap) {
  const tz = t();
  const hasSession = !!snap.sessionId;
  els.progressCard.hidden = !hasSession;
  els.nav.hidden = !hasSession;
  els.sessionBadge.hidden = !hasSession;
  els.sessionBadge.textContent = hasSession ? shortSession(snap.sessionId) : "";
  els.sessionBadge.title = hasSession ? String(snap.sessionId) : "";
  els.openPreviewLabel.textContent = tz.docPreview;

  if (!hasSession) {
    els.approvSec.hidden = true;
    els.subSec.hidden = true;
    els.todoSec.hidden = true;
    els.taskSec.hidden = true;
    els.ctxSec.hidden = true;
    renderEmptyIfNeeded(snap);
    return;
  }
  hideState();
  renderProgress(snap);
  renderApprovals(snap);
  renderSubagents(snap);
  renderTodos(snap);
  renderTasks(snap);
  renderContext(snap);
  applyExpanded();
  syncOrbShape();
}

// ── 动作 ─────────────────────────────────────────────────────────────────────

async function runNav(key) {
  if (key === "docs") {
    void openPreview("");
    return;
  }
  try {
    await invoke("ovsTasks.nav", { key });
  } catch (err) {
    toast(`${t().actionFailed}: ${errorText(err)}`);
  }
}

async function openPreview(path) {
  try {
    const args = path ? { path } : {};
    await invoke("ovsTasks.openPreview", args);
  } catch (err) {
    toast(`${t().openPreviewFailed}: ${errorText(err)}`);
  }
}

async function stopTask(id) {
  if (state.stoppingTasks.has(id)) return;
  state.stoppingTasks.add(id);
  renderTasks(state.snapshot);
  try {
    await invoke("ovsTasks.stopTask", { id });
  } catch (err) {
    toast(`${t().actionFailed}: ${errorText(err)}`);
  } finally {
    setTimeout(() => {
      state.stoppingTasks.delete(id);
      if (state.snapshot) renderTasks(state.snapshot);
    }, 900);
  }
}

async function stopSubagent(id) {
  if (state.stoppingSubs.has(id)) return;
  state.stoppingSubs.add(id);
  renderSubagents(state.snapshot);
  try {
    await invoke("ovsTasks.stopSubagent", { id });
  } catch (err) {
    toast(`${t().actionFailed}: ${errorText(err)}`);
  } finally {
    setTimeout(() => {
      state.stoppingSubs.delete(id);
      if (state.snapshot) renderSubagents(state.snapshot);
    }, 900);
  }
}

async function requestOutput(id) {
  try {
    await invoke("ovsTasks.requestOutput", { id });
  } catch (err) {
    toast(`${t().actionFailed}: ${errorText(err)}`);
  }
}

// ── 会话上下文点击转发 ───────────────────────────────────────────────────────

function onCtxClick(ev) {
  const node = ev.target instanceof Element ? ev.target.closest("[data-ovs-cid]") : null;
  if (!node || !els.ctxHost.contains(node)) return;
  ev.preventDefault();
  ev.stopPropagation();
  const doc = node.getAttribute("data-ovs-doc");
  if (doc) {
    void openPreview(doc);
    return;
  }
  const cid = node.getAttribute("data-ovs-cid") || "";
  if (!cid) return;
  void invoke("ovsTasks.contextClick", { cid }).catch((err) => {
    toast(`${t().actionFailed}: ${errorText(err)}`);
  });
}

function onCtxKeyDown(ev) {
  if (ev.key !== "Enter" && ev.key !== " ") return;
  const node = ev.target instanceof Element ? ev.target.closest("[data-ovs-cid]") : null;
  if (!node || !els.ctxHost.contains(node)) return;
  ev.preventDefault();
  onCtxClick(ev);
}

// ── 轮询快照 ─────────────────────────────────────────────────────────────────

async function pollSnapshot(force = false) {
  if (state.polling) return;
  state.polling = true;
  try {
    const snap = await invoke("ovsTasks.snapshot", {});
    state.polling = false;
    const json = JSON.stringify(snap ?? null);
    if (!force && json === state.lastJson) {
      if (state.bridgeError) {
        state.bridgeError = "";
        hideState();
      }
      return;
    }
    state.lastJson = json;
    state.snapshot = snap && typeof snap === "object" ? snap : null;
    if (!state.snapshot) return;
    renderAll(state.snapshot);
    if (force) toast(t().refreshed);
  } catch (err) {
    state.polling = false;
    const msg = errorText(err);
    if (msg !== state.bridgeError) {
      state.bridgeError = msg;
      const tz = t();
      showState(tz.bridgeUnavailable, msg, [{ label: "重试", primary: true, onClick: () => void pollSnapshot(true) }]);
      els.progressCard.hidden = true;
      els.nav.hidden = true;
      els.sessionBadge.hidden = true;
      for (const sec of Object.values(SECTIONS)) sec.hidden = true;
    }
  }
}

function tickElapsed() {
  const snap = state.snapshot;
  if (!snap || !snap.sessionId) return;
  const tz = t();
  const elapsed = computeElapsed(snap.progress || {});
  els.progressTime.textContent = Number.isFinite(elapsed) ? tz.elapsed(fmtElapsed(elapsed)) : "";
  for (const meta of els.body.querySelectorAll("[data-sub-start]")) {
    const start = Number(meta.dataset.subStart);
    const status = meta.dataset.subStatus;
    const completed = Number(meta.dataset.subCompleted || 0);
    if (!Number.isFinite(start) || start <= 0) continue;
    if (completed > 0) meta.textContent = fmtElapsed(completed - start);
    else if (status === "running") meta.textContent = fmtElapsed(Date.now() - start);
  }
}

// ── 初始化 ───────────────────────────────────────────────────────────────────

function bindEvents() {
  els.refreshBtn.addEventListener("click", () => void pollSnapshot(true));
  els.openPreviewBtn.addEventListener("click", () => void openPreview(""));
  els.ctxHost.addEventListener("click", onCtxClick);
  els.ctxHost.addEventListener("keydown", onCtxKeyDown);
  try {
    if (window.pluginBridge && typeof window.pluginBridge.on === "function") {
      const offAppearance = window.pluginBridge.on("appearance:changed", (appearance) => {
        if (appearance && typeof appearance.base === "string") {
          setTheme(appearance.base);
          refreshOrbStyle();
        }
      });
      if (typeof offAppearance === "function") state.unsubs.push(offAppearance);
    }
  } catch {
    // ignore
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void pollSnapshot();
  });
}

async function init() {
  buildDots();
  buildNav();
  wireSectionHeads();
  applyExpanded();
  bindEvents();
  initOrb();

  try {
    const app = await invoke("ovsTasks.appearance", {});
    if (app && typeof app.base === "string") {
      setTheme(app.base);
      refreshOrbStyle();
    }
  } catch {
    // prefers-color-scheme 兜底
  }

  await pollSnapshot();
  state.pollTimer = setInterval(() => {
    if (!document.hidden) void pollSnapshot();
  }, POLL_MS);
  state.tickTimer = setInterval(() => {
    if (!document.hidden) tickElapsed();
  }, TICK_MS);
}

window.addEventListener("beforeunload", () => {
  clearInterval(state.pollTimer);
  clearInterval(state.tickTimer);
  if (state.orb?.raf) cancelAnimationFrame(state.orb.raf);
  state.orb = null;
  for (const off of state.unsubs) {
    try {
      off();
    } catch {
      // ignore
    }
  }
  state.unsubs = [];
});

init().catch((err) => {
  showState(t().bridgeUnavailable, errorText(err), [{ label: "重试", primary: true, onClick: () => location.reload() }]);
});
