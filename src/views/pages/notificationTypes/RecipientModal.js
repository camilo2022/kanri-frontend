import { createElement, useEffect, useState } from 'react'
import { CButton, CModal, CModalBody, CModalFooter, CModalTitle, CSpinner } from '@coreui/react'
import { SquareCheckBig } from 'lucide-react'
import PickList from './PickList'
import ModalHeader from '@/components/ModalHeader'

const RecipientModal = ({
  visible,
  models,
  selected,
  groupsOf,
  ensureCatalog,
  onConfirm,
  onClose,
}) => {
  const [key, setKey] = useState(Object.keys(models)[0])
  const [drafts, setDrafts] = useState({})
  const draft = drafts[key] ?? selected[key] ?? []
  const groups = groupsOf(key)

  useEffect(() => {
    if (visible) ensureCatalog(key)
  }, [visible, key])

  const close = () => {
    setDrafts({})
    onClose()
  }

  const confirm = () => {
    onConfirm(drafts)
    setDrafts({})
  }

  return (
    <CModal
      visible={visible}
      onClose={close}
      alignment="center"
      size="lg"
      backdrop="static"
      className="font-montserrat"
    >
      <ModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft">Agregar destinatarios</CModalTitle>
      </ModalHeader>
      <CModalBody>
        <div className="notif-model-tiles">
          {Object.entries(models).map(([modelKey, model]) => (
            <button
              key={modelKey}
              type="button"
              className="notif-model-tile font-montserrat"
              data-active={key === modelKey}
              onClick={() => setKey(modelKey)}
            >
              <span className="notif-rule-tile" data-tone={model.tone}>
                {createElement(model.icon, { size: 16 })}
              </span>
              {model.title}
            </button>
          ))}
        </div>
        <div className="notif-pick-area">
          {groups === null ? (
            <div className="notif-pick-loading font-inter">
              <CSpinner size="sm" />
              <span>Cargando...</span>
            </div>
          ) : (
            <PickList
              key={key}
              groups={groups}
              ids={draft}
              flat={key === 'user'}
              onChange={(ids) => setDrafts((prev) => ({ ...prev, [key]: ids }))}
            />
          )}
        </div>
      </CModalBody>
      <CModalFooter>
        <div className="me-auto font-inter text-muted fs-sm">
          {draft.length} {draft.length === 1 ? 'seleccionado' : 'seleccionados'}
        </div>
        <CButton color="secondary" size="sm" onClick={close}>
          Cancelar
        </CButton>
        <CButton className="font-inter report-save-button" size="sm" onClick={confirm}>
          <SquareCheckBig size={16} className="me-1" />
          Agregar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default RecipientModal
