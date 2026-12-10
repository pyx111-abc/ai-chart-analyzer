# AI Chart Analyzer · AI 表格分析与自动图表

一个开源的学习型 Demo：上传 CSV / Excel 表格，用自然语言提问，大模型返回**文字分析结论**和 **ECharts 图表配置**，前端交互式渲染图表。

项目采用「前端 + 轻量后端代理」结构：API Key 只保存在服务端，不暴露给浏览器。

## 功能特性

- 📤 上传 CSV / Excel，前端预览前 10 行数据
- 💬 自然语言提问，获取中文数据分析结论
- 📊 自动生成 ECharts 图表（折线 / 柱状 / 饼图 / 条形图）
- 🔒 后端统一代理大模型请求，密钥不下发前端
- 🛡️ 对模型返回做 JSON 解析与兜底降级，解析失败不白屏

## 技术栈

| 端 | 技术 |
| --- | --- |
| 前端 | Vue 3 + Vite + ECharts + SheetJS（xlsx） |
| 后端 | Node.js + Express + dotenv + cors |
| 模型 | 任意 OpenAI 兼容接口（DeepSeek / 通义千问 / Ollama 本地模型等） |

## 目录结构

```
ai-chart-analyzer/
├── server/                # 轻量后端（代理大模型请求）
│   ├── index.js           # Express 服务与 /api/analyze 接口
│   ├── package.json
│   ├── .env.example       # 环境变量示例（复制为 .env 填写）
│   └── .env               # 本地密钥，已被 .gitignore 排除，不提交
├── web/                   # Vue 3 前端
│   ├── src/
│   │   ├── App.vue        # 主界面：上传 / 提问 / 预览 / 图表
│   │   ├── utils/
│   │   │   ├── parseFile.js  # 解析 CSV / Excel
│   │   │   └── api.js        # 调用后端代理接口
│   ├── vite.config.js     # 开发环境 /api 代理到 3001 端口
│   └── package.json
├── README.md
├── LICENSE                # MIT
└── .gitignore
```

## 快速开始

### 前置要求

- Node.js 18 或更高版本（推荐 LTS）
- 一个可用的 OpenAI 兼容大模型 API Key（或本地 Ollama）

### 1. 安装后端依赖并配置

```bash
cd server
npm install
copy .env.example .env   # Windows；macOS / Linux: cp .env.example .env
```

编辑 `server/.env`，填写你的模型服务地址与 Key：

```env
LLM_API_BASE=https://api.deepseek.com/v1
LLM_API_KEY=你的API Key
LLM_MODEL=deepseek-chat
PORT=3001
```

启动后端：

```bash
npm start
# 看到 “后端已启动：http://localhost:3001” 即成功
```

### 2. 安装前端依赖并启动

另开一个终端：

```bash
cd web
npm install
npm run dev
```

浏览器打开终端提示的地址（默认 <http://localhost:5173>）。

### 3. 使用

1. 点击上传一个 CSV / Excel 文件（含表头）；仓库内置示例数据 `examples/sales-sample.csv` 可直接试用
2. 输入分析问题，例如：「分析各月销售趋势，找出异常月份」
3. 点击「开始分析」，页面展示分析结论与图表

## 工作原理

1. 前端解析文件，得到表头 `headers` 与数据 `rows`（仅取前 50 行送入 Prompt）
2. 前端把 `headers / rows / question` POST 给本地后端 `/api/analyze`
3. 后端拼装 Prompt，带上服务端保存的 Key，转发给大模型
4. 后端解析模型返回的 JSON，提取 `analysis`（结论）与 `chartOption`（ECharts 配置）
5. 前端用 ECharts 渲染 `chartOption`，并展示结论

## 模型兼容说明

后端走 OpenAI 兼容的 `/chat/completions` 协议，可通过修改 `.env` 切换：

- **DeepSeek**：`https://api.deepseek.com/v1`，模型 `deepseek-chat`
- **通义千问（兼容模式）**：`https://dashscope.aliyuncs.com/compatible-mode/v1`
- **Ollama 本地模型**：`http://localhost:11434/v1`，Key 可留空，模型填本地已拉取的名称

## 注意事项与限制

- 本项目为学习 Demo：未做用户鉴权、限流、大数据量处理。
- 大模型输出可能不稳定，后端已做 JSON 兜底；若图表配置非法，前端会跳过图表只展示文字结论。
- 表格过大时不要整表送入 Prompt，当前仅发送前 50 行样例。
- 切勿把 `server/.env` 中的 Key 提交到公开仓库。

## 路线图

- [x] v0.1 上传文件 + 后端代理 + 分析结论 + ECharts 图表
- [ ] v0.2 SSE 流式输出、图表下载为图片
- [ ] v0.3 多轮对话、分析报告保存
- [ ] v0.4 支持 Ollama 本地模型一键切换

## 如何贡献

欢迎 Issue 与 PR：

1. Fork 本仓库
2. 新建功能分支：`git checkout -b feature/xxx`
3. 提交改动：`git commit -m "feat: xxx"`
4. 推送分支并发起 Pull Request

## License

[MIT](./LICENSE)
