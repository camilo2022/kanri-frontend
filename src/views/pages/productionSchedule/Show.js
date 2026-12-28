import React, {
  useState,
  useMemo,
  useRef,
  useEffect,
  useLayoutEffect,
  useDeferredValue,
} from 'react'
import { CCard, CSpinner, CButton, CFormInput, CFormLabel } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import {
  FolderKanban,
  BadgeAlert,
  Filter,
  TextSearch,
  Package,
  Rows2,
  RotateCcw,
} from 'lucide-react'
import Select from 'react-select'
import { IoMdArrowDropright } from 'react-icons/io'
import PageSkeleton from '@/components/PageSkeleton'
import ScheduleCheckOption from '@/components/ScheduleCheckOption'
import noOptions from '@/utils/noOptions'

const orderUnits = (productionOrder) =>
  productionOrder.production_order_details
    ?.filter((detail) => detail.model_type === 'App\\Models\\Product')
    .reduce(
      (sumDetails, detail) =>
        sumDetails +
        (detail.production_order_detail_quantities || []).reduce(
          (sumQty, quantity) => sumQty + Number(quantity.quantity || 0),
          0,
        ),
      0,
    ) || 0

const calculateItemsUnits = (items) => items.reduce((acc, item) => acc + item.units, 0)

const uniqueOrderItems = (items) => {
  const orders = new Set()

  return items.filter((item) => {
    const id = item.production_order?.id

    if (id === undefined || orders.has(id)) return false

    orders.add(id)

    return true
  })
}

const NO_TYPOLOGY = 'Sin tipología'

const errorMessage = (errors, fallback) =>
  typeof errors === 'string'
    ? errors
    : (errors.message ??
      Object.values(errors)
        .flat()
        .find((message) => typeof message === 'string') ??
      fallback)

const TYPOLOGY_COLORS = [
  { background: '#DBEAFE', color: '#1E3A8A' },
  { background: '#FEE2E2', color: '#991B1B' },
  { background: '#D1FAE5', color: '#065F46' },
  { background: '#FEF3C7', color: '#92400E' },
  { background: '#EDE9FE', color: '#5B21B6' },
  { background: '#CFFAFE', color: '#155E75' },
  { background: '#FCE7F3', color: '#9D174D' },
  { background: '#FFEDD5', color: '#9A3412' },
  { background: '#ECFCCB', color: '#3F6212' },
  { background: '#FAE8FF', color: '#86198F' },
]

const typologyStyle = (typology) =>
  typology ? TYPOLOGY_COLORS[typology.position % TYPOLOGY_COLORS.length] : undefined

const multiSelectComponents = {
  Option: ScheduleCheckOption,

  MultiValue: ({ children, index, getValue }) => {
    const values = getValue()

    return (
      <span className="fs-sm text-kanri-body" style={{ marginRight: '4px', whiteSpace: 'nowrap' }}>
        {children}
        {index < values.length - 1 ? ', ' : ''}
      </span>
    )
  },

  MultiValueContainer: ({ children }) => <span>{children}</span>,

  MultiValueRemove: () => null,
}

const multiSelectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: '38px',
    height: '38px',
    backgroundColor: state.isDisabled ? 'var(--kanri-gray-100)' : 'var(--kanri-surface)',
    borderColor: state.isFocused ? 'var(--kanri-gray-400)' : 'var(--kanri-gray-200)',
    boxShadow: 'none',
    borderRadius: '0.375rem',
    fontSize: '0.82rem',
    '&:hover': {
      borderColor: 'var(--kanri-blue)',
      boxShadow: '0 0 0 0.2rem rgba(13, 110, 253, 0.25)',
    },
  }),

  valueContainer: (base) => ({
    ...base,
    minHeight: '38px',
    height: '38px',
    padding: '0 10px',
    overflow: 'hidden',
    flexWrap: 'nowrap',
  }),

  placeholder: (base) => ({
    ...base,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  }),

  indicatorsContainer: (base) => ({
    ...base,
    height: '38px',
  }),

  multiValue: (base) => ({
    ...base,
    backgroundColor: 'transparent',
    borderRadius: 0,
    margin: 0,
    padding: 0,
  }),

  multiValueLabel: (base) => ({
    ...base,
    padding: 0,
    color: 'var(--kanri-gray-700)',
  }),

  multiValueRemove: (base) => ({
    ...base,
    display: 'none',
  }),

  menuPortal: (base) => ({
    ...base,
    zIndex: 9999,
  }),

  menu: (base) => ({
    ...base,
    zIndex: 9999,
    borderRadius: '0.375rem',
    overflow: 'hidden',
  }),

  menuList: (base) => ({
    ...base,
    padding: 0,
  }),
}

