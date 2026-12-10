import * as XLSX from 'xlsx'

/**
 * 解析用户上传的 CSV / Excel 文件。
 * @param {File} file  文件对象
 * @returns {Promise<{headers: string[], rows: any[][] }>}
 */
export function parseTableFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (ev) => {
      try {
        // 用 ArrayBuffer 读取原始字节，type: 'array' 让 xlsx 直接按字节解析，
        // 避免 readAsBinaryString 把 UTF-8 中文按 Latin1 拆散导致乱码
        const buffer = ev.target.result
        const workbook = XLSX.read(buffer, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const sheet = workbook.Sheets[sheetName]

        // header: 1 表示把每一行读成数组，第一行即为表头
        const json = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })

        if (!json.length) {
          return reject(new Error('文件内容为空'))
        }

        const headers = json[0].map((h, i) => String(h ?? `列${i + 1}`))
        const rows = json.slice(1).filter((r) => r.some((c) => c !== ''))

        resolve({ headers, rows })
      } catch (err) {
        reject(new Error('文件解析失败：' + err.message))
      }
    }

    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsArrayBuffer(file)
  })
}
