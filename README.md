# 会话概览侧栏（io.github.zhanxuan01qaq.overview-sidebar）

参考 Codex / agy-powertools 的右侧「概览」侧栏：在 PI-Desktop 聊天区右侧注入一张独立卡片，把当前会话的关键信息聚在一起；并附带一个「文档预览」工作面板视图（PDF / Word / Excel / CSV / 文本 / 图片）。

![概览侧栏（模拟宿主数据）](docs/preview.jpg)

![文档预览（模拟工作区文档）](docs/preview-docs.jpg)

## 概览侧栏

- **快捷入口**（带图标）：审查 / **文档** / 文件 / 终端 / 浏览器 / 插件
  - 文档：通过插件主进程在右侧工作面板打开「文档预览」视图（找不到时回退打开宿主工作面板启动器）
  - 文件、浏览器、终端：点击时优先切到右侧工作面板里已有的对应标签；没有就打开工作面板启动器（`+`）并点里面匹配的条目
  - 插件：跳转到左侧导航的「插件」页
  - 审查：优先打开工作面板里匹配审查/更改的条目，并高亮同屏的「会话上下文」卡片
- **会话上下文**（可折叠，默认展开）：把宿主原本独立的「会话上下文」卡片（当前会话更改、待办、子智能体等分组）**合并进本卡片显示**——内容从宿主 `.session-context-body` 实时镜像；点里面的「全部 N 项」或普通文件行会转发给宿主原元素（打开审查/差异视图等）。
  - 如果点的是 PDF / Word / Excel / CSV / TSV / Markdown / 文本行（从行 `title` 的 `root · path` 中提取工作区相对路径），改为直接打开本插件的「文档预览」视图。
  - 宿主的独立卡片和工具栏里的上下文开关会被隐藏（CSS）。
- **任务停靠条合并**（聊天框上方的子智能体 / 待办 / 后台任务）：
  - 隐藏宿主 `[data-testid="task-dock"]`，改用概览自己的分区与行样式呈现，卸载后恢复。
  - **子智能体**（默认展开）：状态点 + 名称，副标题「状态 · 模型 · 当前工具」，右侧耗时；运行中的行带「停止」按钮（`agentStopSubagents`）。
  - **待办**（默认展开）：分区头显示 `已完成/总数` + 细进度条；已完成 / 进行中 / 待办 / 已取消 四种状态样式。
  - **后台任务**（默认展开）：按当前会话过滤；每行显示状态 · 退出码与耗时；点击展开命令输出（`backgroundTasksOutput`，运行中每秒刷新），运行中的行带「停止」按钮（`backgroundTasksStop`）。
  - 无数据的分区自动隐藏；分区标题可折叠 / 展开。
- **任务进度**（参考 agy-powertools 的视觉）：
  - **Canvas 粒子球**：约 92 个粒子组成的 3D 球体，按当前状态切换 5 种形态——思考推演（待命）、检索查阅（运行中无工具）、工具执行（运行中 / 有后台任务）、协作连接（有运行中的子智能体，带连线）、生成聚合（会话有消息且已结束）；尊重 `prefers-reduced-motion`，页面隐藏时暂停绘制。
  - **点阵进度条**：28 格点阵；有待办时按 已完成/总数 点亮，运行中无待办时显示流动的波次动画。
  - 状态文字、工具调用次数、用时 mm:ss；数据来自 `sessionGet` 消息记录，运行状态综合子代理 / 后台任务 / 停止全部按钮 / 会话 running 字段。
- 可点击右上角「‹」收起成 36×36 的小圆角按钮，展开状态记在 `localStorage`。
- **宽度可调**：拖拽卡片左边缘调整宽度（240–560px，右边缘固定）；双击左边缘恢复自动宽度；聚焦把手可用 `←` / `→` 每次调 24px；记在 `localStorage`（`pi.overviewSidebar.width`）。
- 自动避让：聊天区右上角基准（`--ds-toolbar-height + 12px + --update-banner-offset`）；「会话上下文」卡片展开时排在它下方并等宽；底部避让输入框；窗口缩放 / 布局变化时重新定位。

## 文档预览（工作面板视图）

工作面板里的「文档预览」视图（也可从概览的「文档」入口或上下文里的文档行打开），按文件类型选择渲染方式：

