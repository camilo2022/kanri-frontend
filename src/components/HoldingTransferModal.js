import { useEffect, useState } from 'react'
import {
  CButton,
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CFormInput,
  CFormSelect,
  CSpinner,
} from '@coreui/react'
import { ArrowRightLeft, BadgeAlert } from 'lucide-react'
import { Toast } from '@/components/Toast'

const messageOf = (error, fallback) =>
  Object.values(error?.errors ?? {})?.[0]?.[0] || error?.message || fallback

const FieldError = ({ message }) =>
  message ? (
    <small className="text-danger d-flex align-items-center gap-1 mt-1">
      <BadgeAlert size={13} /> {message}
    </small>
  ) : null

const HoldingTransferModal = ({
  visible,
  row,
  process,
  fetchLotMovements,
  save,
  onClose,
  onSaved,
}) => {
  const [options, setOptions] = useState([])
  const [loadingOptions, setLoadingOptions] = useState(false)
  const [destinationId, setDestinationId] = useState('')
  const [quantities, setQuantities] = useState({})
  const [focusedSize, setFocusedSize] = useState(null)
  const [observation, setObservation] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!visible || !row) return
    let active = true
    setDestinationId('')
    setQuantities({})
    setObservation('')
    setErrors({})
    setLoadingOptions(true)
    fetchLotMovements(row.movement.production_order_detail.id)
      .then((response) => {
        if (!active) return
        const processes = response.data.movements
          .map((movement) => movement.model)
          .filter((model) => model && !model.settings?.holding)
        setOptions(
          [...new Map(processes.map((model) => [model.id, model])).values()].sort(
            (a, b) => a.id - b.id,
          ),
        )
      })
      .catch((error) => {
        if (!active) return
        Toast.fire({
          icon: 'error',
          title: messageOf(error, 'No se pudieron consultar los procesos del lote'),
        })
        onClose()
      })
      .finally(() => active && setLoadingOptions(false))
    return () => {
      active = false
    }
  }, [visible, row?.movement?.id])

  const sent = (row?.stock ?? []).filter((size) => Number(quantities[size.id] || 0) > 0)

  const total = sent.reduce((sum, size) => sum + Number(quantities[size.id]), 0)

  const sizeError = (sizeId) => {
    const index = sent.findIndex((size) => size.id === sizeId)
    return index === -1 ? null : errors?.[`quantities.${index}.quantity`]?.[0]
  }

  const handleQuantity = (size, value) => {
    if (!/^\d*$/.test(value)) return
    setQuantities((prev) => ({
      ...prev,
      [size.id]: Math.min(value === '' ? 0 : Number(value), size.available),
    }))
  }

  const handleSubmit = async () => {
    setBusy(true)
    try {
      const response = await save({
        movement_origin_id: row.movement.id,
        origin: {
          production_order_detail_id: row.movement.production_order_detail.id,
          process: { model_type: 'App\\Models\\Process', model_id: process.id },
        },
        destination: {
          production_order_detail_id: row.movement.production_order_detail.id,
          process: { model_type: 'App\\Models\\Process', model_id: Number(destinationId) },
        },
        quantities: sent.map((size) => ({
          id: null,
          size_id: size.id,
          quantity: Number(quantities[size.id]),
        })),
        redistributions: [],
        observation: observation.trim().toUpperCase() || null,
      })
      Toast.fire({
        icon: 'success',
        title: response.message || 'Traslado creado, queda pendiente de aprobar',
      })
      onSaved()
      onClose()
    } catch (error) {
      setErrors(error?.errors ?? {})
      Toast.fire({ icon: 'error', title: messageOf(error, 'No fue posible realizar el traslado') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <CModal
      visible={visible}
      onClose={onClose}
      alignment="center"
      size="lg"
      className="font-montserrat"
    >
      <CModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft d-flex align-items-center gap-2">
          <ArrowRightLeft size={18} /> Trasladar · {row?.reference} desde {process?.name}
        </CModalTitle>
      </CModalHeader>
      <CModalBody className="px-4 py-3">
        <div className="row g-3">
          <div className="col-12">
            <label className="form-label fw-semibold fs-sm">Proceso al que se reincorporan</label>
            <CFormSelect
              value={destinationId}
              invalid={!!errors?.['destination.process.model_id']}
              disabled={loadingOptions}
              onChange={(e) => setDestinationId(e.target.value)}
            >
              <option value="">{loadingOptions ? 'Cargando...' : 'Selecciona un proceso'}</option>
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </CFormSelect>
            <FieldError message={errors?.['destination.process.model_id']?.[0]} />
          </div>
          <div className="col-12">
            <div className="table-responsive">
              <table className="table align-middle mb-0 text-center font-inter">
                <thead>
                  <tr className="font-poppins">
                    <th className="text-center align-middle">Talla</th>
                    <th className="text-center align-middle">En resguardo</th>
                    <th className="text-center align-middle">A trasladar</th>
                  </tr>
                </thead>
                <tbody>
                  {(row?.stock ?? []).map((size) => (
                    <tr key={size.id}>
                      <td className="table-cell text-center fw-semibold">{size.name}</td>
                      <td className="table-cell text-center">{size.available}</td>
                      <td className="table-cell text-center">
                        <div className="d-inline-flex align-items-center gap-2">
                          <CFormInput
                            size="sm"
                            className="text-center"
                            style={{ width: 90 }}
                            inputMode="numeric"
                            disabled={size.available === 0}
                            invalid={!!sizeError(size.id)}
                            value={
                              focusedSize === size.id && !Number(quantities[size.id])
                                ? ''
                                : Number(quantities[size.id] || 0)
                            }
                            onFocus={() => setFocusedSize(size.id)}
                            onBlur={() => setFocusedSize(null)}
                            onChange={(e) => handleQuantity(size, e.target.value)}
                          />
                          <FieldError message={sizeError(size.id)} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <FieldError message={errors?.quantities?.[0]} />
          </div>
          <div className="col-12">
            <label className="form-label fw-semibold fs-sm">
              Observación <span className="fw-normal text-muted">(Opcional)</span>
            </label>
            <CFormInput
              type="text"
              maxLength={255}
              style={{ textTransform: 'uppercase' }}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
            />
          </div>
        </div>
      </CModalBody>
      <CModalFooter className="modal-footer-soft">
        <CButton
          color="light"
          size="sm"
          className="font-inter fw-semibold px-3"
          disabled={busy}
          onClick={onClose}
        >
          Cancelar
        </CButton>
        <CButton
          size="sm"
          disabled={busy || loadingOptions}
          className="font-inter fw-semibold px-3 text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
          onClick={handleSubmit}
        >
          {busy ? <CSpinner size="sm" /> : <ArrowRightLeft size={14} />}
          Trasladar {total > 0 ? `${total} unidades` : ''}
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default HoldingTransferModal
