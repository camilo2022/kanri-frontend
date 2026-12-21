import { useState } from 'react'
import {
  CBadge,
  CButton,
  CCloseButton,
  CFormInput,
  CFormTextarea,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import { PackageCheck, Save, Settings2 } from 'lucide-react'
import { Toast } from '@/components/Toast'
import { confirmAction } from '@/components/ConfirmDialog'
import CellError from '@/components/CellError'
import { useSelector } from 'react-redux'
import { thStyle } from '@/components/StyleManagementCollection'

const FIELDS = [
  { key: 'name', label: 'Nombre' },
  { key: 'description', label: 'Descripción' },
  { key: 'code', label: 'Código' },
]

const Settings = ({ item, onClose, onSubmit, onSaved, errors }) => {
  const saving = useSelector((state) => state.saving)
  const [sentData, setSentData] = useState(null)
  const [formData, setFormData] = useState(() =>
    Object.fromEntries(
      FIELDS.map(({ key }) => [
        key,
        {
          regex: item?.settings?.formats?.[key]?.regex ?? '',
          message: item?.settings?.formats?.[key]?.message ?? '',
        },
      ]),
    ),
  )
  const errorsOf = (field, name) =>
    !sentData || formData[field][name] !== sentData[field][name]
      ? undefined
      : errors?.[`settings.formats.${field}.${name}`]

  const handleChange = (field, name, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: { ...prev[field], [name]: value },
    }))
  }

  const handleSave = async () => {
    const confirmed = await confirmAction({
      title: 'Configurar Tallas',
      html: 'Se guardará el formato que deben cumplir las tallas al crearlas o editarlas.',
      confirmText: 'Sí, guardar',
    })
    if (!confirmed) return
    try {
      const response = await onSubmit(item?.id, { settings: { formats: formData } })
      Toast.fire({ icon: 'success', title: response.message })
      onSaved()
    } catch {
      setSentData(formData)
      return
    }
  }

  return (
    <CModal visible onClose={onClose} alignment="center" size="xl" className="font-montserrat">
      <CModalHeader className="modal-header-soft" closeButton={false}>
        <CModalTitle className="modal-title-soft d-flex align-items-center gap-2">
          <Settings2 size={18} /> Configurar Tallas
          <CBadge color="light" className="text-muted font-inter fw-medium" shape="pill">
            <PackageCheck size={14} className="me-1" />
            Producto terminado
          </CBadge>
        </CModalTitle>
        <CCloseButton aria-label="Cerrar" onClick={onClose} />
      </CModalHeader>
      <CModalBody>
        <div className="bg-white border rounded-3 overflow-hidden border-kanri">
          <div className="table-responsive">
            <table className="table align-middle mb-0 text-center font-inter grid-table-management">
              <thead>
                <tr className="font-poppins">
                  <th className="text-center align-middle text-uppercase" style={thStyle}>
                    Campo
                  </th>
                  <th className="text-center align-middle text-uppercase w-35" style={thStyle}>
                    Expresión regular
                  </th>
                  <th className="text-center align-middle text-uppercase w-50" style={thStyle}>
                    Mensaje
                  </th>
                </tr>
              </thead>
              <tbody>
                {FIELDS.map(({ key, label }) => (
                  <tr key={key}>
                    <th
                      scope="row"
                      className="table-cell text-center align-middle text-uppercase"
                      style={thStyle}
                    >
                      {label}
                    </th>
                    {['regex', 'message'].map((name) => (
                      <td key={name} className="table-cell">
                        <div className="d-flex align-items-center gap-2">
                          {name === 'regex' ? (
                            <CFormInput
                              type="text"
                              aria-label={`Expresión regular de ${label}`}
                              value={formData[key][name]}
                              onChange={(e) => handleChange(key, name, e.target.value)}
                              invalid={!!errorsOf(key, name)}
                              className="font-montserrat custom-input font-monospace"
                            />
                          ) : (
                            <CFormTextarea
                              rows={2}
                              aria-label={`Mensaje de ${label}`}
                              value={formData[key][name]}
                              onChange={(e) => handleChange(key, name, e.target.value)}
                              invalid={!!errorsOf(key, name)}
                              className="font-montserrat custom-input"
                            />
                          )}
                          <CellError messages={errorsOf(key, name)} />
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </CModalBody>
      <CModalFooter>
        <CButton className="font-poppins btn-primary-revolve" onClick={onClose}>
          Cancelar
        </CButton>
        <CButton
          className="d-flex align-items-center gap-2 font-poppins btn-primary-add"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? <CSpinner size="sm" /> : <Save size={16} />} Guardar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default Settings