| 格式 | 渲染方式 |
| --- | --- |
| `.pdf` | **PDF.js**（本地打包 4.10.38，legacy 构建 + worker + CMap / 标准字体）：连续滚动分页、缩放（适应宽度，100%–400%）、上一页 / 下一页、搜索跳页、文本层可选中复制 |
| `.docx` | 优先 **LibreOffice Headless → 临时 PDF → PDF.js**（高保真：复杂表格 / 页眉页脚 / 版式更稳定）；按 `路径 + 大小 + 修改时间` 缓存到系统临时目录（最多 20 份，不修改原文件）。未检测到 LibreOffice 或转换失败时自动回退 **docx-preview**（HTML 渲染：大纲、搜索高亮、缩放 60–200%） |
| `.doc` / `.odt` / `.rtf` / `.pptx` | 仅当本机安装 LibreOffice 时转 PDF 用 PDF.js 阅读；未安装则提示并给出「用默认程序打开 / 在文件夹中显示」 |
| `.xlsx` / `.csv` / `.tsv` | 原生解析（解析器移植自 agy-powertools，MIT）：多工作表切换、单元格搜索高亮、每页 200 行分页、列号（A/B/C…）与行号、冻结行列底色提示；.xlsx 单文件上限 32 MB、最多显示前 256 列 |
| `.md` / `.txt` / 代码 / JSON 等 | 等宽文本只读展示（前 512 KB，超出有提示），支持搜索高亮 |
| 图片（png/jpg/webp/gif/bmp/svg/ico） | 直接展示（上限 16 MB） |

其他能力：
- 顶部工具条：文件列表开关、文件名 / 类型 / 大小徽标、「LO → PDF」标记（表示走了 LibreOffice 转换）、搜索框、翻页 / 缩放下拉、大纲开关（docx 回退时）、用系统默认程序打开、在文件管理器中显示。
- 文件列表：自动扫描工作区里可预览的文件（跳过 `node_modules` / `dist` / `build` / `.git` 等），支持筛选、刷新、当前文件高亮。
- 视图接收 `piViewOpen`（URL 参数或 `view:open` 事件）切换到指定文档；切换文档会取消上一次的渲染任务。
- 主题跟随宿主 `pi.app.getAppearance()`（`appearance:changed` 也会同步）；支持深浅色。

### LibreOffice 说明

