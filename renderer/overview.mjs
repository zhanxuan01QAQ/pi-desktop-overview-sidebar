/**
 * 会话概览侧栏 — 渲染层模块（v0.3.0 拆分版）
 *
 * 拆分后本模块不再绘制右侧概览卡片，只做三件事：
 *  1. 在聊天区右上角放一个精简的「任务总览」按钮，点击后通过 plugin.call("openTasks")
 *     让主进程在右侧工作面板里打开独立的「任务总览」标签（views/task-overview.html）。
 *  2. 采集真实本地数据（活动会话 id、后台任务、子智能体、待办、审批、会话进度与
 *     会话上下文镜像），把快照推给主进程（plugin.call("pushTasksSnapshot")）；
 *     「任务总览」视图只读这份快照。
 *  3. 轮询主进程的命令队列（plugin.call("pollCommands")），代替视图执行只能在本窗口
 *     完成的动作：停止任务 / 停止子智能体 / 读取任务输出 / 快捷入口 / 转发上下文点击 /
 *     打开文档预览（向窗口派发 pi-document-preview:open 事件，由独立的文档预览插件接收）。
 *
 * 仍然隐藏宿主原本独立的「会话上下文」卡片与聊天框上方的任务停靠条（内容已整合进
 * 任务总览）。只读本地数据，不联网、不发模型请求、不读写文件、不触碰供应商密钥。
 */

const STYLE_ATTR = "data-ovs-style";
const REFRESH_MS = 2000;
const POLL_MS = 450;
const DOC_PREVIEW_EVENT = "pi-document-preview:open";
const DOC_PREVIEW_READY_ATTR = "data-pi-document-preview-ready";
const TICK_MS = 1000;

const ICON = {
  list: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.2h1.2M2.5 8h1.2M2.5 11.8h1.2"/><path d="M6 4.2h7.5M6 8h7.5M6 11.8h5"/></svg>',
  chevron:
    '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>',
};

const STRINGS = {
  zh: {
    open: "任务总览",
    openHint: "在右侧工作面板打开任务总览",
    running: (n) => `运行中 ${n}`,
  },
  en: {
    open: "Task overview",
    openHint: "Open Task Overview in the right work panel",
    running: (n) => `Running ${n}`,
  },
};

const CSS = `
.ovs-host-hide{display:none !important}
.session-context-surface{display:none !important}
.session-context-toggle{display:none !important}
.composer-dock .composer-stack [data-testid="task-dock"]{display:none !important}
.ovs-launch{position:fixed;z-index:9;display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 11px 0 9px;border:1px solid color-mix(in oklab,var(--ds-text-primary,#fff) 11%,transparent);border-radius:999px;background:var(--ds-bg-elevated-opaque,#1f2022);color:var(--ds-text-secondary,#b6bac2);font:inherit;font-size:12px;font-weight:500;line-height:1;letter-spacing:.1px;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.32);transition:background .15s ease,color .15s ease,border-color .15s ease,opacity .15s ease}
.ovs-launch:hover{color:var(--ds-text-primary,#ececec);border-color:color-mix(in oklab,var(--ds-text-primary,#fff) 18%,transparent)}
.ovs-launch:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:1px}
.ovs-launch-icon{display:inline-flex;align-items:center;justify-content:center;color:var(--ds-text-muted,#8a8f98)}
.ovs-launch:hover .ovs-launch-icon{color:var(--ds-text-primary,#ececec)}
.ovs-launch-label{white-space:nowrap}
.ovs-launch-badge{display:inline-flex;align-items:center;gap:4px;height:18px;padding:0 6px;border-radius:999px;background:color-mix(in oklab,#7fd88f 16%,transparent);color:#7fd88f;font-size:10.5px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.ovs-launch-badge[hidden]{display:none}
.ovs-launch-dot{width:6px;height:6px;border-radius:999px;background:#7fd88f;animation:ovs-launch-pulse 1.4s ease-in-out infinite}
@keyframes ovs-launch-pulse{0%,100%{opacity:1}50%{opacity:.35}}
@media (prefers-reduced-motion: reduce){.ovs-launch-dot{animation:none}}
`;

