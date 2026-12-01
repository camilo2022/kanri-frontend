import { useState, useRef, useEffect } from 'react'
import { CButton, CCard, CCol, CFormInput, CRow } from '@coreui/react'
import Select from 'react-select'
import { IoMdArrowDropright } from 'react-icons/io'
import { Toast } from '@/components/Toast'
import { selectStyles } from '@/components/StyleManagementCollection'
import noOptions from '@/utils/noOptions'
import { notificationVariableSamples } from '@/utils/notificationSamples'
import {
  ArrowLeftCircle,
  Bold,
  ChevronDown,
  FolderOpen,
  Italic,
  List,
  ListOrdered,
  Save,
  Underline,
} from 'lucide-react'

const channelOptions = [
  { value: 1, label: 'Sistema' },
  { value: 2, label: 'Correo electrónico (próximamente)', isDisabled: true },
  { value: 3, label: 'SMS (próximamente)', isDisabled: true },
  { value: 4, label: 'WhatsApp (próximamente)', isDisabled: true },
]

const channelName = (id) => channelOptions.find((option) => option.value === id)?.label ?? 'Canal'

const MessageEditor = ({ html, onChange, setEditor, onFocus }) => {
  const editorRef = useRef(null)

  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    editor.innerHTML = html
    editor
      .querySelectorAll('.var-chip')
      .forEach((chip) => chip.setAttribute('contenteditable', 'false'))
  }, [])

  const exec = (command) => {
    editorRef.current?.focus()
    document.execCommand(command)
    onChange(editorRef.current.innerHTML)
  }

  const tools = [
    { command: 'bold', icon: Bold, label: 'Negrita' },
    { command: 'italic', icon: Italic, label: 'Cursiva' },
    { command: 'underline', icon: Underline, label: 'Subrayado' },
    { command: 'insertUnorderedList', icon: List, label: 'Lista con viñetas' },
    { command: 'insertOrderedList', icon: ListOrdered, label: 'Lista numerada' },
  ]

  return (
    <div className="notif-editor">
      <div className="notif-editor-toolbar">
        {tools.map((tool) => (
          <button
            key={tool.command}
            type="button"
            aria-label={tool.label}
            title={tool.label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec(tool.command)}
          >
            <tool.icon size={15} />
          </button>
        ))}
      </div>
      <div
        ref={(element) => {
          editorRef.current = element
          setEditor(element)
        }}
        className="notif-editor-body font-inter"
        contentEditable
        suppressContentEditableWarning
        onFocus={onFocus}
        onInput={() => onChange(editorRef.current.innerHTML)}
      />
    </div>
  )
}

