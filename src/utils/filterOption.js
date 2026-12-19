export const normalizeText = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export const customFilterOption = (option, rawInput) => {
  const label = normalizeText(option.label)
  return normalizeText(rawInput)
    .split(' ')
    .every((word) => label.includes(word))
}
