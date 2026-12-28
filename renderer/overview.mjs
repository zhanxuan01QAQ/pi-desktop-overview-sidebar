/** PI-Desktop floating overview: manual persistent window visibility, independent activity-driven sections, local host data only. */

const STYLE_ATTR = "data-ovs-style";
const WIDTH_KEY = "pi.overviewSidebar.width";
const OPEN_KEY = "pi.overviewSidebar.open";
const DEFAULT_WIDTH = 332;
const MIN_WIDTH = 300;
const MAX_WIDTH = 420;
const REFRESH_MS = 2000;
const IDLE_REFRESH_MS = 10000;
const TICK_MS = 1000;
const SECTION_EDIT_GRACE = 3000;
const GIT_SUMMARY_MS = 3000;
const GIT_PROVIDER = "io.github.zhanxuan01qaq.gitlens-multirepo";
const DOC_PREVIEW_EVENT = "pi-document-preview:open";
const DOC_PREVIEW_READY_ATTR = "data-pi-document-preview-ready";
const CLICKABLE_SEL =
  "button,[role='button'],[role='menuitem'],[role='menuitemradio'],a,[data-action],summary";

const ICON = {
  review:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="2" width="10" height="12" rx="2"/><path d="M5.4 6h5.2M5.4 8.4h5.2M5.4 10.8h3"/></svg>',
  book:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3.4A1.4 1.4 0 0 1 4.4 2H13v9.4H4.4A1.4 1.4 0 0 0 3 12.8V3.4z"/><path d="M3 12.8A1.4 1.4 0 0 1 4.4 11.4H13V14H4.4A1.4 1.4 0 0 1 3 12.8z"/><path d="M5.6 4.6h5M5.6 6.8h3.4"/></svg>',
  file:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2h5l3 3v9H4z"/><path d="M9 2v3h3"/></svg>',
  terminal:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="2"/><path d="M5 6.5l2 1.5-2 1.5M8.5 10h2.5"/></svg>',
  git:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="4" cy="3" r="1.8"/><circle cx="4" cy="13" r="1.8"/><circle cx="12" cy="5" r="1.8"/><path d="M4 4.8v6.4M11.8 6.8C11.8 10 8 10 4 10"/></svg>',
  browser:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="M2.6 8h10.8M8 2.4c1.7 1.7 1.7 9.5 0 11.2M8 2.4c-1.7 1.7-1.7 9.5 0 11.2"/></svg>',
  plugins:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2.6a1.6 1.6 0 0 1 3.2 0V3.6h2.4a.8.8 0 0 1 .8.8v2.4h1a1.6 1.6 0 0 1 0 3.2h-1v2.4a.8.8 0 0 1-.8.8H3.6a.8.8 0 0 1-.8-.8V3.4a.8.8 0 0 1 .8-.8H6z"/></svg>',
  chevron:
    '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>',
  collapse:
    '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5L5 8l4.5 4.5"/></svg>',
  entry:
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.4" y="2.4" width="11.2" height="11.2" rx="3"/><path d="M5.2 6.2h5.6M5.2 8.4h5.6M5.2 10.6h3.2"/></svg>',
  check:
    '<svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 6.3l2.5 2.5 5-5.6"/></svg>',
  warn:
    '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.4l5.8 10.6H2.2L8 2.4z"/><path d="M8 6.4v3.2M8 11.5h.01"/></svg>',
};

const STRINGS = {
  zh: {
    title: "概览",
    entry: "概览",
    openEntry: "打开概览",
    collapse: "收起概览",
    resizeLabel: "调整概览宽度",
    resizeHint: "拖拽调整宽度，双击恢复 332px",
    review: "审查",
    docs: "文档",
    files: "文件",
    git: "Git",
    terminal: "终端",
    browser: "浏览器",
    plugins: "插件",
    approvals: "审批",
    subagents: "子智能体",
    context: "会话上下文",
    todos: "待办",
    tasks: "后台任务",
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
    todoInProgress: "进行中",
    todoCancelled: "已取消",
    stop: "停止",
    stopping: "停止中",
    taskOutputLoading: "加载输出…",
    taskOutputEmpty: "暂无输出",
    taskOutputError: "读取输出失败",
    completedSubs: (n) => `已完成 ${n} 项`,
    completedTasks: (n) => `已完成/已结束 ${n} 项`,
    approvalHint: "在对话中处理",
    approvalKinds: { permission: "权限请求", ask: "需要回答", plan: "计划待审批" },
    runningCount: (n) => `运行中 ${n} 项`,
    statusSubagents: (n) => `子智能体 ${n}`,
    statusTasks: (n) => `后台任务 ${n}`,
  },
  en: {
    title: "Overview",
    entry: "Overview",
    openEntry: "Open overview",
    collapse: "Collapse overview",
    resizeLabel: "Resize overview",
    resizeHint: "Drag to resize; double-click to restore 332px",
    review: "Review",
    docs: "Docs",
    files: "Files",
    git: "Git",
    terminal: "Terminal",
    browser: "Browser",
    plugins: "Plugins",
    approvals: "Approvals",
    subagents: "Subagents",
    context: "Session context",
    todos: "Todos",
    tasks: "Background tasks",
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
    todoInProgress: "In progress",
    todoCancelled: "Cancelled",
    stop: "Stop",
    stopping: "Stopping",
    taskOutputLoading: "Loading output…",
    taskOutputEmpty: "No output",
    taskOutputError: "Failed to load output",
    completedSubs: (n) => `Completed ${n}`,
    completedTasks: (n) => `Completed/ended ${n}`,
    approvalHint: "Resolve in chat",
    approvalKinds: { permission: "Permission", ask: "Question", plan: "Plan approval" },
    runningCount: (n) => `Running ${n}`,
    statusSubagents: (n) => `Subagents ${n}`,
    statusTasks: (n) => `Tasks ${n}`,
  },
};

