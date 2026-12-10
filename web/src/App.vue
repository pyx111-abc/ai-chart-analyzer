<template>
  <div class="page">
    <header class="header">
      <h1>AI 表格分析 · 自动图表</h1>
      <p class="subtitle">上传 CSV / Excel，用自然语言提问，AI 给出分析结论并生成 ECharts 图表</p>
    </header>

    <section class="card">
      <label class="upload">
        <input type="file" accept=".csv,.xlsx,.xls" @change="onFileChange" />
        <span>{{ fileName || '点击选择表格文件（CSV / Excel）' }}</span>
      </label>

      <div class="question-row">
        <textarea
          v-model="question"
          rows="3"
          placeholder="例如：分析一下各月销售趋势，找出异常月份"
        ></textarea>
        <button class="btn" :disabled="loading || !hasData" @click="onAnalyze">
          {{ loading ? '分析中…' : '开始分析' }}
        </button>
      </div>

      <p v-if="error" class="error">{{ error }}</p>
    </section>

    <section v-if="hasData" class="card">
      <h3>数据预览（前 10 行）</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th v-for="h in headers" :key="h">{{ h }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in rows.slice(0, 10)" :key="i">
              <td v-for="(cell, j) in row" :key="j">{{ cell }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="analysis" class="card">
      <h3>AI 分析结论</h3>
      <pre class="analysis">{{ analysis }}</pre>
    </section>

    <section v-if="chartOption" class="card">
      <h3>AI 生成图表</h3>
      <div ref="chartRef" class="chart"></div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { parseTableFile } from './utils/parseFile'
import { askAnalyze } from './utils/api'

const headers = ref([])
const rows = ref([])
const fileName = ref('')
const question = ref('')
const analysis = ref('')
const chartOption = ref(null)
const error = ref('')
const loading = ref(false)
const hasData = ref(false)

const chartRef = ref(null)
let chartInstance = null

// 读取并解析上传的文件
async function onFileChange(e) {
  const file = e.target.files?.[0]
  error.value = ''
  if (!file) return
  try {
    const { headers: h, rows: r } = await parseTableFile(file)
    headers.value = h
    rows.value = r
    fileName.value = file.name
    hasData.value = h.length > 0 && r.length > 0
    analysis.value = ''
    chartOption.value = null
  } catch (err) {
    error.value = err.message
  }
}

// 调用后端代理接口，拿到分析结论与图表配置
async function onAnalyze() {
  if (!hasData.value || loading.value) return
  loading.value = true
  error.value = ''
  analysis.value = ''
  chartOption.value = null
  try {
    const result = await askAnalyze({
      headers: headers.value,
      rows: rows.value,
      question: question.value
    })
    analysis.value = result.analysis
    chartOption.value = result.chartOption
    await nextTick()
    renderChart()
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

// 初始化或更新 ECharts 实例
function renderChart() {
  if (!chartRef.value) return
  if (!chartInstance) chartInstance = echarts.init(chartRef.value)
  if (chartOption.value) chartInstance.setOption(chartOption.value, true)
}

function onResize() {
  chartInstance?.resize()
}

onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  chartInstance?.dispose()
})

watch(chartOption, async () => {
  await nextTick()
  renderChart()
})
</script>

<style scoped>
.page {
  max-width: 1000px;
  margin: 0 auto;
  padding: 32px 20px 64px;
}

.header {
  text-align: center;
  margin-bottom: 24px;
}

.header h1 {
  font-size: 28px;
  margin: 0 0 8px;
}

.subtitle {
  color: #646a73;
  font-size: 15px;
}

.card {
  background: #fff;
  border: 1px solid #e7e8eb;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.card h3 {
  margin: 0 0 12px;
  font-size: 16px;
}

.upload {
  display: block;
  border: 1.5px dashed #c9ccd1;
  border-radius: 10px;
  padding: 24px;
  text-align: center;
  cursor: pointer;
  color: #646a73;
  margin-bottom: 16px;
}

.upload input {
  display: none;
}

.question-row {
  display: flex;
  gap: 12px;
  align-items: stretch;
}

.question-row textarea {
  flex: 1;
  resize: vertical;
  border: 1px solid #d5d8dc;
  border-radius: 10px;
  padding: 10px 12px;
  font: inherit;
}

.btn {
  border: none;
  border-radius: 10px;
  padding: 0 24px;
  background: #3370ff;
  color: #fff;
  font-size: 15px;
  cursor: pointer;
}

.btn:disabled {
  background: #a9c2ff;
  cursor: not-allowed;
}

.error {
  margin: 12px 0 0;
  color: #d83931;
  font-size: 14px;
}

.table-wrap {
  overflow-x: auto;
}

table {
  border-collapse: collapse;
  width: 100%;
  font-size: 14px;
}

th,
td {
  border: 1px solid #e7e8eb;
  padding: 8px 10px;
  text-align: left;
  white-space: nowrap;
}

th {
  background: #f7f8fa;
}

.analysis {
  margin: 0;
  white-space: pre-wrap;
  background: #f7f8fa;
  border-radius: 10px;
  padding: 14px;
  font: inherit;
  line-height: 1.6;
}

.chart {
  width: 100%;
  height: 400px;
}
</style>
