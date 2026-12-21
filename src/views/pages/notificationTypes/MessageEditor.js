import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { EditorContent, useEditor } from '@tiptap/react'
import { Node, mergeAttributes } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Color, FontSize, TextStyle } from '@tiptap/extension-text-style'
import TextAlign from '@tiptap/extension-text-align'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CaseLower,
  CaseUpper,
  Eraser,
  Italic,
  List,
  ListOrdered,
  Palette,
  Redo2,
  Smile,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react'

const fontSizes = ['12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px']

const palette = [
  '#000000',
  '#4B5563',
  '#9CA3AF',
  '#DC2626',
  '#EA580C',
  '#D97706',
  '#16A34A',
  '#0D9488',
  '#2563EB',
  '#4F46E5',
  '#9333EA',
  '#DB2777',
]

const emojis = [
  '✅',
  '⚠️',
  '❗',
  '❌',
  '✔️',
  '🔔',
  '📌',
  '📝',
  '📅',
  '⏰',
  '📦',
  '🧵',
  '✂️',
  '🏭',
  '🚚',
  '👍',
  '😀',
  '🎉',
]

const Variable = Node.create({
  name: 'variable',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      key: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-variable'),
        renderHTML: (attributes) => ({ 'data-variable': attributes.key }),
      },
      format: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-format'),
        renderHTML: (attributes) => (attributes.format ? { 'data-format': attributes.format } : {}),
      },
      label: {
        default: '',
        parseHTML: (element) => element.textContent,
        renderHTML: () => ({}),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'span[data-variable]' }]
  },
  renderHTML({ node, HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { class: 'var-chip' }), node.attrs.label]
  },
})

