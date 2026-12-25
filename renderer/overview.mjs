/**
 * 会话概览侧栏 — 渲染层模块
 *
 * 参考 Codex / agy-powertools 的右侧「概览」侧栏：在聊天区右侧注入一张独立卡片，
 * 聚合当前会话的：
 *   - 快捷入口：审查 / 文件 / 终端 / 浏览器 / 插件
 *   - 子智能体（window.piDesktop.invoke → subagentsList）
 *   - 待办（todosGet）
 *   - 后台任务（backgroundTasksList，按当前会话过滤）
 *   - 任务进度（sessionGet：状态 / 工具调用次数 / 用时）
 *
 * 会话 id 来自 DOM：`.session-pane[data-visible="true"]` 的 data-session-pane 属性。
 * 只读：不联网、不读写文件、不触碰供应商密钥，只模拟点击宿主已有的按钮。
 */

const STYLE_ATTR = "data-ovs-style";
const STORAGE_KEY = "pi.overviewSidebar.collapsed";
const WIDTH_KEY = "pi.overviewSidebar.width";
const MIN_WIDTH = 240;
const MAX_WIDTH = 560;
const REFRESH_MS = 2000;
const TICK_MS = 1000;

const ICON = {
  review:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="2" width="10" height="12" rx="2"/><path d="M5.4 6h5.2M5.4 8.4h5.2M5.4 10.8h3"/></svg>',
  file:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2h5l3 3v9H4z"/><path d="M9 2v3h3"/></svg>',
  terminal:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="2"/><path d="M5 6.5l2 1.5-2 1.5M8.5 10h2.5"/></svg>',
  browser:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="M2.6 8h10.8M8 2.4c1.7 1.7 1.7 9.5 0 11.2M8 2.4c-1.7 1.7-1.7 9.5 0 11.2"/></svg>',
  plugins:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2.6a1.6 1.6 0 0 1 3.2 0V3.6h2.4a.8.8 0 0 1 .8.8v2.4h1a1.6 1.6 0 0 1 0 3.2h-1v2.4a.8.8 0 0 1-.8.8H3.6a.8.8 0 0 1-.8-.8V3.4a.8.8 0 0 1 .8-.8H6z"/></svg>',
  book:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3.4A1.4 1.4 0 0 1 4.4 2H13v9.4H4.4A1.4 1.4 0 0 0 3 12.8V3.4z"/><path d="M3 12.8A1.4 1.4 0 0 1 4.4 11.4H13V14H4.4A1.4 1.4 0 0 1 3 12.8z"/><path d="M5.6 4.6h5M5.6 6.8h3.4"/></svg>',
  check:
    '<svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true"><circle cx="18" cy="18" r="15" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.4 3" opacity=".55"/><path d="M12 18.4l4 4 8-8.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  spinner:
    '<svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true"><circle cx="18" cy="18" r="15" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.4 3" opacity=".55"/><circle cx="18" cy="18" r="11" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="18 52"/></svg>',
  idle:
    '<svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true"><circle cx="18" cy="18" r="15" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.4 3" opacity=".55"/><circle cx="18" cy="18" r="2.4" fill="currentColor" opacity=".6"/></svg>',
  chevron:
    '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>',
  collapse:
    '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5L5 8l4.5 4.5"/></svg>',
  restore:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4h4M2.5 8h4M2.5 12h4"/><path d="M8.5 8l3-3M8.5 8l3 3"/></svg>',
};

const STRINGS = {
  zh: {
    title: "概览",
    collapse: "收起概览",
    restore: "展开概览",
    resizeLabel: "调整概览侧栏宽度",
    resizeHint: "拖拽调整宽度，双击恢复自动宽度",
    review: "审查",
    docs: "文档",
    files: "文件",
    terminal: "终端",
    browser: "浏览器",
    plugins: "插件",
    subagents: "子智能体",
    context: "会话上下文",
    todos: "待办",
    tasks: "后台任务",
    progress: "任务进度",
    running: "进行中",
    done: "已完成",
    idle: "待命中",
    toolCalls: (n) => `工具调用 ${n}`,
    elapsed: (t) => `用时 ${t}`,
    empty: "暂无",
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
    todoPending: "待办",
    todoInProgress: "进行中",
    todoCancelled: "已取消",
    stop: "停止",
    stopping: "停止中",
    taskOutputLoading: "加载输出…",
    taskOutputEmpty: "暂无输出",
    taskOutputError: "读取输出失败",
  },
  en: {
    title: "Overview",
    collapse: "Collapse overview",
    restore: "Expand overview",
    resizeLabel: "Resize overview sidebar",
    resizeHint: "Drag to resize; double-click to restore auto width",
    review: "Review",
    docs: "Docs",
    files: "Files",
    terminal: "Terminal",
    browser: "Browser",
    plugins: "Plugins",
    subagents: "Subagents",
    context: "Session context",
    todos: "Todos",
    tasks: "Background tasks",
    progress: "Progress",
    running: "Working",
    done: "Completed",
    idle: "Idle",
    toolCalls: (n) => `Tool calls ${n}`,
    elapsed: (t) => `Elapsed ${t}`,
    empty: "None",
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
    todoPending: "Pending",
    todoInProgress: "In progress",
    todoCancelled: "Cancelled",
    stop: "Stop",
    stopping: "Stopping",
    taskOutputLoading: "Loading output…",
    taskOutputEmpty: "No output",
    taskOutputError: "Failed to load output",
  },
};

