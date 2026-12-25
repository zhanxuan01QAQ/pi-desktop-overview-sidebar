# 概览悬浮窗（overview-sidebar）

PI-Desktop 聊天区右上角的「概览」非模态悬浮窗插件：把当前会话的运行状态、快捷入口、审批、子智能体、待办、后台任务与会话上下文集中到一个可自动展开 / 折叠的小窗口里。

- 插件 ID：`io.github.zhanxuan01qaq.overview-sidebar`
- 版本：`0.4.0`
- 仓库：<https://github.com/zhanxuan01QAQ/pi-desktop-overview-sidebar>
- 定位：**只负责「概览」悬浮窗**。文档预览是独立插件 `io.github.zhanxuan01qaq.document-preview`（仓库 <https://github.com/zhanxuan01QAQ/pi-desktop-document-preview>，另行维护），本插件不包含任何预览代码、不申请 `fs.read`、不读取工作区文件。
- 形态：聊天区右上角悬浮窗（不再是宿主工作面板里的一个视图），默认宽 332px，可拖拽调宽，带自动展开 / 自动折叠。

## 截图

> 下列截图来自本地 mock 预览环境，用于说明布局与组件；真实 PI-Desktop 宿主外观（字体、间距、主题色）可能略有差异。

| 文件 | 内容 |
| --- | --- |
| `docs/overview.jpg` | 原版概览悬浮窗（332px 紧凑布局）与独立的「文档预览」标签同时打开 |
| `docs/overview-bottom.jpg` | 概览下半部分：子智能体 / 待办 / 后台任务 / 底部实时运行状态 |
| `docs/overview-collapsed.jpg` | 折叠后的「概览」入口胶囊与运行数量徽标 |

## 功能特性

### 视觉基准（以 0.2.0 原版概览窗为参照）

- 标题栏：「概览」+ 收起按钮。
- **快捷入口**：审查 / 文档 / 文件 / 终端 / 浏览器 / 插件。
- **会话上下文**：镜像宿主的「会话上下文」卡片内容，点击条目会转发回宿主原控件；文档行改为交给文档预览插件打开。
- **审批**（只读）：权限请求 / 需要回答 / 计划待审批，只提示「在对话中处理」，不提供同意 / 拒绝按钮。
- **子智能体**：状态点 + 名称 + 状态 / 模型 / 当前工具 + 耗时，运行中可「停止」。
- **待办**：完成比进度条 + completed / in_progress / pending / cancelled 四态，无数据时自动隐藏。
- **后台任务**：状态 / 退出码 / 耗时，点击展开输出（运行中刷新），运行中可「停止」。
- **底部实时任务状态**：Canvas 粒子球（5 种状态形态，支持 `prefers-reduced-motion` 与页面隐藏暂停）+ 28 格点阵 + 工具调用数 / 用时 / 当前工具。

### 已完成项摘要

- 子智能体与后台任务的**运行 / 失败**条目始终显示；
- 已完成 / 已结束的历史条目折叠为「已完成 N 项」（子智能体）与「已完成/已结束 N 项」（后台任务）摘要行，点击即可展开查看历史。

### 宽度调整

- 默认宽度 332px（约 320–340px 的紧凑布局）；
- 拖拽悬浮窗左边缘调宽，范围 300–420px；
- 双击把手恢复到 332px；
- 聚焦把手后可用 ←/→ 微调宽度；
- 宽度保存在 `localStorage` 的 `pi.overviewSidebar.width`。

### 宿主整合

- 隐藏宿主自带的「会话上下文」卡片（`.session-context-surface` / `.session-context-toggle`）与聊天框上方任务停靠条（`[data-testid="task-dock"]`），内容由概览分区承载，使用概览自己的样式，不复制宿主小部件 DOM。
- 自动展开 / 折叠只改变界面，不停止任何任务、不发起模型请求。

## 自动展开与折叠规则

悬浮窗有三种界面状态：`auto`（自动）、`manual-open`（手动展开）、`manual-collapsed`（手动折叠）。

| 状态 | 进入方式 | 行为 | 离开方式 |
| --- | --- | --- | --- |
| `auto` | 加载后默认；`manual-collapsed` 下活动全部结束时回到此状态 | 存在运行中的后台任务、运行中的子智能体或待处理审批时自动展开 | 用户点击入口胶囊 → `manual-open`；用户点击收起按钮 → `manual-collapsed` |
| `manual-open` | 用户点击「概览」入口胶囊 | 始终展开，即使当前没有任何任务也保持打开 | 用户点击收起按钮 → `manual-collapsed` |
| `manual-collapsed` | 用户点击收起按钮 | 保持折叠；若当前仍有活动，任务状态更新不会反复弹出，等活动全部结束后恢复自动模式 | 活动全部结束 → `auto`（下次出现新活动可再次自动展开） |

补充：

- 所有任务 / 审批结束后延迟 3 秒自动折叠，只保留「概览」入口胶囊和运行数量徽标。
- 徽标：无活动时隐藏；仅有待审批（没有运行中的后台任务 / 子智能体）时以警示色显示。
- 空闲时手动折叠不影响下次新活动自动展开（折叠抑制只对当前这一轮活动生效）。

