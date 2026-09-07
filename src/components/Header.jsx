import React from 'react'
import { useApp } from '../state/AppContext.jsx'
import { LANGS } from '../services/config.js'
import { SwapIcon, GearIcon } from './Icons.jsx'

export default function Header({ onOpenSettings }) {
  const { settings, updateSettings, swapLanguages, sourceLang, targetLang } = useApp()

  const source = LANGS[sourceLang]
  const target = LANGS[targetLang]
  const inConversation = settings.mode === 'conversation'

  const setSource = (code) => {
    updateSettings({ source: code })
  }

  const setTarget = (code) => {
    updateSettings({ target: code })
  }

  return (
    <header className="app-header">
      <div className="header-top">
        <div className="brand">
          <span className="brand-logo">
            <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true">
              <rect width="64" height="64" rx="16" fill="#2563eb" />
              <g fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round">
                <path d="M27 22v10a5 5 0 0 0 10 0V22" />
                <rect x="19" y="17" width="26" height="16" rx="8" />
                <path d="M32 43v6M25 49h14" />
              </g>
            </svg>
          </span>
          <div className="brand-text">
            <h1 className="brand-name">Traductor TVS</h1>
            <span className="brand-sub">Traducción de conversaciones en tiempo real</span>
          </div>
        </div>

        <div className="header-actions">
          <div className="connector" aria-live="polite">
            <span
              className={`connector-dot ${inConversation ? 'conversation' : ''}`}
            />
            <span className="connector-label">
              {inConversation ? 'Conversación' : 'Traducción'}
            </span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenSettings}
            title="Configuración"
            aria-label="Abrir configuración"
          >
            <GearIcon />
          </button>
        </div>
      </div>

      <div className="language-bar">
        <div className="lang-cell">
          <button
            type="button"
            disabled={inConversation}
            className={`lang-select ${inConversation ? 'is-muted' : ''}`}
            onClick={() => setSource(source === 'es' ? 'en' : 'es')}
            title={inConversation ? 'Detección automática en modo conversación' : 'Idioma de origen'}
            aria-label="Selector de idioma de origen"
          >
            <span className="lang-flag">{inConversation ? '🔀' : source.flag}</span>
            <span className="lang-code">
              {inConversation ? 'Detección' : source.label}
            </span>
          </button>
        </div>

        <button
          type="button"
          className="swap-btn"
          onClick={swapLanguages}
          title="Intercambiar idiomas"
          aria-label="Intercambiar idiomas de origen y destino"
        >
          <SwapIcon />
        </button>

        <div className="lang-cell">
          <div className={`lang-select ${inConversation ? 'is-muted' : ''}`}>
            <span className="lang-flag">{target.flag}</span>
            <span className="lang-code">{target.label}</span>
          </div>
        </div>
      </div>
    </header>
  )
}