const CSS = `
.ovs-root{position:fixed;z-index:8;display:flex;flex-direction:column;pointer-events:none;font-family:inherit;color:var(--ds-text-primary,#ececec)}
.ovs-card{position:relative;pointer-events:auto;display:flex;flex-direction:column;min-height:0;max-height:100%;box-sizing:border-box;background:var(--ds-bg-elevated-opaque,#1f2022);border:1px solid color-mix(in oklab,var(--ds-text-primary,#fff) 9%,transparent);border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.38);overflow:hidden}
.ovs-head{display:flex;align-items:center;gap:8px;padding:11px 10px 4px 15px;flex:0 0 auto}
.ovs-title{font-size:13px;font-weight:600;letter-spacing:.2px;color:var(--ds-text-primary,#ececec)}
.ovs-head-actions{margin-left:auto;display:inline-flex;align-items:center;gap:2px}
.ovs-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--ds-text-muted,#8a8f98);cursor:pointer}
.ovs-icon-btn:hover{background:color-mix(in oklab,currentColor 12%,transparent);color:var(--ds-text-primary,#ececec)}
.ovs-icon-btn:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:1px}
.ovs-body{min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 0 4px;scrollbar-gutter:stable}
.ovs-nav{padding:4px 6px 6px;display:flex;flex-direction:column;gap:1px}
.ovs-nav-row{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border:0;border-radius:10px;background:transparent;color:var(--ds-text-primary,#ececec);font:inherit;font-size:13px;line-height:1.2;text-align:left;cursor:pointer}
.ovs-nav-row:hover{background:color-mix(in oklab,currentColor 8%,transparent)}
.ovs-nav-row:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:-1px}
.ovs-nav-icon{display:inline-flex;color:var(--ds-text-secondary,#9da5b4);flex:0 0 auto}
.ovs-nav-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ovs-nav-chevron{display:inline-flex;color:var(--ds-text-muted,#7d828c);flex:0 0 auto;opacity:.8}
.ovs-sec{border-top:1px solid color-mix(in oklab,var(--ds-text-primary,#fff) 8%,transparent);padding:4px 6px 2px}
.ovs-sec-head{display:flex;align-items:center;gap:6px;width:100%;padding:8px 9px;border:0;border-radius:9px;background:transparent;color:var(--ds-text-primary,#ececec);font:inherit;font-size:13px;font-weight:500;line-height:1.2;text-align:left;cursor:pointer}
.ovs-sec-head:hover{background:color-mix(in oklab,currentColor 6%,transparent)}
.ovs-sec-head:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:-1px}
.ovs-sec-label{flex:0 0 auto}
.ovs-count{margin-left:2px;color:var(--ds-text-muted,#8a8f98);font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums}
.ovs-ticks{margin-left:auto;flex:0 0 auto;width:24px;height:11px;color:var(--ds-text-muted,#8a8f98);opacity:.45;background:repeating-linear-gradient(to bottom,currentColor 0 1px,transparent 1px 4px)}
.ovs-sec-body{padding:0 4px 6px 10px;display:flex;flex-direction:column;gap:2px}
.ovs-sec[data-open="false"] .ovs-sec-body{display:none}
.ovs-empty{color:var(--ds-text-muted,#8a8f98);font-size:12px;padding:2px 6px 6px}
.ovs-item{display:flex;align-items:center;gap:8px;min-width:0;padding:5px 6px;border-radius:8px;font-size:12.5px;color:var(--ds-text-secondary,#b6bac2)}
.ovs-item:hover{background:color-mix(in oklab,currentColor 6%,transparent)}
.ovs-dot{width:7px;height:7px;border-radius:999px;flex:0 0 auto;background:var(--ds-text-muted,#6b7280)}
.ovs-item[data-state="running"] .ovs-dot{background:#7fd88f;box-shadow:0 0 0 2px color-mix(in oklab,#7fd88f 25%,transparent)}
.ovs-item[data-state="failed"] .ovs-dot{background:#f87171}
.ovs-item[data-state="completed"] .ovs-dot{background:#7fd88f}
.ovs-item-text{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ovs-item-meta{flex:0 0 auto;color:var(--ds-text-muted,#8a8f98);font-size:11.5px;font-variant-numeric:tabular-nums;white-space:nowrap}
.ovs-todo-box{width:14px;height:14px;border-radius:999px;border:1.3px solid var(--ds-text-muted,#7d828c);flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;color:transparent}
.ovs-item[data-state="completed"] .ovs-todo-box{border-color:#7fd88f;background:#7fd88f;color:#15171a}
.ovs-item[data-state="completed"] .ovs-item-text{color:var(--ds-text-muted,#8a8f98);text-decoration:line-through}
.ovs-progress{padding:4px 4px 6px 4px}
.ovs-progress-main{display:flex;align-items:center;gap:11px;padding:8px 8px 4px}
.ovs-orb{width:54px;height:54px;flex:0 0 auto;display:block;color:var(--ds-text-primary,#ececec)}
.ovs-progress-state{font-size:15px;font-weight:600;letter-spacing:.1px}
.ovs-dots{display:grid;grid-template-columns:repeat(28,1fr);gap:3px;padding:0 8px 8px}
.ovs-dots i{height:4px;border-radius:999px;background:color-mix(in oklab,var(--ds-text-primary,#fff) 12%,transparent);transition:background .2s ease}
.ovs-dots i.on{background:#7fd88f}
.ovs-dots[data-indeterminate="true"] i{animation:ovs-dot-wave 1.4s ease-in-out infinite;animation-delay:calc(var(--i) * 38ms)}
@keyframes ovs-dot-wave{0%,100%{background:color-mix(in oklab,var(--ds-text-primary,#fff) 10%,transparent)}50%{background:#7fd88f}}
.ovs-progress-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:2px 8px 2px;color:var(--ds-text-secondary,#9da5b4);font-size:12px;font-variant-numeric:tabular-nums}
.ovs-progress-tools{display:inline-flex;align-items:center;gap:4px}
.ovs-progress-tools .ovs-nav-chevron{width:11px;height:11px}
.ovs-nosession{color:var(--ds-text-muted,#8a8f98);font-size:12px;padding:2px 9px 8px}
.ovs-restore{pointer-events:auto;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:1px solid color-mix(in oklab,var(--ds-text-primary,#fff) 10%,transparent);border-radius:12px;background:var(--ds-bg-elevated-opaque,#1f2022);color:var(--ds-text-secondary,#9da5b4);cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35)}
.ovs-restore:hover{color:var(--ds-text-primary,#ececec)}
.ovs-restore:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:1px}
.ovs-resize{position:absolute;left:0;top:0;bottom:0;width:8px;cursor:col-resize;z-index:3;touch-action:none;display:flex;align-items:center;justify-content:center}
.ovs-resize::after{content:"";width:2px;height:28px;border-radius:2px;background:color-mix(in oklab,var(--ds-text-primary,#fff) 20%,transparent);opacity:0;transition:opacity .15s ease}
.ovs-card:hover .ovs-resize::after,.ovs-resize:hover::after,.ovs-resize:focus-visible::after{opacity:1}
.ovs-resize:hover{background:linear-gradient(to right,color-mix(in oklab,var(--ds-text-primary,#fff) 7%,transparent),transparent)}
.ovs-resize:focus-visible{outline:none}
.session-context-surface{display:none !important}
.session-context-toggle{display:none !important}
.composer-dock .composer-stack [data-testid="task-dock"]{display:none !important}
.ovs-item-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}
.ovs-item-sub{font-size:11px;line-height:1.25;color:var(--ds-text-muted,#8a8f98);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ovs-item-actions{flex:0 0 auto;display:inline-flex;align-items:center;gap:4px}
.ovs-row-btn{display:inline-flex;align-items:center;justify-content:center;height:20px;padding:0 7px;border:1px solid color-mix(in oklab,var(--ds-text-primary,#fff) 14%,transparent);border-radius:6px;background:transparent;color:var(--ds-text-secondary,#9da5b4);font:inherit;font-size:11px;line-height:1;cursor:pointer}
.ovs-row-btn:hover{background:color-mix(in oklab,currentColor 10%,transparent);color:var(--ds-text-primary,#ececec)}
.ovs-row-btn:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:1px}
.ovs-row-btn:disabled{opacity:.5;cursor:default}
.ovs-bar{height:4px;margin:0 6px 6px 8px;border-radius:999px;background:color-mix(in oklab,var(--ds-text-primary,#fff) 9%,transparent);overflow:hidden}
.ovs-bar>i{display:block;height:100%;border-radius:999px;background:#7fd88f;transition:width .25s ease}
.ovs-item[data-state="in_progress"] .ovs-todo-box{border-color:#7ea6ff}
.ovs-item[data-state="in_progress"] .ovs-todo-box::after{content:"";width:6px;height:6px;border-radius:999px;background:#7ea6ff}
.ovs-item[data-state="in_progress"] .ovs-item-text{color:var(--ds-text-primary,#ececec);font-weight:500}
.ovs-item[data-state="cancelled"] .ovs-todo-box{opacity:.45}
.ovs-item[data-state="cancelled"] .ovs-item-text{color:var(--ds-text-muted,#8a8f98);text-decoration:line-through}
.ovs-item[data-state="running"] .ovs-dot{animation:ovs-pulse 1.4s ease-in-out infinite}
@keyframes ovs-pulse{0%,100%{opacity:1}50%{opacity:.4}}
.ovs-task-item{flex-direction:column;align-items:stretch;padding:0}
.ovs-task-item:hover{background:transparent}
.ovs-task-row{display:flex;align-items:center;gap:8px;min-width:0;padding:5px 6px;border-radius:8px;cursor:pointer}
.ovs-task-row:hover{background:color-mix(in oklab,currentColor 6%,transparent)}
.ovs-task-row:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:-1px}
.ovs-task-row .ovs-nav-chevron{transition:transform .15s ease}
.ovs-task-item[data-expanded="true"] .ovs-task-row .ovs-nav-chevron{transform:rotate(90deg)}
.ovs-task-out{margin:0 6px 6px 15px;padding:8px 9px;max-height:160px;overflow:auto;overscroll-behavior:contain;border-radius:8px;background:color-mix(in oklab,#000 28%,transparent);color:var(--ds-text-secondary,#b6bac2);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:1.45;white-space:pre-wrap;word-break:break-word}
.ovs-ctx-wrap{padding:0 2px 4px 4px}
.ovs-ctx-wrap .session-context-body{padding:0 2px 2px 2px;overflow:visible;max-height:none;overscroll-behavior:auto}
.ovs-sec.ovs-flash{animation:ovs-flash .9s ease-out}
@keyframes ovs-flash{0%{background:color-mix(in oklab,#526fff 22%,transparent)}100%{background:transparent}}
`;