const typologyGroups = (process, items) =>
  [...process.typologies, null]
    .map((typology) => ({
      typology,
      items: items.filter((item) => (item.typology?.id ?? null) === (typology?.id ?? null)),
    }))
    .filter((group) => group.items.length > 0)

const formatScheduleDate = (date) => {
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
    .format(new Date(`${date}T00:00:00`))
    .toUpperCase()
}

const getDayStats = (day) => {
  const orders = new Set()
  let units = 0
  let units_satelite = 0
  let units_bless = 0

  day.garmentTypes.forEach((garmentType) => {
    garmentType.items.forEach((item) => {
      const productionOrder = item.production_order

      if (!productionOrder || orders.has(productionOrder.id)) return

      orders.add(productionOrder.id)

      units += item.units

      if (productionOrder.production_place === 'SATELITE') units_satelite += item.units

      if (productionOrder.production_place === 'BLESS') units_bless += item.units
    })
  })

  return {
    orders: orders.size,
    units,
    units_satelite,
    units_bless,
  }
}

const estimateDayHeight = (day, processes) =>
  day.garmentTypes.reduce((height, garmentType) => {
    const cards = Math.max(
      1,
      ...processes.map(
        (process) =>
          garmentType.items.filter((item) => Number(item.process_id) === Number(process.value))
            .length,
      ),
    )

    return height + 16 + cards * 67
  }, 210)

