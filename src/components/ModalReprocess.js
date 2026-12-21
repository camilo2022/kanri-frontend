import { useEffect, useState } from 'react'
import {
  CButton,
  CModal,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CFormCheck,
  CFormInput,
  CSpinner,
} from '@coreui/react'
import { RotateCcw, Trash2, BadgeAlert } from 'lucide-react'
import Swal from 'sweetalert2'
import AppTooltip from '@/components/AppTooltip'
import CellError from '@/components/CellError'
import { Toast } from '@/components/Toast'
import { thStyle } from '@/components/StyleManagementCollection'
import ModalHeader from '@/components/ModalHeader'

const cell = 'table-cell py-2 px-2 text-center align-middle fs-sm'

const referenceOf = (productionOrder) =>
  [productionOrder?.technical_sheet?.product?.code, productionOrder?.cut].filter(Boolean).join('-')

const messageOf = (error, fallback) =>
  Object.values(error?.errors ?? {})?.[0]?.[0] || error?.message || fallback

const ModalReprocess = ({
  visible,
  detail,
  fetchProductivityDetailReprocesses,
  storeProductivityDetailReprocess,
  removeProductivityDetailReprocess,
  onClose,
  onChanged,
}) => {
  const [data, setData] = useState(null)
  const [form, setForm] = useState({ units: '', steps: [], note: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!detail?.id) return
    let active = true
    fetchProductivityDetailReprocesses(detail.id)
      .then((response) => active && setData(response.data))
      .catch((error) => {
        if (!active) return
        Toast.fire({ icon: 'error', title: messageOf(error, 'No se pudo consultar el reproceso') })
        onClose()
      })
    return () => {
      active = false
    }
  }, [detail?.id])

  const steps = data?.steps ?? []
  const nameOf = (key) => steps.find((step) => step.key === key)?.name ?? 'Paso'

  const toggleStep = (key) =>
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.includes(key)
        ? prev.steps.filter((item) => item !== key)
        : [...prev.steps, key],
    }))

  const stepErrors = (key) => {
    const index = form.steps.indexOf(key)
    return index === -1 ? [] : (errors?.[`steps.${index}`] ?? [])
  }

  const handleSubmit = async () => {
    setBusy(true)
    try {
      const response = await storeProductivityDetailReprocess(detail.id, {
        units: form.units === '' ? null : Number(form.units),
        steps: form.steps,
        note: form.note || null,
      })
      setData(response.data)
      setErrors({})
      setForm({ units: '', steps: [], note: '' })
      Toast.fire({ icon: 'success', title: 'Reproceso registrado' })
      onChanged()
    } catch (error) {
      setErrors(error?.errors ?? {})
      Toast.fire({ icon: 'error', title: messageOf(error, 'No se pudo registrar el reproceso') })
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = (index) =>
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Anular reproceso</span>',
      html: `<div class="font-inter swal-body-text">Las unidades vuelven a contar como hechas en sus pasos.<br/><div class="mt-2 swal-emphasis">¿Deseas continuar?</div></div>`,
      icon: 'warning',
      iconColor: '#f0dc2b',
      showCancelButton: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: 'btn btn-danger px-4 py-2 mx-2 shadow-sm fw-bold font-poppins text-white',
        cancelButton: 'btn btn-light px-4 py-2 mx-2 shadow-sm fw-bold font-poppins',
        popup: 'rounded-4 border-0 shadow-lg',
      },
      confirmButtonText: 'Sí, anular',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
    }).then(async (result) => {
      if (!result.isConfirmed) return
      try {
        const response = await removeProductivityDetailReprocess(detail.id, index)
        setData(response.data)
        Toast.fire({ icon: 'success', title: 'Reproceso anulado' })
        onChanged()
      } catch (error) {
        Toast.fire({ icon: 'error', title: messageOf(error, 'No se pudo anular el reproceso') })
      }
    })

  const reprocesses = data?.productivity_detail?.reprocesses ?? []

  return (
    <CModal
      visible={visible}
      onClose={onClose}
      alignment="center"
      size="lg"
      className="font-montserrat"
    >
      <ModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft d-flex align-items-center gap-2">
          <RotateCcw size={18} /> Reproceso · {referenceOf(detail?.production_order)} en{' '}
          {detail?.model?.name}
        </CModalTitle>
      </ModalHeader>
      <CModalBody className="p-3 p-md-4 font-inter">
        {!data ? (
          <div className="d-flex align-items-center justify-content-center gap-2 py-4 fs-sm text-kanri-muted">
            <CSpinner size="sm" className="text-kanri-navy" /> Consultando los pasos del lote...
          </div>
        ) : (
          <>
            {reprocesses.length > 0 && (
              <div className="table-responsive border rounded-3 border-kanri mb-4">
                <table className="table align-middle mb-0 w-100">
                  <thead>
                    <tr className="font-poppins">
                      {['UNIDADES', 'SE VUELVEN A HACER EN', 'MOTIVO', 'FECHA', 'ACCIONES'].map(
                        (label) => (
                          <th key={label} style={thStyle} className="text-center align-middle">
                            {label}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {reprocesses.map((item, index) => (
                      <tr key={`${item.at}-${index}`}>
                        <td className={cell}>{item.units}</td>
                        <td className={cell}>{(item.steps ?? []).map(nameOf).join(' · ')}</td>
                        <td className={cell}>{item.note || '—'}</td>
                        <td className={cell}>{item.at}</td>
                        <td className={cell}>
                          <AppTooltip content="Anular" placement="top">
                            <button
                              type="button"
                              className="action-btn delete-btn mx-auto"
                              onClick={() => handleRemove(index)}
                            >
                              <Trash2 size={18} strokeWidth={1.5} />
                            </button>
                          </AppTooltip>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label fw-semibold fs-sm">Unidades que vuelven</label>
                <CFormInput
                  type="number"
                  min={1}
                  value={form.units}
                  invalid={!!errors?.units}
                  onChange={(e) => setForm((prev) => ({ ...prev, units: e.target.value }))}
                />
                {errors?.units && (
                  <small className="text-danger d-flex align-items-center gap-1 mt-1">
                    <BadgeAlert size={13} /> {errors.units}
                  </small>
                )}
              </div>
              <div className="col-md-8">
                <label className="form-label fw-semibold fs-sm">Motivo</label>
                <CFormInput
                  type="text"
                  maxLength={255}
                  value={form.note}
                  invalid={!!errors?.note}
                  onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
                />
              </div>
              <div className="col-12">
                <label className="form-label fw-semibold fs-sm mb-2">
                  ¿En qué pasos se vuelven a hacer?
                </label>
                {errors?.steps && (
                  <small className="text-danger d-flex align-items-center gap-1 mb-2">
                    <BadgeAlert size={13} /> {errors.steps}
                  </small>
                )}
                <div className="table-responsive border rounded-3 border-kanri">
                  <table className="table align-middle mb-0 w-100">
                    <thead>
                      <tr className="font-poppins">
                        {['', 'ETAPA', 'PASO', 'HECHAS'].map((label) => (
                          <th key={label} style={thStyle} className="text-center align-middle">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {steps.map((step) => (
                        <tr key={step.key}>
                          <td className={cell}>
                            <CFormCheck
                              checked={form.steps.includes(step.key)}
                              onChange={() => toggleStep(step.key)}
                            />
                          </td>
                          <td className={cell}>{step.stage ?? '—'}</td>
                          <td className={cell}>
                            <div className="d-flex align-items-center justify-content-center gap-2">
                              {step.name}
                              <CellError messages={stepErrors(step.key)} />
                            </div>
                          </td>
                          <td className={cell}>{step.produced}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}
      </CModalBody>
      <CModalFooter className="modal-footer-soft">
        <CButton color="secondary" size="sm" className="font-inter fw-medium" onClick={onClose}>
          Cerrar
        </CButton>
        <CButton
          size="sm"
          disabled={busy || !data}
          className="font-inter fw-semibold px-3 text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
          onClick={handleSubmit}
        >
          {busy ? <CSpinner size="sm" /> : <RotateCcw size={14} />}
          Registrar reproceso
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default ModalReprocess
