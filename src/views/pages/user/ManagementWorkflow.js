import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import {
  CCard,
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
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  CircleX,
  ArrowLeftCircle,
  FileText,
  ShieldCog,
  Workflow,
  UserRound,
  AtSign,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import LoadingForm from '@/components/LoadingForm'
import { thStyle } from '@/components/StyleManagementCollection'
import no_data from '../../../assets/images/no-data.png'

const ManagementWorkflow = ({ user, onChangeView, errors, processes = [], assign, remove }) => {
  const user_active = useSelector((state) => state.user)
  const [expandedProcesses, setExpandedProcesses] = useState([])
  const [expandedSubprocesses, setExpandedSubprocesses] = useState([])

  const toggleWorkflow = async (assigned, data, name) => {
    try {
      if (assigned) {
        await remove(user.id, data)
        Toast.fire({ icon: 'success', title: `${name} removido correctamente` })
      } else {
        await assign(user.id, data)
        Toast.fire({ icon: 'success', title: `${name} asignado correctamente` })
      }
    } catch {
      return
    }
  }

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
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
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
            <CForm className="row g-3 needs-validation px-0 py-3 p-md-4">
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
                  <AtSign size={15} /> Usuario
                </CFormLabel>
                <CFormInput
                  type="text"
                  name="username"
                  value={user?.username ? `@${user.username}` : ''}
                  disabled
                  className="font-montserrat"
                />
              </CCol>
            </CForm>
          </CCol>
          <CCol md={12}>
            <div className="mb-4 mt-3 px-0 px-md-4">
              <h6 className="mb-3 fw-bold d-flex align-items-center gap-2 font-poppins">
                <ShieldCog className="text-kanri-red" size={18} /> Procesos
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
                    <img src={no_data} className="img-fluid empty-state-img" />
                    <br />
                    No hay datos para mostrar
                  </div>
                </div>
              ) : (
                processes.map((process) => {
                  const subprocesses = process.subprocesses ?? []
                  const isOpen = expandedProcesses.includes(process.id)

                  const isProcessAssigned = user?.processes?.some((item) => item.id === process.id)

                  const isProcessComplete =
                    isProcessAssigned &&
                    subprocesses.every((subprocess) => {
                      const isSubprocessAssigned = user?.subprocesses?.some(
                        (item) => item.id === subprocess.id,
                      )

                      const operations = subprocess.operations ?? []

                      const areOperationsAssigned = operations.every((operation) =>
                        user?.operations?.some((item) => item.id === operation.id),
                      )

                      return isSubprocessAssigned && areOperationsAssigned
                    })

                  return (
                    <CCard key={process.id} className="mb-3 border-0 shadow-sm overflow-hidden">
                      <div
                        className={`p-3 d-flex align-items-center justify-content-between cursor-pointer ${isOpen ? 'bg-kanri-gray-50' : 'bg-kanri-surface'}`}
                        onClick={() => toggleProcess(process.id)}
                      >
                        <div className="d-flex align-items-center gap-3 flex-grow-1">
                          {isProcessComplete ? (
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

                          <div className="bg-white border rounded-3 overflow-hidden border-kanri">
                            <div className="table-responsive">
                              <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management">
                                <thead>
                                  <tr className="font-poppins">
                                    <th
                                      className="text-center align-middle text-uppercase w-35"
                                      style={thStyle}
                                    >
                                      Nombre
                                    </th>
                                    <th
                                      className="text-center align-middle text-uppercase w-50"
                                      style={thStyle}
                                    >
                                      Descripción
                                    </th>
                                    <th className="text-center align-middle w-15" style={thStyle}>
                                      <div className="d-flex align-items-center justify-content-center gap-2">
                                        <CFormSwitch
                                          id={`operation-${process.id}`}
                                          className="table-switch"
                                          size="lg"
                                          disabled={
                                            !user_active?.permissions.some(
                                              (p) => p.name === 'users.workflow.assign',
                                            ) ||
                                            !user_active?.permissions.some(
                                              (p) => p.name === 'users.workflow.remove',
                                            )
                                          }
                                          checked={isProcessComplete}
                                          onChange={() =>
                                            toggleWorkflow(
                                              isProcessComplete,
                                              {
                                                model_type: 'App\\Models\\Process',
                                                model_id: process.id,
                                              },
                                              process.name,
                                            )
                                          }
                                        />

                                        <span
                                          className="size-24 flex-shrink-0"
                                          aria-hidden="true"
                                        />
                                      </div>
                                    </th>
                                  </tr>
                                </thead>

                                <tbody>
                                  {subprocesses.map((subprocess) => {
                                    const operations = subprocess.operations ?? []

                                    const isSubprocessAssigned = user?.subprocesses?.some(
                                      (item) => item.id === subprocess.id,
                                    )

                                    const isSubprocessComplete =
                                      isSubprocessAssigned &&
                                      operations.every((operation) =>
                                        user?.operations?.some((item) => item.id === operation.id),
                                      )
                                    const isSubprocessOpen = expandedSubprocesses.includes(
                                      subprocess.id,
                                    )

                                    return (
                                      <React.Fragment key={subprocess.id}>
                                        <tr
                                          className={`cursor-pointer ${isSubprocessOpen ? 'bg-kanri-gray-50' : ''}`}
                                          onClick={() => toggleSubprocess(subprocess.id)}
                                        >
                                          <td className="table-cell text-center">
                                            <span className="fw-bold text-primary font-montserrat">
                                              {subprocess.name}
                                            </span>
                                          </td>

                                          <td className="table-cell text-center text-muted font-inter">
                                            {subprocess.description || 'Sin descripción'}
                                          </td>

                                          <td className="table-cell text-center">
                                            <div
                                              className="d-flex align-items-center justify-content-center gap-2"
                                              onClick={(event) => event.stopPropagation()}
                                            >
                                              <CFormSwitch
                                                id={`check-subprocess-${subprocess.id}`}
                                                className="table-switch"
                                                size="lg"
                                                disabled={
                                                  !user_active?.permissions.some(
                                                    (p) => p.name === 'users.workflow.assign',
                                                  ) ||
                                                  !user_active?.permissions.some(
                                                    (p) => p.name === 'users.workflow.remove',
                                                  )
                                                }
                                                checked={isSubprocessComplete}
                                                onChange={() =>
                                                  toggleWorkflow(
                                                    isSubprocessComplete,
                                                    {
                                                      model_type: 'App\\Models\\Subprocess',
                                                      model_id: subprocess.id,
                                                    },
                                                    subprocess.name,
                                                  )
                                                }
                                              />

                                              <button
                                                type="button"
                                                className="btn btn-link p-0 border-0 d-flex align-items-center justify-content-center size-24 text-kanri-muted flex-shrink-0 text-decoration-none"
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
                                                  className="font-inter bg-kanri-gray-50"
                                                >
                                                  <td className="table-cell text-center">
                                                    <span className="fw-semibold text-primary">
                                                      {operation.name}
                                                    </span>
                                                  </td>

                                                  <td className="table-cell text-center text-muted">
                                                    {operation.description || 'Sin descripción'}
                                                  </td>

                                                  <td className="table-cell text-center">
                                                    <div className="d-flex align-items-center justify-content-center gap-2">
                                                      <CFormSwitch
                                                        id={`operation-${operation.id}`}
                                                        className="table-switch"
                                                        size="lg"
                                                        disabled={
                                                          !user_active?.permissions.some(
                                                            (p) =>
                                                              p.name === 'users.workflow.assign',
                                                          ) ||
                                                          !user_active?.permissions.some(
                                                            (p) =>
                                                              p.name === 'users.workflow.remove',
                                                          )
                                                        }
                                                        checked={isOperationAssigned}
                                                        onChange={() =>
                                                          toggleWorkflow(
                                                            isOperationAssigned,
                                                            {
                                                              model_type: 'App\\Models\\Operation',
                                                              model_id: operation.id,
                                                            },
                                                            operation.name,
                                                          )
                                                        }
                                                      />

                                                      <span
                                                        className="size-24 flex-shrink-0"
                                                        aria-hidden="true"
                                                      />
                                                    </div>
                                                  </td>
                                                </tr>
                                              )
                                            })
                                          ) : (
                                            <tr>
                                              <td
                                                colSpan={3}
                                                className="text-center text-muted py-3"
                                              >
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
                              </table>
                            </div>
                          </div>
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

export default ManagementWorkflow
