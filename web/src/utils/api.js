/**
 * 调用本地后端代理接口，由后端转发给大模型。
 * 前端不接触 API Key，密钥只存在服务端 .env 中。
 *
 * @param {{headers: string[], rows: any[][], question: string}} payload
 * @returns {Promise<{analysis: string, chartOption: object | null}>}
 */
export async function askAnalyze(payload) {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new Error(data.error || `请求失败：HTTP ${res.status}`)
  }

  return {
    analysis: data.analysis || '',
    chartOption: data.chartOption || null
  }
}