const CSS = `
.ovs-root{position:fixed;z-index:8;display:flex;flex-direction:column;pointer-events:none;font-family:inherit;color:var(--ds-text-primary,#ececec)}
.ovs-root [hidden]{display:none !important}
.ovs-entry{position:absolute;top:0;right:0;pointer-events:auto;display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 11px 0 10px;border:1px solid color-mix(in oklab,var(--ds-text-primary,#fff) 10%,transparent);border-radius:12px;background:var(--ds-bg-elevated-opaque,#1f2022);color:var(--ds-text-secondary,#b6bac2);font:inherit;font-size:12.5px;font-weight:500;line-height:1;letter-spacing:.1px;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35);transition:background .15s ease,color .15s ease,border-color .15s ease}
.ovs-entry:hover{color:var(--ds-text-primary,#ececec);border-color:color-mix(in oklab,var(--ds-text-primary,#fff) 18%,transparent)}
.ovs-entry:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:1px}
.ovs-entry-icon{display:inline-flex;align-items:center;justify-content:center;color:var(--ds-text-muted,#8a8f98)}
.ovs-entry:hover .ovs-entry-icon{color:var(--ds-text-primary,#ececec)}
.ovs-entry-label{white-space:nowrap}
.ovs-entry-badge{display:inline-flex;align-items:center;gap:4px;height:18px;padding:0 6px;border-radius:999px;background:color-mix(in oklab,#7fd88f 16%,transparent);color:#7fd88f;font-size:10.5px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.ovs-entry-badge[data-tone="warn"]{background:color-mix(in oklab,#fbbf24 16%,transparent);color:#fbbf24}
.ovs-entry-badge[hidden]{display:none}
.ovs-entry-dot{width:6px;height:6px;border-radius:999px;background:currentColor;animation:ovs-pulse 1.4s ease-in-out infinite}
.ovs-card{position:relative;pointer-events:auto;display:flex;flex-direction:column;min-height:0;max-height:100%;width:100%;box-sizing:border-box;background:var(--ds-bg-elevated-opaque,#1f2022);border:1px solid color-mix(in oklab,var(--ds-text-primary,#fff) 9%,transparent);border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.38);overflow:hidden}
.ovs-card{transform-origin:top right;opacity:0;transform:translateY(-8px) scale(.985);visibility:hidden;pointer-events:none;transition:opacity 180ms cubic-bezier(.2,.75,.25,1),transform 220ms cubic-bezier(.2,.75,.25,1),visibility 0s linear 220ms}
.ovs-root[data-expanded="true"] .ovs-card{opacity:1;transform:translateY(0) scale(1);visibility:visible;pointer-events:auto;transition-delay:0s}
.ovs-entry{opacity:1;transform:translateY(0);visibility:visible;transition:opacity 150ms ease,transform 180ms cubic-bezier(.2,.75,.25,1),visibility 0s,background .15s ease,color .15s ease,border-color .15s ease}
.ovs-root[data-expanded="true"] .ovs-entry{opacity:0;transform:translateY(-4px);visibility:hidden;pointer-events:none;transition-delay:0s,0s,150ms,0s,0s,0s}
.ovs-head{display:flex;align-items:center;gap:8px;padding:11px 10px 4px 15px;flex:0 0 auto}
.ovs-title{font-size:13px;font-weight:600;letter-spacing:.2px;color:var(--ds-text-primary,#ececec)}
.ovs-head-actions{margin-left:auto;display:inline-flex;align-items:center;gap:2px}
.ovs-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--ds-text-muted,#8a8f98);cursor:pointer}
.ovs-icon-btn:hover{background:color-mix(in oklab,currentColor 12%,transparent);color:var(--ds-text-primary,#ececec)}
.ovs-icon-btn:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:1px}
.ovs-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 0 4px;scrollbar-gutter:stable}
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
.ovs-sec-icon{display:inline-flex;align-items:center;color:#fbbf24;flex:0 0 auto}
.ovs-sec-label{flex:0 0 auto}
.ovs-count{margin-left:2px;color:var(--ds-text-muted,#8a8f98);font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums}
.ovs-ticks{margin-left:auto;flex:0 0 auto;width:24px;height:11px;color:var(--ds-text-muted,#8a8f98);opacity:.45;background:repeating-linear-gradient(to bottom,currentColor 0 1px,transparent 1px 4px)}

.ovs-git-branch{min-width:0;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11.5px;color:var(--ds-text-secondary,#b6bac2)}
.ovs-git-count{white-space:nowrap;flex:0 0 auto;font-size:10.5px;margin:0}
.ovs-git-sec .ovs-ticks{margin-left:0;width:16px}
.ovs-git-sec[data-empty="true"] .ovs-ticks{display:none}
.ovs-git-sec[data-empty="true"] .ovs-sec-head{cursor:default}
.ovs-git-list{gap:1px}
.ovs-git-group{font-size:11px;color:var(--ds-text-muted,#8a8f98);padding:3px 6px 1px}
.ovs-git-file{display:flex;align-items:center;gap:7px;width:100%;border:0;background:transparent;border-radius:5px;padding:3px 6px;text-align:left;color:var(--ds-text-secondary,#b6bac2);font:inherit;font-size:11.5px;cursor:pointer;min-width:0}
.ovs-git-file:hover{background:color-mix(in oklab,currentColor 7%,transparent)}
.ovs-git-name{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ovs-git-code{font-family:monospace;font-weight:600;flex:0 0 auto;min-width:18px;text-align:right}
.ovs-git-code[data-code="M"],.ovs-git-code[data-code="T"]{color:var(--ds-warning,color-mix(in oklab,var(--ds-text-primary,#ececec) 26%,#d29922))}
.ovs-git-code[data-code="A"],.ovs-git-code[data-code="??"]{color:var(--ds-success,color-mix(in oklab,var(--ds-text-primary,#ececec) 26%,#3fb950))}
.ovs-git-code[data-code="D"],.ovs-git-code[data-code="U"]{color:var(--ds-error,color-mix(in oklab,var(--ds-text-primary,#ececec) 18%,#f85149))}
.ovs-git-code[data-group="untracked"]{color:var(--ds-success,color-mix(in oklab,var(--ds-text-primary,#ececec) 26%,#3fb950))}
.ovs-git-code[data-code="R"],.ovs-git-code[data-code="C"]{color:var(--ds-info,color-mix(in oklab,var(--ds-text-primary,#ececec) 26%,#58a6ff))}

.ovs-sec-body{padding:0 4px 6px 10px;display:flex;flex-direction:column;gap:2px}
.ovs-sec-content{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;transition:grid-template-rows 220ms cubic-bezier(.2,.75,.25,1),opacity 180ms ease,visibility 0s linear 220ms}
.ovs-sec[data-open="true"]>.ovs-sec-content{grid-template-rows:1fr;opacity:1;visibility:visible;transition-delay:0s}
.ovs-sec-inner{min-height:0;overflow:hidden}
.ovs-sec[data-open="false"]>.ovs-sec-content{pointer-events:none}
.ovs-empty{color:var(--ds-text-muted,#8a8f98);font-size:12px;padding:2px 6px 6px}
.ovs-item{display:flex;align-items:center;gap:8px;min-width:0;padding:5px 6px;border-radius:8px;font-size:12.5px;color:var(--ds-text-secondary,#b6bac2)}
.ovs-item:hover{background:color-mix(in oklab,currentColor 6%,transparent)}
.ovs-dot{width:7px;height:7px;border-radius:999px;flex:0 0 auto;background:var(--ds-text-muted,#6b7280)}
.ovs-item[data-state="running"] .ovs-dot{background:#7fd88f;box-shadow:0 0 0 2px color-mix(in oklab,#7fd88f 25%,transparent);animation:ovs-pulse 1.4s ease-in-out infinite}
.ovs-item[data-state="failed"] .ovs-dot{background:#f87171}
.ovs-item[data-state="completed"] .ovs-dot{background:#7fd88f}
.ovs-item-text{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ds-text-primary,#ececec)}
.ovs-item-meta{flex:0 0 auto;color:var(--ds-text-muted,#8a8f98);font-size:11.5px;font-variant-numeric:tabular-nums;white-space:nowrap}
.ovs-item-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}
.ovs-item-sub{font-size:11px;line-height:1.25;color:var(--ds-text-muted,#8a8f98);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ovs-item-actions{flex:0 0 auto;display:inline-flex;align-items:center;gap:4px}
.ovs-row-btn{display:inline-flex;align-items:center;justify-content:center;height:20px;padding:0 7px;border:1px solid color-mix(in oklab,var(--ds-text-primary,#fff) 14%,transparent);border-radius:6px;background:transparent;color:var(--ds-text-secondary,#9da5b4);font:inherit;font-size:11px;line-height:1;cursor:pointer}
.ovs-row-btn:hover{background:color-mix(in oklab,currentColor 10%,transparent);color:var(--ds-text-primary,#ececec)}
.ovs-row-btn:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:1px}
.ovs-row-btn:disabled{opacity:.5;cursor:default}
.ovs-approval{align-items:flex-start}
.ovs-approval[data-kind="permission"] .ovs-dot{background:#fbbf24;box-shadow:none;animation:none}
.ovs-approval[data-kind="ask"] .ovs-dot{background:#7ea6ff;box-shadow:none;animation:none}
.ovs-approval[data-kind="plan"] .ovs-dot{background:#c27aff;box-shadow:none;animation:none}
.ovs-approval .ovs-item-sub{white-space:normal;overflow-wrap:anywhere}
.ovs-approval-hint{flex:0 0 auto;color:var(--ds-text-muted,#8a8f98);font-size:10.5px;padding:2px 6px;border-radius:999px;background:color-mix(in oklab,var(--ds-text-primary,#fff) 6%,transparent);white-space:nowrap}
.ovs-bar{height:4px;margin:0 6px 6px 8px;border-radius:999px;background:color-mix(in oklab,var(--ds-text-primary,#fff) 9%,transparent);overflow:hidden}
.ovs-bar>i{display:block;height:100%;border-radius:999px;background:#7fd88f;transition:width .25s ease}
.ovs-todo-box{width:14px;height:14px;border-radius:999px;border:1.3px solid var(--ds-text-muted,#7d828c);flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;color:transparent}
.ovs-item[data-state="completed"] .ovs-todo-box{border-color:#7fd88f;background:#7fd88f;color:#15171a}
.ovs-item[data-state="completed"] .ovs-item-text{color:var(--ds-text-muted,#8a8f98);text-decoration:line-through}
.ovs-item[data-state="in_progress"] .ovs-todo-box{border-color:#7ea6ff}
.ovs-item[data-state="in_progress"] .ovs-todo-box::after{content:"";width:6px;height:6px;border-radius:999px;background:#7ea6ff}
.ovs-item[data-state="in_progress"] .ovs-item-text{color:var(--ds-text-primary,#ececec);font-weight:500}
.ovs-item[data-state="cancelled"] .ovs-todo-box{opacity:.45}
.ovs-item[data-state="cancelled"] .ovs-item-text{color:var(--ds-text-muted,#8a8f98);text-decoration:line-through}
.ovs-task-item{flex-direction:column;align-items:stretch;padding:0}
.ovs-task-item:hover{background:transparent}
.ovs-task-row{display:flex;align-items:center;gap:8px;min-width:0;padding:5px 6px;border-radius:8px;cursor:pointer}
.ovs-task-row:hover{background:color-mix(in oklab,currentColor 6%,transparent)}
.ovs-task-row:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:-1px}
.ovs-task-row .ovs-nav-chevron{transition:transform .15s ease}
.ovs-task-item[data-expanded="true"] .ovs-task-row .ovs-nav-chevron{transform:rotate(90deg)}
.ovs-task-out{margin:0 6px 6px 15px;padding:8px 9px;max-height:160px;overflow:auto;overscroll-behavior:contain;border-radius:8px;background:color-mix(in oklab,#000 28%,transparent);color:var(--ds-text-secondary,#b6bac2);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:1.45;white-space:pre-wrap;word-break:break-word}
.ovs-summary{display:flex;align-items:center;gap:6px;width:100%;padding:5px 6px;border:0;border-radius:8px;background:transparent;color:var(--ds-text-muted,#8a8f98);font:inherit;font-size:11.5px;line-height:1.2;text-align:left;cursor:pointer}
.ovs-summary:hover{background:color-mix(in oklab,currentColor 6%,transparent);color:var(--ds-text-secondary,#b6bac2)}
.ovs-summary:focus-visible{outline:1px solid var(--ds-focus,#526fff);outline-offset:-1px}
.ovs-summary .ovs-nav-chevron{width:11px;height:11px;transition:transform .15s ease;opacity:1}
.ovs-summary .ovs-nav-chevron svg{width:11px;height:11px}
.ovs-summary[aria-expanded="true"] .ovs-nav-chevron{transform:rotate(90deg)}
.ovs-hist{display:flex;flex-direction:column;gap:2px;padding:1px 0 2px}
.ovs-ctx-wrap{padding:0 2px 4px 4px}
.ovs-ctx-wrap .session-context-body{padding:0 2px 2px 2px;overflow:visible;max-height:none;overscroll-behavior:auto;min-height:0}
.ovs-ctx-wrap .ovs-ctx-clone{pointer-events:auto}
.ovs-ctx-wrap .session-context-inline-text{min-width:0;flex:1 1 auto}
.ovs-ctx-wrap .session-context-inline-row{min-width:0;gap:6px}
.ovs-ctx-wrap .diff-counts{display:inline-flex!important;flex:0 0 auto!important;align-items:center;gap:4px;white-space:nowrap!important;max-inline-size:none!important;word-break:normal;overflow-wrap:normal;font-variant-numeric:tabular-nums}
.ovs-ctx-wrap .diff-counts > :is(.diff-count-add,.diff-count-del){flex:none!important;min-inline-size:max-content!important;white-space:nowrap!important;overflow:visible!important;word-break:normal;overflow-wrap:normal}
.ovs-card > .ovs-sec[data-key="progress"]{flex:0 0 auto;min-width:0;background:var(--ds-bg-elevated-opaque,#1f2022);z-index:1}
.ovs-ctx-wrap [data-ovs-cid]{cursor:pointer}
.ovs-progress{padding:4px 4px 6px}
.ovs-progress-main{display:flex;align-items:center;gap:11px;padding:8px 8px 4px}
.ovs-orb{width:48px;height:48px;flex:0 0 auto;display:block;color:var(--ds-text-primary,#ececec)}
.ovs-progress-info{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}
.ovs-progress-state{font-size:14px;font-weight:600;letter-spacing:.1px;color:var(--ds-text-primary,#ececec)}
.ovs-progress-sub{font-size:11.5px;color:var(--ds-text-muted,#8a8f98);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ovs-progress-time{flex:0 0 auto;font-size:12px;color:var(--ds-text-secondary,#b6bac2);font-variant-numeric:tabular-nums;white-space:nowrap}
.ovs-dots{display:grid;grid-template-columns:repeat(28,1fr);gap:3px;padding:0 8px 8px}
.ovs-dots i{height:4px;border-radius:999px;background:color-mix(in oklab,var(--ds-text-primary,#fff) 12%,transparent);transition:background .2s ease}
.ovs-dots i.on{background:#7fd88f}
.ovs-dots[data-indeterminate="true"] i{animation:ovs-dot-wave 1.4s ease-in-out infinite;animation-delay:calc(var(--i) * 38ms)}
@keyframes ovs-dot-wave{0%,100%{background:color-mix(in oklab,var(--ds-text-primary,#fff) 10%,transparent)}50%{background:#7fd88f}}
.ovs-progress-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:2px 8px;color:var(--ds-text-secondary,#9da5b4);font-size:12px;font-variant-numeric:tabular-nums}
.ovs-progress-tools{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.ovs-progress-current{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ds-text-muted,#8a8f98);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px}
.ovs-progress-current:not(:empty)::before{content:"▸ ";color:#7fd88f}
.ovs-nosession{color:var(--ds-text-muted,#8a8f98);font-size:12px;padding:2px 9px 8px}
.ovs-resize{position:absolute;left:0;top:0;bottom:0;width:8px;cursor:col-resize;z-index:3;touch-action:none;display:flex;align-items:center;justify-content:center}
.ovs-resize::after{content:"";width:2px;height:28px;border-radius:2px;background:color-mix(in oklab,var(--ds-text-primary,#fff) 20%,transparent);opacity:0;transition:opacity .15s ease}
.ovs-card:hover .ovs-resize::after,.ovs-resize:hover::after,.ovs-resize:focus-visible::after{opacity:1}
.ovs-resize:hover{background:linear-gradient(to right,color-mix(in oklab,var(--ds-text-primary,#fff) 7%,transparent),transparent)}
.ovs-resize:focus-visible{outline:none}
.ovs-live::before{content:"";position:absolute;inset:0;border-radius:16px;pointer-events:none}
.ovs-flash{animation:ovs-flash .9s ease-out}
@keyframes ovs-flash{0%{background:color-mix(in oklab,#526fff 22%,transparent)}100%{background:transparent}}
.ovs-pulse{animation:ovs-pulse 1.4s ease-in-out infinite}
@keyframes ovs-pulse{0%,100%{opacity:1}50%{opacity:.4}}
.session-context-surface{display:none !important}
.session-context-toggle{display:none !important}
html[data-ovs-task-dock-ready] .composer-dock .composer-stack [data-testid="task-dock"]{display:none !important}
@media (prefers-reduced-motion: reduce){
  .ovs-root .ovs-sec-content{transition:none!important}
  .ovs-root .ovs-card,.ovs-root .ovs-entry{transition:none!important;transform:none!important}
  .ovs-entry-dot,.ovs-item[data-state="running"] .ovs-dot,.ovs-dots[data-indeterminate="true"] i{animation:none}
}
`;

