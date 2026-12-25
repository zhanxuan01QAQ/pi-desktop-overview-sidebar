"use strict";

/**
 * 会话概览侧栏 / 任务总览 — 插件主进程
 *
 * 只做三件事：
 *  1. 接收渲染层推送的当前会话快照（plugin.call("pushTasksSnapshot")），供独立「任务总览」视图读取。
 *  2. 保存渲染层采集的会话本地数据（子智能体 / 待办 / 后台任务 / 审批 / 进度 / 会话上下文镜像），
 *     并把任务总览视图里的操作（停止任务 / 停止子智能体 / 读取输出 / 快捷入口 / 上下文点击 /
 *     打开文档预览）经命令队列回传给渲染层在本窗口执行。
 *  3. onRendererCall("openTasks")：在右侧工作面板打开本插件自己的「任务总览」视图。
 *
 * 文档预览已拆分为独立插件 io.github.zhanxuan01qaq.document-preview：
 * 本插件不再读取工作区文件、不包含 preview 视图，也不申请 fs.read 权限；
 * 用户点击文档预览入口或上下文里的文档行时，仅向渲染层排队一条 openPreview 命令，
 * 由渲染层通过窗口事件 pi-document-preview:open 交给已安装的文档预览插件打开。
 */

const TASKS_VIEW_ID = "tasks";
const MAX_SNAPSHOT_ARRAY = 60;
const MAX_COMMANDS = 60;

let latestTaskSnapshot = null;
let pendingCommands = [];
let commandSeq = 0;

