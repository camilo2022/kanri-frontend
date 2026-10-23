import { useEffect, useMemo, useState } from 'react'
import {
  CButton,
  CFormInput,
  CFormSwitch,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
} from '@coreui/react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CirclePlus, GripVertical, Layers, Search, X, Save } from 'lucide-react'

const PRIMARY = '#24247F'

const getDragId = (zone, key) => `${zone}:${key}`

const getWeight = (index) => 2 ** index

const SortableMaster = ({
  item,
  index,
  zone,
  onAdd,
  onRemove,
  onToggle,
  onDependencyChange,
  configuredItems,
}) => {
  const dragId = getDragId(zone, item.id)

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: dragId,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.45 : 1,
    position: 'relative',
    zIndex: isDragging ? 10 : 1,
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px',
    marginBottom: '8px',
    border: '1px solid var(--kanri-gray-200)',
    borderRadius: '10px',
    background: 'var(--kanri-surface)',
    boxShadow: isDragging
      ? '0 8px 20px rgba(15, 23, 42, 0.12)'
      : '0 1px 2px rgba(15, 23, 42, 0.03)',
  }

  const isConfigured = zone === 'configured'

  return (
    <div ref={setNodeRef} style={style} className="font-inter">
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Mover ${item.label}`}
        title="Arrastrar elemento"
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '3px',
          border: 0,
          background: 'transparent',
          color: 'var(--kanri-gray-400)',
          cursor: isDragging ? 'grabbing' : 'grab',
          touchAction: 'none',
          flexShrink: 0,
        }}
      >
        <GripVertical size={19} />
      </button>

      {isConfigured && <div className="report-field-order">{index + 1}</div>}

      <div className="flex-grow-1" style={{ minWidth: 0 }}>
        <div
          style={{
            color: 'var(--kanri-gray-800)',
            fontWeight: 700,
            fontSize: '13px',
            overflowWrap: 'anywhere',
          }}
        >
          {item.label}
        </div>
      </div>

      {isConfigured ? (
        <div className="d-flex align-items-center gap-1" style={{ flexShrink: 0 }}>
          <span
            title={`Peso: ${getWeight(index)}`}
            style={{
              padding: '3px 9px',
              color: 'var(--kanri-success)',
              fontSize: '13px',
              fontWeight: 800,
              whiteSpace: 'nowrap',
            }}
          >
            +{getWeight(index)} pts
          </span>

          <button
            type="button"
            onClick={() => onRemove(item.id)}
            title="Retirar de la configuración"
            aria-label={`Retirar ${item.label}`}
            style={{
              border: 0,
              background: 'transparent',
              color: 'var(--kanri-gray-400)',
              padding: '5px',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onAdd(item)}
          title="Agregar a la configuración"
          aria-label={`Agregar ${item.label}`}
          style={{
            border: 0,
            borderRadius: '7px',
            padding: '7px',
            display: 'flex',
            alignItems: 'center',
            background: 'var(--kanri-info-soft)',
            color: 'var(--kanri-navy-text)',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <CirclePlus size={19} />
        </button>
      )}
    </div>
  )
}

const DropZone = ({ id, children, emptyText, isEmpty, style, className }) => {
  const { setNodeRef, isOver } = useDroppable({ id })

  return (
    <div
      ref={setNodeRef}
      className={[className, isOver && 'is-over'].filter(Boolean).join(' ') || undefined}
    >
      {isEmpty ? (
        <div className="report-empty-state">
          <div className="report-empty-icon">
            <Layers size={27} strokeWidth={1.5} />
          </div>

          <div
            style={{
              marginTop: '10px',
              color: 'var(--kanri-gray-600)',
              fontSize: '12px',
              fontWeight: 700,
            }}
            className="font-inter"
          >
            {emptyText}
          </div>
        </div>
      ) : (
        children
      )}
    </div>
  )
}

const normalizeModel = (key, model) => ({
  id: key,
  label: model.label || key,
  model: model.model,
  url: model.url,
  option: model.option,
  referenceField: model.referenceField ?? null,
  depends_on: model.depends_on ?? null,
})

const RuleMastersConfigModal = ({ visible, models = {}, initialConfig = [], onClose, onSave }) => {
  const [configItems, setConfigItems] = useState([])
  const [search, setSearch] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
  )

  const availableModels = useMemo(
    () =>
      Object.entries(models)
        .filter(([_, model]) => model.show)
        .map(([key, model]) => normalizeModel(key, model)),
    [models],
  )

  useEffect(() => {
    if (!visible) return

    const restoredItems = initialConfig
      .map((savedItem) => {
        const key = savedItem.id || savedItem.key
        const currentModel = models[key]

        if (!currentModel) return null

        return {
          ...normalizeModel(key, currentModel),
          ...savedItem,
          id: key,
        }
      })
      .filter(Boolean)

    setConfigItems(restoredItems)
    setSearch('')
  }, [visible])

  const selectedKeys = useMemo(() => new Set(configItems.map((item) => item.id)), [configItems])

  const filteredAvailable = useMemo(() => {
    const term = search.trim().toLowerCase()

    return availableModels.filter((item) => {
      if (selectedKeys.has(item.id)) return false

      return (
        !term || item.label.toLowerCase().includes(term) || item.id.toLowerCase().includes(term)
      )
    })
  }, [availableModels, selectedKeys, search])

  console.log(configItems)

  const points = useMemo(
    () =>
      configItems.reduce((acc, item, index) => {
        acc += getWeight(index)
        return acc
      }, 0),
    [configItems],
  )

  const handleAdd = (item, targetIndex = configItems.length) => {
    setConfigItems((previous) => {
      if (previous.some((current) => current.id === item.id)) {
        return previous
      }

      const newItem = {
        ...item,
        referenceField: item.referenceField ?? null,
        depends_on: item.depends_on ?? null,
      }

      const next = [...previous]
      next.splice(targetIndex, 0, newItem)

      return next
    })
  }

  const handleRemove = (id) => {
    setConfigItems((previous) => previous.filter((item) => item.id !== id))
  }

  const handleDependencyChange = (id, depends_on) => {
    setConfigItems((previous) =>
      previous.map((item) => (item.id === id ? { ...item, depends_on: depends_on || null } : item)),
    )
  }

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return

    const [activeZone, activeKey] = String(active.id).split(':')
    const overId = String(over.id)
    const [overZone, overKey] = overId.split(':')

    const isConfigZone = overId === 'configured-zone'
    const isAvailableZone = overId === 'available-zone'

    if (activeZone === 'available' && (overZone === 'configured' || isConfigZone)) {
      const model = availableModels.find((item) => item.id === activeKey)
      if (!model) return

      const targetIndex = isConfigZone
        ? configItems.length
        : configItems.findIndex((item) => item.id === overKey)

      handleAdd(model, targetIndex < 0 ? configItems.length : targetIndex)
      return
    }

    if (activeZone === 'configured' && (overZone === 'available' || isAvailableZone)) {
      handleRemove(activeKey)
      return
    }

    if (activeZone === 'configured' && overZone === 'configured') {
      setConfigItems((previous) => {
        const oldIndex = previous.findIndex((item) => item.id === activeKey)
        const newIndex = previous.findIndex((item) => item.id === overKey)

        if (oldIndex < 0 || newIndex < 0) return previous

        return arrayMove(previous, oldIndex, newIndex)
      })
    }
  }

  const handleSave = () => {
    const payload = configItems.map((item, index) => ({
      id: item.id,
      label: item.label,
      model: item.model,
      url: item.url,
      option: item.option,
      referenceField: item.referenceField,
      depends_on: item.depends_on,
      position: index + 1,
      weight: getWeight(index),
    }))

    onSave?.(payload)
  }

  return (
    <CModal
      visible={visible}
      onClose={onClose}
      alignment="center"
      size="xl"
      scrollable
      className="font-montserrat"
    >
      <CModalHeader
        style={{
          borderBottom: '1px solid var(--kanri-gray-200)',
          background: 'var(--kanri-gray-50)',
        }}
      >
        <CModalTitle
          style={{
            width: '100%',
            fontSize: '1.05rem',
            fontWeight: 700,
            color: 'var(--kanri-gray-900)',
          }}
        >
          <div
            className="d-flex align-items-center justify-content-between gap-3"
            style={{ width: '100%' }}
          >
            <div
              style={{
                fontSize: '1.05rem',
                fontWeight: 700,
                color: 'var(--kanri-gray-700)',
              }}
            >
              Configuración del Ítem
            </div>

            <span
              style={{
                backgroundColor: '#24247F',
                color: '#FFFFFF',
                padding: '6px 12px',
                borderRadius: '7px',
                fontSize: '12px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                boxShadow: '0 2px 5px rgba(36, 36, 127, 0.18)',
                letterSpacing: '0.2px',
              }}
            >
              {configItems.length} elementos
            </span>
          </div>
        </CModalTitle>
      </CModalHeader>

      <CModalBody className="p-3 p-md-4">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <div className="row g-4">
            <div className="col-12 col-lg-5 report-columns-divider">
              <div className="report-panel-header mb-2">
                <div className="report-panel-title">Campos disponibles</div>
                <span className="report-count">{filteredAvailable.length}</span>
              </div>

              <div className="position-relative mb-2">
                <Search size={16} className="report-search-icon" />
                <CFormInput
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar campo..."
                  className="report-search-input font-inter"
                />
              </div>

              <DropZone
                id="available-zone"
                isEmpty={filteredAvailable.length === 0}
                emptyText={
                  availableModels.length === 0
                    ? 'No hay modelos disponibles'
                    : 'Todos los maestros están seleccionados'
                }
              >
                <SortableContext
                  items={filteredAvailable.map((item) => getDragId('available', item.id))}
                  strategy={verticalListSortingStrategy}
                  style={{
                    height: '380px;',
                  }}
                >
                  <div
                    className="report-selected-list mt-2"
                    style={{
                      borderRadius: '10px',
                      border: '1px dashed var(--kanri-gray-300)',
                      background: 'var(--kanri-gray-50)',
                      transition: 'background 150ms, border-color 150ms',
                    }}
                  >
                    {filteredAvailable.map((item, index) => (
                      <SortableMaster
                        key={item.id}
                        item={item}
                        index={index}
                        zone="available"
                        onAdd={handleAdd}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DropZone>
            </div>

            <div className="col-12 col-lg-7">
              <div className="report-panel-header mb-2">
                <div className="report-panel-title">Orden de prioridad</div>
                {console.log(points)}
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'baseline',
                    gap: '4px',
                    padding: '4px 10px',
                    borderRadius: '7px',
                    background: 'var(--kanri-success-soft)',
                    border: '1px solid rgba(22, 163, 74, 0.35)',
                    fontSize: '12px',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span
                    style={{ color: 'var(--kanri-success)', fontSize: '14px', fontWeight: 800 }}
                  >
                    {points} pts
                  </span>
                </span>
              </div>

              <DropZone
                id="configured-zone"
                isEmpty={configItems.length === 0}
                emptyText="No hay campos seleccionados"
                className={'report-selected-list mt-2'}
              >
                <SortableContext
                  items={configItems.map((item) => getDragId('configured', item.id))}
                  strategy={verticalListSortingStrategy}
                >
                  {configItems.map((item, index) => (
                    <div key={item.id}>
                      <SortableMaster
                        item={item}
                        index={index}
                        zone="configured"
                        onRemove={handleRemove}
                        onDependencyChange={handleDependencyChange}
                        configuredItems={configItems}
                      />
                    </div>
                  ))}
                </SortableContext>
              </DropZone>
            </div>
          </div>
        </DndContext>
      </CModalBody>

      <CModalFooter
        style={{
          borderTop: '1px solid var(--kanri-gray-200)',
          gap: '8px',
        }}
      >
        <CButton color="secondary" variant="outline" size="sm" onClick={onClose}>
          Cancelar
        </CButton>

        <CButton
          size="sm"
          className="text-white d-flex align-items-center gap-2"
          style={{
            background: PRIMARY,
            border: 'none',
          }}
          onClick={handleSave}
        >
          <Save size={15} />
          Guardar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default RuleMastersConfigModal
