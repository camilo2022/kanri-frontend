import { useState, useRef } from 'react'
import {
  CCard,
  CFormInput,
  CPagination,
  CPaginationItem,
  CFormSelect,
  CButton,
  CSpinner,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import ActionSlot from '@/components/ActionSlot'
import AuditTimelineButton from '@/components/AuditTimelineButton'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import {
  Pencil,
  ShieldCheck,
  Trash2,
  RotateCcw,
  CirclePlus,
  ChevronsLeft,
  Search,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  Workflow,
} from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import { thStyle } from '@/components/StyleManagementCollection'
import ModalPhotoPreview from '@/components/ModalPhotoPreview'
import LoadingImage from '@/components/LoadingImage'
import DataLoader from '@/components/DataLoader'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import SortArrows from '@/components/SortArrows'
import useSortLock from '@/hooks/useSortLock'
import { hasPermission } from '@/utils/permissions'
import { plural } from '@/utils/plural'

export const List = ({ data, loading, fetchUsers, onChangeView, deleteUser, restore, errors }) => {
  const user_active = useSelector((state) => state.user)
  const [params, setParams] = useState({
    search: '',
    per_page: 10,
    page: 1,
    column: 'id',
    dir: 'asc',
    with_trashed: true,
  })
  useScrollTopOnPageChange(params.page, data?.meta?.pagination?.current_page)
  const [searchInput, setSearchInput] = useState('')
  const [searched, setSearched] = useState('')
  const searchRequest = useRef(0)
  const { sorting, startSort, endSort } = useSortLock(params)
  const [photoPreview, setPhotoPreview] = useState(null)

  useEffect(() => {
    const handler = setTimeout(() => {
      const request = ++searchRequest.current
      const currentParams = { ...params, search: searchInput }
      Promise.resolve(fetchUsers(currentParams)).finally(() => {
        if (request !== searchRequest.current) return
        setSearched(currentParams.search)
        endSort(currentParams)
      })
    }, 500)

    return () => clearTimeout(handler)
  }, [searchInput, params.page, params.per_page, params.column, params.dir])

  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const handleConfirmDelete = (user) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Desactivar Usuario</span>',
      html: `
      <div class="font-inter swal-body-text">
        Estás a punto de desactivar a <strong>${user.employee.person.names} ${user.employee.person.last_names}</strong>.<br/>
        El usuario ya no podrá acceder al sistema.
        <div class="mt-2 swal-emphasis">¿Deseas continuar?</div>
      </div>`,
      icon: 'warning',
      iconColor: '#f0dc2b',
      showCancelButton: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: 'btn btn-danger px-4 py-2 mx-2 shadow-sm fw-bold font-poppins text-white',
        cancelButton: 'btn btn-light px-4 py-2 mx-2 shadow-sm fw-bold font-poppins',
        popup: 'rounded-4 border-0 shadow-lg',
      },
      confirmButtonText: 'Sí, desactivar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await deleteUser(user.id)
          fetchUsers({ ...params, search: searchInput })
          Toast.fire({
            icon: 'success',
            title: 'Usuario desactivado con éxito',
          })
        } catch (error) {
          console.error(error)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleConfirmRestore = (user) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Activar Usuario</span>',
      html: `
      <div class="font-inter swal-body-text">
        Estás a punto de activar a <strong>${user.employee.person.names} ${user.employee.person.last_names}</strong>.<br/>
        El usuario volverá a acceder al sistema.
        <div class="mt-2 swal-emphasis">¿Deseas continuar?</div>
      </div>`,
      icon: 'warning',
      iconColor: '#f0dc2b',
      showCancelButton: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: 'btn btn-success px-4 py-2 mx-2 shadow-sm fw-bold font-poppins text-white',
        cancelButton: 'btn btn-light px-4 py-2 mx-2 shadow-sm fw-bold font-poppins',
        popup: 'rounded-4 border-0 shadow-lg',
      },
      confirmButtonText: 'Sí, activar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await restore(user.id)
          fetchUsers({ ...params, search: searchInput })
          Toast.fire({
            icon: 'success',
            title: 'Usuario activado con éxito',
          })
        } catch (error) {
          console.error(error)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const formattedData = data?.users?.map((user) => ({
    ...user,
    photo: (
      <div className="d-flex justify-content-center align-items-center">
        <div className="size-40 avatar-border rounded-circle overflow-hidden bg-kanri-gray-50">
          {user?.employee?.person?.photo ? (
            <LoadingImage
              className="w-100 h-100 object-fit-cover cursor-pointer"
              src={user.employee.person.photo.path}
              alt="profile"
              fallback={
                <div className="d-flex align-items-center justify-content-center h-100 text-muted">
                  <small className="fw-bold">{user?.employee?.person?.names?.charAt(0)}</small>
                </div>
              }
              onClick={() =>
                setPhotoPreview({
                  src: user.employee.person.photo.path,
                  title: `${user.employee.person.names || ''} ${user.employee.person.last_names || ''}`,
                })
              }
            />
          ) : (
            <div className="d-flex align-items-center justify-content-center h-100 text-muted">
              <small className="fw-bold">{user?.employee?.person?.names?.charAt(0)}</small>
            </div>
          )}
        </div>
      </div>
    ),
    username: `@${user.username}`,
    name: `${user?.employee?.person?.names || ''} ${user?.employee?.person?.last_names || ''}`,
    acciones: (
      <div
        className="d-flex flex-nowrap gap-2 justify-content-center"
        style={{ minWidth: 'max-content' }}
      >
        <AuditTimelineButton
          permission="users.audit"
          disabled={!user.has_audits}
          onClick={() =>
            onChangeView({ name: 'timeline', title: 'Historial de cambios', user: user })
          }
        />
        <ActionSlot show={!user.deleted_at}>
          <AppTooltip content="Editar" placement="top">
            <button
              className="action-btn edit-btn"
              disabled={
                !hasPermission(user_active, 'users.find') ||
                !hasPermission(user_active, 'users.update')
              }
              onClick={() => onChangeView({ name: 'edit', title: 'Editar Usuario', user: user })}
            >
              <Pencil size={18} strokeWidth={1.5} />
            </button>
          </AppTooltip>
        </ActionSlot>
        <ActionSlot show={!user.deleted_at}>
          <AppTooltip content="Gestionar permisos" placement="top">
            <button
              className="action-btn gestion-btn"
              disabled={
                !hasPermission(user_active, 'users.authorization.assign') ||
                !hasPermission(user_active, 'users.authorization.remove')
              }
              onClick={() =>
                onChangeView({
                  name: 'management_permissions',
                  title: 'Gestionar Permisos',
                  user: user,
                })
              }
            >
              <ShieldCheck size={18} strokeWidth={1.5} />
            </button>
          </AppTooltip>
        </ActionSlot>
        <ActionSlot show={!user.deleted_at}>
          <AppTooltip content="Gestionar Procesos" placement="top">
            <button
              className="action-btn show-btn"
              disabled={
                !hasPermission(user_active, 'users.workflow.assign') ||
                !hasPermission(user_active, 'users.workflow.remove')
              }
              onClick={() =>
                onChangeView({
                  name: 'management_processes',
                  title: 'Gestionar Procesos',
                  user: user,
                })
              }
            >
              <Workflow size={18} strokeWidth={1.5} />
            </button>
          </AppTooltip>
        </ActionSlot>
        <ActionSlot show={user.deleted_at === null}>
          <AppTooltip content="Desactivar" placement="top">
            <button
              className="action-btn delete-btn"
              disabled={!hasPermission(user_active, 'users.delete')}
              onClick={() => handleConfirmDelete(user)}
            >
              <Trash2 size={18} strokeWidth={1.5} />
            </button>
          </AppTooltip>
        </ActionSlot>
        <ActionSlot show={user.deleted_at !== null}>
          <AppTooltip content="Activar" placement="top">
            <button
              className="action-btn restore-btn"
              disabled={!hasPermission(user_active, 'users.restore')}
              onClick={() => handleConfirmRestore(user)}
            >
              <RotateCcw size={18} strokeWidth={1.5} />
            </button>
          </AppTooltip>
        </ActionSlot>
      </div>
    ),
  }))

  const handleSort = (column) => {
    if (sorting) return
    startSort()
    setParams((prev) => ({
      ...prev,
      column: column,
      dir: prev.column === column && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  const columns = [
    {
      key: 'id',
      label: (
        <div className="sortable-header sortable-header-arrows" onClick={() => handleSort('id')}>
          #<SortArrows active={params.column === 'id'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'photo',
      label: <div className="text-center">Foto</div>,
    },
    {
      key: 'name',
      minWidth: 200,
      label: (
        <div className="sortable-header sortable-header-arrows" onClick={() => handleSort('name')}>
          Nombre
          <SortArrows active={params.column === 'name'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'username',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          onClick={() => handleSort('username')}
        >
          Usuario
          <SortArrows active={params.column === 'username'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'acciones',
      label: <div className="sortable-header text-center">Acciones</div>,
    },
  ]

  const totalPages = Math.max(
    1,
    Math.ceil((data?.meta?.pagination?.total || 0) / Number(params.per_page)),
  )
  const currentPage = params.page

  const getPages = () => {
    const pages = []
    const maxVisible = 5

    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2))
    let end = start + maxVisible - 1

    if (end > totalPages) {
      end = totalPages
      start = Math.max(1, end - maxVisible + 1)
    }

    for (let i = start; i <= end; i++) {
      pages.push(i)
    }

    return { pages, start, end }
  }

  const { pages, start, end } = getPages()

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="list-header mb-3">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <span className="fw-bold fs-5 font-montserrat">Usuarios</span>
        </div>
        <div className="list-header-controls">
          <CButton
            variant="outline"
            className="me-md-2 font-poppins btn-primary-dark list-header-action"
            disabled={!hasPermission(user_active, 'users.store')}
            onClick={() => onChangeView({ name: 'create', title: 'Crear Usuario', usuario: null })}
          >
            <CirclePlus /> Agregar Usuario
          </CButton>
        </div>
      </div>
      <div className="list-summary">
        <div className="list-header-search">
          <Search size={15} className="list-header-search-icon" />
          <CFormInput
            className="font-inter"
            placeholder="Buscar usuario..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
          />
          {searchInput !== searched && (
            <CSpinner size="sm" className="list-header-search-spinner" />
          )}
        </div>
        <small className="text-muted font-inter list-summary-legend">
          {sorting && <CSpinner size="sm" className="list-header-legend-spinner" />}
          {data?.meta?.pagination?.total
            ? `Mostrando ${(currentPage - 1) * Number(params.per_page) + 1}–${Math.min(
                currentPage * Number(params.per_page),
                data.meta.pagination.total,
              )} de ${data.meta.pagination.total} ${plural(data.meta.pagination.total, 'usuario', 'usuarios')}`
            : 'Sin registros'}
        </small>
      </div>
      <div className="bg-white border rounded-3 overflow-hidden border-kanri mb-4">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management">
            <thead>
              <tr className="font-poppins">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className="text-center align-middle text-uppercase"
                    style={{ ...thStyle, minWidth: col.minWidth }}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-5 border-0">
                    <DataLoader />
                  </td>
                </tr>
              ) : formattedData?.length > 0 ? (
                formattedData.map((item, index) => (
                  <tr
                    key={item.id}
                    className="list-row-fade"
                    style={{ animationDelay: `${Math.min(index, 15) * 25}ms` }}
                  >
                    {columns.map((col) => (
                      <td key={col.key} className="table-cell text-center">
                        {item[col.key]}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="text-muted p-4">
                    <img src={no_data} className="img-fluid empty-state-img" />
                    <br />
                    No hay datos para mostrar
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ModalPhotoPreview photo={photoPreview} onClose={() => setPhotoPreview(null)} />

      <div className="list-footer font-poppins">
        <div className="d-flex align-items-center gap-2 text-muted small">
          Ver
          <CFormSelect
            className="per-page-select"
            size="sm"
            value={params.per_page}
            onChange={(e) => setParams({ ...params, per_page: e.target.value, page: 1 })}
          >
            <option value="10">10</option>
            <option value="50">50</option>
            <option value="100">100</option>
          </CFormSelect>
          registros por página
        </div>
        <div className="d-flex align-items-center gap-2">
          {data?.meta?.pagination &&
            (Number(params.page) !== Number(data?.meta?.pagination.current_page) ||
              Number(params.per_page) !== Number(data?.meta?.pagination.per_page)) && (
              <CSpinner size="sm" className="list-footer-spinner" />
            )}
          <CPagination size="sm" aria-label="Navegación de páginas">
            <CPaginationItem
              aria-label="Primera página"
              disabled={currentPage === 1}
              onClick={() => setParams((prev) => ({ ...prev, page: 1 }))}
            >
              <ChevronsLeft size={14} />
            </CPaginationItem>
            <CPaginationItem
              aria-label="Página anterior"
              disabled={currentPage === 1}
              onClick={() => setParams((prev) => ({ ...prev, page: prev.page - 1 }))}
            >
              <ChevronLeft size={14} />
            </CPaginationItem>
            {start > 1 && <CPaginationItem disabled>...</CPaginationItem>}
            {pages.map((p) => (
              <CPaginationItem
                className="cursor-pointer"
                key={p}
                aria-label={`Página ${p}`}
                active={p === currentPage}
                onClick={() => setParams((prev) => ({ ...prev, page: p }))}
              >
                {p}
              </CPaginationItem>
            ))}
            {end < totalPages && <CPaginationItem disabled>...</CPaginationItem>}
            <CPaginationItem
              aria-label="Página siguiente"
              disabled={currentPage === totalPages}
              onClick={() => setParams((prev) => ({ ...prev, page: prev.page + 1 }))}
            >
              <ChevronRight size={14} />
            </CPaginationItem>
            <CPaginationItem
              aria-label="Última página"
              disabled={currentPage === totalPages}
              onClick={() => setParams((prev) => ({ ...prev, page: totalPages }))}
            >
              <ChevronsRight size={14} />
            </CPaginationItem>
          </CPagination>
        </div>
      </div>
    </CCard>
  )
}

export default List