function emptyTaskSnapshot() {
  return {
    sessionId: null,
    subagents: [],
    todos: [],
    tasks: [],
    approvals: [],
    taskOutputs: {},
    context: { html: "", hasContext: false },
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
}

function getTaskSnapshot() {
  if (!latestTaskSnapshot) latestTaskSnapshot = { ...emptyTaskSnapshot(), updatedAt: 0 };
  return latestTaskSnapshot;
}

function acceptTaskSnapshot(input) {
  const base = emptyTaskSnapshot();
  const snap = input && typeof input === "object" ? input : {};
  const boundArray = (value) => (Array.isArray(value) ? value.slice(0, MAX_SNAPSHOT_ARRAY) : []);
  const outputs = {};
  if (snap.taskOutputs && typeof snap.taskOutputs === "object") {
    for (const [id, text] of Object.entries(snap.taskOutputs).slice(0, MAX_SNAPSHOT_ARRAY)) {
      if (typeof text === "string") outputs[String(id).slice(0, 200)] = text.slice(-20000);
    }
  }
  latestTaskSnapshot = {
    ...base,
    ...snap,
    sessionId: typeof snap.sessionId === "string" ? snap.sessionId : null,
    subagents: boundArray(snap.subagents),
    todos: boundArray(snap.todos),
    tasks: boundArray(snap.tasks),
    approvals: boundArray(snap.approvals),
    taskOutputs: outputs,
    context: {
      html: typeof snap.context?.html === "string" ? snap.context.html.slice(0, 400000) : "",
      hasContext: !!snap.context?.hasContext,
    },
    progress: { ...base.progress, ...(snap.progress && typeof snap.progress === "object" ? snap.progress : {}) },
    updatedAt: Date.now(),
  };
  return latestTaskSnapshot;
}

function queueCommand(command) {
  const cmd = { seq: ++commandSeq, ...(command && typeof command === "object" ? command : {}) };
  pendingCommands.push(cmd);
  if (pendingCommands.length > MAX_COMMANDS) pendingCommands = pendingCommands.slice(-MAX_COMMANDS);
  return cmd.seq;
}

function drainCommands() {
  const out = pendingCommands;
  pendingCommands = [];
  return out;
}

async function revealOwnView(viewId, location = "") {
  const api = host();
  if (typeof api.ui?.revealView !== "function") {
    throw codeError("VIEW_UNAVAILABLE", "当前宿主版本不支持工作面板视图");
  }
  const input = { viewId };
  if (typeof location === "string" && location) input.location = location;
  await api.ui.revealView(input);
}

function host() {
  const api = globalThis.pi;
  if (!api) throw new Error("PLUGIN_HOST_UNAVAILABLE");
  return api;
}

function codeError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function normalizeRelPath(input) {
  let p = String(input ?? "").trim();
  if (!p) throw codeError("INVALID_PATH", "缺少文件路径");
  if (p.length > 4096 || p.includes("\0")) throw codeError("INVALID_PATH", "文件路径无效");
  p = p.replace(/\\/g, "/").replace(/^\.\//, "");
  if (/^[a-zA-Z]:\//.test(p) || p.startsWith("/") || p.startsWith("//")) {
    throw codeError("PATH_NOT_RELATIVE", "只支持工作区内的相对路径");
  }
  const segs = [];
  for (const seg of p.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") {
      if (!segs.length) throw codeError("PATH_OUTSIDE_WORKSPACE", "路径超出工作区范围");
      segs.pop();
      continue;
    }
    segs.push(seg);
  }
  if (!segs.length) throw codeError("INVALID_PATH", "文件路径无效");
  return segs.join("/");
}

// ── 面板引用（供「任务总览」视图调用） ───────────────────────────────────────

async function handlePanelInvoke(channel, payload) {
  const input = payload && typeof payload === "object" ? payload : {};
  switch (channel) {
    case "ovsTasks.appearance": {
      try {
        const app = await host().app.getAppearance();
        return { base: app?.base === "light" ? "light" : "dark", locale: app?.locale || "" };
      } catch {
        return { base: "dark", locale: "" };
      }
    }
    case "ovsTasks.snapshot": {
      return getTaskSnapshot();
    }
    case "ovsTasks.stopTask": {
      const id = String(input.id ?? "").trim().slice(0, 200);
      if (!id) throw codeError("INVALID_INPUT", "缺少后台任务 ID");
      queueCommand({ type: "stopTask", id });
      return { ok: true };
    }
    case "ovsTasks.stopSubagent": {
      const id = String(input.id ?? "").trim().slice(0, 200);
      if (!id) throw codeError("INVALID_INPUT", "缺少子智能体 ID");
      queueCommand({ type: "stopSubagent", id });
      return { ok: true };
    }
    case "ovsTasks.requestOutput": {
      const id = String(input.id ?? "").trim().slice(0, 200);
      if (!id) throw codeError("INVALID_INPUT", "缺少后台任务 ID");
      queueCommand({ type: "taskOutput", id });
      return { ok: true };
    }
    case "ovsTasks.nav": {
      const key = String(input.key ?? "").trim().slice(0, 40);
      if (!key) throw codeError("INVALID_INPUT", "缺少快捷入口");
      queueCommand({ type: "nav", key });
      return { ok: true };
    }
    case "ovsTasks.contextClick": {
      const cid = String(input.cid ?? "").trim().slice(0, 80);
      if (!cid) throw codeError("INVALID_INPUT", "缺少上下文条目");
      queueCommand({ type: "contextClick", cid });
      return { ok: true };
    }
    case "ovsTasks.openPreview": {
      let relPath = "";
      if (typeof input.path === "string" && input.path.trim()) relPath = normalizeRelPath(input.path);
      queueCommand({ type: "openPreview", path: relPath });
      return { ok: true, path: relPath };
    }
    case "ovsTasks.openFileManager": {
      queueCommand({ type: "nav", key: "files" });
      return { ok: true };
    }
    default:
      throw codeError("UNSUPPORTED", `未知的任务总览通道：${channel}`);
  }
}

// ── 生命周期与回调（PI-Desktop 插件入口） ────────────────────────────────────

async function onLoad() {
  latestTaskSnapshot = { ...emptyTaskSnapshot(), updatedAt: 0 };
  pendingCommands = [];
  commandSeq = 0;
}

async function onUnload() {
  latestTaskSnapshot = null;
  pendingCommands = [];
}

async function onRendererCall(method, args) {
  const input = args && typeof args === "object" ? args : {};
  if (method === "openTasks") {
    await revealOwnView(TASKS_VIEW_ID, "");
    return { ok: true };
  }
  if (method === "pushTasksSnapshot") {
    acceptTaskSnapshot(input.snapshot ?? input);
    return { ok: true };
  }
  if (method === "pollCommands") {
    return { commands: drainCommands() };
  }
  throw codeError("UNKNOWN_METHOD", `未知方法：${method}`);
}

async function onPanelInvoke(channel, payload) {
  return await handlePanelInvoke(channel, payload);
}

module.exports = { onLoad, onUnload, onRendererCall, onPanelInvoke };
