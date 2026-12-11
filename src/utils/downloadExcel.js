const fileName = (title) =>
  `${
    title
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/[^\w-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'tabla'
  }.xlsx`

import tableLayout from './tableLayout'

const downloadExcel = async (title, columns, rows, groups = [], names = columns) => {
  const ExcelJS = (await import('exceljs')).default
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet(title.slice(0, 31).replace(/[\\/?*[\]:]/g, ' ') || 'Tabla')

  const { order, cells, grouped } = tableLayout(columns, groups)
  const headRows = grouped ? 2 : 1
  const centered = { vertical: 'middle', horizontal: 'center', wrapText: true }

  sheet.addRow(order.map((index) => names[index]))
  if (grouped) sheet.addRow([])
  rows.forEach((row) => sheet.addRow(order.map((index) => row[index])))

  let position = 1
  cells.forEach((cell) => {
    if (cell.title) {
      sheet.getCell(1, position).value = cell.title
      sheet.mergeCells(1, position, 1, position + cell.indices.length - 1)
      cell.indices.forEach((index, offset) => {
        sheet.getCell(2, position + offset).value = names[index]
      })
    } else if (grouped) {
      sheet.getCell(1, position).value = names[cell.indices[0]]
      sheet.mergeCells(1, position, 2, position)
    }
    position += cell.indices.length
  })

  for (let rowNumber = 1; rowNumber <= headRows; rowNumber += 1) {
    sheet.getRow(rowNumber).eachCell({ includeEmpty: true }, (cell) => {
      cell.font = { bold: true }
      cell.alignment = centered
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F3F9' } }
      cell.border = { bottom: { style: 'thin' }, right: { style: 'thin' } }
    })
  }

  sheet.views = [{ state: 'frozen', ySplit: headRows }]
  sheet.columns.forEach((column, position) => {
    const index = order[position]
    const longest = rows
      .slice(0, 500)
      .reduce((max, row) => Math.max(max, String(row[index] ?? '').length), names[index].length)
    column.width = Math.min(Math.max(longest + 2, 10), 50)
  })

  const buffer = await workbook.xlsx.writeBuffer()
  const url = URL.createObjectURL(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = fileName(title)
  link.click()
  URL.revokeObjectURL(url)
}

export default downloadExcel
