# SlideCraft · 幻灯工坊

> 把想法，变成一场好演讲。  
> 一句话生成一套可编辑、可演讲、可导出的演示文稿。

SlideCraft 是一个 **AI 原生网页 PPT 生成器**：输入主题与受众，它会先规划叙事结构，再逐页撰写标题、要点和演讲备注，自动匹配版式与主题；生成后可以逐页修改、切换主题、直接放映，并导出为真正的 16:9 `.pptx` 文件。

![首页](docs/screenshots/home.png)

## 功能

- **一句话生成**：主题 + 受众 + 场合 + 页数 + 语气 + 主题，流式生成完整演示。
- **叙事优先**：不是把文字塞进模板，而是先安排「开场 → 章节 → 论据 → 收束」的节奏。
- **9 种版式**：封面、目录、章节页、要点、双栏、金句、数据、时间线、结尾。
- **8 套主题**：暖白、墨黑、海雾、松林、落日、靛蓝、陶土、黑白，一键切换且不丢内容。
- **每一页都能改**：画布内直接点选文字编辑，右侧检查器可改布局、要点、指标、阶段与备注。
- **AI 改写**：润色、扩写、精简、生成演讲备注；无 API Key 时由本地引擎完成。
- **三种引擎**：内置演示引擎（开箱即用）、OpenAI 兼容 API、本地 Ollama。
- **原生 PPTX 导出**：服务端用 `pptxgenjs` 重新绘制版式，不是截图；保留文本、颜色、备注和 16:9 尺寸。
- **放映模式**：全屏演示、键盘翻页、演讲备注浮层、进度指示。
- **自动保存**：900ms 防抖自动保存到本机，可撤销/重做，刷新页面不丢内容。
- **本地优先**：项目存在本机 JSON 文件中，API 仅监听 `127.0.0.1`，密钥不回传浏览器。

![编辑器](docs/screenshots/editor.png)

## 快速开始

环境要求：Node.js ≥ 22（开发使用 Node 24），npm ≥ 10。

**最简单：双击项目里的 `start.command`。** 它会检查并启动 API 与前端，然后自动打开浏览器。关闭终端窗口不会停止服务；需要停止时双击 `stop.command`。

也可以手动启动：

```bash
cd ai-ppt-studio
npm install
npm run dev
```

打开 <http://127.0.0.1:5178>。

- 前端：Vite + React 19，端口 `5178`
- API：Express 5 + tsx，端口 `8787`（Vite 已配置 `/api` 代理）
- 数据：`server/data/store.json`、`server/data/settings.json`

### 生产运行

```bash
npm run build
npm start
```

打开 <http://127.0.0.1:8787>。`dist/` 由 API 服务静态托管。

## 生成引擎

右上角「生成引擎」或首页底部入口可随时切换。

| 引擎 | 说明 | 配置 |
| --- | --- | --- |
| 内置演示引擎 | 默认；无需联网或密钥，按主题/受众/语气拼出完整叙事，约 2 秒出稿 | 无 |
| OpenAI 兼容 API | 支持 OpenAI、DeepSeek、Moonshot、通义千问等 | Base URL / 模型 / API Key |
| 本地 Ollama | 数据不出本机；7B 模型生成 10 页通常需 1–3 分钟 | 地址 / 模型名 |

也可以使用环境变量预配置：

```bash
cp .env.example .env
# AI_API_KEY / AI_BASE_URL / AI_MODEL
```

API Key 仅保存在服务端 `server/data/settings.json`，接口只返回 `hasKey: true/false`。

## 打不开网站时

页面报「无法连接 / 拒绝了我们的连接请求」，通常是开发服务器被关闭了（例如电脑重启、终端窗口关闭或 DSH 会话结束）：

1. 双击项目根目录的 **`start.command`**，等待终端显示「前端已就绪」。
2. 再打开 <http://127.0.0.1:5178>。
3. 若仍失败，查看 `.runtime/api.log` 与 `.runtime/web.log`；也可以执行 `stop.command` 后重新 `start.command`。

`start.command` 会复用已在运行的端口，不会重复启动。

## 使用流程

1. 首页输入主题，选择受众、场合、页数、语气和主题；可展开「粘贴素材」让生成优先使用已有资料。
2. 点击「生成演示文稿」，流式查看理解、叙事、撰写、设计四个阶段。
3. 进入编辑器：
   - 左侧缩略图：点击切换、拖动排序、新建页；
   - 中央画布：点文字直接改；
   - 右侧检查器：「内容 / 设计 / 备注」三个标签；
   - 顶部：撤销、重做、引擎设置、放映、导出 PPTX。
