# 会话概览（overview-sidebar）

**0.4.11**：Git 摘要徽标按分组着色——未跟踪文件显示绿色 `U`（配合 Git Lens Multi-repo 0.1.3 的 `U` 状态码），冲突仍为红色 `U`；旧版 `??` 状态码保持绿色兼容。英文计数中的未跟踪项改用 `U`。

PI-Desktop 会话右上角的紧凑悬浮概览，默认宽 332px，支持拖动调整宽度、双击恢复默认宽度。

- 插件 ID：`io.github.zhanxuan01qaq.overview-sidebar`
- 当前版本：0.4.11
- 仓库：https://github.com/zhanxuan01QAQ/pi-desktop-overview-sidebar
- 仅需 `renderer.extension` 权限；无网络、文件读写或模型请求。

## 当前行为

- 整个概览窗口仅由用户手动展开或折叠，并保存选择；任务状态不会改变窗口开关。
- 会话上下文、子智能体、待办、后台任务各自独立根据实际活动展开，空闲时折叠；手动调整在当前活动阶段有效，下一次状态变化恢复自动行为。
- 已完成的子智能体和后台任务可在展开的栏目内查看历史摘要；后台任务可查看输出，用户点击后才停止。
- 会话上下文镜像原生内容；已由独立待办栏目展示的数据不重复镜像。新增文件变化触发展开，历史 Git 差异不会持续占据窗口。
- 原生入口：审查、文件、Git（已安装 Git Lens 时）、浏览器、插件（直接进入已安装）。
- 文档预览独立于本插件：上下文中的支持文档链接会转发至独立的 `io.github.zhanxuan01qaq.document-preview` 插件；原生文件管理器的其他行为保持不变。
- 通过 ResizeObserver 在每个原生布局帧跟随右侧工作面板的动画，避免突然跳位置。
- 底部实时进度包含当前任务耗时、工具计数、当前工具与粒子状态；折叠或隐藏时停止无意义动画，空闲降低采集频率。

## 使用

在 PI-Desktop 插件管理中选择本地安装包：
`dist/io.github.zhanxuan01qaq.overview-sidebar-0.4.11.piplug`。
按需要安装独立文档预览及 Git Lens。审批使用原生会话界面。

## 验证

Node.js 24+ 和 Chromium（Chrome 或 Edge）；若非默认路径，通过 `CHROME_PATH` 指定浏览器。

```powershell
node --check renderer/overview.mjs
node tests/overview-ui.cjs
```

回归测试使用 PI 原生 IPC 数据形状、原生 WorkPanel 动画关键帧的本地浏览器测试夹具，不修改正在运行的 PI。覆盖内外层折叠、手动状态记忆、文件变化、重复待办去除、Git 入口及原生布局逐帧跟随。

## 安全与性能

只读本地会话、待办、子智能体、后台任务数据以及原生文件变更摘要。停止任务仅响应显式用户点击。没有审批查询、模型调用、网络请求或文件权限。卸载后移除 UI、监听器及观察器。

## 历史截图

`docs/overview.jpg`、`docs/overview-bottom.jpg`、`docs/overview-collapsed.jpg` 是早期布局示例，并非当前版本实际界面的截图。

## 版本记录

- 0.4.7：Git 入口优先使用可用的多仓库 Git 面板，未安装时回退原生 Git Lens。
- 0.4.6：概览内部栏目增加平滑高度过渡，支持快速反向与减少动画模式。

- 0.4.5：整个窗口仅手动开关，内部栏目独立自动展开/折叠；去掉重复待办镜像；新增可重复的 UI 回归测试。
- 0.4.4：跟随原生工作面板逐帧定位；去除重复文档入口，新增 Git Lens 入口。
- 0.4.3：优化开关动画，移除重复审批栏目。
- 0.4.2：修复真实 IPC 返回结构及会话统计、原生快捷入口。
- 0.4.1：恢复紧凑悬浮窗并减少空闲消耗。

- 0.4.8：文件入口一律进入自建的文档阅读和文件树面板，不跳转原生文件管理器。

### 0.4.11 Git Summary
Untracked Git rows render a green `U` from Git Lens Multi-repo 0.1.3; conflict rows keep red `U`; legacy `??` codes stay green.

### 0.4.10 Git Summary
Git clean state is a compact, non-expandable header; changed status preserves branch, file summaries and the more link; unbound/unavailable states remain explicit.

### 0.4.9 Git Summary
Optional Git Lens Multi-repo 0.1.3 supplies a compact, session-bound branch and change summary below background tasks. At most five colored file rows, auto-fold when clean, and a link to the existing Git view. Overview never runs Git itself.