let disposed = true;
let styleEl = null;
let root = null;
let card = null;
let refs = {};
let refreshTimer = null;
let tickTimer = null;
let layoutTimer = null;
let raf = 0;
let unsubEvents = [];
let refreshingData = false;
let layoutBusy = false;

let hostApi = null;
let collapsed = false;
let expanded = { context: true, subagents: true, todos: true, tasks: true };
let customWidth = null;
let openTaskId = null;
let taskOut = { id: null, loading: false, error: false, text: "" };
let taskOutBusy = false;
const stoppingSubagents = new Set();
const stoppingTasks = new Set();
let data = {
  sessionId: null,
  subagents: [],
  todos: [],
  tasks: [],
  toolCalls: 0,
  firstTs: null,
  lastTs: null,
  running: false,
  hasMessages: false,
  bridgeOk: false,
};

// ── 文案 / 小工具 ─────────────────────────────────────────────────────────────

function pickLocale() {
  const lang = String(document.documentElement?.lang ?? "").toLowerCase();
  if (lang.startsWith("zh")) return STRINGS.zh;
  const nav = String(navigator?.language ?? "").toLowerCase();
  return nav.startsWith("zh") ? STRINGS.zh : STRINGS.en;
}

function s() {
  return pickLocale();
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function loadCollapsed() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function saveCollapsed(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
  } catch {
    // ignore
  }
}

function loadWidth() {
  try {
    const raw = localStorage.getItem(WIDTH_KEY);
    const n = raw === null ? NaN : Number(raw);
    if (Number.isFinite(n)) return Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.round(n)));
  } catch {
    // ignore
  }
  return null;
}

function saveWidth(value) {
  try {
    localStorage.setItem(WIDTH_KEY, String(Math.round(value)));
  } catch {
    // ignore
  }
}

function getActiveSessionId() {
  const pane = document.querySelector('.session-pane[data-visible="true"]');
  const id = pane?.getAttribute("data-session-pane");
  return id && id.trim() ? id.trim() : null;
}

function bridgeInvoke(key, payload) {
  const pd = window.piDesktop;
  if (!pd || typeof pd.invoke !== "function") return Promise.reject(new Error("bridge unavailable"));
  const channel = pd.channels?.invoke?.[key] ?? key;
  return pd.invoke(channel, payload ?? {});
}

function bridgeOn(key, handler) {
  const pd = window.piDesktop;
  if (!pd || typeof pd.on !== "function") return null;
  const channel = pd.channels?.event?.[key] ?? key;
  try {
    const off = pd.on(channel, handler);
    return typeof off === "function" ? off : null;
  } catch {
    return null;
  }
}

