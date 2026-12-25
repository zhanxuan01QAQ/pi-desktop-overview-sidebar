# 会话概览侧栏 · 任务总览

PI-Desktop 右侧工作面板的「任务总览」插件：把当前会话的进度、审批、子智能体、待办、后台任务与会话上下文聚合到一个独立的 work panel 标签里。

- 插件 ID：`io.github.zhanxuan01qaq.overview-sidebar`
- 版本：`0.3.0`
- 仓库：<https://github.com/zhanxuan01QAQ/pi-desktop-overview-sidebar>
- 拆分说明：0.3.0 起从本仓库拆出独立的文档预览插件 `io.github.zhanxuan01qaq.document-preview`（仓库 <https://github.com/zhanxuan01QAQ/pi-desktop-document-preview>）。本仓库只保留「任务总览」与宿主整合逻辑，不再包含文档预览视图、解析器或 `fs.read` 权限。

## 功能

- **独立「任务总览」工作面板视图**（`contributes.views` id `tasks`，`views/task-overview.html`）：
  - 顶部会话徽标、运行中计数、「文档预览」与「立即刷新」按钮；
  - **任务进度**：Canvas 粒子球（5 种状态形态：connecting / searching / working / composing / thinking，支持 `prefers-reduced-motion` 与页面隐藏暂停）+ 28 格点阵进度条；
  - **快捷入口**：审查 / 文档预览 / 文件 / 终端 / 浏览器 / 插件；
  - **审批**（只读）：权限请求 / 需要回答 / 计划待审批；
  - **子智能体**：状态点 + 名称 + 状态 / 模型 / 当前工具 + 耗时，运行中可「停止」；
  - **待办**：完成比进度条 + completed / in_progress / pending / cancelled 四态，无数据自动隐藏；
  - **后台任务**：状态 / 退出码 / 耗时，点击展开输出（运行中刷新），运行中可「停止」；
  - **会话上下文**：镜像宿主原「会话上下文」卡片（移除脚本 / 内联事件 / 链接地址 / id 与 aria 关联），点击镜像条目时在宿主原控件上转发点击；点击文档行时改为交给文档预览插件打开。
- **聊天区右上角精简入口**：固定定位的「任务总览」胶囊按钮，带运行中子智能体 / 后台任务计数徽标；点击打开或复用任务总览标签。
- **宿主组件整合**：隐藏宿主原本独立的 `.session-context-surface` 卡片与任务停靠条 `[data-testid="task-dock"]`，内容由本插件的任务总览分区展示（使用概览自己的样式，不复制宿主小部件 DOM）。
- **低干扰**：任务总览视图每 700ms 从主进程读取快照；渲染层每 2s 采集并推送快照（仅在内容变化时发送），每 450ms 轮询命令队列；无活动会话时显示「暂无活动会话」。

### 与文档预览插件的协作

文档预览已拆成独立插件。点击任务总览里的「文档预览」快捷入口或会话上下文里的文档行时：

1. 任务总览视图调用本插件主进程 `ovsTasks.openPreview`（工作区相对路径，可为空；空路径打开空预览页）；
2. 主进程把 `{ type: "openPreview", path }` 放进命令队列；
3. 渲染层轮询到命令后派发窗口事件 `pi-document-preview:open`，`detail` 为 `{ path }`；
4. 已安装的 `文档预览` 插件渲染层监听该事件，调用它自己的 `openPreview`，打开独立「文档预览」标签并加载该文件；
5. 如果文档预览插件尚未就绪（渲染层没有设置 `data-pi-document-preview-ready` 标记），渲染层会退回到工作面板标签启动器尝试打开「文档预览」/「文件管理器」。

> 想让文档在右侧面板里预览，请同时安装 **文档预览 0.1.0+**（`io.github.zhanxuan01qaq.document-preview`）。本插件只负责发出打开请求，不读取文件内容。

## 安装

1. 在 PI-Desktop 打开插件页 →「安装插件包」，选择 Release 中的 `io.github.zhanxuan01qaq.overview-sidebar-0.3.0.piplug`（或在本地 `PluginPack("overview-sidebar")` 后安装 `dist/` 里的包）。
2. 授权以下权限：
   - `renderer.extension`：在宿主窗口中注入浮动「任务总览」按钮与少量样式，调用 `window.piDesktop.invoke` 采集本地会话数据，并隐藏宿主原「会话上下文」卡片与任务停靠条；
   - `ui.view`：注册右侧工作面板的「任务总览」视图。
   - **不再申请 `fs.read`**；不读取 / 不写入工作区文件。
3. 如需文档预览，再安装独立插件 `文档预览`（`io.github.zhanxuan01qaq.document-preview`）。
4. 如果此前装过 0.2.0（含内置文档预览视图），升级到本版本会移除旧 `preview` 视图与文件读取权限；旧版 `文档预览` 标签由新插件替代。