const Settings = ({ type, onChangeView, onSave }) => {
  const [channels, setChannels] = useState(type.settings.channels)
  const [open, setOpen] = useState(() =>
    Object.fromEntries(
      type.settings.channels.map((channel) => [channel.notification_channel_id, false]),
    ),
  )
  const [activeChannel, setActiveChannel] = useState(null)
  const [tab, setTab] = useState(0)
  const editorRefs = useRef({})

  const selected = channels.map((channel) =>
    channelOptions.find((o) => o.value === channel.notification_channel_id),
  )

  const changeChannels = (options) => {
    const ids = (options ?? []).map((option) => option.value)
    setChannels((prev) => [
      ...prev.filter((channel) => ids.includes(channel.notification_channel_id)),
      ...ids
        .filter((id) => !prev.some((channel) => channel.notification_channel_id === id))
        .map((id) => ({ notification_channel_id: id, title: '', message: '' })),
    ])
  }

  const update = (id, data) =>
    setChannels((prev) =>
      prev.map((channel) =>
        channel.notification_channel_id === id ? { ...channel, ...data } : channel,
      ),
    )

  const insertVariable = (field) => {
    const editor = editorRefs.current[activeChannel]
    if (!editor) return
    if (document.activeElement !== editor) {
      editor.focus()
      const range = document.createRange()
      range.selectNodeContents(editor)
      range.collapse(false)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
    }
    document.execCommand(
      'insertHTML',
      false,
      `<span class="var-chip" data-key="${field.key}" contenteditable="false">[${field.label}]</span>&nbsp;`,
    )
    update(activeChannel, { message: editor.innerHTML })
  }

  const save = () => {
    onSave(type.id, { channels })
    Toast.fire({ icon: 'success', title: 'Configuración guardada' })
    onChangeView({ name: 'list', title: 'Listar Tipos de Notificación' })
  }

  const variable = notificationVariableSamples[tab]

  return (
    <CRow className="g-3 animate-fade-in">
      <CCol xs={12} xl={8}>
        <CCard className="p-3 p-md-4 shadow-sm border-0">
          <div className="list-header mb-3">
            <div className="d-flex align-items-center">
              <IoMdArrowDropright className="text-kanri-red" size={35} />
              <div className="font-montserrat d-flex flex-column lh-1">
                <span className="fw-bold fs-5 font-montserrat">
                  Configuración del tipo de notificación
                </span>
                <span className="list-parent-label">
                  <FolderOpen size={13} />
                  Tipo de notificación: <strong>{type.name}</strong>
                </span>
              </div>
            </div>
            <div className="list-header-controls">
              <CButton
                className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2 list-header-action"
                onClick={() =>
                  onChangeView({ name: 'list', title: 'Listar Tipos de Notificación' })
                }
              >
                <ArrowLeftCircle size={16} /> Volver
              </CButton>
            </div>
          </div>

          <CRow className="g-3 mb-3">
            <CCol xs={12} md={6}>
              <label className="form-label font-inter fw-semibold fs-sm">
                Tipo de notificación
              </label>
              <CFormInput value={type.name} disabled className="font-inter" />
            </CCol>
            <CCol xs={12} md={6}>
              <label className="form-label font-inter fw-semibold fs-sm">
                Canal de notificación
              </label>
              <Select
                isMulti
                noOptionsMessage={noOptions('canales')}
                options={channelOptions}
                value={selected}
                onChange={changeChannels}
                placeholder="Seleccione uno o varios canales..."
                styles={{
                  ...selectStyles,
                  control: (provided, state) => ({
                    ...selectStyles.control(provided, state),
                    height: 'auto',
                  }),
                  valueContainer: (provided) => ({
                    ...selectStyles.valueContainer(provided),
                    height: 'auto',
                    flexWrap: 'wrap',
                  }),
                }}
              />
            </CCol>
          </CRow>

          {channels.length === 0 && (
            <div
              className="text-center p-4 font-inter fs-sm"
              style={{ color: 'var(--kanri-gray-400)' }}
            >
              Elige un canal para escribir el mensaje que recibirá cada persona.
            </div>
          )}

          <div className="d-flex flex-column gap-2">
            {channels.map((channel) => {
              const id = channel.notification_channel_id
              return (
                <div key={id} className="notif-channel">
                  <button
                    type="button"
                    className="notif-channel-header"
                    onClick={() => {
                      setOpen((prev) => ({ ...prev, [id]: !prev[id] }))
                      setActiveChannel(id)
                    }}
                  >
                    <span className="fw-bold font-montserrat">{channelName(id)}</span>
                    <ChevronDown
                      size={20}
                      style={{
                        transform: open[id] ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.18s',
                      }}
                    />
                  </button>
                  <div style={{ display: open[id] ? 'block' : 'none' }} className="p-3 pt-0">
                    <label className="form-label font-inter fw-semibold fs-sm">Título</label>
                    <CFormInput
                      className="font-inter mb-3"
                      value={channel.title}
                      placeholder="Título de la notificación"
                      onFocus={() => setActiveChannel(id)}
                      onChange={(e) => update(id, { title: e.target.value })}
                    />
                    <label className="form-label font-inter fw-semibold fs-sm">Mensaje</label>
                    <MessageEditor
                      html={channel.message}
                      setEditor={(element) => {
                        editorRefs.current[id] = element
                      }}
                      onFocus={() => setActiveChannel(id)}
                      onChange={(message) => update(id, { message })}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4">
            <CButton
              variant="outline"
              className="font-poppins btn-primary-dark"
              onClick={() => onChangeView({ name: 'list', title: 'Listar Tipos de Notificación' })}
            >
              Cancelar
            </CButton>
            <CButton
              className="d-flex align-items-center gap-2 font-poppins"
              color="primary"
              onClick={save}
            >
              <Save size={16} /> Guardar
            </CButton>
          </div>
        </CCard>
      </CCol>

      <CCol xs={12} xl={4}>
        <CCard className="p-3 p-md-4 shadow-sm border-0">
          <span
            className="fw-bold fs-5 font-montserrat mb-3"
            style={{ color: 'var(--kanri-navy-text)' }}
          >
            Variables
          </span>
          <div className="notif-tabs mb-3">
            {notificationVariableSamples.map((item, index) => (
              <button
                key={item.label}
                type="button"
                className="font-inter fw-semibold"
                data-active={tab === index}
                onClick={() => setTab(index)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="d-flex flex-column gap-3">
            {variable.groups.map((group) => (
              <div key={group.title}>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <span className="notif-bullet" />
                  <span
                    className="fw-bold font-montserrat fs-sm"
                    style={{ color: 'var(--kanri-gray-900)' }}
                  >
                    {group.title}
                  </span>
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {group.fields.map((field) => (
                    <button
                      key={field.key}
                      type="button"
                      className="info-chip font-inter"
                      disabled={!activeChannel}
                      title={
                        activeChannel ? 'Insertar en el mensaje' : 'Abre un canal para insertar'
                      }
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insertVariable(field)}
                    >
                      {field.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CCard>
      </CCol>
    </CRow>
  )
}

export default Settings
