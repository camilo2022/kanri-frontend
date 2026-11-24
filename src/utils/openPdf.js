export const openPdf = async (request) => {
  const response = await request()
  const url = response.data.url

  if (window.open(url, '_blank')) return

  const file = await fetch(url).then((result) => result.blob())
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = decodeURIComponent(new URL(url).pathname.split('/').pop())
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}
