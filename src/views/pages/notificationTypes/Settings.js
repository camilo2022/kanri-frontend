import { createElement, useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { CButton, CFormInput, CFormLabel, CSpinner } from '@coreui/react'
import Select from 'react-select'
import DOMPurify from 'dompurify'
import { IoMdArrowDropright } from 'react-icons/io'
import AppTooltip from '@/components/AppTooltip'
import { Toast } from '@/components/Toast'
import { confirmAction } from '@/components/ConfirmDialog'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import noOptions from '@/utils/noOptions'
import { changedFields } from '@/utils/changedFields'
import { hasPermission } from '@/utils/permissions'
import { getNotificationIcon, notificationColorStyle } from '@/utils/notificationAppearance'
import MessageEditor from './MessageEditor'
import IconPicker from './IconPicker'
import RecipientModal from './RecipientModal'
import {
  ArrowLeftCircle,
  BadgeAlert,
  Bell,
  Briefcase,
  ChevronDown,
  Layers,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  User,
  UserX,
  X,
} from 'lucide-react'

const ruleModels = {
  permission: { title: 'Roles', icon: ShieldCheck, tone: 'navy', parent: 'Rol' },
  position: { title: 'Áreas', icon: Briefcase, tone: 'blue', parent: 'Área' },

  user: { title: 'Usuarios', icon: User, tone: 'green' },
  process: { title: 'Procesos', icon: Layers, tone: 'amber', parent: 'Proceso' },
}

const getPath = (item, path) => path.split('.').reduce((value, segment) => value?.[segment], item)

const labelOf = (item, option) =>
  Array.isArray(option)
    ? option
        .map((path) => getPath(item, path))
        .filter(Boolean)
        .join(' ')
    : getPath(item, option)

const listOf = (response) =>
  Array.isArray(response.data) ? response.data : (Object.values(response.data ?? {})[0] ?? [])

const initials = (name) =>
  (name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()

const previewHtml = (html) => {
  const document = new DOMParser().parseFromString(html ?? '', 'text/html')
  document.querySelectorAll('span[data-variable]').forEach((chip) => {
    const sample = document.createElement('span')
    sample.className = 'notif-sample'
    sample.textContent = chip.textContent
    chip.replaceWith(sample)
  })
  return DOMPurify.sanitize(document.body.innerHTML, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'ul',
      'ol',
      'li',
      'span',
      'h2',
      'h3',
    ],
    ALLOWED_ATTR: ['style', 'class'],
  })
}

const Section = ({ number, title, aside, last, children }) => (
  <div className={`notif-sec ${last ? 'notif-sec-last' : ''}`}>
    <div className="notif-sec-head">
      <span className="notif-num font-poppins">{number}</span>
      <span className="notif-sec-title font-poppins">{title}</span>
      {aside}
    </div>
    {children}
  </div>
)

const FieldLabel = ({ required, htmlFor, children }) => (
  <CFormLabel htmlFor={htmlFor} className="notif-field-label font-inter">
    {children}
    {required && <span className="required-mark ms-1">*</span>}
  </CFormLabel>
)

const Chip = ({ on, onClick, children }) => (
  <button
    type="button"
    className="notif-chip font-montserrat"
    aria-pressed={on}
    data-on={on}
    onClick={onClick}
  >
    {on && <span aria-hidden="true">✓</span>}
    {children}
  </button>
)

