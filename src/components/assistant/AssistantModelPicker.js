import { CDropdown, CDropdownItem, CDropdownMenu, CDropdownToggle } from '@coreui/react'
import { Check, ChevronDown, Sparkles } from 'lucide-react'
import { MODEL_OPTIONS } from './assistant.config'
import { useAssistant } from './AssistantContext'

const AssistantModelPicker = () => {
  const { model, setModel } = useAssistant()
  const current = MODEL_OPTIONS.find((option) => option.id === model) ?? MODEL_OPTIONS[0]

  return (
    <CDropdown className="assistant-model" placement="bottom-start">
      <CDropdownToggle color="" caret={false} className="assistant-model-toggle">
        <Sparkles size={14} />
        {current.label}
        <ChevronDown size={14} />
      </CDropdownToggle>
      <CDropdownMenu className="assistant-model-menu">
        {MODEL_OPTIONS.map((option) => (
          <CDropdownItem
            key={option.id}
            as="button"
            type="button"
            active={option.id === current.id}
            onClick={() => setModel(option.id)}
          >
            <span className="assistant-model-text">
              <strong>{option.label}</strong>
              <small>{option.description}</small>
            </span>
            {option.id === current.id && <Check size={16} />}
          </CDropdownItem>
        ))}
      </CDropdownMenu>
    </CDropdown>
  )
}

export default AssistantModelPicker
