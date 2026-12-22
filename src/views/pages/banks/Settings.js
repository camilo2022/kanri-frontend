import { useState } from 'react'
import {
  CBadge,
  CButton,
  CDropdown,
  CDropdownItem,
  CDropdownMenu,
  CDropdownToggle,
  CFormInput,
  CModal,
  CModalBody,
  CModalFooter,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import { BadgeAlert, CirclePlus, Landmark, Save, Settings2, Trash2 } from 'lucide-react'
import { Toast } from '@/components/Toast'
import { confirmAction } from '@/components/ConfirmDialog'
import PageSkeleton from '@/components/PageSkeleton'
import AppTooltip from '@/components/AppTooltip'
import { useSelector } from 'react-redux'
import { thStyle } from '@/components/StyleManagementCollection'
import ModalHeader from '@/components/ModalHeader'

const Header = ({ bank, children }) => (
  <ModalHeader className="modal-header-soft">
    <CModalTitle className="modal-title-soft d-flex align-items-center gap-2">
      <Settings2 size={18} /> Configurar Banco
      <CBadge color="light" className="text-muted font-inter fw-medium" shape="pill">
        <Landmark size={14} className="me-1" />
        {bank?.name}
      </CBadge>
    </CModalTitle>
    {children}
  </ModalHeader>
)

const RulesTable = ({ bank, accountTypes, onClose, onSubmit, onSaved, errors }) => {
  const saving = useSelector((state) => state.saving)
  const newRow = (key, rule = {}) => ({
    key,
    account_type_id: rule.account_type_id ?? '',
    regex: rule.regex ?? '',
    message: rule.message ?? '',
  })
  const [sentData, setSentData] = useState(null)
  const [rows, setRows] = useState(() =>
    (bank?.settings?.validations ?? []).map((rule, index) => newRow(index, rule)),
  )

  const errorsOf = (index, name) =>
    !sentData ||
    sentData[index]?.key !== rows[index].key ||
    sentData[index]?.[name] !== rows[index][name]
      ? undefined
      : errors?.[`settings.validations.${index}.${name}`]

  const availableTypes = accountTypes.filter(
    (accountType) =>
      !accountType.deleted &&
      !rows.some((row) => String(row.account_type_id) === String(accountType.value)),
  )

  const feedback = (messages) =>
    messages?.length > 0 && (
      <div className="invalid-feedback d-block text-start">
        {messages.map((message) => (
          <div key={message} className="d-flex align-items-center gap-1">
            <BadgeAlert size={13} className="flex-shrink-0" />
            <small className="font-inter">{message}</small>
          </div>
        ))}
      </div>
    )

  const handleChange = (key, name, value) => {
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, [name]: value } : row)))
  }

  const handleSave = async () => {
    const stored = (bank?.settings?.validations ?? []).map(
      (rule) => `${rule.account_type_id}|${rule.regex}|${rule.message}`,
    )
    const sent = rows.map((row) => `${row.account_type_id}|${row.regex}|${row.message}`)
    if (JSON.stringify([...stored].sort()) === JSON.stringify([...sent].sort())) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
    const confirmed = await confirmAction({
      title: 'Configurar Banco',
      html: `Se guardarán los tipos de cuenta que maneja <strong>${bank?.name}</strong> y la regla de cada uno. Los tipos que no estén en la tabla no los maneja el banco.`,
      confirmText: 'Sí, guardar',
    })
    if (!confirmed) return
    try {
      const response = await onSubmit(bank?.id, {
        settings: {
          validations: rows.map(({ account_type_id, regex, message }) => ({
            account_type_id,
            regex,
            message,
          })),
        },
      })
      Toast.fire({ icon: 'success', title: response.message })
      onSaved()
    } catch (error) {
      if (error?.offline) return
      setSentData(rows)
      Toast.fire(
        error?.errors?.fields
          ? { icon: 'info', title: 'No hay cambios para guardar' }
          : { icon: 'error', title: error?.message ?? 'La acción no se pudo realizar' },
      )
    }
  }

  return (
    <>
      <Header bank={bank}>
        {availableTypes.length > 0 && (
          <div className="flex-grow-1 d-flex justify-content-end me-2">
            <CDropdown alignment="end">
              <CDropdownToggle
                variant="outline"
                className="font-poppins btn-primary-dark btn-sm rounded-2 d-flex align-items-center gap-2"
              >
                <CirclePlus size={16} /> Agregar tipo de cuenta
              </CDropdownToggle>
              <CDropdownMenu className="shadow border-0 rounded-3">
                {availableTypes.map((accountType) => (
                  <CDropdownItem
                    key={accountType.value}
                    as="button"
                    className="font-montserrat"
                    onClick={() =>
                      setRows((prev) => [
                        ...prev,
                        newRow(prev.reduce((max, row) => Math.max(max, row.key), -1) + 1, {
                          account_type_id: accountType.value,
                        }),
                      ])
                    }
                  >
                    {accountType.label}
                  </CDropdownItem>
                ))}
              </CDropdownMenu>
            </CDropdown>
          </div>
        )}
      </Header>
      <CModalBody>
        <div className="bg-white border rounded-3 overflow-hidden border-kanri">
          <div className="table-responsive">
            <table className="table align-middle mb-0 text-center font-inter grid-table-management">
              <thead>
                <tr className="font-poppins">
                  <th className="text-center align-middle text-uppercase w-25" style={thStyle}>
                    Tipo de cuenta
                  </th>
                  <th className="text-center align-middle text-uppercase w-25" style={thStyle}>
                    Expresión regular
                  </th>
                  <th className="text-center align-middle text-uppercase" style={thStyle}>
                    Mensaje
                  </th>
                  <th className="text-center align-middle text-uppercase" style={thStyle}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={4} className="table-cell text-muted py-4">
                      El banco no maneja ningún tipo de cuenta: no recibe cuentas.
                    </td>
                  </tr>
                )}
                {rows.map((row, index) => (
                  <tr key={row.key}>
                    <th
                      scope="row"
                      className="table-cell text-center align-middle text-uppercase"
                      style={thStyle}
                    >
                      <div className="d-flex align-items-center justify-content-center gap-2">
                        {accountTypes.find(
                          (accountType) =>
                            String(accountType.value) === String(row.account_type_id),
                        )?.label ?? row.account_type_id}
                      </div>
                      {feedback(errorsOf(index, 'account_type_id'))}
                    </th>
                    {['regex', 'message'].map((name) => (
                      <td key={name} className="table-cell">
                        <div>
                          <CFormInput
                            type="text"
                            aria-label={`${name === 'regex' ? 'Expresión regular' : 'Mensaje'} de ${accountTypes?.find((accountType) => String(accountType.value) === String(row.account_type_id))?.label ?? row.account_type_id}`}
                            value={row[name]}
                            onChange={(e) => handleChange(row.key, name, e.target.value)}
                            placeholder={
                              name === 'regex' ? 'Ej: /^[0-9]{11}$/' : 'Ej: Debe tener 11 números'
                            }
                            invalid={!!errorsOf(index, name)}
                            className={`font-montserrat custom-input${name === 'regex' ? ' font-monospace' : ''}`}
                          />
                          {feedback(errorsOf(index, name))}
                        </div>
                      </td>
                    ))}
                    <td className="table-cell">
                      <div className="d-flex justify-content-center">
                        <AppTooltip content="Quitar" placement="top">
                          <button
                            className="action-btn delete-btn"
                            onClick={() =>
                              setRows((prev) => prev.filter((other) => other.key !== row.key))
                            }
                          >
                            <Trash2 size={18} strokeWidth={1.5} />
                          </button>
                        </AppTooltip>
                      </div>
                    </td>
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
    </>
  )
}

const Settings = ({ bank, accountTypes, onClose, onSubmit, onSaved, errors }) => {
  return (
    <CModal visible onClose={onClose} alignment="center" size="xl" className="font-montserrat">
      {Array.isArray(accountTypes) ? (
        <RulesTable
          bank={bank}
          accountTypes={accountTypes}
          onClose={onClose}
          onSubmit={onSubmit}
          onSaved={onSaved}
          errors={errors}
        />
      ) : (
        <>
          <Header bank={bank} />
          <CModalBody>
            <PageSkeleton rows={4} columns={4} />
          </CModalBody>
        </>
      )}
    </CModal>
  )
}

export default Settings