## 使用

| 入口 | 行为 |
| --- | --- |
| 聊天区右上角「任务总览」按钮 | `plugin.call("openTasks")` → 主进程 `pi.ui.revealView({ viewId: "tasks" })`，在右侧工作面板打开 / 复用任务总览标签 |
| 工作面板标签启动器 | 直接选择「任务总览」 |
| 任务总览里的「文档预览」按钮 | 调用 `ovsTasks.openPreview` → 跨插件事件交给文档预览插件（不传路径，打开空预览页 / 文件管理器入口） |
| 会话上下文里的文档文件名（`.pdf/.docx/.doc/.xlsx/.csv/.tsv/.md/.markdown/.txt/.odt/.rtf/.pptx`） | 从行 `title` 的 `root · path` 或 `.session-context-text > span` 提取工作区相对路径，调用 `ovsTasks.openPreview` 带路径交给文档预览插件 |
| 快捷入口：审查 / 文件 / 终端 / 浏览器 | 写入主进程命令队列 `ovsTasks.nav`，渲染层优先切到工作面板已有的对应标签；没有则打开 `.work-panel-new-tab` 启动器并点击匹配行；面板未打开时先尝试展开侧栏 |
| 快捷入口：插件 | 点击宿主 `[data-nav="plugins"]` |
| 子智能体 / 后台任务「停止」 | `ovsTasks.stopSubagent` / `ovsTasks.stopTask` → 主进程队列 → 渲染层调用 `window.piDesktop.invoke("agentStopSubagents", { sessionId, delegationIds: [id] })` / `backgroundTasksStop` |
| 后台任务展开输出 | `ovsTasks.requestOutput` → 渲染层调用 `backgroundTasksOutput` 并把输出写回快照（运行中每秒刷新，错误静默） |
| 会话上下文普通条目 | `ovsTasks.contextClick` 带条目 cid → 渲染层点击宿主原元素，并 120ms 后刷新快照 |

## 架构

```text
宿主窗口（PI-Desktop 渲染进程）
├─ renderer/overview.mjs      浮动「任务总览」按钮、DOM 采集、快照推送、命令执行、隐藏宿主上下文卡片 / 任务停靠条
│   ├─ window.piDesktop.invoke：subagentsList / todosGet / backgroundTasksList / sessionGet / pendingInteractive / plansPending / backgroundTasksOutput
│   ├─ window.piDesktop.invoke：backgroundTasksStop / agentStopSubagents（仅用户点击「停止」时）
│   └─ plugin.call：openTasks / pushTasksSnapshot / pollCommands
├─ 主进程 main.js            快照存储与命令队列（onPanelInvoke：ovsTasks.*）
└─ 工作面板视图 views/task-overview.*   只读快照、本地 Canvas 粒子球与点阵、发起 ovsTasks.* 操作
    └─ 跨插件窗口事件 pi-document-preview:open ──▶ 文档预览插件渲染层（独立仓库）
```

- **快照**：主进程 `acceptTaskSnapshot` 规范化数组（最多 60 项）、任务输出（最多 20000 字符，保留尾部）、上下文 HTML（最多 400000 字符）；`updatedAt` 为接收时间。
- **命令队列**：最多 60 条；视图操作写队列，渲染层每 450ms 调用 `plugin.call("pollCommands")` 取走执行。
- **关闭标签**：只影响界面；渲染层仍持续采集快照，任务仍由宿主运行；重新打开任务总览可立即看到最新状态。

## 权限与安全

| 权限 | 用途 |
| --- | --- |
| `renderer.extension` | 注入浮动「任务总览」按钮和样式；通过 `window.piDesktop.invoke` 读取当前会话本地数据；隐藏宿主原「会话上下文」卡片与任务停靠条；派发跨插件文档打开事件；模拟点击宿主快捷入口 / 上下文控件 |
| `ui.view` | 注册右侧工作面板视图 `tasks`（`views/task-overview.html`） |

- 不联网、不读取供应商密钥、不发模型请求、不读写工作区文件；不发任何新的模型调用。
- 不直接修改宿主 React 状态：只注入自己的 DOM 与样式，通过宿主自带的 `window.piDesktop.invoke` 通道读取数据；点击快捷入口时模拟点击宿主已有按钮。
- 快照上下文 HTML 在渲染层构建时移除 `script/style/link/iframe/object/embed/meta/base` 以及 `id/for/href/src/xlink:href/on*/aria-controls/aria-labelledby/aria-describedby`，视图再在隔离页面中展示。
- 任务总览视图是隔离页面（无 Node、无文件系统权限），只通过 `window.pluginBridge` 调用本插件 `ovsTasks.*` 通道。
- 卸载时移除浮动按钮、样式与事件订阅，恢复宿主原本隐藏的「会话上下文」卡片与任务停靠条显示。