const Toolbar = ({ editor }) => {
  const [panel, setPanel] = useState(null)
  const barRef = useRef(null)

  useEffect(() => {
    const close = (event) => {
      if (!barRef.current?.contains(event.target)) setPanel(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const button = (label, icon, command, active) => {
    const Icon = icon
    return (
      <button
        type="button"
        aria-label={label}
        title={label}
        data-active={active}
        onMouseDown={(e) => e.preventDefault()}
        onClick={command}
      >
        <Icon size={17} />
      </button>
    )
  }

  const changeCase = (transform) =>
    editor
      .chain()
      .focus()
      .command(({ tr, state }) => {
        const { from, to } = state.selection
        if (from === to) return false
        state.doc.nodesBetween(from, to, (node, pos) => {
          if (!node.isText) return
          const first = Math.max(from, pos)
          const last = Math.min(to, pos + node.nodeSize)
          const text = node.text.slice(first - pos, last - pos)
          tr.replaceWith(first, last, state.schema.text(transform(text), node.marks))
        })
        return true
      })
      .run()

  const toggle = (name) => setPanel((prev) => (prev === name ? null : name))

  return (
    <div className="notif-editor-toolbar" ref={barRef}>
      {button('Deshacer', Undo2, () => editor.chain().focus().undo().run(), false)}
      {button('Rehacer', Redo2, () => editor.chain().focus().redo().run(), false)}
      <span className="notif-editor-divider" />
      <select
        className="notif-editor-select font-inter"
        aria-label="Estilo del párrafo"
        title="Estilo del párrafo"
        value={
          editor.isActive('heading', { level: 2 })
            ? 'h2'
            : editor.isActive('heading', { level: 3 })
              ? 'h3'
              : 'p'
        }
        onChange={(e) =>
          e.target.value === 'p'
            ? editor.chain().focus().setParagraph().run()
            : editor
                .chain()
                .focus()
                .setHeading({ level: Number(e.target.value.slice(1)) })
                .run()
        }
      >
        <option value="p">Párrafo</option>
        <option value="h2">Título</option>
        <option value="h3">Subtítulo</option>
      </select>
      <select
        className="notif-editor-select font-inter"
        aria-label="Tamaño de letra"
        title="Tamaño de letra"
        value={editor.getAttributes('textStyle').fontSize ?? ''}
        onChange={(e) =>
          e.target.value
            ? editor.chain().focus().setFontSize(e.target.value).run()
            : editor.chain().focus().unsetFontSize().run()
        }
      >
        <option value="">Tamaño</option>
        {fontSizes.map((size) => (
          <option key={size} value={size}>
            {size.replace('px', '')}
          </option>
        ))}
      </select>
      <span className="notif-editor-divider" />
      {button(
        'Negrita',
        Bold,
        () => editor.chain().focus().toggleBold().run(),
        editor.isActive('bold'),
      )}
      {button(
        'Cursiva',
        Italic,
        () => editor.chain().focus().toggleItalic().run(),
        editor.isActive('italic'),
      )}
      {button(
        'Subrayado',
        Underline,
        () => editor.chain().focus().toggleUnderline().run(),
        editor.isActive('underline'),
      )}
      {button(
        'Tachado',
        Strikethrough,
        () => editor.chain().focus().toggleStrike().run(),
        editor.isActive('strike'),
      )}
      <span className="notif-editor-divider" />
      <span className="notif-editor-popwrap">
        <button
          type="button"
          aria-label="Color del texto"
          title="Color del texto"
          data-active={panel === 'color'}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => toggle('color')}
        >
          <Palette size={17} />
          <span
            className="notif-editor-swatch"
            style={{ background: editor.getAttributes('textStyle').color ?? 'currentColor' }}
          />
        </button>
        {panel === 'color' && (
          <div className="notif-editor-pop" onMouseDown={(e) => e.preventDefault()}>
            <div className="notif-editor-palette">
              {palette.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={hex}
                  style={{ background: hex }}
                  onClick={() => {
                    editor.chain().focus().setColor(hex).run()
                    setPanel(null)
                  }}
                />
              ))}
            </div>
            <div className="d-flex align-items-center justify-content-between mt-2">
              <label className="notif-editor-custom font-inter">
                Otro
                <input
                  type="color"
                  value={editor.getAttributes('textStyle').color ?? '#000000'}
                  onInput={(e) => editor.chain().focus().setColor(e.target.value).run()}
                />
              </label>
              <button
                type="button"
                className="notif-editor-text-btn font-inter"
                onClick={() => {
                  editor.chain().focus().unsetColor().run()
                  setPanel(null)
                }}
              >
                Quitar color
              </button>
            </div>
          </div>
        )}
      </span>
      {button('Mayúsculas', CaseUpper, () => changeCase((text) => text.toUpperCase()), false)}
      {button('Minúsculas', CaseLower, () => changeCase((text) => text.toLowerCase()), false)}
      {button(
        'Quitar formato',
        Eraser,
        () =>
          editor
            .chain()
            .focus()
            .unsetBold()
            .unsetItalic()
            .unsetUnderline()
            .unsetStrike()
            .unsetColor()
            .unsetFontSize()
            .run(),
        false,
      )}
      <span className="notif-editor-divider" />
      {button(
        'Alinear a la izquierda',
        AlignLeft,
        () => editor.chain().focus().setTextAlign('left').run(),
        editor.isActive({ textAlign: 'left' }),
      )}
      {button(
        'Centrar',
        AlignCenter,
        () => editor.chain().focus().setTextAlign('center').run(),
        editor.isActive({ textAlign: 'center' }),
      )}
      {button(
        'Alinear a la derecha',
        AlignRight,
        () => editor.chain().focus().setTextAlign('right').run(),
        editor.isActive({ textAlign: 'right' }),
      )}
      {button(
        'Justificar',
        AlignJustify,
        () => editor.chain().focus().setTextAlign('justify').run(),
        editor.isActive({ textAlign: 'justify' }),
      )}
      <span className="notif-editor-divider" />
      {button(
        'Lista con viñetas',
        List,
        () => editor.chain().focus().toggleBulletList().run(),
        editor.isActive('bulletList'),
      )}
      {button(
        'Lista numerada',
        ListOrdered,
        () => editor.chain().focus().toggleOrderedList().run(),
        editor.isActive('orderedList'),
      )}
      <span className="notif-editor-divider" />
      <span className="notif-editor-popwrap">
        <button
          type="button"
          aria-label="Emojis"
          title="Emojis"
          data-active={panel === 'emoji'}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => toggle('emoji')}
        >
          <Smile size={17} />
        </button>
        {panel === 'emoji' && (
          <div className="notif-editor-pop" onMouseDown={(e) => e.preventDefault()}>
            <div className="notif-editor-emojis">
              {emojis.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    editor.chain().focus().insertContent(emoji).run()
                    setPanel(null)
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}
      </span>
    </div>
  )
}

const FormatPopover = ({ editor, fieldTypes, fieldFormats, formats }) => {
  const { selection } = editor.state
  const node = selection.node
  if (!node || node.type.name !== 'variable') return null

  const type = fieldTypes[node.attrs.key]
  const allowed = fieldFormats?.[node.attrs.key]
  const base = allowed
    ? formats?.[type]?.filter((option) => allowed.includes(option.value))
    : formats?.[type]
  if (!base) return null

  const options = type === 'number' ? [{ value: '', label: 'Sin formato' }, ...base] : base
  const dom = editor.view.nodeDOM(selection.from)
  if (!dom?.getBoundingClientRect) return null
  const rect = dom.getBoundingClientRect()

  const change = (value) =>
    editor.view.dispatch(
      editor.state.tr.setNodeMarkup(selection.from, undefined, {
        ...node.attrs,
        format: value || null,
      }),
    )

  return createPortal(
    <div
      className="notif-format-pop"
      style={{ left: rect.left + rect.width / 2, top: rect.top - 10 }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <span className="font-montserrat">Formato</span>
      <select
        className="font-montserrat"
        aria-label={`Formato de ${node.attrs.label}`}
        value={node.attrs.format ?? options[0].value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>,
    document.body,
  )
}

const MessageEditor = ({
  html,
  fieldTypes,
  fieldFormats,
  formats,
  onChange,
  onFocus,
  setEditor,
  invalid,
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        blockquote: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
        link: false,
      }),
      TextStyle,
      Color,
      FontSize,
      TextAlign.configure({ types: ['paragraph', 'heading'] }),
      Variable,
    ],
    content: html,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
    onFocus: () => onFocus?.(),
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': 'Mensaje de la alerta',
      },
      handleDrop: (view, event) => {
        const raw = event.dataTransfer?.getData('application/x-kanri-variable')
        if (!raw) return false
        const coords = view.posAtCoords({ left: event.clientX, top: event.clientY })
        if (!coords) return false
        event.preventDefault()
        const { schema } = view.state
        view.dispatch(
          view.state.tr.insert(coords.pos, [
            schema.nodes.variable.create(JSON.parse(raw)),
            schema.text(' '),
          ]),
        )
        view.focus()
        return true
      },
    },
  })

  useEffect(() => {
    setEditor(editor)
    return () => setEditor(null)
  }, [editor])

  if (!editor) return null

  return (
    <div
      className="notif-editor"
      style={invalid ? { borderColor: 'var(--kanri-danger)' } : undefined}
    >
      <Toolbar editor={editor} />
      <FormatPopover
        editor={editor}
        fieldTypes={fieldTypes}
        fieldFormats={fieldFormats}
        formats={formats}
      />
      <EditorContent editor={editor} className="notif-editor-body font-inter" />
      <div className="notif-editor-count font-inter">{editor.getText().length} caracteres</div>
    </div>
  )
}

export default MessageEditor