4. 完成后点击「导出 PPTX」，浏览器下载原生 PowerPoint 文件。

![放映模式](docs/screenshots/presenter.png)

## 导出的 PPTX

示例文件：[`docs/sample-deck.pptx`](docs/sample-deck.pptx)（12 页，可直接用 PowerPoint / Keynote / WPS 打开）。

![导出的幻灯片](docs/screenshots/export-slides.png)

导出说明：

- 画布设计尺寸 `1280 × 720`，按 `13.333 × 7.5 in` 写入 PPTX；字号按 `px × 0.75 = pt` 换算。
- 所有元素都是原生文本/形状，可继续在 PowerPoint 里编辑。
- 每页 `note` 会写入演讲者备注。
- 中文正文字体使用 `Arial Unicode MS`，标题按主题使用 `Songti SC`（衬线）或 `Heiti SC`（无衬线），避免跨平台中文缺字。若打开环境缺少这些字体，系统会自动替换。

## 项目结构

```text
ai-ppt-studio/
├── index.html
├── vite.config.ts
├── shared/                 # 前后端共享的类型、主题、版式工具
│   ├── types.ts
│   ├── themes.ts
│   └── layouts.ts
├── server/
│   ├── index.ts            # Express API + SSE 生成
│   ├── store.ts            # JSON 持久化（项目、设置）
│   ├── ai.ts               # OpenAI 兼容 / Ollama 调用、JSON 解析、测试连接
│   ├── fallback.ts         # 内置演示引擎（叙事模板 + 素材抽取）
│   ├── pptx.ts             # 9 种版式的 PPTX 绘制
│   └── data/               # 运行时数据（gitignore）
├── src/
│   ├── pages/Home.tsx      # 首页与生成器
│   ├── pages/Editor.tsx    # 编辑器（自动保存、撤销、拖拽、导出）
│   ├── components/         # 画布渲染、检查器、设置、放映、生成动画
│   └── styles/             # 全局 / 首页 / 编辑器 / 幻灯片样式
├── tests/deck.test.ts      # 生成、归一化、字体适配、8 主题导出测试
├── scripts/                # E2E、截图、mock 模型
└── docs/                   # 截图与示例 PPTX
```

## API 摘要

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 健康检查 |
| `GET` | `/api/projects` | 项目列表 |
| `GET` | `/api/projects/:id` | 项目详情 |
| `PUT` | `/api/projects/:id` | 自动保存 deck / title |
| `DELETE` | `/api/projects/:id` | 删除项目 |
| `POST` | `/api/projects/:id/duplicate` | 复制项目 |
| `GET` | `/api/projects/:id/export.pptx` | 导出 PPTX |
| `POST` | `/api/generate` | SSE 生成（`stage` / `slide` / `done` / `error`） |
| `POST` | `/api/projects/:id/assist` | 单页 AI 改写 / 生成备注 |
| `GET/PUT` | `/api/settings` | 读取 / 保存模型设置 |
| `POST` | `/api/settings/test` | 测试模型连接 |
| `DELETE` | `/api/settings/key` | 清除已保存的 API Key |

## 测试

```bash
npm test          # 单元测试：页数/叙事/归一化/字体适配/8 主题 PPTX
npm run typecheck # TypeScript 检查
npm run build     # 生产构建
```

E2E（需要先启动 dev 服务，且本机有 Google Chrome）：

```bash
npm run e2e
```

覆盖：首页填写 → 流式生成 → 编辑器 → 画布内编辑 → 撤销/重做 → 切换布局 → 生成备注 → 刷新持久化 → 放映 → 导出 PPTX。

### 测试真实 AI 调用路径

仓库带一个 OpenAI 兼容的 mock 服务，可在没有 API Key 的情况下验证真实请求链路：

```bash
node scripts/mock-ai.mjs
# 另开终端，网页「生成引擎」选择 OpenAI 兼容 API：
# Base URL: http://127.0.0.1:8899/v1
# 模型: mock-deck  API Key: test-key
```

## 已知边界

- 这是单用户本地应用，没有账号、多人协作或云端同步。
- 生成的是「可编辑演示」而非配图型海报；当前不使用图片/图标素材。
- PPTX 由服务端绘制，浏览器预览与 PowerPoint 渲染在字体度量上可能有 1–2px 级差异。
- 内置引擎是确定性的叙事模板，适合快速出稿；更个性化的内容建议接入真实模型。

---

Made with care · SlideCraft Studio

## 许可

MIT（见 [LICENSE](LICENSE)）。
