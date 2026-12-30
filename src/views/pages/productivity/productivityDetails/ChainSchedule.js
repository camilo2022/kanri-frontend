import { Fragment, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CButton, CSpinner } from '@coreui/react'
import { AlertTriangle, Save, Users, X } from 'lucide-react'
import Select from 'react-select'
import Swal from 'sweetalert2'
import AppTooltip from '@/components/AppTooltip'
import CellError from '@/components/CellError'
import ScheduleEmployeesModal from '@/components/ScheduleEmployeesModal'
import ScheduleCheckOption from '@/components/ScheduleCheckOption'
import { Toast } from '@/components/Toast'
import { thStyle, getSelectStyles } from '@/components/StyleManagementCollection'
import no_data from '@/assets/images/no-data.png'

const COLUMNS = [
  'PUESTO DE TRABAJO',
  'REFERENCIA',
  'UNIDADES',
  'HORA INICIO',
  'HORA FIN',
  'PERSONAS',
  'TIEMPO ESTIMADO',
  'ACCIONES',
]

const toDate = (value) => (value ? new Date(String(value).replace(' ', 'T')) : null)

const formatTime = (date) =>
  date
    ? `${date.getHours() % 12 || 12}:${String(date.getMinutes()).padStart(2, '0')} ${date.getHours() >= 12 ? 'PM' : 'AM'}`
    : ''

const formatHours = (minutes) => {
  if (minutes === null || minutes === undefined) return ''
  const total = Math.ceil(Number(minutes) || 0)
  const hours = Math.floor(total / 60)
  const rest = total % 60
  if (!hours) return `${rest} min`
  return rest ? `${hours} h ${rest} min` : `${hours} h`
}

const formatNumber = (value) => Number(value ?? 0).toLocaleString('es-CO')

const referenceLabel = (productionOrder) =>
  [productionOrder?.technical_sheet?.product?.code, productionOrder?.cut]
    .filter(Boolean)
    .join('-') || ''

const keyOf = (item) => `${item.model_type}:${item.model_id}`

const portal = (base) => ({ ...base, zIndex: 9999, fontFamily: 'Inter, sans-serif' })

const cell = 'py-2 px-2 text-center border-end align-middle fs-sm'