## 文档预览协作

本插件**不提供**任何文档预览功能，也不读取文件内容。协作方式：

1. 点击「文档」快捷入口，或点击会话上下文中的文档行（按扩展名识别 `pdf` / `docx` / `xlsx` / `csv` / `tsv` / `md` / `txt` 等）；
2. 渲染层派发窗口事件 `pi-document-preview:open`，`detail` 为 `{ path }`——`path` 是工作区相对路径，空字符串表示打开一个空文档预览；
3. 已安装的独立文档预览插件监听该事件，在它自己的 WorkPanel 标签中打开文档；
4. 概览悬浮窗保持原有的展开 / 折叠状态，不关闭、也不改变后台任务；
5. 回退：若未检测到文档预览插件（`document.documentElement` 上没有 `data-pi-document-preview-ready` 属性），则退化为尝试打开宿主工作面板的「文档预览」/「文件」标签。

> 想在右侧面板里真正看到文档，请同时安装独立插件 **文档预览**（`io.github.zhanxuan01qaq.document-preview`，仓库 <https://github.com/zhanxuan01QAQ/pi-desktop-document-preview>）。本仓库的本文档不负责预览功能，也请勿在此仓库提交预览相关问题。

## 安装与首次使用

1. 在 PI-Desktop 打开插件页 →「安装插件包」→ 选择 `dist/io.github.zhanxuan01qaq.overview-sidebar-0.4.0.piplug`。
2. 只需授权一项权限：**渲染层扩展（`renderer.extension`）**。本版本不再申请 `ui.view`，也不再申请 `fs.read`，`manifest.json` 中不再声明 `views` / `ui.view` / `rendererActions` / `rendererCallMethods` / `fs`。
3. 可选：如需在右侧面板预览文档，再单独安装文档预览插件 `io.github.zhanxuan01qaq.document-preview`。
4. 首次使用：悬浮窗会在存在运行中任务 / 子智能体 / 待处理审批时自动展开；空闲时只显示聊天区右上角的「概览」入口胶囊，点击即可手动展开。

从 0.3.0 升级：旧的「任务总览」工作面板视图与主进程数据通道会被移除，概览回到悬浮窗形态；已安装的独立文档预览插件无需改动。

## 架构与数据流

```text
宿主窗口（PI-Desktop 渲染进程）
└─ renderer/overview.mjs            概览悬浮窗本体：采集、渲染、注入 DOM 与样式
   ├─ 只读调用 window.piDesktop 本地桥接：
   │    subagentsList / todosGet / backgroundTasksList / sessionGet /
   │    pendingInteractive / plansPending / backgroundTasksOutput
   ├─ 仅在用户点击「停止」时：
   │    backgroundTasksStop / agentStopSubagents
   ├─ 点击上下文非文档行 → 转发为宿主原元素点击
   └─ 文档打开 → 派发窗口事件 pi-document-preview:open（detail { path }）
                    ──▶ 独立文档预览插件渲染层（另一仓库）

主进程 main.js                      只保留 onLoad / onUnload 生命周期空实现
```

- **没有独立视图 iframe**：概览直接在当前窗口里注入自己的 DOM 与样式，不注册 WorkPanel 视图。
- **没有主进程数据通道**：不再有快照存储 / 命令队列 / `plugin.call` 往返，也不再有任何 `views/*.html` 页面。
- **不污染宿主状态**：只读调用本地桥接并镜像宿主 DOM 文本，不直接修改宿主 React 状态；所有可写操作都通过宿主自带桥接接口（停止任务 / 停止子智能体）或转发点击完成。

## 权限与隐私说明

| 权限 | 用途 |
| --- | --- |
| `renderer.extension` | 在宿主窗口中注入概览悬浮窗 DOM 与样式；只读调用 `window.piDesktop` 本地桥接采集当前会话数据；隐藏宿主的会话上下文卡片与任务停靠条；派发文档打开事件与转发点击。 |

- 只读本地桥接：`subagentsList` / `todosGet` / `backgroundTasksList` / `sessionGet` / `pendingInteractive` / `plansPending` / `backgroundTasksOutput`；仅当用户点击「停止」时才调用 `backgroundTasksStop` / `agentStopSubagents`。
- **不联网**、**不读写工作区文件**、**不申请 `fs.read`**、**不读取供应商密钥**、**不发起模型请求**、不直接改宿主 React 状态。
- 会话上下文镜像的安全清理：构建镜像 HTML 时移除 `script` / `style` / `link` / `iframe` 等可执行或外链元素，移除内联事件处理器（`on*`）与 `href` / `src` / `id` / `aria-*` 关联，`style` 属性中若含 `url(` / `expression(` / `@import` 则整条属性被移除；点击镜像条目时转发为宿主原控件的点击，上下文内容仍作用于宿主真实控件。
- 卸载时移除全部注入的 DOM、样式与事件订阅，并恢复宿主原本隐藏的会话上下文卡片与任务停靠条。

## 已知限制