let disposed = true;
let styleEl = null;
let launcher = null;
let refs = {};
let refreshTimer = null;
let pollTimer = null;
let tickTimer = null;
let unsubEvents = [];
let refreshingData = false;
let pollingCommands = false;

let hostApi = null;
let lastLocale = "";

const state = {
  sessionId: null,
  bridgeOk: false,
  subagents: [],
  todos: [],
  tasks: [],
  approvals: [],
  taskOutputs: {},
  progress: {
    running: false,
    hasMessages: false,
    toolCalls: 0,
    firstTs: null,
    lastTs: null,
    elapsedMs: null,
    currentTool: "",
  },
};

// 上下文镜像：cid → 宿主原始元素（点击时转发），元素 → cid（保持稳定）
const ctxEls = new Map();
const ctxIds = new WeakMap();
let ctxSeq = 0;
const CLICKABLE_SEL =
  "button,[role='button'],[role='menuitem'],[role='menuitemradio'],a,[data-action],summary";

let lastPushedJson = "";
let lastPushAt = 0;

// ── 文案 / 小工具 ─────────────────────────────────────────────────────────────

function pickLocale() {
  const lang = String(document.documentElement?.lang ?? "").toLowerCase();
  if (lang.startsWith("zh")) return "zh";
  const nav = String(navigator?.language ?? "").toLowerCase();
  return nav.startsWith("zh") ? "zh" : "en";
}

function s() {
  return STRINGS[pickLocale()];
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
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

function currentToolName(messages) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (!m || typeof m !== "object") continue;
    if (Array.isArray(m.content)) {
      for (let j = m.content.length - 1; j >= 0; j--) {
        const block = m.content[j];
        const t = String(block?.type ?? "").toLowerCase();
        if (t === "tool_use" || t === "tool-call" || t === "toolcall") {
          const name =
            (typeof block?.name === "string" && block.name) ||
            (typeof block?.toolName === "string" && block.toolName) ||
            "";
          if (name) return name.slice(0, 80);
        }
      }
    }
    if (String(m.role ?? "").toLowerCase() === "tool") {
      const name = m.name ?? m.toolName ?? "";
      if (typeof name === "string" && name) return name.slice(0, 80);
    }
  }
  return "";
}

// ── 「任务总览」浮动按钮 ──────────────────────────────────────────────────────

function buildLauncher() {
  const btn = el("button", "ovs-launch");
  btn.type = "button";
  btn.dataset.ovsLauncher = "";
  const icon = el("span", "ovs-launch-icon");
  icon.innerHTML = ICON.list;
  const label = el("span", "ovs-launch-label");
  const badge = el("span", "ovs-launch-badge");
  badge.hidden = true;
  btn.append(icon, label, badge);
  btn.addEventListener("click", () => void openTasksView());
  refs = { icon, label, badge };
  return btn;
}

function renderLauncherLabels() {
  const t = s();
  if (!launcher) return;
  const locale = pickLocale();
  if (locale === lastLocale) return;
  lastLocale = locale;
  refs.label.textContent = t.open;
  launcher.title = t.openHint;
  launcher.setAttribute("aria-label", t.openHint);
  updateLauncherBadge();
}

function updateLauncherBadge() {
  if (!refs.badge) return;
  const runningSubs = state.subagents.filter((x) => String(x?.status ?? "") === "running").length;
  const runningTasks = state.tasks.filter((x) => String(x?.state ?? "") === "running").length;
  const total = runningSubs + runningTasks;
  if (total > 0) {
    refs.badge.hidden = false;
    refs.badge.replaceChildren();
    const dot = el("span", "ovs-launch-dot");
    refs.badge.append(dot, el("span", "", String(total)));
  } else if (state.progress.running) {
    refs.badge.hidden = false;
    refs.badge.replaceChildren(el("span", "ovs-launch-dot"));
  } else {
    refs.badge.hidden = true;
    refs.badge.replaceChildren();
  }
}

