const noOptions =
  (items) =>
  ({ inputValue }) =>
    inputValue ? `No hay ${items} que coincidan con «${inputValue}»` : `No hay ${items}`

export default noOptions
