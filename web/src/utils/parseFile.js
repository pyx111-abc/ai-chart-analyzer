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
        const buffer = ev.target.result // ArrayBuffer 原始字节
        const name = file.name.toLowerCase()

        let workbook
        if (name.endsWith('.csv')) {
          // CSV 是纯文本：先用 UTF-8 解码成字符串，再交给 xlsx。
          // 直接按字节解析会被 xlsx 按 Latin1 拆散，中文就会乱码。
          const text = new TextDecoder('utf-8').decode(buffer)
          workbook = XLSX.read(text, { type: 'string' })
        } else {
          // xlsx / xls 是 zip 二进制，按字节解析
          workbook = XLSX.read(buffer, { type: 'array' })
        }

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