let disposed = true;
let styleEl = null;
let root = null;
let card = null;
let entry = null;
let refs = {};
let refreshTimer = null;
let tickTimer = null;
let layoutObserver = null;
let layoutTargets = [];
let raf = 0;
let unsubEvents = [];
let refreshingData = false;
let lastRefreshAt = 0;
let hostApi = null;
let liveRun = null;

let customWidth = null;
let orb = null;
let lastLocale = "";
let fileSessionId = null;
let fileSignature = null;
let fileActiveUntil = 0;

const ui = { expanded: false };
const SECTION_KEYS = ["context", "subagents", "todos", "tasks", "git"];
let gitSession=null, gitResult=null, gitBusy=false, gitNextAt=0, gitSignature=null, gitGeneration=0;
const expandedSections = Object.fromEntries(SECTION_KEYS.map(key => [key, false]));
const sectionControls = Object.fromEntries(SECTION_KEYS.map(key => [key, { active: false, override: null }]));
let sectionSessionId = null;
let sectionDataSessionId = null;
const historyOpen = { subagents: false, tasks: false };

const data = {
  sessionId: null,
  bridgeOk: false,
  available: { subagents: false, todos: false, tasks: false },
  subagents: [],
  todos: [],
  tasks: [],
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

let openTaskId = null;
let taskOutBusy = false;
const taskOutputs = new Map(); // id -> { loading, error, text }
const stoppingSubagents = new Set();
const stoppingTasks = new Set();

// 上下文镜像：cid → 宿主原始元素（点击转发），元素 → cid（稳定）
const ctxEls = new Map();
const ctxIds = new WeakMap();
let ctxSeq = 0;
let lastCtxHtml = null;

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
  return Promise.resolve(pd.invoke(channel, payload ?? {})).then((result) => {
    if (result?.ok === false) throw new Error(result.error?.message || "PI request failed");
    return result?.ok === true ? result.data : result;
  });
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

function loadWidth() {
  try {
    const raw = localStorage.getItem(WIDTH_KEY);
    const n = raw === null ? NaN : Number(raw);
    // 只校验偏好范围，不按当前聊天区宽度裁剪：窗口变窄再变宽时仍能恢复首选宽度，
    // 实际显示宽度由 layout() 按当前可用空间夹取。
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

function clampWidth(w) {
  const surface = document.querySelector(".chat-surface");
  const surfaceW = surface ? surface.getBoundingClientRect().width : DEFAULT_WIDTH;
  const maxBySurface = Math.max(240, Math.round(surfaceW - 24));
  const min = Math.min(MIN_WIDTH, maxBySurface);
  const max = Math.min(MAX_WIDTH, maxBySurface);
  return Math.max(min, Math.min(max, Math.round(Number(w) || DEFAULT_WIDTH)));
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

// The native transcript contains flattened tool messages with toolCallId.
// Count invocation IDs once, not both request and result.
function countToolCalls(messages) {
  const ids = new Set();
  let anonymous = 0;
  for (const m of messages) {
    if (!m || typeof m !== "object") continue;
    const role = String(m.role ?? m.type ?? "").toLowerCase();
    if (["tool", "toolresult", "tool_result"].includes(role)) {
      const id = m.toolCallId ?? m.tool_call_id ?? m.id;
      if (id) ids.add(String(id)); else anonymous++;
    }
    for (const block of Array.isArray(m.content) ? m.content : []) {
      const t = String(block?.type ?? "").toLowerCase();
      if (!["tool_use", "tool-call", "toolcall", "tool_result"].includes(t)) continue;
      const id = block.toolCallId ?? block.tool_use_id ?? block.id;
      if (id) ids.add(String(id)); else if (t !== "tool_result") anonymous++;
    }
  }
  return ids.size + anonymous;
}

function currentToolName(messages) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (!m || typeof m !== "object") continue;
    if (m.role === "tool" && m.toolStatus === "running")
      return String(m.toolName ?? m.name ?? "").slice(0, 80);
  }
  return "";
}

function currentTurn(messages) {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i]?.role === "user" && !messages[i].steering) return messages.slice(i);
  }
  return messages;
}

// ── 数据模型派生 ─────────────────────────────────────────────────────────────

function activityParts() {
  const runSubs = data.subagents.filter((x) => String(x?.status ?? "") === "running").length;
  const runTasks = data.tasks.filter((x) => String(x?.state ?? "") === "running").length;
  const fileChanges = Date.now() < fileActiveUntil ? 1 : 0;
  const mainRunning = data.progress.running && runSubs === 0 && runTasks === 0 ? 1 : 0;
  return { runSubs, runTasks, fileChanges, mainRunning, total: runSubs + runTasks + mainRunning + fileChanges };
}