async function openTasksView() {
  if (!hostApi || typeof hostApi.dispatch !== "function") return false;
  try {
    const res = await hostApi.dispatch("plugin.call", { method: "openTasks", args: {} });
    return !(res && res.ok === false);
  } catch (err) {
    console.warn("[overview-sidebar] openTasks failed", err);
    return false;
  }
}

// 把按钮贴在聊天区右上角（与宿主原有浮动卡片位置一致，避让工具栏 / 更新横幅）
function layout() {
  if (!launcher) return;
  const surface = document.querySelector(".chat-surface");
  if (!surface) {
    launcher.style.display = "none";
    return;
  }
  const rect = surface.getBoundingClientRect();
  if (rect.width < 200 || rect.height < 160) {
    launcher.style.display = "none";
    return;
  }
  launcher.style.display = "";
  const cs = getComputedStyle(surface);
  const toolbar = parseFloat(cs.getPropertyValue("--ds-toolbar-height")) || 46;
  const banner = parseFloat(cs.getPropertyValue("--update-banner-offset")) || 0;
  const width = launcher.offsetWidth || 108;
  const top = rect.top + toolbar + 12 + banner;
  const left = Math.max(rect.left + 12, rect.right - 12 - width);
  launcher.style.top = `${Math.round(top)}px`;
  launcher.style.left = `${Math.round(left)}px`;
}

// ── 上下文镜像 ───────────────────────────────────────────────────────────────

function ensureCid(node) {
  let cid = ctxIds.get(node);
  if (!cid) {
    cid = "c" + (++ctxSeq).toString(36);
    ctxIds.set(node, cid);
  }
  ctxEls.set(cid, node);
  return cid;
}

function pruneCtx(hostBody) {
  for (const [cid, node] of ctxEls) {
    if (!node || !node.isConnected || (hostBody && !hostBody.contains(node))) ctxEls.delete(cid);
  }
  if (ctxEls.size > 600) {
    const keep = new Set();
    const all = hostBody ? hostBody.querySelectorAll(CLICKABLE_SEL) : [];
    for (const node of all) keep.add(ctxIds.get(node));
    for (const cid of [...ctxEls.keys()]) if (!keep.has(cid)) ctxEls.delete(cid);
  }
}