function fmtPct() {
  return "";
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

function tsOf(msg) {
  if (!msg || typeof msg !== "object") return null;
  for (const key of ["createdAt", "timestamp", "time", "ts", "at"]) {
    const v = msg[key];
    if (typeof v === "number" && Number.isFinite(v)) return v > 1e12 ? v : v * 1000;
    if (typeof v === "string" && v.trim()) {
      const p = Date.parse(v);
      if (Number.isFinite(p)) return p;
    }
  }
  return null;
}

function countToolCalls(messages) {
  let n = 0;
  for (const m of messages) {
    if (!m || typeof m !== "object") continue;
    const role = String(m.role ?? m.type ?? "").toLowerCase();
    if (role === "tool" || role === "toolresult" || role === "tool_result") n++;
    if (Array.isArray(m.content)) {
      for (const block of m.content) {
        const t = String(block?.type ?? "").toLowerCase();
        if (t === "tool_use" || t === "tool_result" || t === "tool-call" || t === "toolcall") n++;
      }
    }
  }
  return n;
}

// ── 构建 DOM ─────────────────────────────────────────────────────────────────

function buildRoot() {
  root = el("div", "ovs-root");
  card = el("div", "ovs-card");
  card.setAttribute("role", "complementary");
  root.append(card);
  const grip = el("div", "ovs-resize");
  grip.setAttribute("role", "separator");
  grip.setAttribute("aria-orientation", "vertical");
  grip.tabIndex = 0;
  card.append(grip);
  refs.resize = grip;


  // header
  const head = el("div", "ovs-head");
  refs.title = el("span", "ovs-title");
  const actions = el("div", "ovs-head-actions");
  refs.collapseBtn = el("button", "ovs-icon-btn ovs-collapse-btn");
  refs.collapseBtn.type = "button";
  refs.collapseBtn.innerHTML = ICON.collapse;
  refs.collapseBtn.addEventListener("click", () => setCollapsed(true));
  actions.append(refs.collapseBtn);
  head.append(refs.title, actions);
  card.append(head);

  const body = el("div", "ovs-body");
  card.append(body);

  // nav
  refs.nav = el("div", "ovs-nav");
  refs.navButtons = {};
  const navDefs = [
    ["review", "review", true],
    ["docs", "book", false],
    ["files", "file", false],
    ["terminal", "terminal", false],
    ["browser", "browser", false],
    ["plugins", "plugins", true],
  ];
  for (const [key, iconKey] of navDefs) {
    const btn = el("button", "ovs-nav-row");
    btn.type = "button";
    btn.dataset.nav = key;
    const icon = el("span", "ovs-nav-icon");
    icon.innerHTML = ICON[iconKey];
    const label = el("span", "ovs-nav-label");
    const chev = el("span", "ovs-nav-chevron");
    chev.innerHTML = ICON.chevron;
    btn.append(icon, label, chev);
    btn.addEventListener("click", () => runNavAction(key));
    refs.navButtons[key] = { btn, label };
    refs.nav.append(btn);
  }
  body.append(refs.nav);

  // context section: mirrors host's .session-context-surface content
  {
    const sec = el("section", "ovs-sec ovs-sec-context");
    sec.dataset.key = "context";
    const hbtn = el("button", "ovs-sec-head");
    hbtn.type = "button";
    hbtn.setAttribute("aria-expanded", "true");
    const label = el("span", "ovs-sec-label");
    const ticks = el("span", "ovs-ticks");
    ticks.setAttribute("aria-hidden", "true");
    hbtn.append(label, ticks);
    hbtn.addEventListener("click", () => {
      expanded.context = !expanded.context;
      renderSections();
    });
    const wrap = el("div", "ovs-sec-body ovs-ctx-wrap");
    wrap.addEventListener("click", forwardCloneClick);
    sec.append(hbtn, wrap);
    refs.contextSec = sec;
    refs.contextHead = { hbtn, label };
    refs.contextClone = wrap;
    body.append(sec);
  }

  // sections: subagents / todos / tasks
  refs.sections = {};
  for (const key of ["subagents", "todos", "tasks"]) {
    const sec = el("section", "ovs-sec");
    sec.dataset.key = key;
    const hbtn = el("button", "ovs-sec-head");
    hbtn.type = "button";
    hbtn.setAttribute("aria-expanded", "false");
    const label = el("span", "ovs-sec-label");
    const count = el("span", "ovs-count");
    const ticks = el("span", "ovs-ticks");
    ticks.setAttribute("aria-hidden", "true");
    hbtn.append(label, count, ticks);
    hbtn.addEventListener("click", () => {
      expanded[key] = !expanded[key];
      renderSections();
    });
    const list = el("div", "ovs-sec-body");
    if (key === "todos") {
      const bar = el("div", "ovs-bar");
      bar.setAttribute("aria-hidden", "true");
      bar.hidden = true;
      const fill = el("i");
      bar.append(fill);
      refs.sections[key] = { sec, hbtn, label, count, list, bar, barFill: fill };
      sec.append(hbtn, bar, list);
    } else {
      refs.sections[key] = { sec, hbtn, label, count, list };
      sec.append(hbtn, list);
    }
    body.append(sec);
  }

  // progress section
  const psec = el("section", "ovs-sec");
  psec.dataset.key = "progress";
  const pbody = el("div", "ovs-progress");
  const pmain = el("div", "ovs-progress-main");
  const porb = document.createElement("canvas");
  porb.className = "ovs-orb";
  porb.width = 108;
  porb.height = 108;
  porb.setAttribute("aria-hidden", "true");
  const pstate = el("span", "ovs-progress-state");
  pmain.append(porb, pstate);
  const pdots = el("div", "ovs-dots");
  pdots.setAttribute("aria-hidden", "true");
  const pdotNodes = [];
  for (let i = 0; i < 28; i++) {
    const d = document.createElement("i");
    d.style.setProperty("--i", String(i));
    pdots.append(d);
    pdotNodes.push(d);
  }
  const pfoot = el("div", "ovs-progress-foot");
  const ptools = el("span", "ovs-progress-tools");
  const ptime = el("span", "ovs-progress-time");
  pfoot.append(ptools, ptime);
  pbody.append(pmain, pdots, pfoot);
  psec.append(pbody);
  body.append(psec);
  refs.progress = { sec: psec, orb: porb, state: pstate, dots: pdots, dotNodes: pdotNodes, tools: ptools, time: ptime };

  // no-session note
  refs.noSession = el("div", "ovs-nosession");
  body.append(refs.noSession);

  // restore button (shown when collapsed)
  refs.restoreBtn = el("button", "ovs-restore");
  refs.restoreBtn.type = "button";
  refs.restoreBtn.innerHTML = ICON.restore;
  refs.restoreBtn.addEventListener("click", () => setCollapsed(false));
  root.append(refs.restoreBtn);
}

function setCollapsed(value) {
  collapsed = !!value;
  saveCollapsed(collapsed);
  applyCollapsed();
  scheduleLayout();
}

function applyCollapsed() {
  if (!root) return;
  root.toggleAttribute("data-collapsed", collapsed);
  card.style.display = collapsed ? "none" : "";
  refs.restoreBtn.style.display = collapsed ? "" : "none";
}

function renderStaticLabels() {
  const t = s();
  refs.title.textContent = t.title;
  refs.collapseBtn.setAttribute("aria-label", t.collapse);
  refs.collapseBtn.title = t.collapse;
  refs.restoreBtn.setAttribute("aria-label", t.restore);
  refs.restoreBtn.title = t.restore;
  refs.resize.setAttribute("aria-label", t.resizeLabel);
  refs.resize.title = t.resizeHint;
  for (const key of ["review", "docs", "files", "terminal", "browser", "plugins"]) {
    refs.navButtons[key].label.textContent = t[key];
  }
  refs.sections.subagents.label.textContent = t.subagents;
  refs.sections.todos.label.textContent = t.todos;
  refs.sections.tasks.label.textContent = t.tasks;
  refs.contextHead.label.textContent = t.context;
}

function renderSections() {
  const t = s();
  if (refs.contextSec) {
    refs.contextSec.dataset.open = expanded.context ? "true" : "false";
    refs.contextHead.hbtn.setAttribute("aria-expanded", expanded.context ? "true" : "false");
  }
  refs.taskOutEl = null;

  // subagents
  {
    const sec = refs.sections.subagents;
    const list = data.subagents;
    sec.sec.hidden = list.length === 0;
    sec.count.textContent = String(list.length);
    sec.hbtn.setAttribute("aria-expanded", expanded.subagents ? "true" : "false");
    sec.sec.dataset.open = expanded.subagents ? "true" : "false";
    sec.list.textContent = "";
    if (expanded.subagents) {
      if (!list.length) sec.list.append(el("div", "ovs-empty", t.empty));
      for (const sub of list.slice(0, 30)) {
        const status = String(sub.status ?? "");
        const row = el("div", "ovs-item");
        row.dataset.state = status;
        const dot = el("span", "ovs-dot");
        const main = el("span", "ovs-item-main");
        const name = String(sub.agentName ?? sub.name ?? sub.delegationId ?? "");
        main.append(el("span", "ovs-item-text", name));
        const subParts = [subagentStatusText(t, status)];
        if (sub.modelId) subParts.push(String(sub.modelId));
        if (status === "running" && sub.activeTool) subParts.push(String(sub.activeTool));
        const subline = el("span", "ovs-item-sub", subParts.filter(Boolean).join(" · "));
        subline.title = subline.textContent;
        main.append(subline);
        const elMs = subagentElapsedMs(sub);
        const meta = el("span", "ovs-item-meta", Number.isFinite(elMs) ? fmtElapsed(elMs) : "");
        row.append(dot, main, meta);
        if (status === "running" && sub.delegationId) {
          const actions = el("span", "ovs-item-actions");
          const stopping = stoppingSubagents.has(String(sub.delegationId));
          const stopBtn = el("button", "ovs-row-btn", stopping ? t.stopping : t.stop);
          stopBtn.type = "button";
          stopBtn.disabled = stopping;
          stopBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            void stopSubagent(sub);
          });
          actions.append(stopBtn);
          row.append(actions);
        }
        sec.list.append(row);
      }
    }
  }

  // todos (merged from host task dock, rendered in Overview style)
  {
    const sec = refs.sections.todos;
    const list = data.todos;
    sec.sec.hidden = list.length === 0;
    const done = list.filter((todo) => String(todo?.status ?? "") === "completed").length;
    const cancelled = list.filter((todo) => String(todo?.status ?? "") === "cancelled").length;
    const total = Math.max(0, list.length - cancelled);
    sec.count.textContent = list.length ? `${Math.min(done, total)}/${total}` : "0";
    if (sec.bar && sec.barFill) {
      sec.bar.hidden = list.length === 0;
      sec.barFill.style.width = total > 0 ? `${Math.round((done / total) * 100)}%` : "0%";
    }
    sec.hbtn.setAttribute("aria-expanded", expanded.todos ? "true" : "false");
    sec.sec.dataset.open = expanded.todos ? "true" : "false";
    sec.list.textContent = "";
    if (expanded.todos) {
      if (!list.length) sec.list.append(el("div", "ovs-empty", t.empty));
      for (const todo of list.slice(0, 40)) {
        const status = String(todo.status ?? "");
        const state =
          status === "completed"
            ? "completed"
            : status === "in_progress"
              ? "in_progress"
              : status === "cancelled"
                ? "cancelled"
                : "pending";
        const row = el("div", "ovs-item");
        row.dataset.state = state;
        const box = el("span", "ovs-todo-box");
        if (state === "completed") {
          box.innerHTML =
            '<svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 6.3l2.5 2.5 5-5.6"/></svg>';
        }
        const text = el("span", "ovs-item-text", String(todo.content ?? todo.text ?? todo.title ?? ""));
        row.append(box, text);
        const metaText = state === "in_progress" ? t.todoInProgress : state === "cancelled" ? t.todoCancelled : "";
        if (metaText) row.append(el("span", "ovs-item-meta", metaText));
        sec.list.append(row);
      }
    }
  }

  // background tasks (merged from host task dock, rendered in Overview style)
  {
    const sec = refs.sections.tasks;
    const list = data.tasks;
    sec.sec.hidden = list.length === 0;
    sec.count.textContent = String(list.length);
    sec.hbtn.setAttribute("aria-expanded", expanded.tasks ? "true" : "false");
    sec.sec.dataset.open = expanded.tasks ? "true" : "false";
    sec.list.textContent = "";
    if (expanded.tasks) {
      if (!list.length) sec.list.append(el("div", "ovs-empty", t.empty));
      for (const task of list.slice(0, 30)) {
        const state = String(task.state ?? "");
        const taskId = String(task.id ?? "");
        const isOpen = openTaskId !== null && openTaskId === taskId;
        const wrap = el("div", "ovs-item ovs-task-item");
        wrap.dataset.state = state;
        wrap.dataset.expanded = isOpen ? "true" : "false";
        const row = el("div", "ovs-task-row");
        row.setAttribute("role", "button");
        row.tabIndex = 0;
        row.setAttribute("aria-expanded", isOpen ? "true" : "false");
        const dot = el("span", "ovs-dot");
        const main = el("span", "ovs-item-main");
        const cmd = String(task.command ?? "").replace(/\s+/g, " ").trim();
        const text = el("span", "ovs-item-text", cmd);
        text.title = cmd;
        main.append(text, el("span", "ovs-item-sub", taskStatusText(t, task)));
        const metaMs = Number(task.elapsedMs);
        const meta = el("span", "ovs-item-meta", Number.isFinite(metaMs) ? fmtElapsed(metaMs) : "");
        const chev = el("span", "ovs-nav-chevron");
        chev.innerHTML = ICON.chevron;
        row.append(dot, main, meta, chev);
        if (state === "running" && taskId) {
          const actions = el("span", "ovs-item-actions");
          const stopping = stoppingTasks.has(taskId);
          const stopBtn = el("button", "ovs-row-btn", stopping ? t.stopping : t.stop);
          stopBtn.type = "button";
          stopBtn.disabled = stopping;
          stopBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            void stopTask(task);
          });
          actions.append(stopBtn);
          row.append(actions);
        }
        const toggle = () => {
          if (!taskId) return;
          if (openTaskId === taskId) {
            openTaskId = null;
            taskOut = { id: null, loading: false, error: false, text: "" };
            renderSections();
            return;
          }
          openTaskId = taskId;
          taskOut = { id: taskId, loading: true, error: false, text: "" };
          renderSections();
          void loadTaskOutput(taskId);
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
          const pre = el("pre", "ovs-task-out");
          pre.setAttribute("role", "log");
          pre.dataset.taskOut = taskId;
          pre.textContent = taskOutputPlaceholder(t);
          refs.taskOutEl = pre;
          wrap.append(pre);
        }
        sec.list.append(wrap);
      }
    }
  }
}