## 依赖的宿主接口 / 选择器（基于 PI-Desktop 0.25.1 核对）

- 工作面板：`.work-panel-tab-button` + `.work-panel-tab-label`、`.work-panel-new-tab`、`.work-panel-launcher-row`
- 活动会话：`.session-pane[data-visible="true"][data-session-pane]`
- 会话上下文：`.session-context-surface > .session-context-card > .session-context-body`，行 `.session-context-row`（`title` / `.session-context-text > span`），toolbar 开关 `.session-context-toggle`
- 任务停靠条：`.composer-dock .composer-stack [data-testid="task-dock"]`
- 运行中判断：`.composer-stop-all-btn` 或 `.composer-shell button[aria-label*="停止" / "Stop"]`
- 本地桥接 key：`subagentsList`、`todosGet`、`backgroundTasksList`、`sessionGet`、`pendingInteractive`、`plansPending`、`backgroundTasksOutput`、`backgroundTasksStop`、`agentStopSubagents`
- 插件桥接：`window.piDesktop.invoke` / `window.piDesktop.on`，`plugin.call`、`pi.ui.revealView({ viewId: "tasks" })`
- 跨插件事件：`pi-document-preview:open`（detail `{ path }`），就绪标记 `data-pi-document-preview-ready`

宿主升级后若上述选择器 / 通道 / 事件约定变化，需要同步调整 `renderer/overview.mjs`、`main.js` 与文档预览插件的渲染层。

## 文件结构

```text
overview-sidebar/
├─ manifest.json                 插件清单（0.3.0，仅 tasks 视图）
├─ main.js                       主进程：快照、命令队列、ovsTasks.*、openTasks
├─ renderer/overview.mjs         渲染层：浮动按钮、采集快照、执行命令、隐藏宿主组件、跨插件事件
├─ views/
│  ├─ task-overview.html         任务总览视图
│  ├─ task-overview.css          视图样式（粒子球 / 点阵 / 各分区）
│  └─ task-overview.js           视图逻辑（只读状态 + Canvas 粒子球）
├─ README.md
├─ LICENSE
└─ .gitignore
```

## 已知边界

- 依赖宿主的内部 DOM 选择器与桥接通道（见上表）；PI-Desktop 升级若改类名 / 通道名需要同步更新。
- 「审批」只读展示，需要在对话中处理；不提供同意 / 拒绝按钮。
- 文档预览需要单独安装 `文档预览` 插件；未安装时任务总览仍正常显示，但点击文档行只会在启动器 / 文件管理器层面尝试降级，不能打开预览。
- 会话上下文中的文档行识别基于 `title`（`root · path`）或 `.session-context-text` 文本中的常见文档扩展名；其他文件类型仍按普通宿主控件转发点击。
- 0.3.0 已在模拟宿主中通过任务总览与文档预览双插件端到端测试（快照、命令队列、停止 / 输出、上下文行、文档打开事件、文件管理器按钮）；尚未在真实 PI-Desktop 0.25.1 里做最终安装实测。

## 更新记录

### 0.3.0

- 拆分为两个独立仓库 / 插件：本仓库只保留「任务总览」（`tasks` 视图 + 聊天区右上角浮动按钮）；文档预览迁移到 `io.github.zhanxuan01qaq.document-preview`；
- 移除 `views/preview.*`、`views/vendor/`、`lib/office-parse.cjs`、`preview` 视图注册与 `fs.read` 权限；
- 文档打开改为：任务总览 `ovsTasks.openPreview` → 主进程命令队列 → 渲染层事件 `pi-document-preview:open` → 文档预览插件；
- 任务总览主进程只保留快照、命令队列、`ovsTasks.*` 与 `openTasks`；视图主题外观改用 `ovsTasks.appearance`；
- 保留 0.3.0 拆分版任务总览全部能力：粒子球 / 点阵进度、快捷入口、审批、子智能体、待办、后台任务（展开输出 / 停止）、会话上下文镜像与点击转发。

### 0.2.0

- 新增文档预览视图（已于 0.3.0 迁移到独立仓库）；任务进度改为 Canvas 粒子球 + 点阵进度条。

### 0.1.4

- 把聊天框上方的任务停靠条（子智能体 / 待办 / 后台任务）合并进概览侧栏。

### 0.1.3

- 把宿主「会话上下文」卡片合并进概览侧栏。

### 0.1.2

- 支持拖拽调整宽度（0.3.0 起由宿主工作面板提供宽度调节）。

### 0.1.1

- 补齐 `i18n.zh-CN`。

### 0.1.0

- 首个版本：右侧概览侧栏。