- 未安装 LibreOffice 时：PDF、Excel/CSV/TSV、文本、图片、以及 Word 的 docx-preview HTML 渲染都**不依赖任何外部软件**。
- 想要 Word / `.doc` / `.odt` / `.pptx` 的最高保真版式，请安装 [LibreOffice](https://www.libreoffice.org/download/)：
  - Windows 默认安装路径（`C:\Program Files\LibreOffice\program\soffice.exe`）会被自动发现，也支持 `where soffice.exe` 与 `LIBREOFFICE_PATH` 环境变量；
  - macOS 自动检查 `/Applications/LibreOffice.app/Contents/MacOS/soffice`；
  - Linux 检查 `which soffice` 与常见路径。
- 转换命令：`soffice --headless --norestore --nologo --nodefault --nolockcheck -env:UserInstallation=file:///… --convert-to pdf --outdir <temp> <原文件>`；输出只写入系统临时目录 `pi-overview-sidebar-preview/<sha256>.pdf`，不改原文件，不联网。

## 权限与安全说明

| 权限 | 用途 |
| --- | --- |
| `renderer.extension` | 在应用窗口注入概览卡片（DOM + 样式）并调用 `window.piDesktop.invoke` 展示会话数据 |
| `ui.view` | 在右侧工作面板提供「文档预览」视图（`contributes.views`） |
| `fs.read` + `fs.read.scope: ["**/*"]` | 主进程通过宿主的 `pi.fs` 只读访问工作区文件，供概览视图读取文档字节 / 元信息；不申请 `fs.write` / `fs.delete` |

- 渲染层：只读调用 `subagentsList` / `todosGet` / `backgroundTasksList` / `sessionGet` / `backgroundTasksOutput`；`backgroundTasksStop` / `agentStopSubagents` 只在用户点「停止」时调用；点击快捷入口只是模拟点击宿主已有按钮。
- 主进程：不使用网络；不经由 Node `fs` 直接读工作区文件（全部走宿主 `pi.fs` 的权限与范围校验）；路径会先规范化并拦截绝对路径 / `..` 逃逸；表格解析是纯计算。
- 文档预览视图：沙箱页面，无 Node；所有数据经 `window.pluginBridge` 调本插件的 `ovsPreview.*` 通道；PDF.js / docx-preview / 字体 / CMap 全部随包本地提供，不访问外网。
- 卸载插件会移除注入的 DOM / 样式并恢复宿主原组件显示；已生成的临时 PDF 仅在系统临时目录，可随时删除。

## 文件结构

| 路径 | 说明 |
| --- | --- |
| `manifest.json` | 插件清单：权限、`fs.read` 范围、文档预览视图、`plugin.call` 声明 |
| `main.js` | 插件主进程：`onRendererCall("openPreview")` 打开视图；`onPanelInvoke` 实现 `ovsPreview.*`（列表 / 元信息 / 分块读取 / 表格解析 / 文本 / 图片 / LibreOffice 转换与缓存 / 外部打开与定位） |
| `lib/office-parse.cjs` | xlsx / csv / tsv 解析器（移植自 agy-powertools `lib/office-preview.mjs`，MIT） |
| `renderer/overview.mjs` | 概览侧栏渲染层：DOM + 样式注入、数据拉取、分区渲染、粒子球 / 点阵进度条、上下文镜像与点击转发 / 文档行拦截 |
| `views/preview.html` / `preview.css` / `preview.js` | 文档预览视图（PDF.js、docx-preview 回退、表格、文本、图片、搜索 / 缩放 / 分页） |
| `views/vendor/office-vendor.js` | docx-preview 打包（来自 agy-powertools 的 `office-preview-vendor.js`，Apache-2.0） |
| `views/vendor/pdf/*` | PDF.js 4.10.38 legacy 构建、worker、CMap 与标准字体（Apache-2.0） |
| `views/vendor/licenses/*` | 第三方许可文本（agy-powertools MIT、docx-preview Apache-2.0、PDF.js Apache-2.0） |

### 依赖的宿主接口 / 选择器（基于 PI-Desktop 0.25.1 的安装包核对）

- 活动会话：`.session-pane[data-visible="true"]` 的 `data-session-pane`
- 工作面板：`.work-panel-tab-button` + `.work-panel-tab-label`、`.work-panel-new-tab`、`.work-panel-launcher-row`、`.work-panel-launcher-label`
- 侧栏导航：`[data-nav="plugins"]`
- 会话上下文卡片：`.session-context-surface`（镜像 `.session-context-body`，文件行 `.session-context-row` / `.session-context-text`）
- 任务停靠条：`.composer-dock .composer-stack [data-testid="task-dock"]`（隐藏）
- 布局变量：`--ds-toolbar-height`、`--update-banner-offset`、`--chat-content-max-width`
- 渲染层桥接通道：`pi-desktop/backgroundTasks/list`、`backgroundTasksOutput`、`backgroundTasksStop`、`agent/stop-subagents`、`subagents/list`、`todos/get`、`session/get` 及对应事件
- 插件宿主接口：`pi.ui.revealView`、`pi.workspace.get`、`pi.app.getAppearance`、`pi.fs.list/stat/readRange/reveal/openDefault/glob`、`window.pluginBridge.invoke/on`

宿主升级若改动这些类名、通道名或返回结构，需要同步更新对应文件。

## 已知边界

- PDF 搜索是「按页查找并跳到对应页 + 页码高亮」，不在页面上逐个高亮文本命中；PDF 的文本选择依赖 PDF.js 文本层（扫描件 / 纯图片 PDF 没有可选中文本）。
- PDF 每页按需渲染可见页；特别大的 PDF（>400 页）只预取前 400 页尺寸，其余按 A4 占位，滚动时校正。
- docx 回退渲染（未安装 LibreOffice）对复杂分栏 / 文本框 / 公式的还原不如 LibreOffice→PDF；有高保真需求请安装 LibreOffice。
- 表格只读展示，不支持编辑 / 公式重算 / 图片图表；`.xls`（旧二进制格式）暂不支持，可另存为 `.xlsx` 或用 LibreOffice 打开转换。
- 文档预览当前只接受工作区内的相对路径（宿主 `pi.fs` 规则），不支持工作区外的任意绝对路径。
- 点击子智能体行不会跳转到它的转录（宿主没有暴露稳定的打开接口）。
- 面板浮在聊天区右侧的卡片（和宿主「会话上下文」卡片同层），不是右侧工作面板里的原生标签页。

## 第三方与致谢

- [agy-powertools](https://github.com/WhiteBr1ck/agy-powertools)（MIT）：概览侧栏的视觉 / 收束思路（粒子球与点阵进度条）、xlsx/csv/tsv 解析器、docx-preview 打包与集成思路。
- [docx-preview](https://github.com/VolodymyrBaydalka/docxjs)（Apache-2.0）：Word 的浏览器 HTML 渲染回退。
- [PDF.js](https://github.com/mozilla/pdf.js)（Apache-2.0）：PDF 渲染与文本层。
- [LibreOffice](https://www.libreoffice.org/)（MPL-2.0，可选外部依赖，不随插件分发）：Word / 演示文档 → 临时 PDF 的高保真转换。

## 安装

1. 插件页（扩展页）→「安装插件包」→ 选 `dist/io.github.zhanxuan01qaq.overview-sidebar-0.2.0.piplug`（或本仓库 Releases 里的安装包）。
2. 授权 `renderer.extension`、`ui.view`、`fs.read`（读取工作区文件仅用于文档预览，不申请写入 / 删除）。
3. 打开任意会话，聊天区右侧出现「概览」卡片；工作面板的标签菜单里出现「文档预览」，或直接点概览里的「文档」/ 上下文里的文档行。
