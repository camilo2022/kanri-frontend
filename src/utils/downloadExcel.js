const fileName = (title) =>
  `${
    title
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/[^\w-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'tabla'
  }.xlsx`

const downloadExcel = async (title, columns, rows) => {
  const ExcelJS = (await import('exceljs')).default
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet(title.slice(0, 31).replace(/[\\/?*[\]:]/g, ' ') || 'Tabla')

  sheet.addRow(columns)
  rows.forEach((row) => sheet.addRow(row))
  sheet.getRow(1).font = { bold: true }
  sheet.views = [{ state: 'frozen', ySplit: 1 }]
  sheet.columns.forEach((column, index) => {
    const longest = rows
      .slice(0, 500)
      .reduce((max, row) => Math.max(max, String(row[index] ?? '').length), columns[index].length)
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