const Settings = ({
  notificationType,
  event,
  modelTypes,
  formats,
  fetchCatalog,
  onReady,
  onChangeView,
  onSubmit,
}) => {
  const user_active = useSelector((state) => state.user)
  const saving = useSelector((state) => state.saving)
  const settings = notificationType.settings
  const isCreate = !!event
  const [name, setName] = useState('')
  const [triggerKey, setTriggerKey] = useState('')
  const [conditionValues, setConditionValues] = useState({})
  const trigger = event?.settings.triggers.find((item) => item.key === triggerKey)
  const triggerParameters = isCreate
    ? (trigger?.parameters ?? [])
    : (notificationType.trigger?.parameters ?? [])
  const [parameterValues, setParameterValues] = useState(
    Object.fromEntries(Object.entries(settings.parameters ?? {})),
  )
  const [focusedParameter, setFocusedParameter] = useState(null)
  const variables = isCreate
    ? [...event.settings.variables, ...(trigger?.variables ?? [])]
    : settings.variables
  const [icon, setIcon] = useState(settings.icon)
  const [color, setColor] = useState(settings.color)
  const [title, setTitle] = useState(settings.title)
  const [message, setMessage] = useState(settings.message)
  const [selected, setSelected] = useState({})
  const [adding, setAdding] = useState(false)
  const [catalogs, setCatalogs] = useState({})
  const [ready, setReady] = useState(false)
  const [varsOpen, setVarsOpen] = useState(false)
  const [openVar, setOpenVar] = useState(0)
  const messageRef = useRef(null)
  const [errors, setErrors] = useState({})
  const editorRef = useRef(null)
  const initialRecipients = useRef(null)

  useEffect(() => {
    if (!varsOpen) return undefined
    const close = (event) => {
      if (event.target.closest?.('.notif-format-pop')) return
      if (!messageRef.current?.contains(event.target)) setVarsOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [varsOpen])

  const rowKeyOf = (key) =>
    Object.keys(modelTypes).find((parent) =>
      Object.keys(modelTypes[parent].children ?? {}).includes(key),
    ) ?? key

  const recipientsKey = (recipients) =>
    JSON.stringify(
      recipients
        .map((recipient) => ({
          model_type: recipient.model_type,
          by_process: !!recipient.by_process,
          model_ids: [...recipient.model_ids].map(Number).sort((a, b) => a - b),
        }))
        .sort((a, b) => a.model_type.localeCompare(b.model_type)),
    )

  const byProcessOf = Object.fromEntries(
    (settings.recipients ?? []).map((recipient) => [recipient.model_type, recipient.by_process]),
  )

  const loadCatalog = async (key) => {
    const type = modelTypes[key]
    try {
      const list = listOf(await fetchCatalog(type.url))

      if (type.children) {
        return list.map((process) => {
          const seen = new Set()
          const children = [{ value: `process:${process.id}`, label: process.name, tag: 'process' }]
          ;(process.subprocesses ?? []).forEach((subprocess) => {
            children.push({
              value: `subprocess:${subprocess.id}`,
              label: subprocess.name,
              tag: 'subprocess',
            })
            ;(subprocess.operations ?? []).forEach((operation) => {
              if (seen.has(operation.id)) return
              seen.add(operation.id)
              children.push({
                value: `operation:${operation.id}`,
                label: operation.name,
                tag: 'operation',
              })
            })
          })
          return { id: process.id, label: process.name, children }
        })
      }

      if (type.group) {
        return list
          .filter((item) => item[type.group]?.length > 0)
          .map((item) => ({
            id: item.id,
            label: labelOf(item, type.option),
            children: item[type.group].map((child) => ({
              value: child[type.value ?? 'id'],
              label: child.title ?? child.name,
            })),
          }))
      }

      return list.map((item) => ({
        value: item[type.value ?? 'id'],
        label: labelOf(item, type.option),
      }))
    } catch (error) {
      Toast.fire({ icon: 'error', title: `No se pudo cargar ${type.label.toLowerCase()}` })
      return []
    }
  }

  useEffect(() => {
    const saved = {}
    Object.entries(notificationType.recipients)
      .filter(([, items]) => items.length)
      .forEach(([key, items]) => {
        const rowKey = rowKeyOf(key)
        const values = items.map((item) => (rowKey === key ? item.id : `${key}:${item.id}`))
        saved[rowKey] = [...(saved[rowKey] ?? []), ...values]
      })

    Promise.all(Object.keys(saved).map(async (key) => [key, await loadCatalog(key)])).then(
      (entries) => {
        const chosen = {}
        entries.forEach(([key, catalog]) => {
          const available =
            key === 'user'
              ? catalog.map((option) => option.value)
              : catalog.flatMap((group) => group.children.map((child) => child.value))
          chosen[key] = saved[key].filter((value) => available.includes(value))
        })

        setCatalogs(Object.fromEntries(entries))
        setSelected(chosen)
        initialRecipients.current = recipientsKey(
          Object.entries(chosen)
            .filter(([, ids]) => ids.length)
            .map(([key, ids]) => ({
              model_type: modelTypes[key].model,
              model_ids: [
                ...new Set(
                  ids.map((value) =>
                    key === 'process' ? Number(String(value).split(':')[1]) : value,
                  ),
                ),
              ],
              by_process: byProcessOf[modelTypes[key].model] ?? false,
            })),
        )
        setReady(true)
        onReady()
      },
    )
  }, [])

  const dropError = (key) =>
    setErrors((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([name]) => !name.startsWith(key))),
    )

  const feedback = (key) =>
    errors[key] && (
      <div className="invalid-feedback d-block">
        {errors[key].map((error, index) => (
          <div key={index} className="d-flex align-items-center gap-1">
            <BadgeAlert size={13} />
            <small className="font-inter">{error}</small>
          </div>
        ))}
      </div>
    )

  const setChosen = (key, ids) => {
    setSelected((prev) => ({ ...prev, [key]: ids }))
    dropError('settings.recipients')
  }

  const ensureCatalog = async (key) => {
    if (catalogs[key] !== undefined) return
    const options = await loadCatalog(key)
    setCatalogs((prev) => ({ ...prev, [key]: options }))
  }

  const groupsOf = (key) => {
    const catalog = catalogs[key]
    if (catalog === undefined) return null
    return key === 'user' ? [{ id: 'all', label: 'Usuarios', children: catalog }] : catalog
  }

  const payload = Object.entries(selected)
    .filter(([, ids]) => ids.length)
    .map(([key, ids]) => ({
      model_type: modelTypes[key].model,
      model_ids: [
        ...new Set(ids.map((value) => (key === 'process' ? Number(value.split(':')[1]) : value))),
      ],
      by_process: byProcessOf[modelTypes[key].model] ?? false,
    }))

  const fieldTypes = Object.fromEntries(
    variables.flatMap((tab) =>
      tab.groups.flatMap((group) => group.fields.map((field) => [field.key, field.type])),
    ),
  )

  const fieldFormats = Object.fromEntries(
    variables.flatMap((tab) =>
      tab.groups.flatMap((group) =>
        group.fields.filter((field) => field.formats).map((field) => [field.key, field.formats]),
      ),
    ),
  )

  const formatOf = (field) => {
    const isTyped = field.type && field.type !== 'text'
    const defaultFormat = field.type === 'number' ? '' : formats[field.type]?.[0]?.value
    return isTyped ? defaultFormat : null
  }

  const dragVariable = (event, field) => {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData(
      'application/x-kanri-variable',
      JSON.stringify({ key: field.key, label: field.label, format: formatOf(field) || null }),
    )
  }

  const insertVariable = (field) => {
    const editor = editorRef.current
    if (!editor) return
    const format = formatOf(field)

    editor
      .chain()
      .focus()
      .insertContent([
        { type: 'variable', attrs: { key: field.key, label: field.label, format: format || null } },
        { type: 'text', text: ' ' },
      ])
      .run()
  }

  const save = async () => {
    const confirmed = await confirmAction({
      variant: 'save',
      title: isCreate ? 'Crear alerta' : 'Guardar configuración',
      html: isCreate
        ? `Se creará la alerta <strong>${name || 'sin nombre'}</strong>.`
        : `Se guardará la configuración de <strong>${notificationType.name}</strong>.`,
      confirmText: isCreate ? 'Sí, crear' : 'Sí, guardar',
    })
    if (!confirmed) return

    try {
      const parameters = triggerParameters.length
        ? Object.fromEntries(
            triggerParameters.map((parameter) => [
              parameter.key,
              Number(parameterValues[parameter.key] || 0),
            ]),
          )
        : null

      if (isCreate) {
        await onSubmit(notificationType.id, {
          name,
          event: event.settings.key,
          trigger: triggerKey,
          conditions: Object.entries(conditionValues)
            .filter(([, value]) => value)
            .map(([field, value]) => ({ field, operator: '=', value })),
          icon,
          color,
          title,
          message,
          ...(parameters ? { parameters } : {}),
          recipients: payload,
        })
      } else {
        const changes = changedFields(
          { icon, color, title, message, ...(parameters ? { parameters } : {}) },
          settings,
        )
        if (recipientsKey(payload) !== initialRecipients.current) changes.recipients = payload
        await onSubmit(notificationType.id, changes)
      }
      Toast.fire({ icon: 'success', title: isCreate ? 'Alerta creada' : 'Configuración guardada' })
      onChangeView({ name: 'list', title: 'Listar Eventos' })
    } catch (error) {
      if (error?.errors?.fields) {
        Toast.fire({ icon: 'info', title: error.errors.fields[0] })
        return
      }
      setErrors(error?.errors ?? {})
    }
  }

  const goBack = () => onChangeView({ name: 'list', title: 'Listar Eventos' })

  if (!ready) return null

  const recipientErrors = Object.entries(errors)
    .filter(([name]) => name.startsWith('settings.recipients'))
    .flatMap(([, list]) => list)
  const validColor = /^#[0-9A-F]{6}$/i.test(color || '')
  const PreviewIcon = getNotificationIcon(icon)
  const messageHtml = previewHtml(message)
  const plainMessage = new DOMParser().parseFromString(messageHtml, 'text/html').body.textContent

  const nounOf = { permission: 'permisos', position: 'cargos', process: 'elementos' }

  const summaryRows = ['permission', 'position', 'process'].flatMap((key) =>
    (groupsOf(key) ?? [])
      .map((group) => {
        const chosen = group.children.filter((child) => (selected[key] ?? []).includes(child.value))
        return chosen.length
          ? {
              key,
              id: group.id,
              label: group.label,
              chosen,
              total: group.children.length,
              noun: nounOf[key],
            }
          : null
      })
      .filter(Boolean),
  )
  const userChips = (catalogs.user ?? []).filter((option) =>
    (selected.user ?? []).includes(option.value),
  )
  const totalRecipients = summaryRows.length + userChips.length

  const removeRow = (row) =>
    setChosen(
      row.key,
      selected[row.key].filter((id) => !row.chosen.some((child) => child.value === id)),
    )

  return (
    <div className="animate-fade-in notif-card notif-shell">
      <div className="notif-head">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <div className="d-flex flex-column lh-sm">
            <span className="fw-bold fs-5 font-montserrat">
              {isCreate ? 'Nueva alerta' : 'Configurar Alerta'}
            </span>
            {isCreate && <span className="notif-event-tag font-inter">{event.settings.label}</span>}
          </div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve list-header-action"
            onClick={goBack}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-add list-header-action"
            disabled={
              saving ||
              !hasPermission(
                user_active,
                isCreate ? 'notification_types.store' : 'notification_types.update',
              )
            }
            onClick={save}
          >
            {saving ? <CSpinner size="sm" /> : <Save size={16} />} Guardar
          </CButton>
        </div>
      </div>

      <div className="notif-form">
        <div className="notif-top" data-vars={varsOpen}>
          <Section number={1} title="Datos generales">
            <div className="notif-stack">
              {isCreate && (
                <div>
                  <FieldLabel required htmlFor="field-trigger">
                    Disparador
                  </FieldLabel>
                  <Select
                    inputId="field-trigger"
                    options={event.settings.triggers.map((item) => ({
                      value: item.key,
                      label: item.label,
                    }))}
                    value={trigger ? { value: trigger.key, label: trigger.label } : null}
                    onChange={(option) => {
                      setTriggerKey(option.value)
                      setConditionValues({})
                      setParameterValues(
                        Object.fromEntries(
                          (
                            event.settings.triggers.find((item) => item.key === option.value)
                              ?.parameters ?? []
                          ).map((parameter) => [parameter.key, parameter.default ?? '']),
                        ),
                      )
                      dropError('settings.trigger')
                    }}
                    className="w-100 font-montserrat"
                    classNamePrefix="react-select"
                    placeholder="Seleccione un disparador"
                    noOptionsMessage={noOptions('disparadores')}
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    styles={getSelectStyles({ isInvalid: !!errors['settings.trigger'] })}
                  />
                  {feedback('settings.trigger')}
                </div>
              )}
              {isCreate &&
                trigger?.fields.map((field) => {
                  const options = field.options.map((option) => ({
                    value: option.value ?? option,
                    label: option.label ?? option,
                  }))

                  return (
                    <div key={field.key}>
                      <FieldLabel required htmlFor={`field-condition-${field.key}`}>
                        {field.label}
                      </FieldLabel>
                      <Select
                        inputId={`field-condition-${field.key}`}
                        options={options}
                        value={
                          options.find((option) => option.value === conditionValues[field.key]) ??
                          null
                        }
                        onChange={(option) => {
                          setConditionValues((prev) => ({
                            ...prev,
                            [field.key]: option?.value ?? '',
                          }))
                          dropError('settings.conditions')
                          dropError('settings.trigger')
                        }}
                        className="w-100 font-montserrat"
                        classNamePrefix="react-select"
                        placeholder="Seleccione una opción"
                        noOptionsMessage={noOptions('opciones')}
                        menuPortalTarget={document.body}
                        menuPosition="fixed"
                        styles={getSelectStyles({ isInvalid: !!errors['settings.conditions'] })}
                      />
                      {feedback('settings.conditions')}
                    </div>
                  )
                })}
              {triggerParameters.map((parameter) => {
                const key = `settings.parameters.${parameter.key}`
                const value = parameterValues[parameter.key] ?? ''

                return (
                  <div key={parameter.key}>
                    <FieldLabel required htmlFor={`field-parameter-${parameter.key}`}>
                      {parameter.label}
                    </FieldLabel>
                    <CFormInput
                      id={`field-parameter-${parameter.key}`}
                      type="number"
                      min={parameter.min ?? 1}
                      className="font-montserrat fs-sm input-custom"
                      value={focusedParameter === parameter.key ? value : value === '' ? 0 : value}
                      invalid={!!errors[key]}
                      onFocus={() => setFocusedParameter(parameter.key)}
                      onBlur={() => setFocusedParameter(null)}
                      onChange={(e) => {
                        setParameterValues((prev) => ({ ...prev, [parameter.key]: e.target.value }))
                        dropError(key)
                        dropError('settings.trigger')
                      }}
                    />
                    {feedback(key)}
                  </div>
                )
              })}
              <div>
                <FieldLabel required={isCreate} htmlFor="field-name">
                  {isCreate ? 'Nombre de la alerta' : 'Alerta'}
                </FieldLabel>
                <CFormInput
                  id="field-name"
                  value={isCreate ? name : notificationType.name}
                  disabled={!isCreate}
                  invalid={!!errors.name}
                  placeholder="Nombre de la alerta"
                  className="font-montserrat fs-sm input-custom"
                  onChange={(e) => {
                    setName(e.target.value.toUpperCase())
                    dropError('name')
                  }}
                />
                {feedback('name')}
              </div>
              <div>
                <FieldLabel required htmlFor="field-title">
                  Título
                </FieldLabel>
                <CFormInput
                  id="field-title"
                  className="font-montserrat fs-sm input-custom"
                  value={title}
                  invalid={!!errors['settings.title']}
                  placeholder="Título de la alerta"
                  onChange={(e) => {
                    setTitle(e.target.value)
                    dropError('settings.title')
                  }}
                />
                {feedback('settings.title')}
              </div>
              <div className="notif-pair">
                <div>
                  <FieldLabel required>Icono</FieldLabel>
                  <IconPicker
                    value={icon}
                    color={color}
                    invalid={!!errors['settings.icon']}
                    onChange={(name) => {
                      setIcon(name)
                      dropError('settings.icon')
                    }}
                  />
                  {feedback('settings.icon')}
                </div>
                <div>
                  <FieldLabel required>Color</FieldLabel>
                  <div
                    className={`notif-color-row ${errors['settings.color'] ? 'border-danger' : ''}`}
                  >
                    <input
                      type="color"
                      value={validColor ? color : '#000000'}
                      onChange={(e) => {
                        setColor(e.target.value.toUpperCase())
                        dropError('settings.color')
                      }}
                      title="Elegir color"
                      aria-label="Elegir color"
                    />
                    <input
                      type="text"
                      aria-label="Código del color"
                      value={color || ''}
                      onChange={(e) => {
                        const digits = e.target.value
                          .toUpperCase()
                          .replace(/[^0-9A-F]/g, '')
                          .slice(0, 6)
                        setColor(digits ? `#${digits}` : '')
                        dropError('settings.color')
                      }}
                      placeholder="#RRGGBB"
                      maxLength={7}
                      aria-label="Código hexadecimal del color"
                      className="notif-color-hex"
                    />
                  </div>
                  {feedback('settings.color')}
                </div>
              </div>
            </div>
          </Section>

          <div className="notif-msg-area" ref={messageRef} data-open={varsOpen}>
            <Section number={2} title="Mensaje">
              <MessageEditor
                html={message}
                fieldTypes={fieldTypes}
                fieldFormats={fieldFormats}
                formats={formats}
                invalid={!!errors['settings.message']}
                onFocus={() => setVarsOpen(true)}
                setEditor={(editor) => {
                  editorRef.current = editor
                }}
                onChange={(html) => {
                  setMessage(html)
                  dropError('settings.message')
                }}
              />
              {feedback('settings.message')}
            </Section>
            <div className="notif-vars-panel" aria-hidden={!varsOpen} inert={!varsOpen}>
              <div className="notif-vars-title font-poppins mb-3">Variables</div>
              <div className="notif-vars-grid">
                {variables.map((variable, index) => (
                  <div key={variable.label} className="notif-var-card" data-tone={index % 4}>
                    <button
                      type="button"
                      className="notif-var-card-head font-poppins"
                      aria-expanded={openVar === index}
                      onClick={() => setOpenVar(openVar === index ? null : index)}
                    >
                      {variable.label}
                      <ChevronDown size={16} data-open={openVar === index} />
                    </button>
                    <div
                      className="notif-var-collapse"
                      data-open={openVar === index}
                      inert={!(openVar === index)}
                    >
                      <div className="notif-var-collapse-inner">
                        <div className="notif-var-card-body">
                          {variable.groups.map((group) => (
                            <div key={group.title}>
                              <div className="notif-chip-label font-montserrat">{group.title}</div>
                              <div className="d-flex flex-wrap gap-2">
                                {group.fields.map((field) => (
                                  <button
                                    key={field.key}
                                    type="button"
                                    className="info-chip font-inter"
                                    title="Clic para insertar o arrástrela al mensaje"
                                    draggable
                                    onDragStart={(e) => dragVariable(e, field)}
                                    onClick={() => insertVariable(field)}
                                  >
                                    {field.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="notif-bottom">
            <div className="notif-bottom-main">
              <Section
                number={3}
                title="Destinatarios"
                last
                aside={
                  <span className="ms-auto">
                    <CButton
                      className="font-inter report-save-button"
                      size="sm"
                      onClick={() => setAdding(true)}
                    >
                      <Plus size={16} className="me-1" />
                      Agregar destinatarios
                    </CButton>
                  </span>
                }
              >
                {totalRecipients === 0 ? (
                  <div className="notif-empty" data-invalid={recipientErrors.length > 0}>
                    <span className="notif-empty-icon">
                      <UserX size={28} />
                    </span>
                    <div className="notif-empty-title font-montserrat">
                      No hay destinatarios registrados
                    </div>
                  </div>
                ) : (
                  <div className="notif-list">
                    {summaryRows.map((row) => {
                      const model = ruleModels[row.key]
                      return (
                        <div key={`${row.key}-${row.id}`} className="notif-list-row">
                          <span className="notif-rule-tile" data-tone={model.tone}>
                            {createElement(model.icon, { size: 16 })}
                          </span>
                          <span className="notif-list-main">
                            <span className="notif-list-name font-montserrat text-truncate">
                              {row.label}
                            </span>
                            <span className="notif-list-tags">
                              {row.chosen.map((child) => (
                                <span key={child.value} className="notif-list-tag font-inter">
                                  {child.label}
                                </span>
                              ))}
                            </span>
                          </span>
                          <button
                            type="button"
                            className="notif-rec-remove"
                            aria-label={`Quitar ${row.label}`}
                            onClick={() => removeRow(row)}
                          >
                            <X size={15} />
                          </button>
                        </div>
                      )
                    })}
                    {userChips.map((person) => (
                      <div key={person.value} className="notif-list-row">
                        <span className="notif-avatar">{initials(person.label)}</span>
                        <span className="notif-list-main">
                          <span className="notif-list-name font-montserrat text-truncate">
                            {person.label}
                          </span>
                        </span>
                        <button
                          type="button"
                          className="notif-rec-remove"
                          aria-label={`Quitar a ${person.label}`}
                          onClick={() =>
                            setChosen(
                              'user',
                              selected.user.filter((id) => id !== person.value),
                            )
                          }
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {recipientErrors.length > 0 && (
                  <div className="invalid-feedback d-block mt-2">
                    {[...new Set(recipientErrors)].map((error) => (
                      <div key={error} className="d-flex align-items-center gap-1">
                        <BadgeAlert size={13} />
                        <small className="font-inter">{error}</small>
                      </div>
                    ))}
                  </div>
                )}
              </Section>
            </div>

            <aside className="notif-aside">
              <div className="notif-pv-title font-poppins">Vista previa</div>

              <>
                <div className="notif-pv-toast">
                  <span className="notif-icon notif-tile" style={notificationColorStyle(color)}>
                    {createElement(PreviewIcon, { size: 18 })}
                  </span>
                  <div className="min-w-0 flex-grow-1">
                    <div className="d-flex justify-content-between gap-2">
                      <span className="fw-bold fs-sm text-truncate min-w-0">
                        {title || 'Título'}
                      </span>
                      <span className="fs-2xs text-muted flex-shrink-0">ahora</span>
                    </div>
                    <div
                      className="notif-pv-message fs-sm"
                      style={validColor ? { '--pv-color': color } : undefined}
                      dangerouslySetInnerHTML={{ __html: messageHtml }}
                    />
                  </div>
                </div>

                <div className="notif-pv-bell">
                  <div className="notif-pv-bell-head font-inter">
                    <span className="fw-semibold">Notificaciones</span>
                    <span className="fs-2xs">Marcar todas como leídas</span>
                  </div>
                  <div className="notif-menu-item" data-unread="true">
                    <span className="notif-icon notif-tile" style={notificationColorStyle(color)}>
                      {createElement(PreviewIcon, { size: 18 })}
                    </span>
                    <span className="flex-grow-1 min-w-0">
                      <span className="d-block fw-semibold fs-sm text-truncate">
                        {title || 'Título'}
                      </span>
                      <span className="d-block fs-sm notif-pv-clamp">{plainMessage}</span>
                      <span className="d-block fs-2xs mt-1 text-muted">Hace un momento</span>
                    </span>
                    <span className="notif-dot flex-shrink-0 align-self-center" />
                  </div>
                </div>
              </>
            </aside>
          </div>
        </div>
      </div>
      <RecipientModal
        visible={adding}
        models={ruleModels}
        selected={selected}
        groupsOf={groupsOf}
        ensureCatalog={ensureCatalog}
        onConfirm={(drafts) => {
          setSelected((prev) => ({ ...prev, ...drafts }))
          dropError('settings.recipients')
          setAdding(false)
        }}
        onClose={() => setAdding(false)}
      />
    </div>
  )
}

export default Settings