const ScheduleDayTable = ({ day, processes, grouped }) => {
  const stats = getDayStats(day)

  return (
    <>
      <div className="schedule-day-header">
        <div className="schedule-date-block">
          <div>
            <span className="schedule-day-label font-inter">PROGRAMACIÓN</span>

            <h2 className="schedule-day-title">{formatScheduleDate(day.date)}</h2>
          </div>
        </div>

        <div className="schedule-day-summary font-inter">
          <div className="schedule-summary-item">
            <span>ÓRDENES</span>
            <strong>{stats.orders}</strong>
          </div>

          <div className="schedule-summary-divider" />

          <div className="schedule-summary-item">
            <span>UNIDADES</span>
            <strong>{stats.units.toLocaleString('es-CO')}</strong>
          </div>

          <div className="schedule-summary-divider" />

          <div className="schedule-summary-item">
            <span>SATÉLITE</span>
            <strong>{stats.units_satelite.toLocaleString('es-CO')}</strong>
          </div>

          <div className="schedule-summary-divider" />

          <div className="schedule-summary-item">
            <span>BLESS</span>
            <strong>{stats.units_bless.toLocaleString('es-CO')}</strong>
          </div>
        </div>
      </div>

      <div className="schedule-table-wrapper">
        <table className="schedule-table">
          <thead>
            <tr className="schedule-main-header">
              <th rowSpan={2} className="header-garment">
                <div className="garment-header text-center font-poppins">TIPO DE PRENDA</div>
              </th>

              {processes.map((process) => (
                <th key={process.value} colSpan={2} className="header-programation-process">
                  <div className="process-header-cell font-poppins">
                    <span>{process.label}</span>
                  </div>
                </th>
              ))}

              <th rowSpan={2} className="header-total">
                <div className="garment-header text-center font-poppins">TOTAL</div>
              </th>
            </tr>

            <tr className="schedule-main-header">
              {processes.map((process) => (
                <React.Fragment key={process.value}>
                  <th className="reference-header">REFERENCIA</th>
                  <th className="quantity-header">TOTAL</th>
                </React.Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {day.garmentTypes.map((garmentType) => {
              const garmentTotalUnits = calculateItemsUnits(uniqueOrderItems(garmentType.items))

              return (
                <tr key={garmentType.garment_type_id}>
                  <td className="garment-name">{garmentType.garment_type?.name}</td>

                  {processes.map((process) => {
                    const processItems = garmentType.items.filter(
                      (item) => Number(item.process_id) === Number(process.value),
                    )
                    return (
                      <ProcessCellComponent
                        key={process.value}
                        process={process}
                        items={processItems}
                        grouped={grouped}
                      />
                    )
                  })}

                  <td className="row-total-cell">{garmentTotalUnits.toLocaleString('es-CO')}</td>
                </tr>
              )
            })}

            <tr className="totals-row ">
              <td className="garment-info totals-info text-center font-poppins">TOTAL</td>

              {processes.map((process) => {
                const allProcessItems = day.garmentTypes.flatMap((garmentType) =>
                  garmentType.items.filter(
                    (item) => Number(item.process_id) === Number(process.value),
                  ),
                )

                const totalUnitsProcess = calculateItemsUnits(allProcessItems)

                return (
                  <td key={process.value} colSpan={2} className="total-process-cell">
                    <div className="process-column total-process-cell">
                      <strong>{totalUnitsProcess.toLocaleString('es-CO')}</strong>
                    </div>
                  </td>
                )
              })}

              <td className="grand-total-cell">
                <div className="row-total-cell grand-total-cell">
                  <strong>{stats.units.toLocaleString('es-CO')}</strong>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  )
}

const ScheduleDayContent = React.memo(ScheduleDayTable)

const ScheduleDaySection = ({ day, processes, grouped }) => {
  const section = useRef(null)
  const scrollLeft = useRef(0)
  const [near, setNear] = useState(false)
  const [measured, setMeasured] = useState(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => setNear(entries[entries.length - 1].isIntersecting),
      { rootMargin: '1500px 0px' },
    )

    observer.observe(section.current)

    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!near) return

    section.current.querySelector('.schedule-table-wrapper').scrollLeft = scrollLeft.current
  }, [near])

  useLayoutEffect(() => {
    if (!near) return

    const height = section.current.offsetHeight

    setMeasured((prev) =>
      prev?.height === height &&
      prev.day === day &&
      prev.processes === processes &&
      prev.grouped === grouped
        ? prev
        : { day, processes, grouped, height },
    )
  }, [near, day, processes, grouped])

  const estimated = useMemo(() => estimateDayHeight(day, processes), [day, processes])

  const height =
    measured?.day === day && measured.processes === processes && measured.grouped === grouped
      ? measured.height
      : estimated

  return (
    <section
      ref={section}
      className="schedule-section"
      style={near ? undefined : { height }}
      onScrollCapture={(event) => {
        scrollLeft.current = event.target.scrollLeft
      }}
    >
      {near && <ScheduleDayContent day={day} processes={processes} grouped={grouped} />}
    </section>
  )
}

const ScheduleDay = React.memo(ScheduleDaySection)

const ProductionScheduleDays = ({ schedule, processes, grouped }) => {
  return (
    <div className="production-dashboard">
      {schedule.map((day) => (
        <ScheduleDay key={day.date} day={day} processes={processes} grouped={grouped} />
      ))}
    </div>
  )
}

const ProductionSchedule = React.memo(ProductionScheduleDays)

const ProcessCellComponent = ({ process, items, grouped }) => {
  if (!items.length) {
    return (
      <>
        <td className="process-reference-cell empty-cell">—</td>

        <td className="process-quantity-cell empty-cell">—</td>
      </>
    )
  }

  return (
    <>
      <td className="p-2">
        <ProcessCell process={process} items={items} grouped={grouped} />
      </td>

      <td className="process-quantity-cell p-2">
        <ProcessTotal items={items} />
      </td>
    </>
  )
}