function subagentElapsedMs(sub) {
  const start = Number(sub?.startedAt);
  if (!Number.isFinite(start) || start <= 0) return NaN;
  const status = String(sub?.status ?? "");
  let end;
  if (sub?.completedAt !== undefined && sub?.completedAt !== null) {
    const raw = Number(sub.completedAt);
    end = Number.isFinite(raw) && raw > 0 ? raw : NaN;
  } else if (status === "running") {
    end = Date.now();
  }
  if (!Number.isFinite(end) || end < start) return NaN;
  return end - start;
}

function taskOutputPlaceholder(t) {
  if (taskOut.loading) return t.taskOutputLoading;
  if (taskOut.error) return t.taskOutputError;
  return taskOut.text || t.taskOutputEmpty;
}

function normalizeTaskOutput(res) {
  let text = "";
  if (typeof res === "string") {
    text = res;
  } else if (res && typeof res === "object") {
    const stdout = typeof res.stdout === "string" ? res.stdout : "";
    const stderr = typeof res.stderr === "string" ? res.stderr : "";
    text = [stdout, stderr].filter(Boolean).join(stdout && stderr ? "\n" : "");
    if (!text && typeof res.output === "string") text = res.output;
  }
  if (text.length > 20000) text = `…\n${text.slice(-20000)}`;
  return text;
}

function updateTaskOutputEl() {
  if (disposed) return;
  const outEl = refs.taskOutEl;
  if (outEl && outEl.isConnected) {
    const atBottom = outEl.scrollHeight - outEl.scrollTop - outEl.clientHeight <= 24;
    outEl.textContent = taskOutputPlaceholder(s());
    if (atBottom) outEl.scrollTop = outEl.scrollHeight;
  } else if (openTaskId !== null) {
    renderSections();
  }
}

async function loadTaskOutput(id) {
  if (disposed || taskOutBusy) return;
  taskOutBusy = true;
  try {
    const res = await bridgeInvoke("backgroundTasksOutput", { id });
    if (disposed || openTaskId !== id) return;
    taskOut = { id, loading: false, error: false, text: normalizeTaskOutput(res) };
    updateTaskOutputEl();
  } catch {
    if (disposed || openTaskId !== id) return;
    taskOut = { id, loading: false, error: true, text: "" };
    updateTaskOutputEl();
  } finally {
    taskOutBusy = false;
  }
}

function maybeRefreshTaskOutput() {
  if (openTaskId === null || taskOutBusy) return;
  const task = data.tasks.find((x) => String(x?.id ?? "") === openTaskId);
  if (task && String(task.state ?? "") === "running") void loadTaskOutput(openTaskId);
}

async function stopSubagent(sub) {
  const id = String(sub?.delegationId ?? "");
  const sid = data.sessionId;
  if (!id || !sid || stoppingSubagents.has(id)) return;
  stoppingSubagents.add(id);
  renderSections();
  try {
    await bridgeInvoke("agentStopSubagents", { sessionId: sid, delegationIds: [id] });
  } catch {
    // ignore
  } finally {
    setTimeout(() => {
      stoppingSubagents.delete(id);
      if (disposed) return;
      renderSections();
      void refreshData();
    }, 600);
  }
}

async function stopTask(task) {
  const id = String(task?.id ?? "");
  if (!id || stoppingTasks.has(id)) return;
  stoppingTasks.add(id);
  renderSections();
  try {
    await bridgeInvoke("backgroundTasksStop", { id });
  } catch {
    // ignore
  } finally {
    setTimeout(() => {
      stoppingTasks.delete(id);
      if (disposed) return;
      renderSections();
      void refreshData();
    }, 600);
  }
}

function subagentStatusText(t, status) {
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
  const state = String(task.state ?? "");
  const code = typeof task.exitCode === "number" ? task.exitCode : null;
  const codeSuffix = code !== null ? ` · ${t.exitCode(code)}` : "";
  if (state === "running") return t.taskRunning;
  if (state === "failed") return `${t.taskFailed}${codeSuffix}`;
  if (state === "stopped") return `${t.taskStopped}${codeSuffix}`;
  if (code !== null) return `${t.taskExited} · ${t.exitCode(code)}`;
  return state === "exited" ? t.taskExited : state;
}

let orb = null;

