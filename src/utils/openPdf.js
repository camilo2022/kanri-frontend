export const openPdf = async (request) => {
  const tab = window.open('', '_blank')

  try {
    const response = await request()
    const url = URL.createObjectURL(response.data)

    tab.location.href = url
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch (error) {
    tab.close()
    throw error
  }
}