function activityCount() {
  return activityParts().total;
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
  const st = String(task?.state ?? "");
  const code = typeof task?.exitCode === "number" ? task.exitCode : null;
  const codeSuffix = code !== null ? ` · ${t.exitCode(code)}` : "";
  if (st === "running") return t.taskRunning;
  if (st === "failed") return `${t.taskFailed}${codeSuffix}`;
  if (st === "stopped") return `${t.taskStopped}${codeSuffix}`;
  if (code !== null) return `${t.taskExited} · ${t.exitCode(code)}`;
  return st === "exited" ? t.taskExited : st;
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

function elapsedMs() {
  if (data.progress.firstTs === null) return NaN;
  const end = data.progress.running ? Date.now() : data.progress.lastTs ?? data.progress.firstTs;
  return end - data.progress.firstTs;
}

// ── 构建 DOM ─────────────────────────────────────────────────────────────────

function attachSectionContent(section, header, key, ...nodes) {
  const content = el("div", "ovs-sec-content");
  const inner = el("div", "ovs-sec-inner");
  content.id = "ovs-section-" + key + "-body";
  content.inert = true;
  content.setAttribute("aria-hidden", "true");
  header.setAttribute("aria-controls", content.id);
  header.setAttribute("aria-expanded", "false");
  inner.append(...nodes);
  content.append(inner);
  section.dataset.open = "false";
  section.append(header, content);
  return content;
}
function buildRoot() {
  root = el("div", "ovs-root");
  root.dataset.expanded = "false";
  card = el("div", "ovs-card");
  card.id = "ovs-card";
  card.setAttribute("role", "complementary");
  card.setAttribute("aria-label", s().title);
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
  refs.collapseBtn.addEventListener("click", () => manualCollapse());
  actions.append(refs.collapseBtn);
  head.append(refs.title, actions);
  card.append(head);

  const body = el("div", "ovs-body");
  card.append(body);

  // quick nav
  refs.nav = el("div", "ovs-nav");
  refs.navButtons = {};
  const navDefs = [
    ["review", "review"],
    ["files", "file"],
    ["git", "git"],
    ["browser", "browser"],
    ["plugins", "plugins"],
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

  refs.sections = {};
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
    hbtn.addEventListener("click", () => toggleSection("context"));
    const wrap = el("div", "ovs-sec-body ovs-ctx-wrap");
    wrap.addEventListener("click", forwardCloneClick);
    wrap.addEventListener("keydown", forwardCloneKeydown);
    const content = attachSectionContent(sec, hbtn, "context", wrap);
    refs.contextSec = sec;
    refs.contextHead = { hbtn, label, content };
    refs.contextClone = wrap;
    body.append(sec);
  }

  // sections: subagents / todos / tasks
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
    hbtn.addEventListener("click", () => toggleSection(key));
    const list = el("div", "ovs-sec-body");
    if (key === "todos") {
      const bar = el("div", "ovs-bar");
      bar.setAttribute("aria-hidden", "true");
      bar.hidden = true;
      const fill = el("i");
      bar.append(fill);
      const content = attachSectionContent(sec, hbtn, key, bar, list);
      refs.sections[key] = { sec, hbtn, label, count, list, bar, barFill: fill, content };
    } else {
      const content = attachSectionContent(sec, hbtn, key, list);
      refs.sections[key] = { sec, hbtn, label, count, list, content };
    }
    body.append(sec);
  }

  // Compact Git summary, between background tasks and the live footer.
  {
    const sec=el("section","ovs-sec ovs-git-sec");sec.dataset.key="git";
    const hbtn=el("button","ovs-sec-head");hbtn.type="button";hbtn.setAttribute("aria-expanded","false");
    const label=el("span","ovs-sec-label","Git"),branch=el("span","ovs-git-branch"),count=el("span","ovs-count ovs-git-count");
    const ticks=el("span","ovs-ticks");ticks.setAttribute("aria-hidden","true");
    hbtn.append(label,branch,count,ticks);hbtn.addEventListener("click",()=>toggleSection("git"));
    const list=el("div","ovs-sec-body ovs-git-list");
    const content=attachSectionContent(sec,hbtn,"git",list);refs.sections.git={sec,hbtn,label,branch,count,list,content};body.append(sec);
  }

  // bottom progress section
  const psec = el("section", "ovs-sec");
  psec.dataset.key = "progress";
  const pbody = el("div", "ovs-progress");
  const pmain = el("div", "ovs-progress-main");
  const porb = document.createElement("canvas");
  porb.className = "ovs-orb";
  porb.width = 96;
  porb.height = 96;
  porb.setAttribute("aria-hidden", "true");
  const pinfo = el("div", "ovs-progress-info");
  const pstate = el("div", "ovs-progress-state");
  const psub = el("div", "ovs-progress-sub");
  pinfo.append(pstate, psub);
  const ptime = el("div", "ovs-progress-time");
  pmain.append(porb, pinfo, ptime);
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
  const pcurrent = el("span", "ovs-progress-current");
  pfoot.append(ptools, pcurrent);
  pbody.append(pmain, pdots, pfoot);
  psec.append(pbody);
  card.append(psec); // fixed footer outside scrolling overview body
  refs.progress = { sec: psec, orb: porb, state: pstate, sub: psub, time: ptime, dots: pdots, dotNodes: pdotNodes, tools: ptools, current: pcurrent };

  // no-session hint
  refs.noSession = el("div", "ovs-nosession");
  body.append(refs.noSession);

  // collapsed entry: only "概览" + running count badge
  entry = el("button", "ovs-entry");
  entry.type = "button";
  entry.setAttribute("aria-controls", "ovs-card");
  const eIcon = el("span", "ovs-entry-icon");
  eIcon.innerHTML = ICON.entry;
  const eLabel = el("span", "ovs-entry-label");
  const eBadge = el("span", "ovs-entry-badge");
  eBadge.hidden = true;
  const eDot = el("span", "ovs-entry-dot");
  const eCount = el("span", "ovs-entry-count");
  eBadge.append(eDot, eCount);
  entry.append(eIcon, eLabel, eBadge);
  entry.addEventListener("click", () => manualOpen());
  refs.entry = { btn: entry, label: eLabel, badge: eBadge, count: eCount };
  root.append(entry);
  card.inert = true;
  card.setAttribute("aria-hidden", "true");
  entry.setAttribute("aria-expanded", "false");
}

function toggleSection(key) {
  if (!sectionControls[key]) return;
  if (key === "git" && !(gitSession === getActiveSessionId() && gitResult?.state === "ready" && gitCount(gitResult)>0)) return;
  sectionControls[key].override = !expandedSections[key];
  expandedSections[key] = sectionControls[key].override;
  applySectionExpanded();
  if (key === "context" && expandedSections.context) syncContextClone();
}

function applySectionState(section, header, content, open) {
  const state = open ? "true" : "false";
  if (section.dataset.open === state && header.getAttribute("aria-expanded") === state) return;
  if (!open && content?.contains(document.activeElement)) header.focus({ preventScroll: true });
  section.dataset.open = state;
  header.setAttribute("aria-expanded", state);
  if (content) {
    content.inert = !open;
    content.setAttribute("aria-hidden", open ? "false" : "true");
  }
}

function applySectionExpanded() {
  for (const key of ["subagents", "todos", "tasks", "git"]) {
    const sec = refs.sections?.[key];
    if (!sec) continue;
    const open = expandedSections[key] !== false;
    applySectionState(sec.sec, sec.hbtn, sec.content, open);
  }
  if (refs.contextSec && refs.contextHead) {
    const open = expandedSections.context !== false;
    applySectionState(refs.contextSec, refs.contextHead.hbtn, refs.contextHead.content, open);
  }
}

function renderStaticLabels() {
  const t = s();
  if (lastLocale === pickLocale() && refs.title.textContent) return;
  lastLocale = pickLocale();
  refs.title.textContent = t.title;
  refs.collapseBtn.setAttribute("aria-label", t.collapse);
  refs.collapseBtn.title = t.collapse;
  refs.resize.setAttribute("aria-label", t.resizeLabel);
  refs.resize.title = t.resizeHint;
  for (const key of Object.keys(refs.navButtons)) {
    refs.navButtons[key].label.textContent = t[key];
  }
  for (const key of ["subagents", "todos", "tasks"]) {
    refs.sections[key].label.textContent = t[key];
  }
  refs.contextHead.label.textContent = t.context;
  refs.entry.label.textContent = t.entry;
  entry.title = t.openEntry;
  entry.setAttribute("aria-label", t.openEntry);
  card.setAttribute("aria-label", t.title);
}

// ── 渲染分区 ─────────────────────────────────────────────────────────────────