function docPathFromContextRow(row) {
  if (!row) return null;
  try {
    const isRow =
      row.classList?.contains("session-context-row") || !!row.querySelector?.(".session-context-text");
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

function buildContextSnapshot() {
  const hostBody = document.querySelector(".session-context-surface .session-context-body");
  if (!hostBody) {
    pruneCtx(null);
    return { html: "", hasContext: false };
  }
  pruneCtx(hostBody);
  const clone = hostBody.cloneNode(true);
  for (const bad of clone.querySelectorAll("script,style,link,iframe,object,embed,meta,base")) bad.remove();
  const origList = [hostBody, ...hostBody.querySelectorAll("*")];
  const cloneList = [clone, ...clone.querySelectorAll("*")];
  const len = Math.min(origList.length, cloneList.length);
  for (let i = 0; i < len; i++) {
    const orig = origList[i];
    const node = cloneList[i];
    for (const attr of [...node.attributes]) {
      const name = attr.name.toLowerCase();
      if (
        name === "id" ||
        name === "for" ||
        name === "href" ||
        name === "src" ||
        name === "xlink:href" ||
        name.startsWith("on") ||
        name === "aria-controls" ||
        name === "aria-labelledby" ||
        name === "aria-describedby"
      ) {
        node.removeAttribute(attr.name);
      }
    }
    let clickable = false;
    try {
      clickable = orig.matches?.(CLICKABLE_SEL) === true;
    } catch {
      clickable = false;
    }
    if (!clickable) continue;
    node.setAttribute("data-ovs-cid", ensureCid(orig));
    const docPath = docPathFromContextRow(orig);
    if (docPath) node.setAttribute("data-ovs-doc", docPath);
    if (node.tagName === "A") node.setAttribute("role", "button");
    if (!node.hasAttribute("tabindex")) node.setAttribute("tabindex", "0");
  }
  clone.removeAttribute("id");
  clone.classList.add("ovs-ctx-host");
  return {
    html: clone.outerHTML,
    hasContext: (clone.textContent || "").trim().length > 0,
  };
}

// ── 数据采集 ─────────────────────────────────────────────────────────────────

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

function trimSubagent(sub) {
  if (!sub || typeof sub !== "object") return null;
  return {
    delegationId: String(sub.delegationId ?? sub.id ?? ""),
    agentName: String(sub.agentName ?? sub.name ?? "").slice(0, 120),
    status: String(sub.status ?? ""),
    modelId: String(sub.modelId ?? "").slice(0, 120),
    activeTool: String(sub.activeTool ?? "").slice(0, 120),
    startedAt: Number.isFinite(Number(sub.startedAt)) ? Number(sub.startedAt) : null,
    completedAt: Number.isFinite(Number(sub.completedAt)) ? Number(sub.completedAt) : null,
  };
}

function trimTask(task) {
  if (!task || typeof task !== "object") return null;
  return {
    id: String(task.id ?? ""),
    sessionId: task.sessionId === undefined ? undefined : String(task.sessionId ?? ""),
    command: String(task.command ?? "").slice(0, 400),
    state: String(task.state ?? ""),
    exitCode: typeof task.exitCode === "number" ? task.exitCode : null,
    elapsedMs: Number.isFinite(Number(task.elapsedMs)) ? Number(task.elapsedMs) : null,
    startedAt: Number.isFinite(Number(task.startedAt)) ? Number(task.startedAt) : null,
  };
}

function trimTodo(todo) {
  if (!todo || typeof todo !== "object") return null;
  return {
    id: String(todo.id ?? ""),
    content: String(todo.content ?? todo.text ?? todo.title ?? "").slice(0, 300),
    status: String(todo.status ?? ""),
    priority: String(todo.priority ?? "").slice(0, 40),
  };
}

function summarizeQuestion(question) {
  if (!question || typeof question !== "object") return "";
  const header = typeof question.header === "string" ? question.header : "";
  const q = typeof question.question === "string" ? question.question : "";
  return [header, q].filter(Boolean).join(" · ").slice(0, 200);
}

function buildApprovals(interactive, plans) {
  const out = [];
  const seen = new Set();
  const add = (item) => {
    const key = `${item.kind}:${item.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };
  const permissions = Array.isArray(interactive?.permissions) ? interactive.permissions : [];
  for (const p of permissions.slice(0, 20)) {
    if (!p || typeof p !== "object") continue;
    const id = String(p.requestId ?? p.id ?? p.toolCallId ?? "");
    const toolName = String(p.toolName ?? p.name ?? p.title ?? "未知工具");
    const detailParts = [];
    if (p.toolInput && typeof p.toolInput === "object") {
      const target = p.toolInput.path ?? p.toolInput.file_path ?? p.toolInput.command ?? p.toolInput.url;
      if (typeof target === "string" && target.trim()) detailParts.push(target.trim().slice(0, 160));
    } else if (typeof p.toolInput === "string" && p.toolInput.trim()) {
      detailParts.push(p.toolInput.trim().slice(0, 160));
    }
    if (typeof p.reason === "string" && p.reason.trim()) detailParts.push(p.reason.trim().slice(0, 160));
    add({ id, kind: "permission", title: toolName.slice(0, 120), detail: detailParts.join(" · ") });
  }
  const asks = Array.isArray(interactive?.asks) ? interactive.asks : [];
  for (const a of asks.slice(0, 20)) {
    if (!a || typeof a !== "object") continue;
    const id = String(a.requestId ?? a.id ?? "");
    const questions = Array.isArray(a.questions) ? a.questions : [];
    const first = summarizeQuestion(questions[0]) || String(a.title ?? a.question ?? "需要回答");
    const extra = questions.length > 1 ? ` 等 ${questions.length} 个问题` : "";
    add({ id, kind: "ask", title: (first + extra).slice(0, 160), detail: "" });
  }
  const planList = Array.isArray(plans?.plans) ? plans.plans : Array.isArray(plans) ? plans : [];
  for (const pl of planList.slice(0, 20)) {
    if (!pl || typeof pl !== "object") continue;
    if (pl.status && String(pl.status) !== "pending") continue;
    const id = String(pl.id ?? pl.proposalId ?? "");
    add({
      id,
      kind: "plan",
      title: String(pl.title ?? pl.name ?? "计划待审批").slice(0, 140),
      detail: String(pl.question ?? pl.summary ?? "").slice(0, 160),
    });
  }
  return out;
}

async function pushSnapshot(force = false) {
  if (disposed || !hostApi || typeof hostApi.dispatch !== "function") return;
  const now = Date.now();
  if (!force && now - lastPushAt < 120 && lastPushedJson) return;
  const snap = {
    sessionId: state.sessionId,
    subagents: state.subagents,
    todos: state.todos,
    tasks: state.tasks,
    approvals: state.approvals,
    taskOutputs: state.taskOutputs,
    context: buildContextSnapshot(),
    progress: {
      running: !!state.progress.running,
      hasMessages: !!state.progress.hasMessages,
      toolCalls: Number(state.progress.toolCalls) || 0,
      firstTs: state.progress.firstTs ?? null,
      lastTs: state.progress.lastTs ?? null,
      elapsedMs: state.progress.elapsedMs ?? null,
      currentTool: state.progress.currentTool || "",
    },
  };
  const json = JSON.stringify(snap);
  if (!force && json === lastPushedJson) return;
  lastPushedJson = json;
  lastPushAt = now;
  try {
    await hostApi.dispatch("plugin.call", { method: "pushTasksSnapshot", args: { snapshot: snap } });
  } catch {
    // 主进程不可用时静默：下次刷新会重试
  }
}

async function refreshData() {
  if (disposed || refreshingData) return;
  refreshingData = true;
  try {
    const sessionId = getActiveSessionId();
    const pd = window.piDesktop;
    if (!pd || typeof pd.invoke !== "function") {
      state.bridgeOk = false;
      state.sessionId = sessionId;
      updateLauncherBadge();
      return;
    }
    state.bridgeOk = true;
    state.sessionId = sessionId;

    const tasksPromise = bridgeInvoke("backgroundTasksList").catch(() => null);
    const subsPromise = sessionId
      ? bridgeInvoke("subagentsList", { sessionId }).catch(() => null)
      : Promise.resolve(null);
    const todosPromise = sessionId
      ? bridgeInvoke("todosGet", { sessionId }).catch(() => null)
      : Promise.resolve(null);
    const sessPromise = sessionId
      ? bridgeInvoke("sessionGet", { sessionId, messageLimit: 200 }).catch(() => null)
      : Promise.resolve(null);
    const interPromise = sessionId
      ? bridgeInvoke("pendingInteractive", { sessionId }).catch(() => null)
      : Promise.resolve(null);
    const plansPromise = sessionId
      ? bridgeInvoke("plansPending", { sessionId }).catch(() => null)
      : Promise.resolve(null);

    const [tasksRes, subsRes, todosRes, sessRes, interRes, plansRes] = await Promise.all([
      tasksPromise,
      subsPromise,
      todosPromise,
      sessPromise,
      interPromise,
      plansPromise,
    ]);
    if (disposed) return;

    const subagents = sessionId
      ? normalizeSubagents(subsRes).map(trimSubagent).filter(Boolean)
      : [];
    const todos = sessionId ? normalizeTodos(todosRes).map(trimTodo).filter(Boolean) : [];
    const allTasks = normalizeTasks(tasksRes);
    const tasks = (sessionId
      ? allTasks.filter((task) => task && (task.sessionId === undefined || task.sessionId === sessionId))
      : []
    )
      .map(trimTask)
      .filter(Boolean);

    const session = sessRes?.session ?? sessRes ?? null;
    const messages = Array.isArray(session?.messages) ? session.messages : [];
    let firstTs = null;
    let lastTs = null;
    for (const m of messages) {
      const ts = tsOf(m);
      if (ts !== null) {
        if (firstTs === null || ts < firstTs) firstTs = ts;
        if (lastTs === null || ts > lastTs) lastTs = ts;
      }
    }
    const toolCalls = countToolCalls(messages);

    const runningSubs = subagents.some((x) => String(x?.status ?? "") === "running");
    const runningTasks = tasks.some((x) => String(x?.state ?? "") === "running");
    const domRunning =
      !!document.querySelector(".composer-stop-all-btn") ||
      !!document.querySelector(
        ".composer-shell button[aria-label*='停止'], .composer-shell button[aria-label*='Stop']",
      );
    const running =
      runningSubs ||
      runningTasks ||
      domRunning ||
      session?.running === true ||
      session?.isRunning === true;

    state.subagents = subagents;
    state.todos = todos;
    state.tasks = tasks;
    state.approvals = buildApprovals(interRes, plansRes);
    state.progress = {
      running,
      hasMessages: messages.length > 0,
      toolCalls,
      firstTs,
      lastTs,
      elapsedMs: firstTs === null ? null : (running ? Date.now() : lastTs ?? firstTs) - firstTs,
      currentTool: running ? currentToolName(messages) : "",
    };

    // 已不存在的任务输出从快照里移除
    const liveIds = new Set(tasks.map((t) => t.id));
    for (const id of Object.keys(state.taskOutputs)) {
      if (!liveIds.has(id)) delete state.taskOutputs[id];
    }

    updateLauncherBadge();
    await pushSnapshot();
  } finally {
    refreshingData = false;
  }
}

// ── 命令执行（由任务总览视图经主进程队列下发） ────────────────────────────────

function findWorkTab(re) {
  const tabs = [...document.querySelectorAll(".work-panel-tab-button")];
  return (
    tabs.find((btn) => {
      const label = btn.querySelector(".work-panel-tab-label")?.textContent || btn.textContent || "";
      return re.test(label) || re.test(btn.title || "");
    }) || null
  );
}

function openWorkTool(re, fallbackRe) {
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
      const row =
        rows.find((r) => re.test(r.textContent || "")) ||
        (fallbackRe ? rows.find((r) => fallbackRe.test(r.textContent || "")) : null);
      if (row) {
        row.click();
      } else {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      }
    }, 140);
  };
  tryLaunch();
}

function openDocumentPreview(path = "") {
  const targetPath = String(path || "").trim();
  const ready = !!document.documentElement?.hasAttribute(DOC_PREVIEW_READY_ATTR);
  try {
    window.dispatchEvent(new CustomEvent(DOC_PREVIEW_EVENT, { detail: { path: targetPath } }));
  } catch {
    // ignore
  }
  if (!ready) {
    // 文档预览插件尚未加载 / 未安装：尝试打开它的空标签，否则退回文件管理器。
    openWorkTool(/文档预览|document preview/i, /文件|files?|file manager/i);
  }
}

function runNavAction(key) {
  switch (key) {
    case "docs":
      openDocumentPreview("");
      break;
    case "review":
      openWorkTool(/审查|review|changes?|更改|diff/i);
      break;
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

async function runCommand(cmd) {
  if (!cmd || typeof cmd !== "object") return;
  switch (cmd.type) {
    case "stopTask": {
      const id = String(cmd.id ?? "");
      if (!id) return;
      try {
        await bridgeInvoke("backgroundTasksStop", { id });
      } catch {
        // ignore
      }
      break;
    }
    case "stopSubagent": {
      const id = String(cmd.id ?? "");
      const sid = getActiveSessionId() || state.sessionId;
      if (!id || !sid) return;
      try {
        await bridgeInvoke("agentStopSubagents", { sessionId: sid, delegationIds: [id] });
      } catch {
        // ignore
      }
      break;
    }
    case "taskOutput": {
      const id = String(cmd.id ?? "");
      if (!id) return;
      try {
        const res = await bridgeInvoke("backgroundTasksOutput", { id });
        state.taskOutputs[id] = normalizeTaskOutput(res);
      } catch {
        state.taskOutputs[id] = "";
      }
      await pushSnapshot(true);
      break;
    }
    case "nav": {
      runNavAction(String(cmd.key ?? ""));
      break;
    }
    case "openPreview": {
      openDocumentPreview(String(cmd.path ?? ""));
      break;
    }
    case "contextClick": {
      const cid = String(cmd.cid ?? "");
      const target = ctxEls.get(cid);
      if (target && target.isConnected && typeof target.click === "function") {
        target.click();
        setTimeout(() => void refreshData(), 120);
      }
      break;
    }
    default:
      break;
  }
}

async function pollCommands() {
  if (disposed || pollingCommands || !hostApi || typeof hostApi.dispatch !== "function") return;
  if (document.hidden) return;
  pollingCommands = true;
  try {
    const res = await hostApi.dispatch("plugin.call", { method: "pollCommands", args: {} });
    const commands = Array.isArray(res?.commands) ? res.commands : [];
    for (const cmd of commands) await runCommand(cmd);
    if (commands.length) void refreshData();
  } catch {
    // ignore
  } finally {
    pollingCommands = false;
  }
}

// ── 生命周期 ─────────────────────────────────────────────────────────────────

export async function onLoad(api) {
  hostApi = api || null;
  disposed = false;
  lastPushedJson = "";
  lastPushAt = 0;
  lastLocale = "";

  styleEl = document.createElement("style");
  styleEl.setAttribute(STYLE_ATTR, "");
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);

  launcher = buildLauncher();
  document.body.appendChild(launcher);
  renderLauncherLabels();
  layout();

  window.addEventListener("resize", layout);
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
    if (disposed) return;
    renderLauncherLabels();
    layout();
    void refreshData();
  }, REFRESH_MS);
  pollTimer = setInterval(() => {
    if (!disposed) void pollCommands();
  }, POLL_MS);
  tickTimer = setInterval(() => {
    if (disposed) return;
    layout();
  }, TICK_MS);
}

export async function onUnload() {
  cleanup();
}

function onVisibility() {
  if (!document.hidden) {
    void refreshData();
    void pollCommands();
  }
}

function cleanup() {
  disposed = true;
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
  hostApi = null;
  window.removeEventListener("resize", layout);
  document.removeEventListener("visibilitychange", onVisibility);
  for (const off of unsubEvents) {
    try {
      off();
    } catch {
      // ignore
    }
  }
  unsubEvents = [];
  if (launcher) {
    launcher.remove();
    launcher = null;
  }
  refs = {};
  ctxEls.clear();
  lastPushedJson = "";
  lastPushAt = 0;
  lastLocale = "";
  state.sessionId = null;
  state.subagents = [];
  state.todos = [];
  state.tasks = [];
  state.approvals = [];
  state.taskOutputs = {};
  if (styleEl) {
    styleEl.remove();
    styleEl = null;
  }
}
