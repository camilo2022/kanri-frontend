import { useState } from 'react'
import { Menu, Minimize2 } from 'lucide-react'
import AssistantComposer from '@/components/assistant/AssistantComposer'
import AssistantHome from '@/components/assistant/AssistantHome'
import AssistantMessages from '@/components/assistant/AssistantMessages'
import AssistantModelPicker from '@/components/assistant/AssistantModelPicker'
import AssistantSidebar from '@/components/assistant/AssistantSidebar'
import AssistantUsageChip from '@/components/assistant/AssistantUsageChip'
import { useAssistant } from '@/components/assistant/AssistantContext'

const Assistant = () => {
  const { messages, collapse } = useAssistant()
  const [collapsed, setCollapsed] = useState(false)
  const [listOpen, setListOpen] = useState(false)

  return (
    <div className="mb-4 animate-fade-in">
      <div className={`assistant-xp font-inter${collapsed ? ' is-side-collapsed' : ''}`}>
        <AssistantSidebar
          collapsed={collapsed}
          open={listOpen}
          onToggle={() => (listOpen ? setListOpen(false) : setCollapsed(!collapsed))}
          onPick={() => setListOpen(false)}
        />
        <div className="assistant-stage">
          <header className="assistant-stage-header">
            <button
              type="button"
              className="assistant-icon-btn assistant-list-toggle"
              onClick={() => setListOpen(!listOpen)}
              aria-label="Conversaciones"
            >
              <Menu size={18} />
            </button>
            <AssistantModelPicker />
            <div className="flex-grow-1" />
            <AssistantUsageChip />
            <button type="button" className="assistant-reduce" onClick={collapse}>
              <Minimize2 size={16} />
              Reducir
            </button>
          </header>
          {messages.length === 0 ? (
            <div className="assistant-stage-body">
              <AssistantHome />
            </div>
          ) : (
            <>
              <div className="assistant-stage-body">
                <div className="assistant-reading">
                  <AssistantMessages large />
                </div>
              </div>
              <div className="assistant-reading assistant-stage-composer">
                <AssistantComposer variant="large" />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default Assistant