function renderSections() {
  const t = s();
  refs.taskOutEl = null;

  // subagents: running/failed shown; completed/cancelled summarized
  {
    const sec = refs.sections.subagents;
    const all = data.subagents;
    sec.sec.hidden = false;
    sec.count.textContent = data.available.subagents ? String(all.length) : "\u2014";
    sec.list.textContent = "";
    const active = all.filter((sub) => !["completed", "cancelled"].includes(String(sub.status ?? "")));
    const done = all.filter((sub) => ["completed", "cancelled"].includes(String(sub.status ?? "")));
    const buildRow = (sub) => {
      const status = String(sub.status ?? "");
      const row = el("div", "ovs-item");
      row.dataset.state = status;
      const dot = el("span", "ovs-dot");
      const main = el("span", "ovs-item-main");
      const name = String(sub.agentName ?? sub.name ?? sub.delegationId ?? "");
      const text = el("span", "ovs-item-text", name);
      text.title = name;
      main.append(text);
      const parts = [stateText(t, status)];
      if (sub.modelId) parts.push(String(sub.modelId));
      if (status === "running" && sub.activeTool) parts.push(String(sub.activeTool));
      const subline = el("span", "ovs-item-sub", parts.filter(Boolean).join(" · "));
      subline.title = subline.textContent;
      main.append(subline);
      const elMs = subagentElapsedMs(sub);
      const meta = el("span", "ovs-item-meta", Number.isFinite(elMs) ? fmtElapsed(elMs) : "");
      row.append(dot, main, meta);
      if (status === "running" && sub.delegationId) {
        const id = String(sub.delegationId);
        const stopping = stoppingSubagents.has(id);
        const actions = el("span", "ovs-item-actions");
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
      return row;
    };
    for (const sub of active.slice(0, 30)) sec.list.append(buildRow(sub));
    if (done.length) {
      const btn = el("button", "ovs-summary");
      btn.type = "button";
      btn.setAttribute("aria-expanded", historyOpen.subagents ? "true" : "false");
      const chev = el("span", "ovs-nav-chevron");
      chev.innerHTML = ICON.chevron;
      btn.append(chev, el("span", "", t.completedSubs(done.length)));
      btn.addEventListener("click", () => {
        historyOpen.subagents = !historyOpen.subagents;
        btn.setAttribute("aria-expanded", historyOpen.subagents ? "true" : "false");
        hist.hidden = !historyOpen.subagents;
      });
      const hist = el("div", "ovs-hist");
      hist.hidden = !historyOpen.subagents;
      for (const sub of done.slice(0, 30)) hist.append(buildRow(sub));
      sec.list.append(btn, hist);
    }
  }

  // todos
  {
    const sec = refs.sections.todos;
    const list = data.todos;
    sec.sec.hidden = false;
    const done = list.filter((todo) => String(todo?.status ?? "") === "completed").length;
    const cancelled = list.filter((todo) => String(todo?.status ?? "") === "cancelled").length;
    const total = Math.max(0, list.length - cancelled);
    sec.count.textContent = !data.available.todos ? "\u2014" : list.length ? `${Math.min(done, total)}/${total}` : "0";
    if (sec.bar && sec.barFill) {
      sec.bar.hidden = list.length === 0;
      sec.barFill.style.width = total > 0 ? `${Math.round((done / total) * 100)}%` : "0%";
    }
    sec.list.textContent = "";
    for (const todo of list.slice(0, 60)) {
      const status = String(todo.status ?? "");
      const st =
        status === "completed"
          ? "completed"
          : status === "in_progress"
            ? "in_progress"
            : status === "cancelled"
              ? "cancelled"
              : "pending";
      const row = el("div", "ovs-item");
      row.dataset.state = st;
      const box = el("span", "ovs-todo-box");
      if (st === "completed") box.innerHTML = ICON.check;
      const text = String(todo.content ?? todo.text ?? todo.title ?? "");
      const textEl = el("span", "ovs-item-text", text);
      textEl.title = text;
      const main = el("span", "ovs-item-main");
      main.append(textEl);
      row.append(box, main);
      const metaText = st === "in_progress" ? t.todoInProgress : st === "cancelled" ? t.todoCancelled : "";
      if (metaText) row.append(el("span", "ovs-item-meta", metaText));
      sec.list.append(row);
    }
  }

  // background tasks: running/failed shown; exited/stopped summarized
  {
    const sec = refs.sections.tasks;
    const all = data.tasks;
    sec.sec.hidden = false;
    sec.count.textContent = data.available.tasks ? String(all.length) : "\u2014";
    sec.list.textContent = "";
    const active = all.filter((task) => ["running", "failed"].includes(String(task.state ?? "")));
    const done = all.filter((task) => !["running", "failed"].includes(String(task.state ?? "")));
    const buildRow = (task) => {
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
      const cmd = String(task.command ?? "").replace(/\s+/g, " ").trim() || taskId;
      const text = el("span", "ovs-item-text", cmd);
      text.title = cmd;
      main.append(text, el("span", "ovs-item-sub", taskStatusText(t, task)));
      const metaMs = Number(task.elapsedMs);
      const meta = el("span", "ovs-item-meta", Number.isFinite(metaMs) ? fmtElapsed(metaMs) : "");
      const chev = el("span", "ovs-nav-chevron");
      chev.innerHTML = ICON.chevron;
      row.append(dot, main, meta);
      if (state === "running" && taskId) {
        const stopping = stoppingTasks.has(taskId);
        const actions = el("span", "ovs-item-actions");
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
      row.append(chev);
      const toggle = () => {
        if (!taskId) return;
        if (openTaskId === taskId) {
          openTaskId = null;
          renderSections();
          return;
        }
        openTaskId = taskId;
        renderSections();
        if (!taskOutputs.has(taskId)) {
          taskOutputs.set(taskId, { loading: true, error: false, text: "" });
          updateTaskOutputEl();
          void loadTaskOutput(taskId);
        }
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
        pre.textContent = taskOutputText(taskId, t);
        refs.taskOutEl = pre;
        wrap.append(pre);
      }
      return wrap;
    };
    for (const task of active.slice(0, 40)) sec.list.append(buildRow(task));
    if (done.length) {
      const btn = el("button", "ovs-summary");
      btn.type = "button";
      btn.setAttribute("aria-expanded", historyOpen.tasks ? "true" : "false");
      const chev = el("span", "ovs-nav-chevron");
      chev.innerHTML = ICON.chevron;
      btn.append(chev, el("span", "", t.completedTasks(done.length)));
      btn.addEventListener("click", () => {
        historyOpen.tasks = !historyOpen.tasks;
        btn.setAttribute("aria-expanded", historyOpen.tasks ? "true" : "false");
        hist.hidden = !historyOpen.tasks;
      });
      const hist = el("div", "ovs-hist");
      hist.hidden = !historyOpen.tasks;
      for (const task of done.slice(0, 40)) hist.append(buildRow(task));
      sec.list.append(btn, hist);
    }
  }
  for (const key of ["subagents", "todos", "tasks"]) {
    const section = refs.sections[key];
    if (!section.list.childElementCount) section.list.append(el("div", "ovs-empty", data.available[key] ? t.empty : (pickLocale() === "zh" ? "\u6570\u636e\u6682\u4e0d\u53ef\u7528" : "Data unavailable")));
  }
}

function taskOutputText(id, t) {
  const entryOut = taskOutputs.get(id);
  if (!entryOut || entryOut.loading) return t.taskOutputLoading;
  if (entryOut.error) return t.taskOutputError;
  return entryOut.text || t.taskOutputEmpty;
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
  if (outEl && outEl.isConnected && openTaskId !== null) {
    const atBottom = outEl.scrollHeight - outEl.scrollTop - outEl.clientHeight <= 24;
    const text = taskOutputText(openTaskId, s());
    if (outEl.textContent !== text) outEl.textContent = text;
    if (atBottom) outEl.scrollTop = outEl.scrollHeight;
  }
}

async function loadTaskOutput(id) {
  if (disposed || taskOutBusy) return;
  taskOutBusy = true;
  try {
    const res = await bridgeInvoke("backgroundTasksOutput", { id });
    if (disposed) return;
    taskOutputs.set(id, { loading: false, error: false, text: normalizeTaskOutput(res) });
    if (openTaskId === id) updateTaskOutputEl();
  } catch {
    if (disposed) return;
    taskOutputs.set(id, { loading: false, error: true, text: "" });
    if (openTaskId === id) updateTaskOutputEl();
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

// ── 进度 / 粒子球 / 点阵 ─────────────────────────────────────────────────────

function orbShapeFromData() {
  const runningSubs = data.subagents.some((x) => String(x?.status ?? "") === "running");
  const runningTasks = data.tasks.some((x) => String(x?.state ?? "") === "running");
  if (data.progress.running || runningSubs || runningTasks) {
    if (runningSubs) return "connecting";
    if (runningTasks) return "working";
    return data.progress.toolCalls > 0 ? "working" : "searching";
  }
  if (data.progress.hasMessages) return "composing";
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
  canvas.width = Math.round(48 * dpr);
  canvas.height = Math.round(48 * dpr);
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
  if (reduced) return;
  orb.loop = (now) => {
    if (!orb || disposed) return;
    orb.raf = 0;
    if (document.hidden || !ui.expanded || activityCount() === 0) return;
    drawOrbFrame(orb, (now - orb.t0) / 1000);
    orb.raf = requestAnimationFrame(orb.loop);
  };
  syncOrbAnimation();
}

function syncOrbAnimation() {
  if (!orb) return;
  const run = !disposed && !document.hidden && ui.expanded && activityCount() > 0 && !orb.reduced && orb.loop;
  if (run && !orb.raf) orb.raf = requestAnimationFrame(orb.loop);
  else if (!run && orb.raf) { cancelAnimationFrame(orb.raf); orb.raf = 0; }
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
  const unit = (W / 96) * 1.35;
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
  else if (data.progress.running) indeterminate = true;
  else if (data.progress.hasMessages) frac = 1;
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
  if (!p) return;
  const running = data.progress.running;
  const state = running ? "running" : data.progress.hasMessages ? "done" : "idle";
  p.state.textContent = state === "running" ? t.running : state === "done" ? t.done : t.idle;
  const parts = activityParts();
  const subParts = [];
  if (parts.runSubs) subParts.push(t.statusSubagents(parts.runSubs));
  if (parts.runTasks) subParts.push(t.statusTasks(parts.runTasks));
  if (running && data.progress.currentTool) subParts.push(String(data.progress.currentTool));
  p.sub.textContent = subParts.join(" · ");
  p.sub.title = subParts.join(" · ");
  p.tools.textContent = t.toolCalls(data.progress.toolCalls ?? "\u2014");
  p.time.textContent = t.elapsed(fmtElapsed(elapsedMs()));
  p.current.textContent = running && data.progress.currentTool ? String(data.progress.currentTool) : "";
  p.current.title = p.current.textContent;
  refs.noSession.style.display = data.sessionId ? "none" : "";
  refs.noSession.textContent = data.sessionId ? "" : t.noSession;
  renderDotMatrix();
  updateOrb();
}

function renderEntryBadge() {
  const t = s();
  const parts = activityParts();
  if (!refs.entry) return;
  refs.entry.label.textContent = t.entry;
  entry.title = t.openEntry;
  entry.setAttribute("aria-label", t.openEntry);
  if (parts.total > 0) {
    refs.entry.badge.hidden = false;
    refs.entry.count.textContent = String(parts.total);
    refs.entry.badge.dataset.tone = "run";
    refs.entry.badge.title = t.runningCount(parts.total);
  } else {
    refs.entry.badge.hidden = true;
    refs.entry.badge.removeAttribute("title");
  }
}


function gitCount(result){
  return ["unstaged","staged","untracked","conflicts"].reduce((n,k)=>n+Math.max(0,Number(result?.groups?.[k]?.count)||0),0);
}
function renderGitSection(){
 const sec=refs.sections?.git;if(!sec)return;
 const result=gitSession===getActiveSessionId()?gitResult:null;
 const zh=pickLocale()==="zh", signature=JSON.stringify([result,zh]);
 if(gitSignature===signature)return;gitSignature=signature;
 sec.list.replaceChildren();sec.branch.textContent="";sec.branch.title="";
 sec.count.textContent="";sec.count.title="";
 const count=result?.state==="ready"?gitCount(result):0;
 const hasChanges=count>0;
 sec.sec.dataset.empty=String(!hasChanges);
 sec.hbtn.disabled=!hasChanges;
 function openLink(text){const b=el("button","ovs-summary",text);b.type="button";b.addEventListener("click",()=>void openGitTool());sec.list.append(b);}
 if(result?.state!=="ready"){
  sec.count.textContent=result?.state==="unbound"?(zh?"未选择仓库":"No repository bound"):(zh?"未获取状态":"Status unavailable");
  return;
 }
 if(!hasChanges){sec.count.textContent=zh?"无变更":"Clean";return;}
 sec.branch.textContent=result.branch||"HEAD";sec.branch.title=sec.branch.textContent;
 const groups=[["unstaged",zh?"修改":"Modified"],["staged",zh?"已暂存":"Staged"],["untracked",zh?"未跟踪":"Untracked"],["conflicts",zh?"冲突":"Conflicts"]];
 const groupsCounts=groups.map(([k,name])=>[k,name,Math.max(0,Number(result.groups?.[k]?.count)||0)]);
 sec.count.textContent=groupsCounts.filter(x=>x[2]).map(([k,name,n])=>((zh?{unstaged:"改",staged:"暂",untracked:"新",conflicts:"冲"}:{unstaged:"M",staged:"S",untracked:"U",conflicts:"!"})[k])+n).join(" · ");
 sec.count.title=groupsCounts.filter(x=>x[2]).map(([,name,n])=>name+" "+n).join(" · ");
 let displayed=0;const availableGroups=groupsCounts.filter(x=>x[2]>0);
 const allocations=Object.fromEntries(availableGroups.map(([k])=>[k,1]));
 let slots=5-availableGroups.length;
 while(slots>0){let advanced=false;for(const [k,,n] of availableGroups){if(slots<=0)break;if(allocations[k]<Math.min(n,result.groups?.[k]?.files?.length||0)){allocations[k]++;slots--;advanced=true;}}if(!advanced)break;}
 for(const [k,name,n] of availableGroups){
  sec.list.append(el("div","ovs-git-group",name+" "+n));
  const files=Array.isArray(result.groups[k]?.files)?result.groups[k].files:[];
  for(const file of files.slice(0,Math.min(allocations[k],5-displayed))){
   const path=String(file.path||"");if(!path)continue;
   const row=el("button","ovs-git-file");row.type="button";row.title=path;
   const code=String(file.code||"?").slice(0,2),name=path.replaceAll("\\","/").split("/").pop()||path;
   const text=el("span","ovs-git-name",name),badge=el("span","ovs-git-code",code);badge.dataset.code=code;badge.dataset.group=k;
   row.append(text,badge);row.addEventListener("click",()=>void openGitTool());sec.list.append(row);displayed++;
  }
 }
 if(count>displayed)openLink(zh?"另有 "+(count-displayed)+" 项":"+"+(count-displayed)+" more");
}
async function refreshGitSummary(force=false){
 if(disposed||document.hidden||!ui.expanded)return;
 const sid=getActiveSessionId();
 if(sid!==gitSession){gitSession=sid;gitResult=null;gitSignature=null;gitNextAt=0;gitGeneration++;renderGitSection();}
 if(!sid||gitBusy||(!force&&Date.now()<gitNextAt))return;
 const pd=window.piDesktop,channel=pd?.channels?.invoke?.pluginRendererCall;
 if(!channel||typeof pd.invoke!=="function")return;
 gitBusy=true;const generation=gitGeneration;gitNextAt=Date.now()+GIT_SUMMARY_MS;
 try{
  const raw=await pd.invoke(channel,GIT_PROVIDER,"gitSummary",{sessionId:sid});
  if(disposed||!ui.expanded||generation!==gitGeneration||getActiveSessionId()!==sid)return;
  if(raw?.ok===false)throw Error("Git summary unavailable");
  const result=raw?.ok===true?raw.data:raw;
  gitResult=result?.sessionId===sid&&["ready","unbound","unavailable"].includes(result.state)?result:{state:"unavailable",sessionId:sid};
  renderGitSection();syncSections();
 }catch{
  if(!disposed&&generation===gitGeneration&&getActiveSessionId()===sid){gitResult={state:"unavailable",sessionId:sid};gitNextAt=Date.now()+30000;renderGitSection();syncSections();}
 }finally{gitBusy=false;}
}

function renderAll() {
  renderStaticLabels();
  renderEntryBadge();
  if (!ui.expanded || document.hidden) {
    syncOrbAnimation();
    if (!document.hidden) layout();
    return;
  }
  applySectionExpanded();
  renderSections();
  renderGitSection();
  renderProgress();
  syncContextClone();
  syncOrbAnimation();
  layout();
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

function syncContextClone() {
  if (disposed || !ui.expanded || !expandedSections.context || document.hidden || !refs.contextSec || !refs.contextClone) return;
  const hostBody = document.querySelector(".session-context-surface .session-context-body");
  if (!hostBody) {
    pruneCtx(null);
    refs.contextSec.hidden = false;
    lastCtxHtml = null;
    refs.contextClone.textContent = "";
    refs.contextClone.append(el("div", "ovs-empty", s().empty));
    return;
  }
  refs.contextSec.hidden = false;
  const html = String(data.available.todos) + "|" + hostBody.innerHTML;
  if (html === lastCtxHtml && refs.contextClone.firstElementChild) return;
  lastCtxHtml = html;
  pruneCtx(hostBody);

  const clone = hostBody.cloneNode(true);
  // 1) 先按同构节点顺序建立克隆映射（在删除/清洗之前，避免节点错位）
  const origList = [hostBody, ...hostBody.querySelectorAll("*")];
  const cloneList = [clone, ...clone.querySelectorAll("*")];
  const len = Math.min(origList.length, cloneList.length);
  for (let i = 0; i < len; i++) {
    const orig = origList[i];
    const node = cloneList[i];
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
  // 2) 清洗：移除可执行/外链内容与关联属性
  for (const bad of clone.querySelectorAll("script,style,link,iframe,object,embed,meta,base")) bad.remove();
  for (const node of [clone, ...clone.querySelectorAll("*")]) {
    for (const attr of [...node.attributes]) {
      const name = attr.name.toLowerCase();
      if (
        name === "id" ||
        name === "for" ||
        name === "href" ||
        name === "src" ||
        name === "srcset" ||
        name === "poster" ||
        name === "style" ||
        name === "xlink:href" ||
        name.startsWith("on") ||
        name === "aria-controls" ||
        name === "aria-labelledby" ||
        name === "aria-describedby"
      ) {
        node.removeAttribute(attr.name);
      }
    }
  }
  // The dedicated Todos section already shows this exact native checklist.
  if (data.available.todos) for (const duplicate of clone.querySelectorAll(".session-context-todos")) duplicate.remove();
  clone.removeAttribute("id");
  clone.classList.add("ovs-ctx-clone");
  refs.contextClone.textContent = "";
  refs.contextClone.append(clone);
}

function forwardCloneClick(ev) {
  if (disposed) return;
  const target = ev.target instanceof Element ? ev.target.closest("[data-ovs-cid]") : null;
  if (!target || !refs.contextClone?.contains(target)) return;
  ev.preventDefault();
  ev.stopPropagation();
  const docPath = target.getAttribute("data-ovs-doc");
  if (docPath) {
    openDocumentPreview(docPath);
    return;
  }
  const cid = target.getAttribute("data-ovs-cid") || "";
  const orig = cid ? ctxEls.get(cid) : null;
  if (orig && orig.isConnected) {
    if (typeof orig.click === "function") orig.click();
    else orig.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    setTimeout(() => {
      if (!disposed) void refreshData();
    }, 140);
  }
}

function forwardCloneKeydown(ev) {
  if (ev.key !== "Enter" && ev.key !== " ") return;
  const target = ev.target instanceof Element ? ev.target.closest("[data-ovs-cid]") : null;
  if (!target || !refs.contextClone?.contains(target)) return;
  ev.preventDefault();
  forwardCloneClick(ev);
}

// ── 快捷入口 / 文档预览 ─────────────────────────────────────────────────────

function findWorkTab(id) {
  const tabs = [...document.querySelectorAll(".work-panel-tab[data-work-panel-tab-id]")];
  const tab = tabs.find((item) => item.dataset.workPanelTabId === id ||
    item.dataset.workPanelTabId?.startsWith(id + ":"));
  return tab?.querySelector(".work-panel-tab-button") || null;
}

// A bounded wait for native React navigation, not a second polling loop.
async function waitNative(selector, timeoutMs = 2400) {
  const end = Date.now() + timeoutMs;
  do {
    if (disposed) return null;
    const item = document.querySelector(selector);
    if (item && !item.disabled) return item;
    await new Promise((resolve) => setTimeout(resolve, 80));
  } while (Date.now() < end);
  return null;
}
let navBusy = false;
async function openWorkTool(id) {
  const tabId = id === "review" ? id : "plugin:" + id;
  let existing = findWorkTab(tabId);
  if (existing) { existing.click(); return; }
  if (!document.querySelector(".work-panel-new-tab")) {
    const toggle = document.querySelector("button.app-work-panel-toggle:not([disabled])");
    if (!toggle) return;
    toggle.click();
    if (!await waitNative(".work-panel-new-tab")) return;
    existing = findWorkTab(tabId);
    if (existing) { existing.click(); return; }
  }
  // The native launcher supports review and registered plugin views only.
  const newTab = document.querySelector(".work-panel-new-tab");
  if (!newTab) return;
  const oldTabs = new Set(document.querySelectorAll(".work-panel-tab[data-work-panel-tab-id]"));
  newTab.click();
  const row = await waitNative('.work-panel-launcher-row[data-work-panel-launcher-item="' + id + '"]', 700);
  if (row) { row.click(); return; }
  // No registered tool: close only the empty tab this action created.
  for (const tab of document.querySelectorAll(".work-panel-tab[data-work-panel-tab-id]")) {
    if (!oldTabs.has(tab) && tab.dataset.workPanelTabId?.startsWith("new:")) {
      tab.querySelector(".work-panel-tab-close")?.click();
    }
  }
}

async function openGitTool() {
  const preferred = "io.github.zhanxuan01qaq.gitlens-multirepo/git";
  // Ask the native host only when clicked, not by periodic polling.
  const views = await bridgeInvoke("pluginViews").catch(() => null);
  if (Array.isArray(views) && views.some(view => view?.ref === preferred)) {
    await openWorkTool(preferred);
    return;
  }
  await openWorkTool("pi.gitlens/git");
}

async function openInstalledPlugins() {
  let installed = document.querySelector("#plugins-tab-installed");
  if (installed) { if (installed.getAttribute("aria-selected") !== "true") installed.click(); return; }
  // Never match our own [data-nav=plugins] button.
  let nav = document.querySelector('button.sidebar-primary-item[data-nav="plugins"]');
  if (!nav) {
    const toggle = document.querySelector('button[data-nav="toggle-sidebar"][aria-expanded="false"]');
    if (!toggle) return;
    toggle.click();
    nav = await waitNative('button.sidebar-primary-item[data-nav="plugins"]');
  }
  if (!nav) return;
  if (nav.getAttribute("aria-current") !== "page") nav.click();
  installed = await waitNative("#plugins-tab-installed");
  if (installed && installed.getAttribute("aria-selected") !== "true") installed.click();
}

/** Dedicated file browser / document reader, never the stock file manager. */
async function openDocumentPreview(path = "") {
  const targetPath = String(path || "").trim();
  const deliver = () => window.dispatchEvent(new CustomEvent(DOC_PREVIEW_EVENT, { detail: { path: targetPath } }));
  if (document.documentElement?.hasAttribute(DOC_PREVIEW_READY_ATTR)) {
    deliver();
    return;
  }
  // Renderer extension may not yet be active. Open only its own native view.
  await openWorkTool("io.github.zhanxuan01qaq.document-preview/document-preview");
  if (targetPath && await waitNative("html[" + DOC_PREVIEW_READY_ATTR + "]", 700)) deliver();
}

async function runNavAction(key) {
  if (navBusy) return;
  navBusy = true;
  try {
    switch (key) {
      case "review": await openWorkTool("review"); break;
      case "files": await openDocumentPreview(""); break;
      case "git": await openGitTool(); break;
      case "browser": await openWorkTool("pi.browser/browser"); break;
      case "plugins": await openInstalledPlugins(); break;
    }
  } finally { navBusy = false; }
}

// ── 自动展开 / 折叠状态机 ───────────────────────────────────────────────────

function setExpanded(expanded) {
  if (!root || !card || !entry) return;
  const next = !!expanded;
  const focused = document.activeElement;
  ui.expanded = next;
  if (next) renderAll();
  // Resolve the previous computed state before the target changes, even during first paint.
  void getComputedStyle(card).opacity;
  root.dataset.expanded = next ? "true" : "false";
  card.inert = !next;
  card.setAttribute("aria-hidden", next ? "false" : "true");
  entry.inert = next;
  entry.setAttribute("aria-hidden", next ? "true" : "false");
  entry.setAttribute("aria-expanded", next ? "true" : "false");
  if (next && focused === entry) refs.collapseBtn?.focus({ preventScroll: true });
  if (!next && card.contains(focused)) entry.focus({ preventScroll: true });
  if (!next) syncOrbAnimation();
}

// Compare only native file-change rows, not the historical presence of a diff.
// Snapshot a baseline for each session; changing sessions never counts as an edit.
function sampleFileChanges() {
  const sid = getActiveSessionId();
  if (sid !== fileSessionId) {
    fileSessionId = sid;
    fileSignature = null;
    fileActiveUntil = 0;
  }
  if (!sid) return;
  const body = document.querySelector(".session-context-surface .session-context-body");
  if (!body) return;
  const changes = [...body.querySelectorAll(".diff-counts")].slice(0, 100).map(count => {
    const row = count.closest(".session-context-inline-row, li") || count.parentElement;
    return [row?.getAttribute("title") || row?.textContent?.slice(0, 300), count.textContent].join("|");
  }).sort().join("\n");
  if (fileSignature !== null && changes && changes !== fileSignature) fileActiveUntil = Date.now() + SECTION_EDIT_GRACE;
  fileSignature = changes;
}

// Only internal sections react to live activity. A manual override is
// respected throughout the current activity phase, then reset on the next phase.
function resetSections() {
  for (const key of SECTION_KEYS) {
    sectionControls[key].active = false;
    sectionControls[key].override = null;
    expandedSections[key] = false;
  }
}
function syncSections() {
  if (disposed) return;
  const sid = getActiveSessionId();
  if (sid !== sectionSessionId) {
    sectionSessionId = sid;
    resetSections();
  }
  const valid = !!sid && sectionDataSessionId === sid;
  const active = {
    context: !!sid && fileSessionId === sid && Date.now() < fileActiveUntil,
    subagents: valid && data.subagents.some(x => x.status === "running"),
    todos: valid && data.todos.some(x => x.status === "in_progress" ||
      (data.progress.running && x.status === "pending")),
    tasks: valid && data.tasks.some(x => x.state === "running"),
    git: !!sid && gitSession===sid && gitResult?.state==="ready" && gitCount(gitResult)>0,
  };
  const wasContext = expandedSections.context;
  for (const key of SECTION_KEYS) {
    const state = sectionControls[key];
    const now = !!active[key];
    if (now !== state.active) { state.active = now; state.override = null; }
    if (key === "git" && !now) state.override = null;
    expandedSections[key] = state.override ?? now;
  }
  applySectionExpanded();
  if (!wasContext && expandedSections.context && ui.expanded) syncContextClone();
}

function savedOpenPreference() {
  try { return localStorage.getItem(OPEN_KEY) !== "false"; } catch { return true; }
}
function setManualOpen(open) {
  try { localStorage.setItem(OPEN_KEY, String(open)); } catch { /* ignore */ }
  setExpanded(open);
  if (open) { void refreshData(); void refreshGitSummary(true); }
}
function manualOpen() { setManualOpen(true); }
function manualCollapse() { setManualOpen(false); }

// ── 定位与宽度 ───────────────────────────────────────────────────────────────

// The host animates flex-basis/width of its work panel for 150–200 ms.
// ResizeObserver fires after each layout change and before the frame is painted.
// Keep the floating root aligned with that exact geometry, not with a 1 s timer.
function observeNativeLayout(surface, composer) {
  if (!layoutObserver && typeof ResizeObserver === "function") {
    layoutObserver = new ResizeObserver(() => { if (!disposed) layout(); });
  }
  if (!layoutObserver) return;
  const targets = [surface, composer, document.querySelector(".main-pane")].filter((x, i, a) => x && a.indexOf(x) === i);
  if (targets.length === layoutTargets.length && targets.every((x,i) => x === layoutTargets[i])) return;
  layoutObserver.disconnect();
  layoutTargets = targets;
  for (const target of targets) layoutObserver.observe(target);
}

function onNativePanelMotion(event) {
  if (event.target instanceof Element && event.target.matches(".work-panel,.sidebar")) layout();
}

function layout() {
  if (!root) return;
  const surface = document.querySelector(".chat-surface");
  const composer = document.querySelector(".composer-dock");
  observeNativeLayout(surface, composer);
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
  const top = sRect.top + toolbar + 12 + banner;
  const maxAllowed = Math.max(240, Math.min(MAX_WIDTH, Math.round(sRect.width - 24)));
  const desired = customWidth !== null ? customWidth : DEFAULT_WIDTH;
  const width = Math.max(Math.min(MIN_WIDTH, maxAllowed), Math.min(maxAllowed, Math.round(desired)));
  const bottom = composer ? composer.getBoundingClientRect().top : window.innerHeight - 120;
  const maxH = Math.max(160, Math.round(bottom - top - 16));
  const left = Math.round(sRect.right - 12 - width);
  root.style.left = `${left}px`;
  root.style.top = `${Math.round(top)}px`;
  root.style.width = `${width}px`;
  root.style.maxHeight = `${maxH}px`;
}

let dragState = null;

function onResizePointerDown(ev) {
  if (ev.button !== undefined && ev.button !== 0) return;
  ev.preventDefault();
  dragState = { pointerId: ev.pointerId, startWidth: root.getBoundingClientRect().width };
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
  const maxW = Math.max(240, Math.min(MAX_WIDTH, Math.round(sRect.width - 24)));
  const width = Math.max(240, Math.min(maxW, Math.round(sRect.right - 12 - ev.clientX)));
  customWidth = clampWidth(width);
  layout();
  ev.preventDefault();
}

function onResizePointerUp() {
  if (!dragState) return;
  const surface = document.querySelector(".chat-surface");
  const sRect = surface ? surface.getBoundingClientRect() : null;
  const maxW = sRect ? Math.max(240, Math.min(MAX_WIDTH, Math.round(sRect.width - 24))) : MAX_WIDTH;
  if (customWidth !== null) {
    customWidth = Math.max(Math.min(MIN_WIDTH, maxW), Math.min(maxW, customWidth));
    saveWidth(customWidth);
  }
  endResizeDrag();
  layout();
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
  layout();
}

function onResizeKeyDown(ev) {
  if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
  ev.preventDefault();
  const surface = document.querySelector(".chat-surface");
  const sRect = surface ? surface.getBoundingClientRect() : null;
  const maxW = sRect ? Math.max(240, Math.min(MAX_WIDTH, Math.round(sRect.width - 24))) : MAX_WIDTH;
  const current = customWidth !== null ? customWidth : Math.round(root.getBoundingClientRect().width) || DEFAULT_WIDTH;
  const next = Math.max(Math.min(MIN_WIDTH, maxW), Math.min(maxW, current + (ev.key === "ArrowLeft" ? 24 : -24)));
  customWidth = next;
  saveWidth(next);
  layout();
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

function numOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function trimSubagent(sub) {
  if (!sub || typeof sub !== "object") return null;
  return {
    delegationId: String(sub.delegationId ?? sub.id ?? ""),
    agentName: String(sub.agentName ?? sub.name ?? "").slice(0, 120),
    status: String(sub.status ?? ""),
    modelId: String(sub.modelId ?? "").slice(0, 120),
    activeTool: String(sub.activeTool ?? "").slice(0, 120),
    startedAt: numOrNull(sub.startedAt),
    completedAt: numOrNull(sub.completedAt),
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
    elapsedMs: numOrNull(task.elapsedMs),
    startedAt: numOrNull(task.startedAt),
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

async function refreshData() {
  if (disposed || document.hidden || refreshingData) return;
  refreshingData = true;
  lastRefreshAt = Date.now();
  try {
    const sessionId = getActiveSessionId();
    const pd = window.piDesktop;
    if (!pd || typeof pd.invoke !== "function") {
      data.bridgeOk = false;
      data.available = { subagents: false, todos: false, tasks: false };
      document.documentElement.removeAttribute("data-ovs-task-dock-ready");
      data.sessionId = sessionId;
      sectionDataSessionId = null;
      data.subagents = [];
      data.todos = [];
      data.tasks = [];
      data.progress = { running: false, hasMessages: false, toolCalls: 0, firstTs: null, lastTs: null, elapsedMs: null, currentTool: "" };
      renderAll();
      syncSections();
      return;
    }
    data.bridgeOk = true;
    data.sessionId = sessionId;

    const tasksPromise = bridgeInvoke("backgroundTasksList").catch(() => null);
    const subsPromise = sessionId
      ? bridgeInvoke("subagentsList", { sessionId }).catch(() => null)
      : Promise.resolve(null);
    const todosPromise = sessionId
      ? bridgeInvoke("todosGet", { sessionId }).catch(() => null)
      : Promise.resolve(null);
    const sessPromise = sessionId
      ? bridgeInvoke("sessionGet", { id: sessionId, messageLimit: 200, contentLimit: 1024 }).catch(() => null)
      : Promise.resolve(null);
    const [tasksRes, subsRes, todosRes, sessRes] = await Promise.all([
      tasksPromise,
      subsPromise,
      todosPromise,
      sessPromise,
    ]);
    if (disposed || getActiveSessionId() !== sessionId) return;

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
    const messages = currentTurn(Array.isArray(session?.messages) ? session.messages : []);
    const seenToolIds = new Set(messages.filter(m => m?.role === "tool").map(m => String(m.toolCallId ?? m.id ?? "")));
    let firstTs = null;
    let lastTs = null;
    for (const m of messages) {
      const ts = tsOf(m);
      if (ts !== null) {
        if (firstTs === null || ts < firstTs) firstTs = ts;
        if (lastTs === null || ts > lastTs) lastTs = ts;
      }
    }
    const live = liveRun?.sessionId === sessionId && (liveRun.startedAt === null || firstTs === null || liveRun.startedAt >= firstTs) ? liveRun : null;
    const extraTools = live ? [...live.tools.keys()].filter(id => !seenToolIds.has(id)).length : 0;
    const toolCalls = session ? countToolCalls(messages) + extraTools : live && live.tools.size ? "\u2265" + live.tools.size : null;
    if (live?.startedAt != null && (firstTs === null || live.startedAt < firstTs)) firstTs = live.startedAt;
    if (live?.endedAt != null) lastTs = Math.max(lastTs ?? 0, live.endedAt);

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
      session?.isRunning === true ||
      (live?.startedAt != null && live.endedAt === null);

    data.available = { subagents: subsRes !== null, todos: todosRes !== null, tasks: tasksRes !== null };
    document.documentElement.toggleAttribute("data-ovs-task-dock-ready", !!sessionId && data.available.subagents && data.available.todos && data.available.tasks);
    data.subagents = subagents;
    data.todos = todos;
    data.tasks = tasks;
    sectionDataSessionId = sessionId;
    data.progress = {
      running,
      hasMessages: messages.length > 0,
      toolCalls,
      firstTs,
      lastTs,
      elapsedMs: firstTs === null ? null : (running ? Date.now() : lastTs ?? firstTs) - firstTs,
      currentTool: running ? ([...(live?.tools.values() || [])].reverse().find(t => t.running)?.name || currentToolName(messages.filter(m => !live?.tools.has(String(m.toolCallId ?? m.id ?? ""))))) : "",
    };

    const liveIds = new Set(tasks.map((task) => task.id));
    for (const id of [...taskOutputs.keys()]) {
      if (!liveIds.has(id)) taskOutputs.delete(id);
    }
    if (openTaskId !== null && !liveIds.has(openTaskId)) {
      taskOutputs.delete(openTaskId);
      openTaskId = null;
    }
    for (const id of [...stoppingSubagents]) {
      if (!subagents.some((x) => String(x?.delegationId ?? "") === id)) stoppingSubagents.delete(id);
    }
    for (const id of [...stoppingTasks]) {
      if (!tasks.some((x) => String(x?.id ?? "") === id && String(x?.state ?? "") === "running")) {
        stoppingTasks.delete(id);
      }
    }

    sampleFileChanges();
    syncSections();
    renderAll();
  } finally {
    refreshingData = false;
  }
}

// ── 生命周期 ─────────────────────────────────────────────────────────────────

function onAgentMessage(packet) {
  const sid = getActiveSessionId();
  if (!sid || packet?.sessionId !== sid) return;
  const event = packet.event;
  const ts = tsOf(packet);
  const kind = event?.type;
  if (kind === "agent_start") {
    liveRun = { sessionId: sid, startedAt: ts, endedAt: null, tools: new Map() };
  } else if (kind === "tool_start" || kind === "tool_end") {
    if (!liveRun || liveRun.sessionId !== sid || liveRun.endedAt !== null)
      liveRun = { sessionId: sid, startedAt: null, endedAt: null, tools: new Map() };
    const id = event.toolCallId;
    if (id) {
      const old = liveRun.tools.get(id);
      liveRun.tools.set(id, { name: String(event.toolName ?? old?.name ?? "").slice(0, 80), running: kind === "tool_start" });
    }
  } else if (kind === "agent_end" && liveRun?.sessionId === sid) {
    liveRun.endedAt = ts ?? Date.now();
  }
  if (["agent_start", "agent_end", "turn_start", "turn_end", "tool_start", "tool_end", "message_end"].includes(kind)) void refreshData();
}

export async function onLoad(api) {
  hostApi = api || null;
  disposed = false;
  customWidth = loadWidth();
  lastLocale = "";
  lastCtxHtml = null;
  ui.expanded = false;
  sectionSessionId = null; sectionDataSessionId = null;
  resetSections();

  styleEl = document.createElement("style");
  styleEl.setAttribute(STYLE_ATTR, "");
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);

  buildRoot();
  document.body.appendChild(root);
  refs.resize.addEventListener("pointerdown", onResizePointerDown);
  refs.resize.addEventListener("dblclick", onResizeDoubleClick);
  refs.resize.addEventListener("keydown", onResizeKeyDown);
  window.addEventListener("resize", layout);
  document.addEventListener("animationstart", onNativePanelMotion, true);
  document.addEventListener("animationend", onNativePanelMotion, true);
  document.addEventListener("animationcancel", onNativePanelMotion, true);
  document.addEventListener("visibilitychange", onVisibility);
  initOrb(refs.progress.orb);

  unsubEvents = [
    bridgeOn("backgroundTasksChanged", () => void refreshData()),
    bridgeOn("subagentsChanged", () => void refreshData()),
    bridgeOn("todosChanged", () => void refreshData()),
    bridgeOn("sessionsChanged", () => void refreshData()),
    bridgeOn("agentMessage", onAgentMessage),
  ].filter(Boolean);

  renderStaticLabels();
  renderAll();
  setExpanded(savedOpenPreference());
  syncSections(); // 初始有运行中的任务 / 子智能体 / 审批时自动展开

  void refreshData();
  void refreshGitSummary(true);
  refreshTimer = setInterval(() => {
    if (disposed || document.hidden) return;
    const interval = activityCount() > 0 ? REFRESH_MS : IDLE_REFRESH_MS;
    if (Date.now() - lastRefreshAt >= interval) void refreshData();
  }, REFRESH_MS);
  tickTimer = setInterval(() => {
    if (disposed || document.hidden) return;
    layout();
    sampleFileChanges();
    syncSections();
    if (!ui.expanded) return;
    void refreshGitSummary();
    renderProgress();
    maybeRefreshTaskOutput();
  }, TICK_MS);
}

export async function onUnload() {
  cleanup();
}

function onVisibility() {
  syncOrbAnimation();
  if (!document.hidden) { renderAll(); void refreshData(); void refreshGitSummary(true); }
}

function cleanup() {
  disposed = true;
  gitGeneration++;gitSession=null;gitResult=null;gitSignature=null;gitNextAt=0;
  liveRun = null;
  fileSessionId = null; fileSignature = null; fileActiveUntil = 0;
  document.documentElement.removeAttribute("data-ovs-task-dock-ready");
  sectionSessionId = null; sectionDataSessionId = null; resetSections();
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
  if (raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  destroyOrb();
  hostApi = null;
  window.removeEventListener("resize", layout);
  document.removeEventListener("animationstart", onNativePanelMotion, true);
  document.removeEventListener("animationend", onNativePanelMotion, true);
  document.removeEventListener("animationcancel", onNativePanelMotion, true);
  layoutObserver?.disconnect(); layoutObserver = null; layoutTargets = [];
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
  if (refs.contextClone) {
    refs.contextClone.removeEventListener("click", forwardCloneClick);
    refs.contextClone.removeEventListener("keydown", forwardCloneKeydown);
  }
  endResizeDrag();
  lastCtxHtml = null;
  openTaskId = null;
  taskOutBusy = false;
  taskOutputs.clear();
  stoppingSubagents.clear();
  stoppingTasks.clear();
  ctxEls.clear();
  if (root) {
    root.remove();
    root = null;
  }
  card = null;
  entry = null;
  refs = {};
  ui.expanded = false;
  if (styleEl) {
    styleEl.remove();
    styleEl = null;
  }
}