- 仅渲染层实现：依赖宿主当前 DOM 结构与 `window.piDesktop` 本地桥接通道，宿主大版本升级后选择器 / 通道名可能变化，需要同步更新 `renderer/overview.mjs`。
- 会话上下文的文档行识别基于扩展名（`title` 或 `.session-context-text` 文本中的常见文档扩展名）；其他文件类型按普通宿主控件转发点击。
- 审批为只读展示，必须在对话中处理。
- 文档预览依赖独立插件；未安装时只能退化为打开宿主工作面板的「文档预览」/「文件」标签，无法真正预览内容。
- 概览只镜像宿主已渲染的会话上下文内容，宿主折叠 / 未加载该卡片时镜像可能为空。
- `docs/*.jpg` 为本地 mock 环境截图，真实宿主外观可能略有差异。

## 文件结构

```text
overview-sidebar/
├─ manifest.json                 插件清单（0.4.0：仅 renderer + renderer.extension，无 views / fs）
├─ main.js                       主进程：仅 onLoad / onUnload 生命周期空实现
├─ renderer/overview.mjs         渲染层：概览悬浮窗（采集、渲染、自动展开/折叠、宽度调节、文档事件）
├─ README.md                     本文件
├─ LICENSE                       MIT
├─ docs/
│  ├─ overview.jpg               悬浮窗 + 独立文档预览标签（mock 截图）
│  ├─ overview-bottom.jpg        下半部分：子智能体 / 待办 / 后台任务 / 底部实时状态
│  └─ overview-collapsed.jpg     折叠后的「概览」入口与徽标
└─ dist/
   └─ io.github.zhanxuan01qaq.overview-sidebar-0.4.0.piplug   可分发的插件包
```

## 更新日志摘要

### 0.4.0

- 右侧「概览」恢复为聊天区右上角的**非模态悬浮窗**：不再是 WorkPanel 视图，`manifest.json` 移除 `views` / `ui.view` / `rendererActions` / `rendererCallMethods` / `fs`，主进程 `main.js` 只保留 `onLoad` / `onUnload` 空实现；删除 0.3.0 的 `views/task-overview.*` 视图文件与 `ovsTasks.*` 主进程通道。
- 新增悬浮窗**自动展开 / 折叠**（auto / manual-open / manual-collapsed）、活动结束后 3 秒自动折叠、入口胶囊与运行数量徽标（待审批时警示色）。
- 新增**已完成项摘要**：运行 / 失败项常显，已完成 / 已结束项折叠为摘要行，点击展开历史。
- 恢复 0.2.0 视觉基准：标题 + 收起、快捷入口、会话上下文、审批、子智能体、待办、后台任务、底部 Canvas 粒子球 + 28 格点阵实时状态。
- 宽度可拖拽（300–420px，双击恢复 332px，把手 ←/→ 微调），记在 `localStorage` 的 `pi.overviewSidebar.width`。
- 渲染层直接采集并注入 DOM，不再有独立视图 iframe 与主进程数据通道；文档打开继续通过 `pi-document-preview:open` 交给独立插件。

### 0.3.0

- 拆分文档预览为独立插件 `io.github.zhanxuan01qaq.document-preview`（仓库 pi-desktop-document-preview）；本插件移除文档预览视图、解析器与 `fs.read` 权限。
- 「任务总览」以 WorkPanel 视图形态存在（`views/task-overview.html` + `ovsTasks.*` 主进程通道）——**已在 0.4.0 取消**，回到悬浮窗实现。

### 0.2.0

- 旧版内置文档预览视图（已迁移到独立插件）；任务进度改为 Canvas 粒子球 + 点阵进度条。

### 0.1.x

- 0.1.4：把聊天框上方的任务停靠条（子智能体 / 待办 / 后台任务）合并进概览侧栏。
- 0.1.3：把宿主「会话上下文」卡片合并进概览侧栏。
- 0.1.2：支持拖拽调整宽度。
- 0.1.1：补齐 `i18n.zh-CN`。
- 0.1.0：首个版本：右侧概览侧栏。

## 许可证与致谢

- 许可证：MIT（见 `LICENSE`）。
- 视觉与粒子球观感参考 `agy-powertools` 的相关实现；文档预览能力由独立插件 `io.github.zhanxuan01qaq.document-preview` 提供。

### v0.4.1
- 底部实时状态固定，滚动列表时始终可见。
- 会话文件变更统计横排，折叠/隐藏时停止动画和非必要 DOM 渲染。
- 主会话单独运行触发自动展开；空闲时降低轮询频率。

### 0.4.2
- Follow-up: native session/shortcut compatibility and document-first reading behavior (see manifest changelog).

### 0.4.3
- Smooth reversible 180–220ms open/close (opacity + transform, reduced-motion supported).
- Idle collapse; new native file-diff changes trigger overview without treating historical diffs as active.
- Removed duplicated approvals UI and its IPC requests. Native approval remains unchanged.

### 0.4.4
- Track the native WorkPanel width animation on every layout frame with ResizeObserver, eliminating delayed position jumps.
- Keep Files; remove the duplicated Docs shortcut (actual document rows still forward to preview).
- Add Git Lens native work-panel entry, reusing an existing tab.
