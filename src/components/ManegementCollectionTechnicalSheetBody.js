import React from 'react'
import ManagementCollectionTechnicalSheetRow from './ManegementCollectionTechnicalSheetRow'

const ManagementCollectionTechnicalSheetBody = ({
  technical_sheets,
  trademark,
  category,
  subcategory,
  setData,
  garmentTypes,
  washTones,
  bootTypes,
  supplyTypes,
  processes,
  supplies,
  onOpenModal,
  modified,
  setModified,
  validated,
  errors,
  typologies,
}) => {
  return Object.values(technical_sheets).map((sheet) => (
    <ManagementCollectionTechnicalSheetRow
      key={sheet.id}
      sheetId={sheet.id}
      sheet={sheet}
      trademarkId={trademark.id}
      categoryId={category.id}
      subcategoryId={subcategory.id}
      setData={setData}
      garmentTypes={garmentTypes}
      washTones={washTones}
      bootTypes={bootTypes}
      supplyTypes={supplyTypes}
      processes={processes}
      supplies={supplies}
      onOpenModal={onOpenModal}
      modified={modified[sheet.id]}
      setModified={setModified}
      validated={validated?.[sheet.id]}
      errors={errors?.[sheet.id]}
      typologies={typologies}
    />
  ))
}

export default React.memo(ManagementCollectionTechnicalSheetBody)
