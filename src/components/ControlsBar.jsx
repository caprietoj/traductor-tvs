import React from 'react'
import { useApp } from '../state/AppContext.jsx'
import { SpeakerIcon, SpeakerOffIcon, TrashIcon, MicOffIcon } from './Icons.jsx'

export default function ControlsBar() {
  const { settings, updateSettings, clearConversation, conversation, stop, isListening } = useApp()

  return (
    <div className="controls-bar">
      {isListening && (
        <button
          type="button"
          className={`control-btn ${isListening ? 'is-on' : ''}`}
          onClick={stop}
          title="Apagar micrófono"
          aria-label="Apagar micrófono"
        >
          <MicOffIcon size={18} />
          <span>Micrófono</span>
        </button>
      )}

      <button
        type="button"
        className={`control-btn ${settings.autoSpeak ? 'is-on' : ''}`}
        onClick={() => updateSettings({ autoSpeak: !settings.autoSpeak })}
        title={settings.autoSpeak ? 'Desactivar voz' : 'Activar voz'}
        aria-pressed={settings.autoSpeak}
        aria-label="Activar o desactivar reproducción automática de la traducción"
      >
        {settings.autoSpeak ? <SpeakerIcon size={18} /> : <SpeakerOffIcon size={18} />}
        <span>Voz</span>
      </button>

      <button
        type="button"
        className="control-btn"
        onClick={clearConversation}
        disabled={conversation.length === 0}
        title="Limpiar conversación"
        aria-label="Limpiar conversación"
      >
        <TrashIcon size={18} />
        <span>Limpiar</span>
      </button>
    </div>
  )
}