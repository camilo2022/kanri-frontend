import { useEffect, useState, useMemo, useCallback } from 'react'
import {
  CCard,
  CSpinner,
  CNav,
  CNavItem,
  CNavLink,
  CButton,
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CTooltip,
} from '@coreui/react'
import {
  FolderKanban,
  Bookmark,
  Folder,
  FolderOpen,
  ArrowDownUp,
  Plus,
  Save,
  RefreshCcw,
  BadgeAlert,
} from 'lucide-react'
import Select from 'react-select'
import { IoMdArrowDropright } from 'react-icons/io'
import LoadingForm from '@/components/LoadingForm'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { tableSelectStyles, selectStyles } from '@/components/StyleManagementCollection'
import CollectionManagementService from '../../../services/collection_management.service'
import ProcessesService from '../../../services/processes.service'
import ManagementCollectionTechnicalSheet from '@/components/ManegementCollectionTechnicalSheet'
import { useSelector, useDispatch } from 'react-redux'

export const Efficiency = ({ processes, process, fetchProcesses, findProcess }) => {
  console.log(processes)
  console.log(process)
  const dispath = useDispatch()
  const technicalSheets = useSelector((state) => state.technicalSheetsModified)
  const [data, setData] = useState({})
  const [selected, setSelected] = useState(null)
  const [selectedBrand, setSelectedBrand] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [collection, setCollection] = useState(null)
  const [loadingProcess, setLoadingProcess] = useState(false)

  const [modified, setModified] = useState({})
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!selected) return

    const getProcess = async () => {
      try {
        setLoadingProcess(true)
        await findProcess(selected.value)
      } catch (error) {
        console.error('Error obteniendo colecciones:', error)
      } finally {
        setLoadingProcess(false)
      }
    }

    getProcess()
  }, [selected])

  const changeProcess = async () => {
    const result = await Swal.fire({
      title: 'Cambiar Proceso',
      html: `<div style="font-size:16px;">
              <strong>Atención:</strong> si cambias de proceso, toda la información no guardada se perderá.
              <br /><br />
              <strong>¿Deseas continuar?</strong>
            </div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Si, cambiar',
      cancelButtonText: 'Cancelar',
    })
    if (!result.isConfirmed) {
      Toast.fire({
        icon: 'error',
        title: 'Acción cancelada',
      })
      return false
    }
    setSelected(null)
    setCollection(null)
    setSelectedBrand(null)
    setSelectedCategory(null)
    setErrors({})
    dispath({
      type: 'DELETE_ERRORS',
    })
    dispath({
      type: 'DELETE_TECHNICAL_SHEETS',
    })
    setModified({})
  }

  if (!Array.isArray(processes)) {
    return (
      <LoadingForm
        title="Cargando Información"
        subtitle="Un momento mientras se cargan las colecciones..."
      />
    )
  }

  return (
    <CCard className="mb-4 p-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center justify-content-between mb-4">
        <div className="d-flex">
          <IoMdArrowDropright style={{ color: '#C21111' }} size={32} />
          <div className="d-flex flex-column">
            <span
              className="fw-bold font-montserrat"
              style={{
                fontSize: '1.2rem',
                color: '#0F172A',
                lineHeight: '1.1',
              }}
            >
              Eficiencia
            </span>
            <span
              className="font-inter"
              style={{
                color: '#64748B',
                fontSize: '.80rem',
                fontWeight: 400,
                marginTop: '2px',
              }}
            >
              Selecciona el proceso de cual deseas consultar sus registros de eficiencia
            </span>
          </div>
        </div>
      </div>
      <div className="animate-fade-in px-4">
        {!selected ? (
          <>
            <div className="mb-3 animate-fade-in">
              <Select
                options={processes}
                value={selected}
                onChange={setSelected}
                placeholder="Seleccionar proceso..."
                isSearchable
                styles={selectStyles}
              />
            </div>
            <div
              className="d-flex flex-column align-items-center text-center p-4"
              style={{
                color: '#94A3B8',
              }}
            >
              <FolderKanban size={60} strokeWidth={1.5} />
              <div className="mt-3 fw-semibold fs-5">Ningun proceso seleccionado</div>
              <div className="mt-2">Elige un proceso para comenzar la gestión</div>
            </div>
          </>
        ) : loadingProcess || !process ? (
          <div className="d-flex flex-column align-items-center text-center p-4 animate-fade-in">
            <CSpinner
              size="sm"
              style={{
                color: '#24247f',
                width: '24px',
                height: '24px',
                borderWidth: '3px',
              }}
            />
            <div className="d-flex flex-column text-start mt-4">
              <span
                className="font-montserrat small fw-bold"
                style={{ color: '#24247f', letterSpacing: '0.3px' }}
              >
                Cargando proceso...
              </span>
            </div>
          </div>
        ) : (
          <div className="animate-fade-in">
            <div
              className="d-flex align-items-center justify-content-between p-4 rounded-2 bg-white border border-dashed border-1 position-relative overflow-hidden"
              style={{
                borderColor: '#E2E8F0',
                backgroundColor: '#F8FAFC',
              }}
            >
              <div className="d-flex align-items-center gap-3">
                <div
                  className="d-flex align-items-center justify-content-center rounded-2 text-white shadow-sm"
                  style={{
                    width: '50px',
                    height: '50px',
                    backgroundColor: '#24247f',
                  }}
                >
                  <FolderKanban size={24} />
                </div>
                <div>
                  <span
                    className="d-block font-inter fw-bold uppercase tracking-wider text-secondary mb-1"
                    style={{ fontSize: '0.72rem', letterSpacing: '0.05em' }}
                  >
                    Proceso Activo
                  </span>
                  <h4
                    className="font-montserrat fw-bold mb-1 text-dark"
                    style={{ color: '#0F172A', fontSize: '1.2rem' }}
                  >
                    {process?.name}
                  </h4>
                  <p
                    className="font-montserrat text-muted mb-0"
                    style={{ fontSize: '0.85rem', fontWeight: '500' }}
                  >
                    {process?.description}
                  </p>

                  <p
                    className="mb-3"
                    style={{
                      color: '#64748B',
                      fontSize: '.88rem',
                    }}
                  >
                    Consulta y gestiona el rendimiento de este proceso productivo.
                  </p>
                </div>
              </div>
              <div className="d-flex flex-column align-items-stretch gap-2 font-inter">
                <CButton
                  className="d-flex align-items-center gap-2 px-3 font-inter button-change-collection justify-content-center"
                  size="sm"
                  onClick={() => {
                    changeProcess()
                  }}
                  style={{
                    fontSize: '0.875rem',
                  }}
                >
                  <ArrowDownUp size={15} />
                  Cambiar proceso
                </CButton>
                <CButton
                  color="primary"
                  size="sm"
                  className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
                  onClick={() => {}}
                >
                  <Plus size={16} />
                  Agregar Programación
                </CButton>
              </div>
              <div
                className="position-absolute top-0 start-0 h-100"
                style={{ width: '4px', backgroundColor: '#24247f' }}
              />
            </div>
          </div>
        )}
      </div>
    </CCard>
  )
}

export default Efficiency
