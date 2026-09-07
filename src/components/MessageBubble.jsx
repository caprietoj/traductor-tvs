import React, { useState } from 'react'
import { useApp } from '../state/AppContext.jsx'
import { LANGS } from '../services/config.js'
import { SpeakerIcon, CopyIcon, CheckIcon, SpinnerIcon } from './Icons.jsx'

function formatTime(ts) {
  const d = new Date(ts)
  return d.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

export default function MessageBubble({ message }) {
  const { replayTranslation, speakingId, speakSupported } = useApp()
  const [copied, setCopied] = useState(false)

  const { phase, text, translatedText, error, timestamp } = message

  const isSpeaking = speakingId === message.id
  const sourceLang =
    message.lang === 'auto' ? 'auto' : LANGS[message.lang] ? message.lang : 'es'
  const targetLang = sourceLang === 'auto' ? 'en' : sourceLang === 'es' ? 'en' : 'es'
  const sourceInfo = sourceLang === 'auto' ? { flag: '🔀', label: 'Detectado' } : LANGS[sourceLang]
  const targetInfo = LANGS[targetLang]

  const copy = async () => {
    const content = translatedText || text
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(content)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      } catch {
        setCopied(false)
      }
    }
  }

  const phaseLabel = {
    received: 'Escuchando…',
    translating: 'Traduciendo…',
    done: 'Traducido',
    error: 'Error'
  }

  return (
    <article className={`bubble bubble--${phase}`}>
      <header className="bubble-meta">
        <span className="bubble-time">{formatTime(timestamp)}</span>
        <span className="bubble-status" role="status">
          <PhaseIndicator phase={phase} />
        </span>
      </header>

      <section className="bubble-block bubble-block--original">
        <div className="bubble-lang">
          <span className="bubble-flag">{sourceInfo.flag}</span>
          <span className="bubble-lang-label">{sourceInfo.label}</span>
        </div>
        <p className="bubble-text bubble-text--original">{text}</p>
      </section>

      <div className="bubble-divider" />

      <section className="bubble-block bubble-block--translation">
        <div className="bubble-lang">
          <span className="bubble-flag">{targetInfo.flag}</span>
          <span className="bubble-lang-label">{targetInfo.label}</span>
        </div>
        {phase === 'translating' && !translatedText ? (
          <div className="bubble-loading">
            <SpinnerIcon size={16} />
            <span>Traduciendo…</span>
          </div>
        ) : phase === 'received' && !translatedText ? (
          <div className="bubble-loading">
            <SpinnerIcon size={16} />
            <span>Escuchando…</span>
          </div>
        ) : phase === 'error' && !translatedText ? (
          <div className="bubble-error">
            <span>{error || 'No se pudo traducir esta frase.'}</span>
          </div>
        ) : (
          <p className="bubble-text bubble-text--translation">{translatedText}</p>
        )}
      </section>

      {phase === 'done' && (
        <footer className="bubble-actions">
          {speakSupported && (
            <button
              type="button"
              className={`bubble-btn ${isSpeaking ? 'is-active' : ''}`}
              onClick={() => replayTranslation(message)}
              title="Reproducir traducción"
              aria-label="Reproducir traducción"
            >
              <SpeakerIcon size={17} />
            </button>
          )}
          <button
            type="button"
            className="bubble-btn"
            onClick={copy}
            title="Copiar traducción"
            aria-label="Copiar traducción"
          >
            {copied ? <CheckIcon size={17} /> : <CopyIcon size={17} />}
          </button>
          <span className={`bubble-copied ${copied ? 'is-visible' : ''}`}>Copiado</span>
        </footer>
      )}
    </article>
  )
}

function PhaseIndicator({ phase }) {
  if (phase === 'done') {
    return (
      <span className="phase-badge phase-badge--done">
        <CheckIcon size={12} /> Traducido
      </span>
    )
  }
  if (phase === 'translating') {
    return (
      <span className="phase-badge phase-badge--active">
        <SpinnerIcon size={12} /> Traduciendo…
      </span>
    )
  }
  if (phase === 'received') {
    return (
      <span className="phase-badge phase-badge--active">
        <SpinnerIcon size={12} /> Escuchando…
      </span>
    )
  }
  return <span className="phase-badge phase-badge--error">{'Error'}</span>
}