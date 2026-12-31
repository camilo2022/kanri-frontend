import { Fragment, useEffect, useRef, useState } from 'react'
import { CButton, CFormInput, CSpinner } from '@coreui/react'
import { AlertTriangle, CalendarX2, CirclePlus, Plus, Save, Users, X } from 'lucide-react'
import Select from 'react-select'
import Swal from 'sweetalert2'
import AppTooltip from '@/components/AppTooltip'
import CellError from '@/components/CellError'
import ScheduleEmployeesModal from '@/components/ScheduleEmployeesModal'
import WorkstationPanel from '@/components/WorkstationPanel'
import { Toast } from '@/components/Toast'
import { thStyle, tableSelectStylesCorrect } from '@/components/StyleManagementCollection'
import { parallelGroupsOf, workstationsOf } from '@/utils/processWorkstations'

const toDate = (value) => (value ? new Date(String(value).replace(' ', 'T')) : null)

const formatTime = (date) =>
  date
    ? `${date.getHours() % 12 || 12}:${String(date.getMinutes()).padStart(2, '0')} ${date.getHours() >= 12 ? 'PM' : 'AM'}`
    : ''

const clock = (date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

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

const share = (units, parts) =>
  Array.from(
    { length: parts },
    (_, index) => Math.floor(units / parts) + (index < units % parts ? 1 : 0),
  )

const errorMessage = (error, fallback) =>
  Object.values(error?.errors ?? {})?.[0]?.[0] || error?.message || fallback

const signature = (item) =>
  JSON.stringify([
    item.model_id,
    item.production_order_id,
    item.start,
    [...item.employees].sort((a, b) => a - b),
    item.multiplier ?? '',
    item.units ?? '',
    item.end ?? '',
  ])

const editableRow = (row) => {
  const item = {
    ...row,
    key: `row-${row.id}`,
    seq: row.id,
    start: String(row.settings?.scheduled?.start ?? row.start).slice(11, 16),
    employees: (row.employees ?? []).map((employee) => employee.id),
    multiplier: row.settings?.multiplier ?? '',
    units: row.settings?.scheduled?.units ?? '',
    end: String(row.settings?.scheduled?.end ?? '').slice(11, 16),
    removed: false,
    errors: {},
    row,
  }
  return {
    ...item,
    defaultStart: item.start,
    original: signature(item),
    saved: {
      model_type: item.model_type,
      model_id: item.model_id,
      production_order_id: item.production_order_id,
      start: item.start,
      employees: [...item.employees].sort((a, b) => a - b),
      multiplier: item.multiplier,
      units: item.units,
      end: item.end,
    },
  }
}

const sameValue = (a, b) => String(a ?? '') === String(b ?? '')

const changedPayload = (item, typed, byLot) => {
  const saved = item.saved
  const workstationChanged =
    item.model_type !== saved.model_type || Number(item.model_id) !== Number(saved.model_id)
  const employees = [...item.employees].sort((a, b) => a - b)
  const multiplier = item.multiplier === '' ? null : item.multiplier

  // El puesto manda en pareja y la cantidad por prenda, las unidades y el fin son suyos: si cambia, se mandan de nuevo
  return {
    ...(workstationChanged ? { model_type: item.model_type, model_id: item.model_id } : {}),
    ...(item.production_order_id !== saved.production_order_id
      ? { production_order_id: item.production_order_id }
      : {}),
    ...(!sameValue(item.start, saved.start) ? { start: item.start } : {}),
    ...(JSON.stringify(employees) !== JSON.stringify(saved.employees) ? { employees } : {}),
    ...(workstationChanged || !sameValue(item.multiplier, saved.multiplier) ? { multiplier } : {}),
    ...(workstationChanged || !sameValue(item.units, saved.units)
      ? { units: typed && item.units !== '' ? Number(item.units) : null }
      : {}),
    ...(byLot && (workstationChanged || !sameValue(item.end, saved.end))
      ? { end: item.end || null }
      : {}),
  }
}

const sameGroup = (item, other) =>
  item.employees.length === other.employees.length &&
  item.employees.every((id) => other.employees.includes(id))

const toMinutes = (time) => {
  const [hours, minutes] = String(time).split(':').map(Number)
  return hours * 60 + minutes
}

const fromMinutes = (total) =>
  `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`

const endOf = (row, calcs) => {
  const calc = calcs[row.key]
  if (row.settings?.scanned_at && calc?.end) {
    return toMinutes(clock(calc.end)) + (calc.end.getSeconds() ? 1 : 0)
  }
  return toMinutes(row.start) + Math.ceil(calc?.minutes ?? 1)
}

const chainAnchors = (item, list, isAncestor, isShared) =>
  item.settings?.scanned_at || !item.production_order_id
    ? []
    : list.filter(
        (other) =>
          other.key !== item.key &&
          !other.removed &&
          !other.row?.end &&
          other.production_order_id === item.production_order_id &&
          isShared(item, other) &&
          isAncestor(item, other),
      )

const chainMinimum = (item, anchors, calcs) =>
  anchors.length
    ? Math.max(
        ...anchors.map((other) =>
          sameGroup(item, other) ? toMinutes(other.start) : endOf(other, calcs),
        ),
      )
    : null

const alignStarts = (list, calcs, isTyped, isSameStep, floor, isAncestor, isShared, changed) => {
  const fixed = (item) => item.startEdited || (item.id && !item.touched)
  const chained = (item) => chainAnchors(item, list, isAncestor, isShared).length > 0
  const depth = (item) =>
    list.filter(
      (other) =>
        !other.removed &&
        other.production_order_id === item.production_order_id &&
        isAncestor(item, other),
    ).length
  const order = list
    .map((item, index) => ({ item, index }))
    .sort((a, b) => depth(a.item) - depth(b.item) || a.index - b.index)
  const done = order.reduce((aligned, { item }, position) => {
    if (
      item.removed ||
      (fixed(item) && !chained(item)) ||
      !item.production_order_id ||
      (!item.employees.length && !chained(item)) ||
      isTyped(item.model_id)
    ) {
      return [...aligned, item]
    }
    const others = [
      ...aligned,
      ...order
        .slice(position + 1)
        .map((entry) => entry.item)
        .filter(fixed),
    ].filter(
      (other) =>
        !other.removed &&
        !other.row?.end &&
        !isTyped(other.model_id) &&
        other.production_order_id === item.production_order_id,
    )
    const anchors = chainAnchors(item, others, isAncestor, isShared)
    const least = chainMinimum(item, anchors, calcs)
    if (least !== null) {
      const manual = item.startEdited || item.id
      const start =
        item.key === changed?.key && (manual || 'start' in changed.values)
          ? item.start
          : manual || anchors.some((other) => sameGroup(item, other))
            ? fromMinutes(Math.max(least, toMinutes(item.start)))
            : fromMinutes(least)
      return [...aligned, { ...item, start }]
    }
    if (fixed(item)) return [...aligned, item]
    const free = (other) => !other.settings?.scanned_at && other.start >= floor
    const sameStep = others.filter((other) => isSameStep(item, other) && free(other))
    const shared = others.filter((other) => !isSameStep(item, other) && isShared(item, other))
    const partner =
      shared.find((other) => sameGroup(item, other) && free(other) && !isAncestor(other, item)) ??
      sameStep.find((other) =>
        sameStep
          .filter((row) => row.start === other.start)
          .every((row) => !row.employees.some((id) => item.employees.includes(id))),
      )
    const minutes = Math.ceil(calcs[item.key]?.minutes ?? 1)
    const start = others
      .filter((other) => !isSameStep(item, other) && !isShared(item, other))
      .sort((x, y) => toMinutes(x.start) - toMinutes(y.start))
      .reduce(
        (time, other) =>
          toMinutes(time) < endOf(other, calcs) &&
          toMinutes(other.start) < toMinutes(time) + minutes
            ? fromMinutes(endOf(other, calcs))
            : time,
        partner?.start ?? item.defaultStart ?? item.start,
      )
    return [...aligned, { ...item, start }]
  }, [])
  return list.map((item) => done.find((other) => other.key === item.key) ?? item)
}

const crossedLot = (item, list, calcs, canCross) => {
  const own = calcs[item.key]
  if (!item.production_order_id || !own?.start) return []
  const ownEnd = own.end ?? new Date(own.start.getTime() + 60000)
  return list.filter((other) => {
    const range = calcs[other.key]
    if (
      other.key === item.key ||
      other.production_order_id !== item.production_order_id ||
      other.row?.end ||
      !range?.start ||
      canCross(item, other)
    ) {
      return false
    }
    const otherEnd = range.end ?? new Date(range.start.getTime() + 60000)
    return range.start < ownEnd && own.start < otherEnd
  })
}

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

const portal = (base) => ({ ...base, zIndex: 9999, fontFamily: 'Inter, sans-serif' })

const cellSelectStyles = (invalid) => ({
  ...tableSelectStylesCorrect,
  control: (provided, state) => ({
    ...tableSelectStylesCorrect.control(provided, state),
    ...(invalid && { border: '1px solid var(--kanri-danger)' }),
  }),
  singleValue: (provided) => ({
    ...tableSelectStylesCorrect.singleValue(provided),
    textAlign: 'center',
  }),
  placeholder: (provided) => ({
    ...tableSelectStylesCorrect.placeholder(provided),
    textAlign: 'center',
  }),
  menuPortal: portal,
})

const cell = 'py-2 px-2 text-center border-end align-middle fs-sm'

const ProductivityDetailSchedule = ({
  shift,
  productivityDetails,
  productivityDetailOptions,
  fetchProductivityDetails,
  fetchProductivityDetailOptions,
  storeProductivityDetail,
  updateProductivityDetail,
  removeProductivityDetail,
  references = {},
  fetchReferences,
  workstationOptions = null,
  fetchWorkstationOptions,
  can,
  readOnly = false,
  onUnsaved,
}) => {
  const rows = productivityDetails ? (productivityDetails.productivity_details ?? []) : null

  const [items, setItems] = useState([])
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [staffing, setStaffing] = useState(null)
  const [shown, setShown] = useState([])
  const [loaded, setLoaded] = useState([])
  const [loading, setLoading] = useState([])
  const [picker, setPicker] = useState(false)
  const sequence = useRef(0)

  const shiftStart = toDate(`${shift.date} ${shift.start_time}`)
  const shiftEnd = toDate(`${shift.date} ${shift.end_time}`)
  const running = shift.status === 'En curso'
  const editable =
    !readOnly && ['Por iniciar', 'En curso'].includes(shift.status) && !shift.deleted_at

  const load = async (build = (list) => list.map(editableRow)) => {
    try {
      const details = await fetchProductivityDetails(shift.id)
      if (editable) await Promise.allSettled(loaded.map(fetchReferencesOf))
      setItems(build(details.data?.productivity_details ?? []))
    } catch (error) {
      Toast.fire({
        icon: 'error',
        title: errorMessage(error, 'No se pudo consultar la programación'),
      })
    } finally {
      setReady(true)
    }
  }

  useEffect(() => {
    load()
  }, [shift.id])

  const workstations = workstationsOf(shift.model)

  const workstationOf = (key) => workstations.find((item) => item.model_id === key)

  const fetchReferencesOf = (key) => {
    const workstation = workstationOf(key)
    if (workstation) return fetchReferences?.(shift.model_id, workstation.model_type, key, shift.id)
  }

  const refsOf = (key) => (loaded.includes(key) ? (references[key] ?? []) : [])

  const ensureReferences = (key = null) => {
    const keys = [
      ...new Set([key, ...items.filter((item) => !item.removed).map((item) => item.model_id)]),
    ].filter((other) => other && !loaded.includes(other) && !loading.includes(other))
    if (!keys.length) return
    setLoading((current) => [...current, ...keys])
    keys.forEach(async (other) => {
      try {
        await fetchReferencesOf(other)
      } finally {
        setLoaded((current) => [...current, other])
        setLoading((current) => current.filter((item) => item !== other))
      }
    })
  }

  const selectedReference = (item) => {
    if (!item.production_order_id) return null
    return (
      refsOf(item.model_id).find((option) => option.value === item.production_order_id) ?? {
        value: item.production_order_id,
        label: referenceLabel(item.row?.production_order),
      }
    )
  }

  const estimateOf = (production_order_id, workstation) =>
    refsOf(workstation).find((option) => option.value === production_order_id)?.estimate

  const typedOf = (workstation) => refsOf(workstation).some((option) => option.estimate?.typed)

  const byLotOf = (key) => !!workstationOf(key)?.by_lot

  const parallelGroups = parallelGroupsOf(shift.model)

  const isAncestor = (item, other) =>
    (
      refsOf(item.model_id).find((option) => option.value === item.production_order_id)?.previous ??
      []
    ).some(
      (previous) =>
        previous.model_type === other.model_type && previous.model_id === other.model_id,
    )

  const isShared = (item, other) =>
    parallelGroups.some((group) =>
      [item, other].every((row) =>
        group.some(
          (workstation) =>
            workstation.model_type === row.model_type && workstation.model_id === row.model_id,
        ),
      ),
    )

  const isRelated = (item, other) => isAncestor(item, other) || isAncestor(other, item)

  const missingOf = (production_order_id, workstation, list) =>
    (
      refsOf(workstation).find((option) => option.value === production_order_id)
        ?.previous_missing ?? []
    ).filter(
      (previous) =>
        !list.some(
          (other) =>
            !other.removed &&
            other.production_order_id === production_order_id &&
            [previous, ...(previous.workstations ?? [])].some(
              (workstation) =>
                other.model_type === workstation.model_type &&
                other.model_id === workstation.model_id,
            ),
        ),
    )

  const referenceOptions = (workstation) => {
    const options = refsOf(workstation).filter(
      (option) => !missingOf(option.value, workstation, items).length,
    )
    const planned = options.filter((option) => option.planned_date === shift.date)
    if (!planned.length) return options
    return [
      { label: 'Programadas', options: planned },
      {
        label: 'Otras referencias',
        options: options.filter((option) => option.planned_date !== shift.date),
      },
    ]
  }

  const referenceLabelOf = (option, { context }) =>
    context === 'menu' ? (
      <div className="d-flex flex-column">
        <span>{option.label}</span>
        {option.waiting && <span className="fs-2xs">{option.waiting}</span>}
      </div>
    ) : (
      option.label
    )

  const active = items.filter((item) => !item.removed).sort((a, b) => a.seq - b.seq)

  const calcsOf = (list) =>
    Object.fromEntries(
      list.map((item) => {
        if (item.settings?.scanned_at) {
          const start = toDate(item.row.start)
          const scheduledEnd = toDate(item.row.settings?.scheduled?.end)
          const end = item.row.end
            ? toDate(item.row.end)
            : scheduledEnd && scheduledEnd > new Date()
              ? scheduledEnd
              : new Date()
          return [
            item.key,
            {
              units: item.row.settings?.scheduled?.units ?? null,
              people: item.employees.length,
              minutes: item.row.settings?.scheduled?.minutes ?? null,
              start,
              end,
            },
          ]
        }
        const estimate = estimateOf(item.production_order_id, item.model_id)
        if (byLotOf(item.model_id)) {
          const start = item.start ? toDate(`${shift.date} ${item.start}:00`) : null
          const end = item.end ? toDate(`${shift.date} ${item.end}:00`) : null
          return [
            item.key,
            {
              units: item.production_order_id
                ? (estimate?.units ?? item.row?.settings?.scheduled?.units ?? null)
                : null,
              people: item.employees.length,
              minutes: start && end && end > start ? (end - start) / 60000 : null,
              start,
              end,
            },
          ]
        }
        if (item.id && !loaded.includes(item.model_id)) {
          const start = item.start ? toDate(`${shift.date} ${item.start}:00`) : null
          const minutes = item.row.settings?.scheduled?.minutes ?? null
          return [
            item.key,
            {
              units: item.row.settings?.scheduled?.units ?? null,
              people: item.employees.length,
              minutes,
              start,
              end:
                start && minutes !== null
                  ? new Date(start.getTime() + Math.ceil(minutes * 60) * 1000)
                  : null,
            },
          ]
        }
        const sameOrder = list.filter(
          (other) =>
            other.production_order_id === item.production_order_id &&
            estimateOf(other.production_order_id, other.model_id)?.step === estimate?.step,
        )
        const lot = sameOrder.filter((other) => !other.row?.end && !typedOf(other.model_id))
        const typed = typedOf(item.model_id)
        const units = !item.production_order_id
          ? null
          : typed
            ? item.units === '' || item.units === null
              ? null
              : Number(item.units)
            : share(estimate?.units ?? 0, lot.length)[
                lot.findIndex((other) => other.key === item.key)
              ]
        const people = item.employees.length
        const manual = estimate?.multiplier?.mode === 'manual'
        const factor = manual ? Number(item.multiplier) || 0 : 1
        const unitMinutes =
          (estimate?.time_unit === 'seg'
            ? Number(estimate.unit_time) / 60
            : Number(estimate?.unit_time)) * factor
        const minutes =
          estimate?.unit_time && people && units !== null && factor
            ? (unitMinutes * units) / people
            : null
        const start = item.start ? toDate(`${shift.date} ${item.start}:00`) : null
        const end =
          start && minutes !== null
            ? new Date(start.getTime() + Math.ceil(minutes * 60) * 1000)
            : null
        return [
          item.key,
          {
            units,
            people,
            minutes,
            start,
            end,
            error:
              estimate?.error ??
              (item.production_order_id && loaded.includes(item.model_id) && !estimate
                ? 'Esta referencia ya no está disponible en este puesto de trabajo: no le quedan unidades por hacer o no está en revisión en la ficha técnica.'
                : null) ??
              (item.production_order_id && manual && !factor
                ? `No se puede calcular el tiempo: digita ${estimate.multiplier.label.toLowerCase()}.`
                : null),
          },
        ]
      }),
    )

  const calcs = calcsOf(active)

  const changes =
    items.filter((item) => !item.id).length +
    items.filter((item) => item.id && (item.removed || signature(item) !== item.original)).length

  const unsaved = editable && changes > 0
  useEffect(() => {
    onUnsaved?.(unsaved)
  }, [unsaved, onUnsaved])

  const aligned = (next, changed) =>
    alignStarts(
      next,
      calcsOf(next.filter((item) => !item.removed).sort((a, b) => a.seq - b.seq)),
      (workstation) => byLotOf(workstation) || typedOf(workstation),
      (item, other) =>
        other.model_id === item.model_id ||
        estimateOf(item.production_order_id, item.model_id)?.step ===
          estimateOf(other.production_order_id, other.model_id)?.step,
      running ? clock(new Date()) : '',
      isAncestor,
      isShared,
      changed,
    )

  const changeItem = (key, values) => {
    ensureReferences()
    setItems((current) =>
      aligned(
        current.map((item) =>
          item.key === key
            ? { ...item, ...values, errors: {}, touched: item.touched || !('start' in values) }
            : item,
        ),
        { key, values },
      ),
    )
  }

  const floorStart = () => {
    const now = new Date()
    now.setSeconds(0, 0)
    now.setMinutes(now.getMinutes() + 1)
    return clock(running && now > shiftStart ? now : shiftStart)
  }

  const addItem = (key) => {
    const module = active.filter((item) => item.model_id === key)
    const ends = module.map((item) => calcs[item.key]?.end).filter(Boolean)
    const floor = toDate(`${shift.date} ${floorStart()}`)
    const last = ends.length ? new Date(Math.max(floor, ...ends)) : floor
    const start = clock(last > shiftStart ? last : shiftStart)
    sequence.current += 1
    setItems((current) => [
      ...current,
      {
        key: `new-${sequence.current}`,
        seq: 1e9 + sequence.current,
        id: null,
        model_type: workstationOf(key)?.model_type,
        model_id: key,
        production_order_id: null,
        units: '',
        end: '',
        start,
        defaultStart: start,
        employees: [],
        removed: false,
        errors: {},
      },
    ])
  }

  const removeItem = (item) =>
    item.id
      ? changeItem(item.key, { removed: true })
      : setItems((current) => current.filter((other) => other.key !== item.key))

  const addWorkstation = (key) => {
    setShown((current) => [...current, key])
    setItems((current) =>
      current.map((item) =>
        item.model_id === key && item.dropped
          ? { ...item, removed: false, dropped: false, errors: {} }
          : item,
      ),
    )
  }

  const removeWorkstation = (key) => {
    setShown((current) => current.filter((other) => other !== key))
    setItems((current) =>
      current
        .filter((item) => item.model_id !== key || item.id)
        .map((item) =>
          item.model_id === key ? { ...item, removed: true, dropped: true, errors: {} } : item,
        ),
    )
  }

  const busyLabel = (item, employeeId) => {
    const own = calcs[item.key]
    if (!own?.start) return null
    const ownEnd = own.end ?? new Date(own.start.getTime() + 60000)
    const crossed = active.find((other) => {
      const range = calcs[other.key]
      if (other.key === item.key || !range?.start || !other.employees.includes(employeeId)) {
        return false
      }
      if (
        other.model_id !== item.model_id &&
        (!item.production_order_id ||
          (other.production_order_id === item.production_order_id && isShared(item, other)))
      ) {
        return false
      }
      const otherEnd = range.end ?? new Date(range.start.getTime() + 60000)
      return range.start < ownEnd && own.start < otherEnd
    })
    if (!crossed) {
      const elsewhere = (productivityDetailOptions?.busy ?? []).find(
        (other) =>
          other.employees.includes(employeeId) &&
          toDate(other.start) < ownEnd &&
          own.start < toDate(other.end),
      )
      return elsewhere
        ? `ocupado en ${elsewhere.name} de ${formatTime(toDate(elsewhere.start))} a ${formatTime(toDate(elsewhere.end))}`
        : null
    }
    const range = calcs[crossed.key]
    return `ocupado en ${workstationOf(crossed.model_id)?.name ?? 'otro puesto'} de ${formatTime(range.start)} a ${formatTime(range.end)}`
  }

  const staffingItem = items.find((item) => item.key === staffing?.key)

  const staffingContext = staffingItem
    ? (() => {
        const module = workstationOf(staffingItem.model_id)
        const others = workstations.filter((item) => item.model_id !== staffingItem.model_id)
        const range = calcs[staffingItem.key]
        const reference = selectedReference(staffingItem)
        return {
          module: module?.name,
          reference: reference?.label,
          range:
            range?.start && range?.end
              ? `${formatTime(range.start)} a ${formatTime(range.end)}`
              : null,
          own: (module?.employees ?? []).map((employee) => ({
            ...employee,
            busy: busyLabel(staffingItem, employee.id),
          })),
          others: others.flatMap((item) =>
            item.employees.map((employee) => ({ ...employee, module: item.name })),
          ),
          modules: others.map((item) => ({
            name: item.name,
            employees: item.employees.map((employee) => ({
              ...employee,
              busy: busyLabel(staffingItem, employee.id),
            })),
          })),
        }
      })()
    : null

  const openStaffing = (item) => {
    setStaffing({ key: item.key, employees: item.employees })
    ensureReferences()
    fetchProductivityDetailOptions(shift.id).catch(() => null)
  }

  const openPicker = () => {
    setPicker(true)
    if (!workstationOptions) fetchWorkstationOptions?.(shift.model_id)
  }

  const toggleStaff = (id) =>
    setStaffing((current) => ({
      ...current,
      employees: current.employees.includes(id)
        ? current.employees.filter((item) => item !== id)
        : [...current.employees, id],
    }))

  const applyStaff = () => {
    changeItem(staffing.key, { employees: staffing.employees })
    setStaffing(null)
  }

  const saveAll = async () => {
    const chainDepth = (item) =>
      refsOf(item.model_id).find((option) => option.value === item.production_order_id)?.previous
        ?.length ?? 0
    const pending = [
      ...items.filter((item) => item.id && item.removed),
      ...[
        ...items.filter((item) => item.id && !item.removed && signature(item) !== item.original),
        ...items.filter((item) => !item.id),
      ]
        .map((item, index) => ({ item, index }))
        .sort((a, b) => chainDepth(a.item) - chainDepth(b.item) || a.index - b.index)
        .map(({ item }) => item),
    ]
    const pendingEmployees = Object.fromEntries(
      pending.filter((item) => item.id && !item.removed).map((item) => [item.id, item.employees]),
    )
    const failed = {}
    setBusy(true)
    for (const item of pending) {
      const changes =
        item.id && !item.removed
          ? {
              pending_employees: pendingEmployees,
              ...changedPayload(item, typedOf(item.model_id), byLotOf(item.model_id)),
            }
          : null
      if (changes && Object.keys(changes).length === 1) continue
      const payload = changes ?? {
        pending_employees: pendingEmployees,
        productivity_id: shift.id,
        model_type: item.model_type,
        model_id: item.model_id,
        production_order_id: item.production_order_id,
        start: item.start || null,
        employees: item.employees,
        multiplier: item.multiplier === '' ? null : item.multiplier,
        units: typedOf(item.model_id) && item.units !== '' ? Number(item.units) : null,
        end: byLotOf(item.model_id) ? item.end || null : null,
      }
      try {
        if (item.removed) await removeProductivityDetail(item.id)
        else if (item.id) await updateProductivityDetail(item.id, payload)
        else await storeProductivityDetail(payload)
      } catch (error) {
        failed[item.key] = error?.errors ?? { id: [errorMessage(error, 'No se pudo guardar')] }
      }
    }
    await load((list) => [
      ...list.map(editableRow).map((item) => {
        const failure = pending.find((other) => other.key === item.key && failed[other.key])
        if (!failure) return item
        return failure.removed
          ? { ...item, errors: failed[failure.key] }
          : { ...failure, original: item.original, errors: failed[failure.key] }
      }),
      ...pending
        .filter((item) => !item.id && failed[item.key])
        .map((item) => ({ ...item, errors: failed[item.key] })),
    ])
    setBusy(false)
    const count = Object.keys(failed).length
    Toast.fire(
      count
        ? {
            icon: 'error',
            title: `${count === 1 ? 'Un cambio no se guardó' : `${count} cambios no se guardaron`}; revisa las filas marcadas en rojo`,
          }
        : { icon: 'success', title: 'Programación guardada' },
    )
  }

  const canCross = (item, other) =>
    typedOf(item.model_id) ||
    typedOf(other.model_id) ||
    estimateOf(item.production_order_id, item.model_id)?.step ===
      estimateOf(other.production_order_id, other.model_id)?.step ||
    (isShared(item, other) && (sameGroup(item, other) || !isRelated(item, other)))

  const lotErrors = (item) =>
    crossedLot(item, active, calcs, canCross).map(
      (other) =>
        `${selectedReference(item)?.label} está programada en ${workstationOf(other.model_id)?.name ?? 'otro puesto'} de ${formatTime(calcs[other.key].start)} a ${calcs[other.key].end ? formatTime(calcs[other.key].end) : '(sin hora fin)'} con otro grupo. Programa ${workstationOf(item.model_id)?.name ?? 'este puesto'} con el mismo grupo${calcs[other.key].end ? ` o después de las ${formatTime(calcs[other.key].end)}` : ''}.`,
    )

  const chainErrors = (item) => {
    const anchors = chainAnchors(item, active, isAncestor, isShared)
    const least = chainMinimum(item, anchors, calcs)
    if (least === null || toMinutes(item.start) >= least) return []
    const anchor = anchors.find((other) =>
      sameGroup(item, other) ? toMinutes(other.start) === least : endOf(other, calcs) === least,
    )
    const name = workstationOf(item.model_id)?.name ?? 'Este puesto'
    const previous = workstationOf(anchor?.model_id)?.name ?? 'el puesto anterior'
    return [
      sameGroup(item, anchor)
        ? `${name} va después de ${previous}: con el mismo grupo arranca a la vez, desde las ${formatTime(toDate(`${shift.date} ${fromMinutes(least)}:00`))}.`
        : `${name} va después de ${previous}: prográmala desde las ${formatTime(toDate(`${shift.date} ${fromMinutes(least)}:00`))}, cuando termina ${previous}.`,
    ]
  }

  const multiplierOf = (item) => {
    const multiplier = estimateOf(item.production_order_id, item.model_id)?.multiplier
    return multiplier?.mode === 'manual' ? multiplier : null
  }

  const fieldError = (errors, ...fields) =>
    Object.entries(errors ?? {})
      .filter(([field]) => fields.some((name) => field === name || field.startsWith(`${name}.`)))
      .flatMap(([, messages]) => messages)

  const endTime = (end) =>
    !end ? (
      '-'
    ) : end > shiftEnd ? (
      <div className="d-flex flex-column align-items-center gap-1 text-danger">
        <span className="text-nowrap">{formatTime(end)}</span>
        <span className="d-flex align-items-center gap-1 fs-2xs">
          <AlertTriangle size={12} /> Fuera del turno
        </span>
      </div>
    ) : (
      <span className="text-kanri-strong text-nowrap">{formatTime(end)}</span>
    )

  const itemCells = (item) => {
    const calc = calcs[item.key] ?? {}
    return (
      <>
        <td className={`${cell} cell-width-260`}>
          <div className="d-flex align-items-center gap-1">
            <div className="flex-grow-1">
              <Select
                options={referenceOptions(item.model_id)}
                formatOptionLabel={referenceLabelOf}
                value={selectedReference(item)}
                onChange={(option) =>
                  changeItem(item.key, {
                    production_order_id: option?.value ?? null,
                    multiplier:
                      estimateOf(option?.value ?? null, item.model_id)?.last_multiplier ??
                      item.multiplier,
                  })
                }
                onMenuOpen={() => ensureReferences(item.model_id)}
                isLoading={loading.includes(item.model_id)}
                menuIsOpen={loading.includes(item.model_id) ? false : undefined}
                placeholder={
                  loading.includes(item.model_id) ? (
                    <span className="loader-dots d-inline-flex gap-1" role="status">
                      <span />
                      <span />
                      <span />
                    </span>
                  ) : (
                    '-'
                  )
                }
                noOptionsMessage={() => '-'}
                menuPortalTarget={document.body}
                menuPosition="fixed"
                isSearchable
                className="text-center"
                styles={cellSelectStyles(!!item.errors.production_order_id)}
              />
            </div>
            <CellError
              messages={fieldError(
                item.errors,
                'production_order_id',
                'model_id',
                'model_type',
                'productivity_id',
                'id',
              )}
            />
          </div>
        </td>
        <td className={`${cell}`}>
          <div className="d-flex align-items-center justify-content-center gap-1">
            {typedOf(item.model_id) ? (
              <>
                <CFormInput
                  type="number"
                  min={1}
                  value={item.units ?? ''}
                  onChange={(e) => changeItem(item.key, { units: e.target.value })}
                  placeholder="Unidades"
                  title="Unidades de la tanda"
                  size="sm"
                  invalid={fieldError(item.errors, 'units').length > 0}
                  className="font-inter fs-sm text-center input-width-90"
                />
                <CellError messages={fieldError(item.errors, 'units')} />
              </>
            ) : (
              <span>
                {calc.units === null || calc.units === undefined ? '' : formatNumber(calc.units)}
              </span>
            )}
            {multiplierOf(item) && (
              <>
                <span className="text-kanri-muted fs-xs">×</span>
                <CFormInput
                  type="number"
                  min={1}
                  value={item.multiplier ?? ''}
                  onChange={(e) => changeItem(item.key, { multiplier: e.target.value })}
                  placeholder={multiplierOf(item).label}
                  title={multiplierOf(item).label}
                  size="sm"
                  className="font-inter fs-sm text-center input-width-90"
                />
                <CellError messages={fieldError(item.errors, 'multiplier')} />
              </>
            )}
          </div>
        </td>
        <td className={`${cell} cell-width-160`}>
          <div className="d-flex align-items-center justify-content-center gap-1">
            <CFormInput
              type="time"
              value={item.start}
              min={String(shift.start_time).slice(0, 5)}
              max={String(shift.end_time).slice(0, 5)}
              onChange={(e) => changeItem(item.key, { start: e.target.value, startEdited: true })}
              size="sm"
              invalid={chainErrors(item).length > 0}
              className="schedule-time-input font-inter fs-sm text-center input-width-140"
            />
            <CellError
              messages={[
                ...fieldError(item.errors, 'start'),
                ...lotErrors(item),
                ...chainErrors(item),
              ]}
            />
          </div>
        </td>
        <td className={cell}>
          {byLotOf(item.model_id) ? (
            <div className="d-flex align-items-center justify-content-center gap-1">
              <CFormInput
                type="time"
                value={item.end ?? ''}
                min={item.start}
                onChange={(e) => changeItem(item.key, { end: e.target.value })}
                size="sm"
                invalid={fieldError(item.errors, 'end').length > 0}
                className="schedule-time-input font-inter fs-sm text-center input-width-140"
              />
              <CellError messages={fieldError(item.errors, 'end')} />
            </div>
          ) : (
            endTime(calc.end)
          )}
        </td>
        <td className={cell}>
          <span className={item.employees.length ? 'text-kanri-strong' : 'text-danger fw-semibold'}>
            {item.employees.length}
          </span>
        </td>
        <td className={cell}>
          {calc.error ? (
            <CellError messages={[calc.error]} />
          ) : calc.minutes === null || calc.minutes === undefined ? (
            '-'
          ) : (
            <span className="text-kanri-strong">{formatHours(calc.minutes)}</span>
          )}
        </td>
        <td className="py-2 px-2 text-center align-middle">
          <div className="d-flex gap-2 justify-content-center">
            <AppTooltip content="Gestionar empleados" placement="top">
              <button
                type="button"
                className="action-btn gestion-btn"
                disabled={busy || (!!item.id && !can('productivity.productivity_details.update'))}
                onClick={() => openStaffing(item)}
              >
                <Users size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
            <AppTooltip content="Quitar referencia" placement="top">
              <button
                type="button"
                className="action-btn delete-btn"
                disabled={busy || (!!item.id && !can('productivity.productivity_details.delete'))}
                onClick={() => removeItem(item)}
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
            <CellError messages={fieldError(item.errors, 'employees')} />
          </div>
        </td>
      </>
    )
  }

  const rowCells = (row) => {
    return (
      <>
        <td className={`${cell} text-kanri-strong`}>{referenceLabel(row.production_order)}</td>
        <td className={`${cell}`}>{formatNumber(row.settings?.scheduled?.units)}</td>
        <td className={cell}>
          <span className=" text-kanri-strong text-nowrap">
            {formatTime(toDate(row.settings?.scheduled?.start ?? row.start))}
          </span>
        </td>
        <td className={cell}>{endTime(toDate(row.settings?.scheduled?.end))}</td>
        <td className={cell}>
          <span className="text-kanri-strong">{(row.employees ?? []).length}</span>
        </td>
        <td className={cell}>
          {row.settings?.scheduled?.minutes === null ||
          row.settings?.scheduled?.minutes === undefined ? (
            '-'
          ) : (
            <span className="text-kanri-strong">
              {formatHours(row.settings?.scheduled?.minutes)}
            </span>
          )}
        </td>
      </>
    )
  }

  if (rows === null || !ready) {
    return (
      <div className="d-flex align-items-center justify-content-center gap-2 py-4 font-inter fs-sm fw-semibold text-kanri-muted">
        <CSpinner size="sm" className="text-kanri-navy" />
        Consultando la programación...
      </div>
    )
  }

  const planning = editable
  const columns = planning ? COLUMNS : COLUMNS.filter((column) => column !== 'ACCIONES')

  const visible = (key) =>
    shown.includes(key) || items.some((item) => item.model_id === key && !item.dropped)
  const hasStarted = (key) =>
    items.some((item) => item.model_id === key && item.settings?.scanned_at)
  const hasSaved = (key) => items.some((item) => item.model_id === key && item.id)
  const programmedCount = (key) =>
    active.filter((item) => item.model_id === key && item.production_order_id).length

  const toggleWorkstation = async (option, checked) => {
    if (checked) {
      addWorkstation(option.value)
      return
    }
    const count = programmedCount(option.value)
    if (count) {
      const result = await Swal.fire({
        title: 'Retirar puesto de trabajo',
        html: `<div style="font-size:14px">
                ${option.label} tiene ${count === 1 ? 'una referencia programada' : `${count} referencias programadas`} y esa programación se va a perder.<br/>
                <strong>¿Seguro que deseas retirarlo?</strong>
              </div>`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Sí, retirar',
        cancelButtonText: 'Cancelar',
      })
      if (!result.isConfirmed) return
    }
    removeWorkstation(option.value)
  }

  const lockedWorkstation = (key) =>
    visible(key) &&
    (hasStarted(key) || (hasSaved(key) && !can('productivity.productivity_details.delete')))

  const modules = planning
    ? workstations
        .filter((item) => visible(item.model_id))
        .map((item) => ({
          key: item.model_id,
          name: item.name,
          list: active.filter((other) => other.model_id === item.model_id),
        }))
    : rows.reduce((groups, row) => {
        const key = row.model_id
        const group = groups.find((item) => item.key === key)
        if (group) group.list.push(row)
        else groups.push({ key, name: row.model?.name ?? '', list: [row] })
        return groups
      }, [])

  return (
    <div className="d-flex flex-column gap-3">
      {planning && (
        <WorkstationPanel
          visible={picker}
          groups={workstationOptions}
          selected={workstations.map((item) => item.model_id).filter(visible)}
          isLocked={lockedWorkstation}
          onToggle={toggleWorkstation}
          onClose={() => setPicker(false)}
        />
      )}
      <ScheduleEmployeesModal
        staffing={staffing}
        context={staffingContext}
        onToggle={toggleStaff}
        onBorrow={(id) =>
          setStaffing((current) => ({ ...current, employees: [...current.employees, id] }))
        }
        onClose={() => setStaffing(null)}
        onApply={applyStaff}
        applying={busy}
        picking
      />

      <div className="bg-white border rounded-3 overflow-hidden border-kanri table-responsive">
        <table
          className="table align-middle mb-0 w-100"
          style={{ borderCollapse: 'separate', borderSpacing: 0 }}
        >
          <thead className="bg-kanri-gray-50">
            <tr className="font-poppins">
              {columns.map((column) => (
                <th
                  key={column}
                  className={`text-center ${column === 'PERSONAS' ? 'cell-width-100' : 'text-nowrap'}`}
                  style={{ ...thStyle }}
                >
                  <span className="schedule-header-title">
                    {column}
                    {column === COLUMNS[0] && planning && modules.length > 0 && (
                      <AppTooltip content="Puestos de trabajo" placement="top">
                        <button
                          type="button"
                          className="schedule-header-add"
                          aria-label="Puestos de trabajo"
                          disabled={busy || !can('productivity.productivity_details.store')}
                          onClick={openPicker}
                        >
                          <CirclePlus size={18} />
                        </button>
                      </AppTooltip>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {modules.map((module, moduleIndex) => {
              const end = moduleIndex < modules.length - 1 ? 'schedule-module-end' : ''
              const lines = [
                ...module.list.map((entry) => ({ key: entry.key ?? entry.id, entry })),
                ...(planning ? [{ key: `${module.key}-add`, entry: null }] : []),
              ]
              return (
                <Fragment key={module.key}>
                  {lines.map((line, index) => (
                    <tr
                      key={line.key}
                      className={`font-inter ${index === lines.length - 1 ? end : ''} ${planning && Object.keys(line.entry?.errors ?? {}).length ? 'table-row-error' : ''}`}
                    >
                      {index === 0 && (
                        <th
                          rowSpan={lines.length}
                          className={`text-center text-nowrap ${end ? 'schedule-module-cell' : ''}`}
                          style={{ ...thStyle }}
                        >
                          {module.name}
                        </th>
                      )}
                      {!line.entry ? (
                        <td
                          colSpan={columns.length - 1}
                          className="py-1 px-2 text-center align-middle"
                        >
                          <button
                            type="button"
                            className="schedule-add-btn"
                            disabled={busy || !can('productivity.productivity_details.store')}
                            onClick={() => addItem(module.key)}
                          >
                            <Plus size={14} /> Agregar referencia
                          </button>
                        </td>
                      ) : planning && line.entry.settings?.scanned_at ? (
                        <>
                          {rowCells(line.entry.row)}
                          <td className="py-2 px-2 text-center align-middle">
                            <span
                              className={`status-badge fs-xs fw-semibold text-nowrap ${line.entry.row.end ? 'status-badge-empty' : 'status-badge-approved'}`}
                            >
                              {line.entry.row.end ? 'Terminado' : 'En curso'}
                            </span>
                          </td>
                        </>
                      ) : planning ? (
                        itemCells(line.entry)
                      ) : (
                        rowCells(line.entry)
                      )}
                    </tr>
                  ))}
                </Fragment>
              )
            })}
            {!modules.length && (
              <tr>
                <td colSpan={columns.length} className="py-4 text-center">
                  <div className="d-flex flex-column align-items-center gap-2 font-inter">
                    <span className="schedule-empty-icon empty-state-img">
                      <CalendarX2 size={34} strokeWidth={1.5} />
                    </span>
                    <strong className="text-kanri-strong fs-sm">
                      No hay nada programado para este turno
                    </strong>
                    {planning && (
                      <CButton
                        variant="outline"
                        className="font-poppins btn-primary-dark d-flex align-items-center gap-2 list-header-action mt-1"
                        disabled={busy || !can('productivity.productivity_details.store')}
                        onClick={openPicker}
                      >
                        <CirclePlus size={18} />
                        <span>Puestos de trabajo</span>
                      </CButton>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {planning && changes > 0 && (
        <div className="d-flex justify-content-end gap-2">
          <CButton
            type="button"
            color="secondary"
            size="sm"
            className="font-inter fw-medium"
            disabled={busy}
            onClick={() => setItems(rows.map(editableRow))}
          >
            Descartar cambios
          </CButton>
          <CButton
            type="button"
            color="success"
            size="sm"
            className="font-inter fw-semibold px-3 text-white d-flex align-items-center justify-content-center gap-1 text-nowrap"
            disabled={busy}
            onClick={saveAll}
          >
            {busy ? <CSpinner size="sm" /> : <Save size={14} />} Guardar programación ({changes})
          </CButton>
        </div>
      )}
    </div>
  )
}

export default ProductivityDetailSchedule