function orbShapeFromData() {
  const runningSubs = data.subagents.some((x) => String(x?.status ?? "") === "running");
  const runningTasks = data.tasks.some((x) => String(x?.state ?? "") === "running");
  if (data.running || runningSubs || runningTasks) {
    if (runningSubs) return "connecting";
    if (runningTasks) return "working";
    return data.toolCalls > 0 ? "working" : "searching";
  }
  if (data.hasMessages) return "composing";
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

function initOrb(canvas) {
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
  orb = {
    canvas,
    ctx: canvas.getContext("2d"),
    dots,
    shape: orbShapeFromData(),
    raf: 0,
    t0: performance.now(),
    reduced,
    fg: getComputedStyle(canvas).color || "#ececec",
    accent: "#7fd88f",
  };
  drawOrbFrame(orb, 0);
  if (orb.reduced) return;
  const loop = (now) => {
    if (!orb || disposed) return;
    orb.raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    drawOrbFrame(orb, (now - orb.t0) / 1000);
  };
  orb.raf = requestAnimationFrame(loop);
}

function destroyOrb() {
  if (orb?.raf) cancelAnimationFrame(orb.raf);
  orb = null;
}

function updateOrb() {
  if (!orb) return;
  const shape = orbShapeFromData();
  if (orb.shape !== shape) {
    orb.shape = shape;
    try {
      orb.fg = getComputedStyle(orb.canvas).color || orb.fg;
    } catch {
      // ignore
    }
    if (orb.reduced) drawOrbFrame(orb, 0);
  }
}

function drawOrbFrame(o, t) {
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

  const rot = t * speed;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const tilt = 0.34 + (shape === "searching" ? Math.sin(t * 0.65) * 0.18 : 0);
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const pts = [];
  for (let i = 0; i < o.dots.length; i++) {
    const d = o.dots[i];
    const rr = R * radius * (1 + (pulse ? Math.sin(t * 2.2 + d.seed) * pulse : 0));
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
      (shape === "working" && (pt.i % 7 === 0 || Math.sin(t * 4 + d.seed) > 0.72)) ||
      (shape === "composing" && Math.sin(t * 1.6 - d.y * 3) > 0.76) ||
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

function renderDotMatrix() {
  const p = refs.progress;
  if (!p?.dotNodes?.length) return;
  const total = data.todos.filter((x) => String(x?.status ?? "") !== "cancelled").length;
  const done = data.todos.filter((x) => String(x?.status ?? "") === "completed").length;
  let frac = 0;
  let indeterminate = false;
  if (total > 0) frac = done / total;
  else if (data.running) indeterminate = true;
  else if (data.hasMessages) frac = 1;
  p.dots.dataset.indeterminate = indeterminate ? "true" : "false";
  const M = p.dotNodes.length;
  const lit = Math.round(frac * M);
  for (let i = 0; i < M; i++) {
    p.dotNodes[i].classList.toggle("on", !indeterminate && i < lit);
  }
}

function renderProgress() {
  const t = s();
  const p = refs.progress;
  const running = data.running;
  const state = running ? "running" : data.hasMessages ? "done" : "idle";
  p.state.textContent = state === "running" ? t.running : state === "done" ? t.done : t.idle;
  p.tools.textContent = t.toolCalls(data.toolCalls);
  // decorative chevron
  const chev = el("span", "ovs-nav-chevron");
  chev.innerHTML = ICON.chevron;
  p.tools.append(chev);
  const elapsed = elapsedMs();
  p.time.textContent = t.elapsed(fmtElapsed(elapsed));
  refs.noSession.style.display = data.sessionId ? "none" : "";
  refs.noSession.textContent = data.sessionId ? "" : t.noSession;
  renderDotMatrix();
  updateOrb();
}

function elapsedMs() {
  if (data.firstTs === null) return NaN;
  const end = data.running ? Date.now() : data.lastTs ?? data.firstTs;
  return end - data.firstTs;
}

function renderAll() {
  renderStaticLabels();
  renderSections();
  renderProgress();
  syncContextClone();
}

// ── 定位（贴在聊天区右侧，避让会话上下文与输入框） ─────────────────────────────

function scheduleLayout() {
  if (disposed) return;
  layout();
}

function layout() {
  if (!root) return;
  const surface = document.querySelector(".chat-surface");
  if (!surface) {
    root.style.display = "none";
    return;
  }
  const sRect = surface.getBoundingClientRect();
  if (sRect.width < 120 || sRect.height < 120) {
    root.style.display = "none";
    return;
  }
  root.style.display = "";
  const cs = getComputedStyle(surface);
  const toolbar = parseFloat(cs.getPropertyValue("--ds-toolbar-height")) || 46;
  const banner = parseFloat(cs.getPropertyValue("--update-banner-offset")) || 0;
  const chatMax = parseFloat(cs.getPropertyValue("--chat-content-max-width")) || 760;

  let top = sRect.top + toolbar + 12 + banner;
  let ctxRect = null;
  const ctx = document.querySelector(".session-context-surface");
  if (ctx && !ctx.hidden && ctx.getClientRects().length > 0) {
    const r = ctx.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      ctxRect = r;
      top = Math.max(top, r.bottom + 10);
    }
  }

  let width;
  if (customWidth !== null) {
    width = customWidth;
  } else {
    width = (sRect.width - chatMax) / 2 - 28;
    width = Math.max(280, Math.min(410, width));
    if (ctxRect && ctxRect.width > 0) width = Math.max(240, Math.min(410, ctxRect.width));
  }
  const maxAllowed = Math.max(200, Math.min(MAX_WIDTH, Math.round(sRect.width - 24)));
  width = Math.max(200, Math.min(maxAllowed, Math.round(width)));

  const composer = document.querySelector(".composer-dock");
  const bottom = composer ? composer.getBoundingClientRect().top : window.innerHeight - 120;
  const maxH = Math.max(140, Math.round(bottom - top - 16));
  const left = Math.round(sRect.right - 12 - width);

  if (collapsed) {
    root.style.left = `${Math.round(sRect.right - 12 - 36)}px`;
    root.style.top = `${Math.round(top)}px`;
    root.style.width = "36px";
    root.style.maxHeight = "36px";
  } else {
    root.style.left = `${left}px`;
    root.style.top = `${Math.round(top)}px`;
    root.style.width = `${width}px`;
    root.style.maxHeight = `${maxH}px`;
  }
}

// ── 快捷入口（模拟点击宿主已有控件） ──────────────────────────────────────────

let dragState = null;

function onResizePointerDown(ev) {
  if (ev.button !== undefined && ev.button !== 0) return;
  ev.preventDefault();
  const rect = root.getBoundingClientRect();
  dragState = { pointerId: ev.pointerId, startWidth: rect.width };
  try {
    ev.currentTarget.setPointerCapture(ev.pointerId);
  } catch {
    // ignore
  }
  document.documentElement.style.cursor = "col-resize";
  window.addEventListener("pointermove", onResizePointerMove, true);
  window.addEventListener("pointerup", onResizePointerUp, true);
  window.addEventListener("pointercancel", onResizePointerUp, true);
}

function onResizePointerMove(ev) {
  if (!dragState) return;
  const surface = document.querySelector(".chat-surface");
  if (!surface) return;
  const sRect = surface.getBoundingClientRect();
  const maxW = Math.max(200, Math.min(MAX_WIDTH, Math.round(sRect.width - 24)));
  const width = Math.max(200, Math.min(maxW, Math.round(sRect.right - 12 - ev.clientX)));
  customWidth = Math.max(MIN_WIDTH, width);
  scheduleLayout();
  ev.preventDefault();
}

function onResizePointerUp() {
  if (!dragState) return;
  const surface = document.querySelector(".chat-surface");
  const sRect = surface ? surface.getBoundingClientRect() : null;
  const maxW = sRect ? Math.max(200, Math.min(MAX_WIDTH, Math.round(sRect.width - 24))) : MAX_WIDTH;
  if (customWidth !== null) {
    customWidth = Math.max(MIN_WIDTH, Math.min(maxW, customWidth));
    saveWidth(customWidth);
  }
  endResizeDrag();
  scheduleLayout();
}

function endResizeDrag() {
  if (!dragState) return;
  dragState = null;
  document.documentElement.style.cursor = "";
  window.removeEventListener("pointermove", onResizePointerMove, true);
  window.removeEventListener("pointerup", onResizePointerUp, true);
  window.removeEventListener("pointercancel", onResizePointerUp, true);
}

function onResizeDoubleClick(ev) {
  ev.preventDefault();
  customWidth = null;
  try {
    localStorage.removeItem(WIDTH_KEY);
  } catch {
    // ignore
  }
  scheduleLayout();
}

function onResizeKeyDown(ev) {
  if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
  ev.preventDefault();
  const surface = document.querySelector(".chat-surface");
  const sRect = surface ? surface.getBoundingClientRect() : null;
  const maxW = sRect ? Math.max(200, Math.min(MAX_WIDTH, Math.round(sRect.width - 24))) : MAX_WIDTH;
  const current = customWidth !== null ? customWidth : Math.round(root.getBoundingClientRect().width) || 320;
  const next = Math.max(MIN_WIDTH, Math.min(maxW, current + (ev.key === "ArrowLeft" ? 24 : -24)));
  customWidth = next;
  saveWidth(next);
  scheduleLayout();
}

let lastCtxHtml = null;

function syncContextClone() {
  if (disposed || !refs.contextSec || !refs.contextClone) return;
  const hostBody = document.querySelector(".session-context-surface .session-context-body");
  if (!hostBody) {
    refs.contextSec.hidden = true;
    if (lastCtxHtml !== null) {
      lastCtxHtml = null;
      refs.contextClone.textContent = "";
    }
    return;
  }
  refs.contextSec.hidden = false;
  const html = hostBody.innerHTML;
  if (html === lastCtxHtml && refs.contextClone.firstChild) return;
  lastCtxHtml = html;
  const clone = hostBody.cloneNode(true);
  clone.classList.add("ovs-ctx-clone");
  clone.removeAttribute("id");
  for (const n of clone.querySelectorAll("[id]")) n.removeAttribute("id");
  for (const n of clone.querySelectorAll("[aria-controls],[aria-labelledby],[aria-describedby]")) {
    n.removeAttribute("aria-controls");
    n.removeAttribute("aria-labelledby");
    n.removeAttribute("aria-describedby");
  }
  refs.contextClone.textContent = "";
  refs.contextClone.append(clone);
}

function docPathFromContextRow(row) {
  if (!row) return null;
  try {
    const isRow = row.classList?.contains("session-context-row") || !!row.querySelector?.(".session-context-text");
    if (!isRow) return null;
    const candidates = [];
    const hint = typeof row.getAttribute === "function" ? row.getAttribute("title") || "" : "";
    if (hint.includes(" · ")) candidates.push(hint.split(" · ").pop());
    if (hint) candidates.push(hint);
    const textEl = row.querySelector ? row.querySelector(".session-context-text > span") : null;
    if (textEl?.textContent) candidates.push(textEl.textContent.trim());
    for (let c of candidates) {
      c = String(c || "")
        .trim()
        .replace(/^["'“”]+|["'“”]+$/g, "");
      if (!c) continue;
      const normalized = c.replace(/\\/g, "/");
      if (/\.(pdf|docx?|xlsx?|csv|tsv|md|markdown|txt|odt|rtf|pptx?)$/i.test(normalized)) {
        return normalized;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function forwardCloneToHost(target, clone) {
  const hostBody = document.querySelector(".session-context-surface .session-context-body");
  if (!hostBody) return;
  const path = [];
  let node = target;
  while (node && node !== clone) {
    const parent = node.parentNode;
    if (!parent) return;
    path.push(Array.prototype.indexOf.call(parent.childNodes, node));
    node = parent;
  }
  let orig = hostBody;
  for (let i = path.length - 1; i >= 0; i--) {
    orig = orig.childNodes[path[i]];
    if (!orig) return;
  }
  if (typeof orig.click === "function") orig.click();
  else orig.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  setTimeout(() => syncContextClone(), 60);
}

function forwardCloneClick(ev) {
  const target = ev.target instanceof Element
    ? ev.target.closest("button,[role='button'],[role='menuitem'],[role='menuitemradio'],a,[data-action],summary")
    : null;
  if (!target) return;
  const clone = refs.contextClone?.firstElementChild;
  if (!clone || !clone.contains(target)) return;
  const docPath = docPathFromContextRow(target);
  if (docPath) {
    ev.preventDefault();
    ev.stopPropagation();
    void openPreviewView(docPath).then((ok) => {
      if (!ok) forwardCloneToHost(target, clone);
    });
    return;
  }
  ev.preventDefault();
  ev.stopPropagation();
  forwardCloneToHost(target, clone);
}

async function openPreviewView(path) {
  if (!hostApi || typeof hostApi.dispatch !== "function") return false;
  try {
    const args = path ? { path } : {};
    const res = await hostApi.dispatch("plugin.call", { method: "openPreview", args });
    return !(res && res.ok === false);
  } catch (err) {
    console.warn("[overview-sidebar] openPreview failed", err);
    return false;
  }
}

function focusContextSection() {
  if (!refs.contextSec || refs.contextSec.hidden) {
    flashContextCard();
    return;
  }
  if (!expanded.context) {
    expanded.context = true;
    renderSections();
  }
  try {
    refs.contextSec.classList.remove("ovs-flash");
    void refs.contextSec.offsetWidth;
    refs.contextSec.classList.add("ovs-flash");
  } catch {
    // ignore
  }
  try {
    refs.contextSec.scrollIntoView({ block: "nearest" });
  } catch {
    // ignore
  }
}

function findWorkTab(re) {
  const tabs = [...document.querySelectorAll(".work-panel-tab-button")];
  return (
    tabs.find((btn) => {
      const label = btn.querySelector(".work-panel-tab-label")?.textContent || btn.textContent || "";
      return re.test(label) || re.test(btn.title || "");
    }) || null
  );
}

function openWorkTool(re) {
  const existing = findWorkTab(re);
  if (existing) {
    existing.click();
    return;
  }
  const tryLaunch = (tries = 0) => {
    const newTab = document.querySelector(".work-panel-new-tab");
    if (!newTab) {
      if (tries === 0) {
        const toggle = [...document.querySelectorAll("button")].find((b) =>
          /toggle side panel|work panel|工作面板|侧边面板/i.test(
            `${b.getAttribute("aria-label") || ""} ${b.title || ""}`,
          ),
        );
        if (toggle) {
          toggle.click();
          setTimeout(() => tryLaunch(1), 260);
        }
      }
      return;
    }
    newTab.click();
    setTimeout(() => {
      const rows = [...document.querySelectorAll(".work-panel-launcher-row")];
      const row = rows.find((r) => re.test(r.textContent || ""));
      if (row) {
        row.click();
      } else {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      }
    }, 140);
  };
  tryLaunch();
}

function flashContextCard() {
  const cardEl = document.querySelector(".session-context-surface");
  if (!cardEl) return false;
  try {
    cardEl.animate(
      [
        { boxShadow: "0 0 0 2px #526fff" },
        { boxShadow: "0 0 0 0 rgba(82,111,255,0)" },
      ],
      { duration: 900, easing: "ease-out" },
    );
  } catch {
    // ignore
  }
  return true;
}

function runNavAction(key) {
  switch (key) {
    case "review": {
      openWorkTool(/审查|review|changes?|更改|diff/i);
      setTimeout(() => focusContextSection(), 200);
      break;
    }
    case "docs": {
      void openPreviewView("").then((ok) => {
        if (!ok) openWorkTool(/文档|预览|preview|office/i);
      });
      break;
    }
    case "files":
      openWorkTool(/文件|files?|file manager/i);
      break;
    case "terminal":
      openWorkTool(/终端|terminal/i);
      break;
    case "browser":
      openWorkTool(/浏览器|browser/i);
      break;
    case "plugins": {
      const nav = document.querySelector('[data-nav="plugins"]');
      if (nav) nav.click();
      break;
    }
    default:
      break;
  }
}

// ── 数据拉取 ─────────────────────────────────────────────────────────────────

function normalizeTodos(res) {
  const raw = Array.isArray(res) ? res : res?.todos ?? [];
  return Array.isArray(raw) ? raw : [];
}

function normalizeSubagents(res) {
  const raw = Array.isArray(res) ? res : res?.subagents ?? [];
  return Array.isArray(raw) ? raw : [];
}

function normalizeTasks(res) {
  const raw = Array.isArray(res) ? res : res?.tasks ?? [];
  return Array.isArray(raw) ? raw : [];
}

async function refreshData() {
  if (disposed || refreshingData) return;
  refreshingData = true;
  try {
    const sessionId = getActiveSessionId();
    const pd = window.piDesktop;
    if (!pd || typeof pd.invoke !== "function") {
      data.bridgeOk = false;
      data.sessionId = sessionId;
      renderAll();
      return;
    }
    data.bridgeOk = true;
    data.sessionId = sessionId;

    const tasksPromise = bridgeInvoke("backgroundTasksList").catch(() => null);
    const subsPromise = sessionId ? bridgeInvoke("subagentsList", { sessionId }).catch(() => null) : Promise.resolve(null);
    const todosPromise = sessionId ? bridgeInvoke("todosGet", { sessionId }).catch(() => null) : Promise.resolve(null);
    const sessPromise = sessionId
      ? bridgeInvoke("sessionGet", { sessionId, messageLimit: 200 }).catch(() => null)
      : Promise.resolve(null);

    const [tasksRes, subsRes, todosRes, sessRes] = await Promise.all([
      tasksPromise,
      subsPromise,
      todosPromise,
      sessPromise,
    ]);
    if (disposed) return;

    const subagents = sessionId ? normalizeSubagents(subsRes) : [];
    const todos = sessionId ? normalizeTodos(todosRes) : [];
    const allTasks = normalizeTasks(tasksRes);
    const tasks = sessionId
      ? allTasks.filter((task) => task && (task.sessionId === undefined || task.sessionId === sessionId))
      : [];

    const session = sessRes?.session ?? sessRes ?? null;
    const messages = Array.isArray(session?.messages) ? session.messages : [];
    let toolCalls = 0;
    let firstTs = null;
    let lastTs = null;
    for (const m of messages) {
      if (!m) continue;
      if (m.role === "tool" || (Array.isArray(m.content) && m.content.some((c) => /tool/i.test(String(c?.type ?? ""))))) {
        // counted below to avoid double counting content arrays
      }
      const ts = tsOf(m);
      if (ts !== null) {
        if (firstTs === null || ts < firstTs) firstTs = ts;
        if (lastTs === null || ts > lastTs) lastTs = ts;
      }
    }
    toolCalls = countToolCalls(messages);

    const runningSubs = subagents.some((x) => String(x?.status ?? "") === "running");
    const runningTasks = tasks.some((x) => String(x?.state ?? "") === "running");
    const domRunning =
      !!document.querySelector(".composer-stop-all-btn") ||
      !!document.querySelector(".composer-shell button[aria-label*='停止'], .composer-shell button[aria-label*='Stop']");
    const running = runningSubs || runningTasks || domRunning || session?.running === true || session?.isRunning === true;

    data.subagents = subagents;
    data.todos = todos;
    data.tasks = tasks;
    data.toolCalls = toolCalls;
    data.firstTs = firstTs;
    data.lastTs = lastTs;
    data.hasMessages = messages.length > 0;
    data.running = running;

    if (openTaskId !== null && !tasks.some((x) => String(x?.id ?? "") === openTaskId)) {
      openTaskId = null;
      taskOut = { id: null, loading: false, error: false, text: "" };
    }
    for (const id of [...stoppingSubagents]) {
      if (!subagents.some((x) => String(x?.delegationId ?? "") === id)) stoppingSubagents.delete(id);
    }
    for (const id of [...stoppingTasks]) {
      if (!tasks.some((x) => String(x?.id ?? "") === id && String(x?.state ?? "") === "running")) {
        stoppingTasks.delete(id);
      }
    }

    renderAll();
    scheduleLayout();
  } finally {
    refreshingData = false;
  }
}

// ── 生命周期 ─────────────────────────────────────────────────────────────────

export async function onLoad(api) {
  hostApi = api || null;
  disposed = false;
  collapsed = loadCollapsed();
  customWidth = loadWidth();

  styleEl = document.createElement("style");
  styleEl.setAttribute(STYLE_ATTR, "");
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);

  buildRoot();
  document.body.appendChild(root);
  applyCollapsed();
  initOrb(refs.progress.orb);
  renderAll();
  scheduleLayout();

  refs.resize.addEventListener("pointerdown", onResizePointerDown);
  refs.resize.addEventListener("dblclick", onResizeDoubleClick);
  refs.resize.addEventListener("keydown", onResizeKeyDown);
  window.addEventListener("resize", scheduleLayout);
  document.addEventListener("visibilitychange", onVisibility);

  unsubEvents = [
    bridgeOn("backgroundTasksChanged", () => void refreshData()),
    bridgeOn("subagentsChanged", () => void refreshData()),
    bridgeOn("todosChanged", () => void refreshData()),
    bridgeOn("sessionsChanged", () => void refreshData()),
    bridgeOn("plansChanged", () => void refreshData()),
  ].filter(Boolean);

  void refreshData();
  refreshTimer = setInterval(() => {
    if (!disposed) void refreshData();
  }, REFRESH_MS);
  tickTimer = setInterval(() => {
    if (disposed) return;
    renderProgress();
    syncContextClone();
    maybeRefreshTaskOutput();
    scheduleLayout();
  }, TICK_MS);
  layoutTimer = null;
}

export async function onUnload() {
  cleanup();
}

function onVisibility() {
  if (!document.hidden) void refreshData();
}

function cleanup() {
  disposed = true;
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
  if (layoutTimer) {
    clearInterval(layoutTimer);
    layoutTimer = null;
  }
  if (raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  destroyOrb();
  hostApi = null;
  window.removeEventListener("resize", scheduleLayout);
  document.removeEventListener("visibilitychange", onVisibility);
  for (const off of unsubEvents) {
    try {
      off();
    } catch {
      // ignore
    }
  }
  unsubEvents = [];
  if (refs.resize) {
    refs.resize.removeEventListener("pointerdown", onResizePointerDown);
    refs.resize.removeEventListener("dblclick", onResizeDoubleClick);
    refs.resize.removeEventListener("keydown", onResizeKeyDown);
  }
  endResizeDrag();
  if (refs.contextClone) refs.contextClone.removeEventListener("click", forwardCloneClick);
  lastCtxHtml = null;
  openTaskId = null;
  taskOut = { id: null, loading: false, error: false, text: "" };
  taskOutBusy = false;
  stoppingSubagents.clear();
  stoppingTasks.clear();
  refs.taskOutEl = null;
  if (root) {
    root.remove();
    root = null;
  }
  card = null;
  refs = {};
  if (styleEl) {
    styleEl.remove();
    styleEl = null;
  }
}
