import React, { useCallback, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import {
  CCard,
  CTable,
  CRow,
  CCol,
  CButton,
  CFormSwitch,
  CCollapse,
  CForm,
  CFormLabel,
  CFormInput,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  Mail,
  ShieldCheck,
  Key,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  CircleX,
  ArrowLeftCircle,
  UserRound,
  FileText,
  ShieldCog,
  Workflow
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import LoadingForm from '@/components/LoadingForm'
import no_data from '../../../assets/images/no-data.png'

const ManagementProcesses = ({
  user,
  onChangeView,
  onSubmit,
  errors,
  processs = [],
  processes = [],
  assign,
  remove,
}) => {
  console.log(user)
  const user_active = useSelector((state) => state.user)

  const [expandedProcesses, setExpandedProcesses] = useState([])
  const [expandedSubprocesses, setExpandedSubprocesses] = useState([])

  const toggleProcess = (id) => {
    setExpandedProcesses((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  const toggleSubprocess = (id) => {
    setExpandedSubprocesses((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  const getAssignedIds = (items = []) => new Set(items.map((item) => item.id))

  const getSelectionState = (itemIds, assignedIds) => {
    const selected = itemIds.filter((id) => assignedIds.has(id)).length

    return {
      checked: itemIds.length > 0 && selected === itemIds.length,
      indeterminate: selected > 0 && selected < itemIds.length,
    }
  }

  const HierarchyCheckbox = ({ checked, indeterminate, disabled, onChange, id }) => {
    const inputRef = useCallback(
      (node) => {
        if (node) node.indeterminate = indeterminate
      },
      [indeterminate],
    )

    return (
      <input
        ref={inputRef}
        id={id}
        type="checkbox"
        className="form-check-input m-0"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        style={{
          width: '18px',
          height: '18px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          accentColor: '#C21111',
        }}
      />
    )
  }

  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  if (!(user && Array.isArray(processes))) {
    return (
      <LoadingForm
        title="Cargando información"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  return (
    <div className="animate-fade-in">
      <CCard className="mb-4 p-3 shadow-sm border-0">
        <div className="d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright style={{ color: '#C21111' }} size={35} />
            <span className="fw-bold fs-5 font-montserrat">Gestionar Procesos</span>
          </div>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() => {
              onChangeView({ name: 'list', title: 'Listar Usuarios', user: null })
            }}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>
        <CRow>
          <CCol md={12}>
            <CForm className="row g-3 needs-validation p-4">
              <CCol md={8}>
                <CFormLabel className="d-flex gap-2 font-inter align-items-center">
                  <UserRound size={15} /> Información
                </CFormLabel>
                <CFormInput
                  type="text"
                  name="name"
                  value={`${user?.employee?.person?.names || ''} ${user?.employee?.person?.last_names || ''} | ${user?.employee?.person?.document || 'N/A'} | ${user?.employee?.position?.name || 'N/A'}`}
                  disabled
                  className="font-montserrat"
                />
              </CCol>
              <CCol md={4}>
                <CFormLabel className="d-flex gap-2 font-inter align-items-center">
                  <Mail size={15} /> Correo Electrónico
                </CFormLabel>
                <CFormInput
                  type="text"
                  name="email"
                  value={user?.email || ''}
                  disabled
                  className="font-montserrat"
                />
              </CCol>
            </CForm>
          </CCol>
          <CCol md={12}>
            <div className="mb-4 mt-3 px-4">
              <h6 className="mb-3 fw-bold d-flex align-items-center gap-2 font-poppins">
                <ShieldCog size={18} style={{ color: '#C21111' }} /> Procesos
              </h6>
              {!Array.isArray(processes) ? (
                <div className="text-center">
                  <div className="d-flex flex-column align-items-center justify-content-center">
                    <div className="data-loader-container mb-3">
                      <div className="radar-circle"></div>
                      <div className="radar-scanner"></div>
                      <FileText size={30} className="text-primary radar-icon" />
                    </div>
                    <div className="loader-text-wrapper">
                      <span className="loader-text">Cargando Datos...</span>
                    </div>
                    <div className="loader-dots">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              ) : processes.length === 0 ? (
                <div className="text-center">
                  <div className="d-flex flex-column align-items-center justify-content-center">
                    <img src={no_data} className="img-fluid" style={{ maxHeight: '120px' }} />
                    <br />
                    No hay datos para mostrar
                  </div>
                </div>
              ) : (
                processes.map((process) => {
                  const isAssigned = user?.processes?.some((r) => r.id === process.id)
                  const subprocesses = process.subprocesses ?? []
                  const isOpen = expandedProcesses.includes(process.id)

                  const assignedProcessIds = getAssignedIds(user?.processes)
                  const assignedSubprocessIds = getAssignedIds(user?.subprocesses)
                  const assignedOperationIds = getAssignedIds(user?.operations)

                  const processDescendantIds = subprocesses.flatMap((subprocess) => [
                    subprocess.id,
                    ...(subprocess.operations ?? []).map((operation) => operation.id),
                  ])

                  const processAllIds = [process.id, ...processDescendantIds]

                  const processSelection = getSelectionState(
                    processAllIds,
                    new Set([
                      ...assignedProcessIds,
                      ...assignedSubprocessIds,
                      ...assignedOperationIds,
                    ]),
                  )

                  const canAssign =
                    user_active?.permissions?.some(
                      (permission) => permission.name === 'users.authorization.assign',
                    ) &&
                    user_active?.permissions?.some(
                      (permission) => permission.name === 'users.authorization.remove',
                    )

                  const changeSelection = async (items, collection) => {
                    const assignedIds = getAssignedIds(collection)
                    const allSelected = items.every((item) => assignedIds.has(item.id))

                    try {
                      for (const item of items) {
                        if (allSelected && assignedIds.has(item.id)) {
                          await remove(user.id, item.id)
                        } else if (!allSelected && !assignedIds.has(item.id)) {
                          await assign(user.id, item.id)
                        }
                      }
                    } catch (error) {
                      console.error('Error al actualizar las asignaciones:', error)
                    }
                  }

                  return (
                    <CCard key={process.id} className="mb-3 border-0 shadow-sm overflow-hidden">
                      <div
                        className="p-3 d-flex align-items-center justify-content-between"
                        style={{
                          cursor: 'pointer',
                          backgroundColor: isOpen ? '#f8f9fa' : 'white',
                        }}
                        onClick={() => toggleProcess(process.id)}
                      >
                        <div className="d-flex align-items-center gap-3 flex-grow-1">
                          {isAssigned ? (
                            <CheckCircle2 size={22} className="text-success flex-shrink-0" />
                          ) : (
                            <CircleX size={22} className="text-danger flex-shrink-0" />
                          )}

                          <div>
                            <div className="fw-bold text-dark font-montserrat">{process.name}</div>

                            <small className="text-muted d-block font-inter">
                              {process.description}
                            </small>
                          </div>
                        </div>

                        {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>

                      <CCollapse visible={isOpen}>
                        <div className="p-3">
                          <div className="d-flex align-items-center gap-2 mb-3 text-secondary small fw-bold font-poppins">
                            <Workflow size={14} />
                            LISTADO DE SUBPROCESOS Y OPERACIONES
                          </div>

                          <CTable hover responsive align="middle" className="small border mb-0">
                            <thead className="table-light font-poppins">
                              <tr>
                                <th style={{ width: '35%' }}>Nombre</th>
                                <th style={{ width: '50%' }}>Descripción</th>
                                <th style={{ width: '15%' }} className="text-center">
                                  <div className="d-flex align-items-center justify-content-center gap-2">
                                    <CFormSwitch
                                      id={`operation-${process.id}`}
                                      className="m-0"
                                      style={{
                                        cursor: 'pointer',
                                        transform: 'scale(1.1)',
                                      }}
                                      disabled={!canAssign}
                                      checked={isAssigned}
                                      onChange={() => {
                                        isAssigned
                                          ? remove(user.id, {
                                              model_type: 'App\\Models\\Process',
                                              model_id: process.id,
                                            })
                                          : assign(user.id, {
                                              model_type: 'App\\Models\\Process',
                                              model_id: process.id,
                                            })
                                      }}
                                    />

                                    <span
                                      aria-hidden="true"
                                      style={{
                                        width: '24px',
                                        height: '24px',
                                        flexShrink: 0,
                                      }}
                                    />
                                  </div>
                                </th>
                              </tr>
                            </thead>

                            <tbody>
                              {subprocesses.map((subprocess) => {
                                const isSubprocessAssigned = user?.subprocesses?.some(
                                  (item) => item.id === subprocess.id,
                                )

                                const operations = subprocess.operations ?? []
                                const isSubprocessOpen = expandedSubprocesses.includes(
                                  subprocess.id,
                                )

                                return (
                                  <React.Fragment key={subprocess.id}>
                                    <tr
                                      style={{
                                        cursor: 'pointer',
                                        backgroundColor: isSubprocessOpen ? '#f8f9fa' : undefined,
                                      }}
                                      onClick={() => toggleSubprocess(subprocess.id)}
                                    >
                                      <td>
                                        <span className="fw-bold text-primary font-montserrat">
                                          {subprocess.name}
                                        </span>
                                      </td>

                                      <td className="text-muted font-inter">
                                        {subprocess.description || 'Sin descripción'}
                                      </td>

                                      <td className="text-center">
                                        <div
                                          className="d-flex align-items-center justify-content-center gap-2"
                                          onClick={(event) => event.stopPropagation()}
                                        >
                                          <CFormSwitch
                                            id={`check-subprocess-${subprocess.id}`}
                                            className="m-0"
                                            style={{ cursor: 'pointer', transform: 'scale(1.1)' }}
                                            disabled={!canAssign}
                                            checked={isSubprocessAssigned}
                                            onChange={() => {
                                              isSubprocessAssigned
                                                ? remove(user.id, {
                                                    model_type: 'App\\Models\\Subprocess',
                                                    model_id: subprocess.id,
                                                  })
                                                : assign(user.id, {
                                                    model_type: 'App\\Models\\Subprocess',
                                                    model_id: subprocess.id,
                                                  })
                                            }}
                                          />

                                          <button
                                            type="button"
                                            className="btn btn-link p-0 border-0 d-flex align-items-center justify-content-center"
                                            style={{
                                              color: '#6c757d',
                                              width: '24px',
                                              height: '24px',
                                              flexShrink: 0,
                                              textDecoration: 'none',
                                            }}
                                            aria-label={
                                              isSubprocessOpen
                                                ? 'Ocultar operaciones'
                                                : 'Mostrar operaciones'
                                            }
                                            onClick={() => toggleSubprocess(subprocess.id)}
                                          >
                                            {isSubprocessOpen ? (
                                              <ChevronUp size={18} />
                                            ) : (
                                              <ChevronDown size={18} />
                                            )}
                                          </button>
                                        </div>
                                      </td>
                                    </tr>

                                    {isSubprocessOpen &&
                                      (operations.length > 0 ? (
                                        operations.map((operation) => {
                                          const isOperationAssigned = user?.operations?.some(
                                            (item) => item.id === operation.id,
                                          )

                                          return (
                                            <tr
                                              key={operation.id}
                                              className="font-inter"
                                              style={{ backgroundColor: '#fcfcfc' }}
                                            >
                                              <td>
                                                <span className="fw-semibold text-primary">
                                                  {operation.name}
                                                </span>
                                              </td>

                                              <td className="text-muted">
                                                {operation.description || 'Sin descripción'}
                                              </td>

                                              <td className="text-center">
                                                <div className="d-flex align-items-center justify-content-center gap-2">
                                                  <CFormSwitch
                                                    id={`operation-${operation.id}`}
                                                    className="m-0"
                                                    style={{
                                                      cursor: 'pointer',
                                                      transform: 'scale(1.1)',
                                                    }}
                                                    disabled={!canAssign}
                                                    checked={isOperationAssigned}
                                                    onChange={() => {
                                                      isOperationAssigned
                                                        ? remove(user.id, {
                                                            model_type: 'App\\Models\\Operation',
                                                            model_id: operation.id,
                                                          })
                                                        : assign(user.id, {
                                                            model_type: 'App\\Models\\Operation',
                                                            model_id: operation.id,
                                                          })
                                                    }}
                                                  />

                                                  <span
                                                    aria-hidden="true"
                                                    style={{
                                                      width: '24px',
                                                      height: '24px',
                                                      flexShrink: 0,
                                                    }}
                                                  />
                                                </div>
                                              </td>
                                            </tr>
                                          )
                                        })
                                      ) : (
                                        <tr>
                                          <td colSpan={3} className="text-center text-muted py-3">
                                            Este subproceso no tiene operaciones registradas.
                                          </td>
                                        </tr>
                                      ))}
                                  </React.Fragment>
                                )
                              })}

                              {subprocesses.length === 0 && (
                                <tr>
                                  <td colSpan={3} className="text-center text-muted py-3">
                                    Este proceso no tiene subprocesos registrados.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </CTable>
                        </div>
                      </CCollapse>
                    </CCard>
                  )
                })
              )}
            </div>
          </CCol>
        </CRow>
      </CCard>
    </div>
  )
}

export default ManagementProcesses
