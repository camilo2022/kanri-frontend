export const updateSheets = (data, trademarkId, categoryId, subcategoryId, change) => {
  const trademark = data[trademarkId]
  const category = trademark.categories[categoryId]
  const subcategory = category.subcategories[subcategoryId]

  return {
    ...data,
    [trademarkId]: {
      ...trademark,
      categories: {
        ...trademark.categories,
        [categoryId]: {
          ...category,
          subcategories: {
            ...category.subcategories,
            [subcategoryId]: {
              ...subcategory,
              technical_sheets: change(subcategory.technical_sheets),
            },
          },
        },
      },
    },
  }
}

export const replaceSheet = (data, trademarkId, categoryId, subcategoryId, sheetId, sheet) =>
  updateSheets(data, trademarkId, categoryId, subcategoryId, (sheets) => ({
    ...sheets,
    [sheetId]: sheet,
  }))

export const removeSheet = (data, trademarkId, categoryId, subcategoryId, sheetId) =>
  updateSheets(data, trademarkId, categoryId, subcategoryId, (sheets) => {
    const rest = { ...sheets }
    delete rest[sheetId]
    return rest
  })