const ChainSchedule = ({
  shift,
  productivityDetails,
  productivityDetailOptions,
  fetchProductivityDetails,
  fetchProductivityDetailOptions,
  scheduleProductivityDetails,
  references = {},
  fetchReferences,
  can,
  onUnsaved,
}) => {
  const [lots, setLots] = useState(null)
  const [saved, setSaved] = useState('[]')
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [staffing, setStaffing] = useState(null)
  const [calculating, setCalculating] = useState(false)
  const [referencesLoading, setReferencesLoading] = useState(false)
  const [referencesError, setReferencesError] = useState(null)
  const request = useRef(0)

  const editable =
    ['Por iniciar', 'En curso'].includes(shift.status) &&
    !shift.deleted_at &&
    can('productivity.productivity_details.store')
  const workstations = productivityDetailOptions?.workstations ?? []
  const first = workstations[0]
  const shiftEnd = toDate(`${shift.date} ${shift.end_time}`)

  const lotsOf = (list, stations) =>
    [...list]
      .sort((a, b) => toDate(a.settings?.scheduled?.start) - toDate(b.settings?.scheduled?.start))
      .reduce(
        (ids, row) =>
          ids.includes(row.production_order_id) ? ids : [...ids, row.production_order_id],
        [],
      )
      .map((id) => {
        const all = list.filter((row) => row.production_order_id === id)
        const closed = Math.max(
          0,
          ...all
            .filter((row) => row.end && row.settings?.lot_complete === false)
            .map((row) => row.id),
        )
        const own = all.filter((row) => row.id > closed)
        if (!own.length) return { id, removed: stations.slice(0, 1).map(keyOf), employees: {} }
        const positions = own.map((row) =>
          stations.findIndex((station) => keyOf(station) === keyOf(row)),
        )
        const last = Math.max(...positions)
        return {
          id,
          removed: stations
            .filter((station, position) => position > last)
            .slice(0, 1)
            .map(keyOf),
          employees: Object.fromEntries(
            own
              .filter((row) => !row.settings?.scanned_at)
              .map((row) => [keyOf(row), row.employees.map((employee) => employee.id)]),
          ),
        }
      })

  const load = async () => {
    try {
      const [details, options] = await Promise.all([
        fetchProductivityDetails(shift.id),
        fetchProductivityDetailOptions(shift.id),
      ])
      const stations = options.data?.workstations ?? []
      const next = lotsOf(details.data?.productivity_details ?? [], stations)
      setLots(next)
      setSaved(JSON.stringify(next))
      if (editable && stations[0] && fetchReferences) {
        setReferencesLoading(true)
        setReferencesError(null)
        fetchReferences(shift.model_id, stations[0].model_type, stations[0].model_id, null, true)
          .then((message) => setReferencesError(message ?? null))
          .finally(() => setReferencesLoading(false))
      }
    } catch (error) {
      setLots([])
      Toast.fire({ icon: 'error', title: error?.message || 'No se pudo consultar la programación' })
    }
  }

  useEffect(() => {
    load()
  }, [shift.id])

  const payload = (list) =>
    list.map((lot) => ({ id: lot.id, removed: lot.removed, employees: lot.employees }))

  useEffect(() => {
    if (!lots || !editable) return undefined
    const current = ++request.current
    setCalculating(JSON.stringify(lots) !== saved)
    const timer = setTimeout(async () => {
      try {
        const response = await scheduleProductivityDetails(shift.id, {
          preview: true,
          production_orders: payload(lots),
        })
        if (current === request.current) setPreview(response.data)
      } catch (error) {
        if (current === request.current) setPreview({ rows: [], errors: error?.errors ?? {} })
      } finally {
        if (current === request.current) setCalculating(false)
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [lots])

  const savedRows = (productivityDetails?.productivity_details ?? [])
    .map((row) => ({
      index: (lots ?? []).findIndex((lot) => lot.id === row.production_order_id),
      production_order: row.production_order,
      model_type: row.model_type,
      model_id: row.model_id,
      start: row.settings?.scheduled?.start ?? row.start,
      end: row.settings?.scheduled?.end ?? row.end,
      minutes: row.settings?.scheduled?.minutes,
      units: row.settings?.scheduled?.units,
      employees: row.employees.map((employee) => employee.id),
      started: !!row.settings?.scanned_at,
      finished: !!row.end,
    }))
    .sort(
      (a, b) =>
        a.index - b.index ||
        workstations.findIndex((station) => keyOf(station) === keyOf(a)) -
          workstations.findIndex((station) => keyOf(station) === keyOf(b)),
    )

  const rows = !editable
    ? savedRows
    : JSON.stringify(lots) !== saved
      ? (preview?.rows ?? []).filter((row) => !row.removed)
      : savedRows
  const removedRows = (preview?.rows ?? []).filter((row) => row.removed)
  const errors = preview?.errors ?? {}
  const lotError = (index) =>
    index === null || index === undefined
      ? []
      : [errors[`production_orders.${index}`]].flat().filter(Boolean)

  const startedLot = (id) => rows.some((row) => row.production_order?.id === id && row.started)

  const labelOf = (id) =>
    referenceLabel(rows.find((row) => row.production_order?.id === id)?.production_order) ||
    (references[first?.model_id] ?? []).find((option) => option.value === id)?.label ||
    `#${id}`

  const change = (next) => setLots(next)

  const available = references[first?.model_id] ?? []
  const missing = (lots ?? [])
    .filter((lot) => !available.some((option) => option.value === lot.id))
    .map((lot) => ({ value: lot.id, label: labelOf(lot.id) }))
  const referenceGroups = [
    {
      label: 'Volver a programar',
      options: removedRows.map((row) => ({
        value: `${row.production_order?.id}|${keyOf(row)}`,
        label: `${referenceLabel(row.production_order)} — ${workstations.find((station) => keyOf(station) === keyOf(row))?.name ?? ''}`,
        restore: row,
      })),
    },
    { label: 'En este turno', options: missing },
    {
      label: 'Programadas',
      options: available.filter((option) => option.planned_date === shift.date),
    },
    {
      label: 'Otras referencias',
      options: available.filter((option) => option.planned_date !== shift.date),
    },
  ].filter((group) => group.options.length)
  const selectedReferences = referenceGroups
    .flatMap((group) => group.options)
    .filter((option) => (lots ?? []).some((lot) => lot.id === option.value))

  const changeReferences = (_, { action, option }) => {
    if (action === 'select-option' && option.restore) {
      restoreRow(option.restore)
      return
    }
    if (action === 'select-option') {
      change([...lots, { id: option.value, removed: [], employees: {} }])
    }
    if (action === 'deselect-option') {
      change(lots.filter((lot) => lot.id !== option.value))
    }
  }

  const removeRow = (row) => {
    const position = workstations.findIndex((station) => keyOf(station) === keyOf(row))
    const lot = lots[row.index]
    const startedBefore = rows.some(
      (other) => other.production_order?.id === lot.id && other.started,
    )
    if (position === 0 && !startedBefore) {
      change(lots.filter((item) => item.id !== lot.id))
      return
    }
    change(
      lots.map((item, index) =>
        index === row.index ? { ...item, removed: [...item.removed, keyOf(row)] } : item,
      ),
    )
  }

  const rowKey = (row) => `${row.index}|${keyOf(row)}`

  const restoreRow = (row) => {
    const next =
      workstations[workstations.findIndex((station) => keyOf(station) === keyOf(row)) + 1]
    change(
      lots.map((item, index) =>
        index === row.index ? { ...item, removed: next ? [keyOf(next)] : [] } : item,
      ),
    )
  }

  const busyLabel = (row, employeeId, list = rows) => {
    const start = toDate(row.start)
    if (!start) return null
    const end = toDate(row.end) ?? new Date(start.getTime() + 60000)
    const crossed = list.find((other) => {
      const otherStart = toDate(other.start)
      if (!otherStart || other.finished || rowKey(other) === rowKey(row)) return false
      const otherEnd = toDate(other.end) ?? new Date(otherStart.getTime() + 60000)
      return (
        other.production_order?.id !== row.production_order?.id &&
        other.employees.includes(employeeId) &&
        otherStart < end &&
        start < otherEnd
      )
    })
    if (crossed) {
      const station = workstations.find((item) => keyOf(item) === keyOf(crossed))
      return crossed.end
        ? `ocupado en ${station?.name ?? 'otro puesto'} (${referenceLabel(crossed.production_order)}) de ${formatTime(toDate(crossed.start))} a ${formatTime(toDate(crossed.end))}`
        : `ocupado en ${station?.name ?? 'otro puesto'} (${referenceLabel(crossed.production_order)}) desde ${formatTime(toDate(crossed.start))}`
    }
    const elsewhere = (productivityDetailOptions?.busy ?? []).find(
      (other) =>
        other.employees.includes(employeeId) &&
        toDate(other.start) < end &&
        start < toDate(other.end),
    )
    return elsewhere
      ? `ocupado en ${elsewhere.name} de ${formatTime(toDate(elsewhere.start))} a ${formatTime(toDate(elsewhere.end))}`
      : null
  }

  const staffingContext = staffing
    ? (() => {
        const module = workstations.find((item) => keyOf(item) === keyOf(staffing.row))
        const others = workstations.filter((item) => keyOf(item) !== keyOf(staffing.row))
        return {
          module: module?.name,
          reference: referenceLabel(staffing.row.production_order),
          range: `${formatTime(toDate(staffing.row.start))} a ${formatTime(toDate(staffing.row.end))}`,
          own: (module?.employees ?? []).map((employee) => ({
            ...employee,
            busy: busyLabel(staffing.row, employee.id),
          })),
          others: others.flatMap((item) =>
            item.employees.map((employee) => ({ ...employee, module: item.name })),
          ),
          modules: others.map((item) => ({
            name: item.name,
            employees: item.employees.map((employee) => ({
              ...employee,
              busy: busyLabel(staffing.row, employee.id),
            })),
          })),
        }
      })()
    : null

  const describe = (row) =>
    `${workstations.find((station) => keyOf(station) === keyOf(row))?.name ?? 'Puesto'} de ${referenceLabel(row.production_order)}`

  const escapeHtml = (text) =>
    String(text).replace(
      /[&<>"]/g,
      (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char],
    )

  const applyStaff = async () => {
    const next = lots.map((item, index) =>
      index === staffing.row.index
        ? {
            ...item,
            employees: { ...item.employees, [keyOf(staffing.row)]: staffing.employees },
          }
        : item,
    )
    setBusy(true)
    try {
      const response = await scheduleProductivityDetails(shift.id, {
        preview: true,
        production_orders: payload(next),
      })
      const edited = (response.data?.rows ?? []).find(
        (row) => !row.started && rowKey(row) === rowKey(staffing.row),
      )
      const conflicts = edited
        ? Object.fromEntries(
            staffing.employees
              .map((id) => [id, busyLabel(edited, id, response.data.rows)])
              .filter(([, message]) => message),
          )
        : {}
      if (Object.keys(conflicts).length) {
        setStaffing((current) => ({
          ...current,
          conflicts,
          notice: {
            title: 'Hay personas ocupadas a esa hora.',
            text: 'Están marcadas en rojo: quítalas del grupo o elige a otras.',
          },
        }))
        return
      }
      if (edited?.error) {
        const people = staffing.employees.length
        const closest = (edited.capacities ?? []).reduce(
          (best, count) => {
            const distance = Math.abs(count - people)
            if (distance < best.distance) return { distance, counts: [count] }
            if (distance === best.distance) return { distance, counts: [...best.counts, count] }
            return best
          },
          { distance: Infinity, counts: [] },
        ).counts
        setStaffing((current) => ({
          ...current,
          notice: closest.length
            ? {
                title: 'No hay regla disponible para la cantidad de personas.',
                text: `La regla más cercana es de ${closest.join(' o ')} ${closest.length === 1 && closest[0] === 1 ? 'persona' : 'personas'}.`,
              }
            : { title: people ? edited.error : 'Elige al menos una persona.' },
        }))
        return
      }
      const before = Object.fromEntries(
        rows.filter((row) => !row.started).map((row) => [rowKey(row), row]),
      )
      const problems = (response.data?.rows ?? [])
        .filter((row) => !row.started && !row.removed && rowKey(row) !== rowKey(staffing.row))
        .map((row) => ({ row, old: before[rowKey(row)] }))
        .filter(
          ({ row, old }) =>
            old &&
            ((row.error && row.error !== old.error && row.employees.length) ||
              (old.start && !row.start)),
        )
        .map(({ row }) =>
          row.error ? `${describe(row)}: ${row.error}` : `${describe(row)} queda sin hora.`,
        )
      if (problems.length) {
        const result = await Swal.fire({
          title: 'Este cambio afecta otras filas',
          html: `<div style="font-size:14px;text-align:left">Si aplicas este cambio:<ul style="margin:8px 0 0">${problems
            .map((problem) => `<li>${escapeHtml(problem)}</li>`)
            .join('')}</ul></div>`,
          icon: 'warning',
          showCancelButton: true,
          confirmButtonColor: '#3085d6',
          cancelButtonColor: '#d33',
          confirmButtonText: 'Aplicar igual',
          cancelButtonText: 'Cancelar',
        })
        if (!result.isConfirmed) return
      }
      change(next)
      setStaffing(null)
    } catch (error) {
      Toast.fire({
        icon: 'error',
        title: error?.message || 'No se pudo revisar el cambio',
      })
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    setBusy(true)
    try {
      await scheduleProductivityDetails(shift.id, { production_orders: payload(lots) })
      Toast.fire({ icon: 'success', title: 'Programación guardada' })
      await load()
    } catch (error) {
      setPreview((current) => ({ rows: current?.rows ?? [], errors: error?.errors ?? {} }))
      Toast.fire({
        icon: 'error',
        title:
          Object.values(error?.errors ?? {})?.[0]?.[0] ||
          error?.message ||
          'No se pudo guardar la programación',
      })
    } finally {
      setBusy(false)
    }
  }

  const unsaved = editable && lots !== null && JSON.stringify(lots) !== saved
  useEffect(() => {
    onUnsaved?.(unsaved)
  }, [unsaved, onUnsaved])

  if (lots === null || (editable && preview === null && JSON.stringify(lots) !== saved)) {
    return (
      <div className="d-flex align-items-center justify-content-center gap-2 py-4 font-inter fs-sm fw-semibold text-kanri-muted">
        <CSpinner size="sm" className="text-kanri-navy" />
        Consultando la programación...
      </div>
    )
  }

  const columns = editable ? COLUMNS : COLUMNS.filter((column) => column !== 'ACCIONES')
  const failed = (lots ?? [])
    .map((lot, index) => ({ lot, index }))
    .filter(
      ({ lot, index }) =>
        lotError(index).length && !rows.some((row) => row.production_order?.id === lot.id),
    )
  const modules = workstations
    .map((station, position) => ({
      station,
      list: [
        ...rows
          .filter((row) => keyOf(row) === keyOf(station))
          .sort((a, b) => (a.index ?? -1) - (b.index ?? -1)),
        ...(position === 0 ? failed.map(({ lot, index }) => ({ failed: true, lot, index })) : []),
      ],
    }))
    .filter((module) => module.list.length)
  const dirty = JSON.stringify(lots) !== saved

  const endTime = (end) =>
    end && end > shiftEnd ? (
      <div className="d-flex flex-column align-items-center gap-1 text-danger">
        <span className="text-nowrap">{formatTime(end)}</span>
        <span className="d-flex align-items-center gap-1 fs-2xs">
          <AlertTriangle size={12} /> Fuera del turno
        </span>
      </div>
    ) : (
      <span className="text-kanri-strong text-nowrap">{formatTime(end)}</span>
    )

  const rowCells = (row) =>
    row.failed ? (
      <>
        <td className={`${cell} text-kanri-strong`}>{labelOf(row.lot.id)}</td>
        <td className={cell}>-</td>
        <td className={cell}>-</td>
        <td className={cell}>-</td>
        <td className={cell}>-</td>
        <td className={cell}>
          <CellError title="No se puede programar" messages={lotError(row.index)} />
        </td>
        {editable && (
          <td className="py-2 px-2 text-center align-middle">
            <AppTooltip content="Quitar referencia" placement="top">
              <button
                type="button"
                className="action-btn delete-btn"
                disabled={busy}
                onClick={() => change(lots.filter((item) => item.id !== row.lot.id))}
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </td>
        )}
      </>
    ) : (
      <>
        <td className={`${cell} text-kanri-strong`}>{referenceLabel(row.production_order)}</td>
        <td className={cell}>{formatNumber(row.units)}</td>
        <td className={cell}>
          {row.start ? (
            <span className="text-kanri-strong text-nowrap">{formatTime(toDate(row.start))}</span>
          ) : (
            '-'
          )}
        </td>
        <td className={cell}>{row.end ? endTime(toDate(row.end)) : '-'}</td>
        <td className={cell}>
          <span className={row.employees.length ? 'text-kanri-strong' : 'text-danger fw-semibold'}>
            {row.employees.length}
          </span>
        </td>
        <td className={cell}>
          {row.end ? <span className="text-kanri-strong">{formatHours(row.minutes)}</span> : '-'}
        </td>
        {editable && (
          <td className="py-2 px-2 text-center align-middle">
            {row.started ? (
              <span
                className={`status-badge fs-xs fw-semibold text-nowrap ${row.finished ? 'status-badge-empty' : 'status-badge-approved'}`}
              >
                {row.finished ? 'Terminado' : 'En curso'}
              </span>
            ) : (
              <div className="d-flex gap-2 justify-content-center">
                <AppTooltip content="Gestionar empleados" placement="top">
                  <button
                    type="button"
                    className="action-btn gestion-btn"
                    disabled={busy}
                    onClick={() => setStaffing({ row, employees: row.employees })}
                  >
                    <Users size={18} strokeWidth={1.5} />
                  </button>
                </AppTooltip>
                <AppTooltip content="Quitar de este puesto y los siguientes" placement="top">
                  <button
                    type="button"
                    className="action-btn delete-btn"
                    disabled={busy}
                    onClick={() => removeRow(row)}
                  >
                    <X size={18} strokeWidth={1.5} />
                  </button>
                </AppTooltip>
              </div>
            )}
          </td>
        )}
      </>
    )

  return (
    <div className="d-flex flex-column gap-3">
      {editable && (
        <div className="d-flex align-items-center gap-2 font-inter">
          <Select
            options={referenceGroups}
            isLoading={referencesLoading}
            loadingMessage={() => 'Consultando referencias...'}
            value={selectedReferences}
            onChange={changeReferences}
            placeholder={`Referencias (${lots.length})`}
            noOptionsMessage={() => 'No hay referencias listas para Corte'}
            isMulti
            isSearchable
            isClearable={false}
            backspaceRemovesValue={false}
            controlShouldRenderValue={false}
            closeMenuOnSelect={false}
            hideSelectedOptions={false}
            isOptionDisabled={(option) => startedLot(option.value)}
            disabledTitle="No se puede retirar: ya se empezó a trabajar"
            isDisabled={busy}
            menuPortalTarget={document.body}
            menuPosition="fixed"
            components={{ Option: ScheduleCheckOption }}
            className="input-width-320 font-montserrat fs-sm"
            styles={{
              ...getSelectStyles({ isInvalid: Boolean(referencesError) }),
              menuPortal: portal,
            }}
          />
          <CellError
            title="No se pudieron consultar las referencias"
            messages={referencesError ? [referencesError] : []}
          />
        </div>
      )}
      <ScheduleEmployeesModal
        staffing={staffing}
        context={staffingContext}
        onToggle={(id) =>
          setStaffing((current) => ({
            ...current,
            notice: null,
            conflicts: Object.fromEntries(
              Object.entries(current.conflicts ?? {}).filter(([key]) => Number(key) !== id),
            ),
            employees: current.employees.includes(id)
              ? current.employees.filter((item) => item !== id)
              : [...current.employees, id],
          }))
        }
        onBorrow={(id) =>
          setStaffing((current) => ({
            ...current,
            notice: null,
            employees: [...current.employees, id],
          }))
        }
        onClose={() => setStaffing(null)}
        onApply={applyStaff}
        applying={busy}
        picking
      />

      {calculating &&
        createPortal(
          <div className="management-toasts">
            <div
              className="management-toast loading-toast d-flex align-items-center gap-3 font-inter fs-sm"
              role="status"
            >
              <CSpinner size="sm" className="text-kanri-navy flex-shrink-0" />
              <div className="d-flex flex-column">
                <strong className="text-kanri-strong">Un momento, por favor</strong>
                <span className="text-kanri-muted">
                  Estamos acomodando las horas de la programación...
                </span>
              </div>
            </div>
          </div>,
          document.body,
        )}
      <div
        className={`bg-white border rounded-3 overflow-hidden border-kanri table-responsive ${calculating ? 'schedule-calculating' : ''}`}
      >
        <table
          className="table align-middle mb-0 w-100"
          style={{ borderCollapse: 'separate', borderSpacing: 0 }}
        >
          <thead className="bg-kanri-gray-50">
            <tr className="font-poppins">
              {columns.map((column) => (
                <th key={column} className="text-center text-nowrap" style={{ ...thStyle }}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {modules.map((module, moduleIndex) => {
              const end = moduleIndex < modules.length - 1 ? 'schedule-module-end' : ''
              return (
                <Fragment key={keyOf(module.station)}>
                  {module.list.map((row, index) => (
                    <tr
                      key={
                        row.failed
                          ? `failed-${row.lot.id}`
                          : `${keyOf(row)}-${row.production_order?.id}`
                      }
                      className={`font-inter ${index === module.list.length - 1 ? end : ''}`}
                    >
                      {index === 0 && (
                        <th
                          rowSpan={module.list.length}
                          className={`text-center text-nowrap ${end ? 'schedule-module-cell' : ''}`}
                          style={{ ...thStyle }}
                        >
                          {module.station.name}
                        </th>
                      )}
                      {rowCells(row)}
                    </tr>
                  ))}
                </Fragment>
              )
            })}
            {!modules.length && (
              <tr>
                <td colSpan={columns.length} className="py-4 text-center">
                  <div className="d-flex flex-column align-items-center gap-2 text-kanri-muted fs-sm font-inter">
                    <img src={no_data} alt="" className="img-fluid empty-state-img" />
                    {editable
                      ? 'Elige las referencias que se van a trabajar, en el orden en que entran a Corte.'
                      : 'Aún no hay referencias programadas en este turno.'}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editable && dirty && (
        <div className="d-flex justify-content-end gap-2">
          <CButton
            type="button"
            color="secondary"
            size="sm"
            className="font-inter fw-medium"
            disabled={busy}
            onClick={load}
          >
            Descartar cambios
          </CButton>
          <CButton
            type="button"
            color="success"
            size="sm"
            className="font-inter fw-semibold px-3 text-white d-flex align-items-center justify-content-center gap-1 text-nowrap"
            disabled={busy}
            onClick={save}
          >
            {busy ? <CSpinner size="sm" /> : <Save size={14} />} Guardar programación
          </CButton>
        </div>
      )}
    </div>
  )
}

export default ChainSchedule