const ProductionCard = ({ item }) => {
  const productionOrder = item.production_order

  if (!productionOrder) return null

  const placeColor = productionOrder.production_place === 'SATELITE' ? '#1417db' : '#e02d15'

  return (
    <div
      className="production-card"
      style={{
        borderLeft: `4px solid ${placeColor}`,
        '--hover-color': placeColor,
      }}
    >
      <div className="production-card-main">
        <div className="production-card-info">
          <span className="production-card-reference">{item.reference}</span>
          <span className="schedule-chip" style={typologyStyle(item.typology)}>
            {item.typology?.name ?? NO_TYPOLOGY}
          </span>
        </div>

        <span className="production-card-quantity">
          <Package size={12} strokeWidth={2} />
          <span>{item.units.toLocaleString('es-CO')}</span>
        </span>
      </div>
    </div>
  )
}

const ProcessCell = ({ process, items, grouped }) => {
  if (!items.length) {
    return <div className="process-empty">—</div>
  }

  if (grouped) {
    return (
      <div className="process-items w-100">
        {typologyGroups(process, items).map((group) => (
          <div key={group.typology?.id ?? 'none'} className="process-items schedule-group">
            <span className="schedule-group-label font-inter">
              {group.typology?.name ?? NO_TYPOLOGY}
            </span>
            {group.items.map((item) => (
              <ProductionCard key={item.detail.id} item={item} />
            ))}
            <span
              className="schedule-group-label schedule-group-total font-inter"
              style={typologyStyle(group.typology)}
            >
              Total {calculateItemsUnits(group.items).toLocaleString('es-CO')}
            </span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="process-items w-100">
      {items.map((item) => (
        <ProductionCard key={item.detail.id} item={item} />
      ))}
    </div>
  )
}

const ProcessTotal = ({ items }) => {
  if (!items.length) return null

  const total = calculateItemsUnits(items)

  return (
    <div className="process-cell-total" title="Total unidades en este proceso para esta prenda">
      <strong className="process-total-value">{total.toLocaleString('es-CO')}</strong>
    </div>
  )
}

export const Show = ({
  data,
  fetchProductionOrders,
  processes,
  fetchProcesses,
  processesError,
  loading,
  errors,
}) => {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [selectedProcess, setSelectedProcess] = useState([])
  const [selectedTypologies, setSelectedTypologies] = useState([])
  const [grouped, setGrouped] = useState(false)
  const [reference, setReference] = useState('')
  const searchedReference = useDeferredValue(reference.trim().toUpperCase())

  const [appliedStartDate, setAppliedStartDate] = useState('')
  const [appliedEndDate, setAppliedEndDate] = useState('')
  const [appliedProcess, setAppliedProcess] = useState([])
  const [appliedTypologies, setAppliedTypologies] = useState([])

  const scheduleDetails = useMemo(() => {
    if (!data?.length) {
      return []
    }

    const appliedProcessIds = appliedProcess.map((process) => Number(process.value))

    const result = []

    data.forEach((production_order) => {
      const units = orderUnits(production_order)
      const reference = `${production_order.technical_sheet?.product?.code || ''}-${production_order.cut || ''}`

      production_order.production_order_details?.forEach((detail) => {
        const process_id = Number(detail.model_id)
        const date = detail.settings?.date

        if (!date) {
          return
        }

        if (appliedProcessIds.length > 0 && !appliedProcessIds.includes(process_id)) {
          return
        }

        if (appliedStartDate && date < appliedStartDate) {
          return
        }

        if (appliedEndDate && date > appliedEndDate) {
          return
        }

        const typologyId =
          production_order.technical_sheet?.technical_sheet_details_processes?.find(
            (sheetDetail) => Number(sheetDetail.model_id) === process_id,
          )?.typology?.[0]?.id

        const typology =
          processes
            ?.find((process) => process.id === process_id)
            ?.typologies.find((item) => item.id === typologyId) ?? null

        if (
          appliedTypologies.length > 0 &&
          !appliedTypologies.some(
            (option) => option.process_id === process_id && option.id === typology?.id,
          )
        ) {
          return
        }

        result.push({
          date,
          process_id,
          process: detail.model,
          detail,
          production_order,
          typology,
          units,
          reference,
        })
      })
    })

    return result.sort((a, b) => {
      return a.date.localeCompare(b.date)
    })
  }, [data, processes, appliedProcess, appliedTypologies, appliedStartDate, appliedEndDate])

  const schedule = useMemo(() => {
    const grouped = {}

    const visibleDetails = searchedReference
      ? scheduleDetails.filter((item) => item.reference.toUpperCase().includes(searchedReference))
      : scheduleDetails

    visibleDetails.forEach((item) => {
      const date = item.date

      const technicalSheet = item.production_order?.technical_sheet
      const garmentTypeId = technicalSheet?.garment_type_id
      const garmentType = technicalSheet?.garment_type

      if (!grouped[date]) {
        grouped[date] = {}
      }

      if (!grouped[date][garmentTypeId]) {
        grouped[date][garmentTypeId] = {
          garment_type_id: garmentTypeId,
          garment_type: garmentType,
          items: [],
        }
      }

      grouped[date][garmentTypeId].items.push(item)
    })

    return Object.entries(grouped)
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([date, garmentTypes]) => ({
        date,
        garmentTypes: Object.values(garmentTypes),
      }))
  }, [scheduleDetails, searchedReference])

  const scheduleProcesses = useMemo(
    () =>
      appliedProcess.length === 0
        ? processes
        : processes?.filter((process) =>
            appliedProcess.some((applied) => applied.value === process.value),
          ),
    [processes, appliedProcess],
  )

  const handleFilter = async () => {
    const [from, to] =
      startDate && endDate && startDate > endDate ? [endDate, startDate] : [startDate, endDate]

    setStartDate(from)
    setEndDate(to)

    const params = {
      processes_id:
        selectedProcess.length > 0 ? selectedProcess.map((process) => process.value) : null,

      start_date: from || null,
      end_date: to || null,
      with_typologies: 1,
    }

    const loaded = await fetchProductionOrders(null, params)

    if (!loaded) return

    setAppliedProcess(selectedProcess)
    setAppliedTypologies(selectedTypologies)
    setAppliedStartDate(from)
    setAppliedEndDate(to)
  }

  const queryError =
    errors && !errors.start_date && !errors.end_date
      ? errorMessage(errors, 'No se pudo consultar la programación.')
      : null

  const header = (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
      <div className="d-flex">
        <IoMdArrowDropright className="text-kanri-red" size={32} />
        <div className="d-flex flex-column">
          <span
            className="fw-bold font-montserrat text-kanri-strong"
            style={{ fontSize: '1.2rem', lineHeight: '1.1' }}
          >
            Cronograma de Producción
          </span>
          <span
            className="font-inter text-kanri-muted"
            style={{ fontSize: '.80rem', fontWeight: 400, marginTop: '2px' }}
          >
            Administra las programaciones disponibles
          </span>
        </div>
      </div>
    </div>
  )

  if (!processes && processesError) {
    return (
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
        {header}
        <div
          className="d-flex flex-column align-items-center text-center p-4"
          style={{
            color: 'var(--kanri-danger)',
          }}
        >
          <BadgeAlert size={60} strokeWidth={1.5} className="d-none d-md-block" />

          <div className="mt-2 font-inter">
            {errorMessage(processesError, 'No se pudieron cargar los procesos.')}
          </div>

          <CButton
            size="sm"
            color="danger"
            variant="outline"
            className="d-inline-flex align-items-center gap-1 mt-3"
            onClick={() => fetchProcesses()}
          >
            <RotateCcw size={12} /> Reintentar
          </CButton>
        </div>
      </CCard>
    )
  }

  if (!processes) {
    return <PageSkeleton />
  }

  const singleProcess = selectedProcess?.length === 1 ? selectedProcess[0] : null

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      {header}
      <div className="animate-fade-in px-2">
        <div
          className="mb-4 font-inter"
          style={{
            borderBottom: '1px solid var(--kanri-gray-200)',
            paddingBottom: '18px',
          }}
        >
          <div className="row g-3 justify-content-center align-items-end">
            <div className="col-12 col-md">
              <CFormLabel
                htmlFor="schedule-start-date"
                className="mb-1 text-kanri-muted fw-semibold"
                style={{ fontSize: '0.76rem' }}
              >
                Fecha de inicio
              </CFormLabel>

              <div className="position-relative">
                <CFormInput
                  id="schedule-start-date"
                  type="date"
                  className="input-custom fs-sm"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  style={{
                    height: '38px',
                    borderColor: errors?.['start_date'] ? 'var(--kanri-danger)' : undefined,
                    boxShadow: errors?.['start_date']
                      ? '0 0 0 0.15rem rgba(220, 53, 69, 0.15)'
                      : undefined,
                    paddingRight: errors?.['start_date'] ? '35px' : undefined,
                  }}
                />

                {errors?.['start_date'] && (
                  <span
                    className="position-absolute d-flex align-items-center justify-content-center size-24"
                    style={{
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--kanri-danger)',
                      cursor: 'help',
                      zIndex: 10,
                    }}
                  >
                    <AppTooltip
                      content={
                        <div className="font-inter">
                          {errors['start_date'].map((error, index) => (
                            <div key={index}>{error}</div>
                          ))}
                        </div>
                      }
                      placement="top"
                    >
                      <span className="d-flex">
                        <BadgeAlert size={17} strokeWidth={2} />
                      </span>
                    </AppTooltip>
                  </span>
                )}
              </div>
            </div>

            <div className="col-12 col-md">
              <CFormLabel
                htmlFor="schedule-end-date"
                className="mb-1 text-kanri-muted fw-semibold"
                style={{ fontSize: '0.76rem' }}
              >
                Fecha de fin
              </CFormLabel>

              <div className="position-relative">
                <CFormInput
                  id="schedule-end-date"
                  type="date"
                  className="input-custom fs-sm"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  style={{
                    height: '38px',
                    borderColor: errors?.['end_date'] ? 'var(--kanri-danger)' : undefined,
                    boxShadow: errors?.['end_date']
                      ? '0 0 0 0.15rem rgba(220, 53, 69, 0.15)'
                      : undefined,
                    paddingRight: errors?.['end_date'] ? '35px' : undefined,
                  }}
                />

                {errors?.['end_date'] && (
                  <span
                    className="position-absolute d-flex align-items-center justify-content-center size-24"
                    style={{
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--kanri-danger)',
                      cursor: 'help',
                      zIndex: 10,
                    }}
                  >
                    <AppTooltip
                      content={
                        <div className="font-inter">
                          {errors['end_date'].map((error, index) => (
                            <div key={index}>{error}</div>
                          ))}
                        </div>
                      }
                      placement="top"
                    >
                      <span className="d-flex">
                        <BadgeAlert size={17} strokeWidth={2} />
                      </span>
                    </AppTooltip>
                  </span>
                )}
              </div>
            </div>

            <div className="col-12 col-md" style={{ minWidth: 0, flex: '1 1 220px' }}>
              <CFormLabel
                htmlFor="schedule-process"
                className="mb-1 text-kanri-muted fw-semibold"
                style={{ fontSize: '0.76rem' }}
              >
                Proceso
              </CFormLabel>

              <Select
                noOptionsMessage={noOptions('procesos')}
                inputId="schedule-process"
                options={processes}
                value={selectedProcess}
                onChange={(options) => {
                  setSelectedProcess(options)
                  setSelectedTypologies((prev) =>
                    prev.filter((typology) =>
                      options.some((process) => process.id === typology.process_id),
                    ),
                  )
                }}
                placeholder="Todos los procesos"
                isMulti
                isClearable
                isSearchable
                closeMenuOnSelect={false}
                hideSelectedOptions={false}
                components={multiSelectComponents}
                styles={multiSelectStyles}
              />
            </div>

            <div className="col-12 col-md" style={{ minWidth: 0, flex: '1 1 220px' }}>
              <CFormLabel
                htmlFor="schedule-typology"
                className="mb-1 text-kanri-muted fw-semibold"
                style={{ fontSize: '0.76rem' }}
              >
                Tipología
                {singleProcess &&
                  ` (${singleProcess.label.charAt(0)}${singleProcess.label.slice(1).toLowerCase()})`}
              </CFormLabel>

              <Select
                inputId="schedule-typology"
                options={selectedProcess
                  .map((process) => process.typologyOptions)
                  .filter((group) => group.options.length > 0)}
                value={selectedTypologies}
                onChange={setSelectedTypologies}
                formatOptionLabel={(option, { context }) =>
                  context === 'value' && selectedProcess.length > 1
                    ? `${option.process_name}: ${option.label}`
                    : option.label
                }
                isDisabled={selectedProcess.length === 0}
                placeholder={
                  selectedProcess.length > 0 ? 'Todas las tipologías' : 'Elige un proceso'
                }
                noOptionsMessage={() => 'Sin tipologías'}
                isMulti
                isClearable
                isSearchable
                closeMenuOnSelect={false}
                hideSelectedOptions={false}
                components={multiSelectComponents}
                styles={multiSelectStyles}
              />
            </div>

            <div className="col-12 col-md">
              <CFormLabel
                htmlFor="schedule-reference"
                className="mb-1 text-kanri-muted fw-semibold"
                style={{ fontSize: '0.76rem' }}
              >
                Referencia
              </CFormLabel>

              <CFormInput
                id="schedule-reference"
                type="search"
                className="input-custom fs-sm"
                placeholder="Buscar referencia"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                style={{ height: '38px' }}
              />
            </div>

            <div className="col-12 col-md-auto">
              <CButton
                className="schedule-group-button d-flex align-items-center justify-content-center gap-2"
                aria-pressed={grouped}
                onClick={() => setGrouped((prev) => !prev)}
              >
                <Rows2 size={15} strokeWidth={2} />
                Agrupar por tipología
              </CButton>
            </div>

            <div className="col-12 col-md-auto">
              <CButton
                className="filter-button d-flex align-items-center justify-content-center"
                aria-label="Filtrar"
                onClick={handleFilter}
                disabled={loading}
                style={{
                  height: '38px',
                  width: '42px',
                }}
              >
                {loading ? <CSpinner size="sm" /> : <Filter size={15} strokeWidth={2} />}
              </CButton>
            </div>
          </div>
        </div>
        {loading ? (
          <div
            className="d-flex flex-column align-items-center justify-content-center p-5 text-kanri-muted"
            style={{ minHeight: '250px' }}
          >
            <CSpinner />
            <div className="mt-3 font-inter fs-sm">Consultando órdenes de producción...</div>
          </div>
        ) : queryError ? (
          <div
            className="d-flex flex-column align-items-center text-center p-4"
            style={{
              color: 'var(--kanri-danger)',
            }}
          >
            <BadgeAlert size={60} strokeWidth={1.5} className="d-none d-md-block" />

            <div className="mt-2 font-inter">{queryError}</div>
          </div>
        ) : !data ? (
          <div
            className="d-flex flex-column align-items-center text-center p-4"
            style={{
              color: 'var(--kanri-gray-400)',
            }}
          >
            <FolderKanban size={60} strokeWidth={1.5} className="d-none d-md-block" />

            <div className="mt-2 font-inter">
              Elige los criterios de búsqueda para cargar la información
            </div>
          </div>
        ) : schedule.length === 0 ? (
          <div
            className="d-flex flex-column align-items-center text-center p-4"
            style={{
              color: 'var(--kanri-gray-400)',
            }}
          >
            <TextSearch size={60} strokeWidth={1.5} className="d-none d-md-block" />

            <div className="mt-2 font-inter">No hay programaciones asociadas</div>
          </div>
        ) : (
          <div
            className="d-flex flex-column align-items-center text-center p-4"
            style={{
              color: 'var(--kanri-gray-400)',
            }}
          >
            <ProductionSchedule
              schedule={schedule}
              processes={scheduleProcesses}
              grouped={grouped}
            />
          </div>
        )}
      </div>
    </CCard>
  )
}

export default Show
