# 会话概览侧栏（io.github.zhanxuan01qaq.overview-sidebar）

参考 Codex / agy-powertools 的右侧「概览」侧栏：在 PI-Desktop 聊天区右侧注入一张独立卡片，把当前会话的关键信息聚在一起，而不是把原生停靠条挪来挪去。

![效果预览（模拟宿主数据）](docs/preview.jpg)

- **概览**快捷入口（带图标）：审查 / 文件 / 终端 / 浏览器 / 插件
- **会话上下文**（可折叠，默认展开）：把宿主原本独立的「会话上下文」卡片（当前会话更改、待办、子智能体等分组）**合并进本卡片显示**——内容是从宿主 `.session-context-body` 实时镜像过来的，点里面的「全部 N 项」或文件行会转发给宿主原元素处理（打开审查/差异视图等）。宿主的独立卡片和工具栏里的上下文开关会被隐藏（CSS）
  - 文件、浏览器、终端：点击时优先切到右侧工作面板里已有的对应标签；没有就打开工作面板启动器（`+`）并点里面匹配的条目（如文件管理器、终端插件）；都没有时什么也不做
  - 插件：跳转到左侧导航的「插件」页
  - 审查：优先打开工作面板里匹配审查/更改的条目，并高亮同屏的「会话上下文」卡片（PI-Desktop 的更改列表在那里）
- **任务停靠条合并**（聊天框上方的子智能体 / 待办 / 后台任务）：
  - 宿主任务停靠条 `[data-testid="task-dock"]`（位于 `.composer-dock .composer-stack` 内）会被隐藏，内容改用概览自己的分区与行样式呈现（不是复制宿主 DOM / 样式），卸载后恢复
  - **子智能体**（默认展开）：状态点 + 名称，副标题显示「状态 · 模型 · 当前工具」，右侧显示耗时；运行中的行带「停止」按钮（调用 `agentStopSubagents`）
  - **待办**（默认展开）：分区头显示 `已完成/总数`，下面是一条细进度条；每行勾选/进行中/待办/已取消四种状态样式
  - **后台任务**（默认展开）：按当前会话过滤；每行显示状态 · 退出码（副标题）与耗时；点击行展开命令输出（`backgroundTasksOutput`，运行中每秒刷新），运行中的行带「停止」按钮（调用 `backgroundTasksStop`）
  - 三个分区无数据时自动隐藏；分区标题可点击折叠/展开
- **任务进度**：已完成 / 进行中 / 待命中（图标样式随状态变化）、工具调用次数、用时 mm:ss；数据来自 `sessionGet` 的消息记录（按消息时间戳与 tool 角色统计），进行中状态综合了运行中的子代理/后台任务、停止全部按钮、会话 running 字段
- 可点击右上角「‹」收起成 36×36 的小圆角按钮，展开状态记在 `localStorage`
- **宽度可调**：把鼠标移到卡片左边缘（会出现一条竖线提示），按住向左/右拖动即可改宽度（240–560px，右边缘固定）；**双击左边缘**恢复自动宽度；聚焦左边缘把手后可用 `←` / `→` 每次调 24px；自定义宽度记在 `localStorage`（`pi.overviewSidebar.width`）
- 自动避让：聊天区右上角基准（`--ds-toolbar-height + 12px + --update-banner-offset`）；「会话上下文」卡片展开时排在它下方并等宽；底部避让输入框；窗口缩放/布局变化时重新定位

## 实现方式

| 文件 | 说明 |
| --- | --- |
| `manifest.json` | 权限只有 `renderer.extension`；无网络、无文件权限 |
| `main.js` | 空占位 |
| `renderer/overview.mjs` | 注入 DOM + 样式；读 DOM（活动会话 id、工作面板标签/启动器、会话上下文位置）；通过 `window.piDesktop.invoke(...)` 调宿主的本地桥接接口取数；每 2 秒刷新，事件（backgroundTasksChanged / subagentsChanged / todosChanged / sessionsChanged / plansChanged）触发即时刷新；只在你点击行/停止时调用输出与停止接口 |

### 依赖的宿主接口 / 选择器（基于 PI-Desktop 0.25.1 的安装包核对）

- 活动会话：`.session-pane[data-visible="true"]` 的 `data-session-pane`
- 工作面板：`.work-panel-tab-button` + `.work-panel-tab-label`、`.work-panel-new-tab`、`.work-panel-launcher-row`、`.work-panel-launcher-label`
- 侧栏导航：`[data-nav="plugins"]`
- 会话上下文卡片：`.session-context-surface`（镜像 `.session-context-body`）
- 任务停靠条：`.composer-dock .composer-stack [data-testid="task-dock"]`（隐藏）
- 布局变量：`--ds-toolbar-height`、`--update-banner-offset`、`--chat-content-max-width`
- 桥接通道：`pi-desktop/backgroundTasks/list`、`pi-desktop/backgroundTasks/output`、`pi-desktop/backgroundTasks/stop`、`pi-desktop/agent/stop-subagents`、`pi-desktop/subagents/list`、`pi-desktop/todos/get`、`pi-desktop/session/get` 及对应事件

宿主升级若改动这些类名、通道名或返回结构，需要同步更新 `renderer/overview.mjs`。

### 已知边界

- 子智能体 / 待办为展示用途；子智能体和运行中的后台任务提供「停止」，后台任务可展开看输出；点击子智能体行不会跳转子智能体转录（宿主没有暴露稳定的打开接口，因此没有做伪跳转）
- 后台任务输出按无偏移方式整段读取并只保留最后 20000 字符用于显示
- 「分支问题」在 PI-Desktop 没有对应数据来源，用「待办」代替
- 工具调用次数与用时按会话消息时间戳统计；若消息缺少时间字段，用时显示「—」
- 面板是浮在聊天区右侧的卡片（和宿主「会话上下文」卡片同层），不是右侧工作面板里的原生标签页

## 安装

1. 插件页（扩展页）→「安装插件包」→ 选 `dist/io.github.zhanxuan01qaq.overview-sidebar-0.1.4.piplug`（或本仓库 Releases 里的安装包）。
2. 授权 `renderer.extension`。
3. 打开任意会话，聊天区右侧即出现「概览」卡片。
