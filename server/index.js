import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// 允许跨域（前端 5173 访问后端 3001）
app.use(cors())
// 解析 JSON 请求体，限制 1MB，避免大文件撑爆内存
app.use(express.json({ limit: '1mb' }))

/**
 * POST /api/analyze
 * 请求体: { headers: string[], rows: any[][], question: string }
 * 返回:   { analysis: string, chartOption: object | null }
 */
app.post('/api/analyze', async (req, res) => {
  try {
    const { headers = [], rows = [], question = '' } = req.body || {}

    if (!Array.isArray(headers) || headers.length === 0) {
      return res.status(400).json({ error: '缺少表格表头数据，请先上传文件' })
    }
    if (!question || !question.trim()) {
      return res.status(400).json({ error: '请输入你的分析问题' })
    }

    const apiKey = process.env.LLM_API_KEY
    const apiBase = (process.env.LLM_API_BASE || 'https://api.deepseek.com/v1').replace(/\/$/, '')
    const model = process.env.LLM_MODEL || 'deepseek-chat'

    if (!apiKey) {
      return res.status(500).json({ error: '服务端未配置 LLM_API_KEY，请在 server/.env 中填写' })
    }

    // 只取前 50 行样例，避免 Prompt 过长
    const sampleRows = rows.slice(0, 50)

    const prompt = [
      '你是一名数据分析助手。下面是一张表格的表头和前若干行样例数据。',
      `表头：${JSON.stringify(headers)}`,
      `样例数据：${JSON.stringify(sampleRows)}`,
      `用户问题：${question.trim()}`,
      '',
      '请完成两件事：',
      '1. 用中文给出简明的数据分析结论（趋势、对比、异常、建议），不要长篇大论。',
      '2. 根据数据选择最合适的图表类型（折线/柱状/饼图/条形图），生成一个合法的 ECharts option 对象。',
      '',
      '只返回如下 JSON，不要任何额外解释、不要 markdown 代码块：',
      '{',
      '  "analysis": "字符串，分析结论",',
      '  "chartOption": { "ECharts option 对象"，必须是合法对象，包含 title、tooltip、series 等必要字段 }',
      '}'
    ].join('\n')

    const upstream = await fetch(`${apiBase}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3
      })
    })

    if (!upstream.ok) {
      const txt = await upstream.text()
      return res.status(502).json({
        error: `上游模型请求失败：HTTP ${upstream.status} ${txt.slice(0, 300)}`
      })
    }

    const data = await upstream.json()
    const content = data?.choices?.[0]?.message?.content || ''
    const parsed = parseLlmJson(content)

    res.json({ analysis: parsed.analysis, chartOption: parsed.chartOption })
  } catch (err) {
    res.status(500).json({ error: err.message || '服务器内部错误' })
  }
})

/**
 * 从模型返回文本中提取 JSON：
 * 先剥离 ```json 代码块，解析失败再截取第一个 { 到最后一个 } 兜底。
 */
function parseLlmJson(content) {
  const cleaned = String(content).replace(/```json|```/g, '').trim()

  const tryParse = (text) => {
    try {
      return JSON.parse(text)
    } catch {
      return null
    }
  }

  let obj = tryParse(cleaned)

  if (!obj) {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start >= 0 && end > start) {
      obj = tryParse(cleaned.slice(start, end + 1))
    }
  }

  if (!obj) {
    // 模型实在没按格式输出：原文作为结论，图表置空，前端降级展示
    return { analysis: String(content), chartOption: null }
  }

  return {
    analysis: typeof obj.analysis === 'string' ? obj.analysis : JSON.stringify(obj.analysis ?? ''),
    chartOption: obj.chartOption ?? null
  }
}

app.listen(PORT, () => {
  console.log(`后端已启动：http://localhost:${PORT}`)
})
