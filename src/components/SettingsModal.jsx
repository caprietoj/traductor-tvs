import React, { useEffect, useRef } from 'react'
import { useApp } from '../state/AppContext.jsx'
import { CloseIcon } from './Icons.jsx'

const RATES = [
  { value: 0.75, label: 'Lenta' },
  { value: 1, label: 'Normal' },
  { value: 1.25, label: 'Rápida' },
  { value: 1.5, label: 'Muy rápida' }
]

const SIZES = [
  { value: 'small', label: 'Pequeño' },
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Grande' }
]

export default function SettingsModal({ open, onClose }) {
  const { settings, updateSettings } = useApp()
  const dialogRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    const node = dialogRef.current
    if (node) node.focus()

    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (prev && prev.focus) prev.focus()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        ref={dialogRef}
        tabIndex={-1}
      >
        <header className="modal-head">
          <h2 id="settings-title">Configuración</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Cerrar configuración"
          >
            <CloseIcon />
          </button>
        </header>

        <div className="modal-body">
          <section className="settings-group">
            <h3 className="settings-label">Modo de uso</h3>
            <div className="segmented">
              <button
                type="button"
                className={`segment ${settings.mode === 'translation' ? 'is-active' : ''}`}
                onClick={() => updateSettings({ mode: 'translation' })}
              >
                Traducción
                <small>Español → English</small>
              </button>
              <button
                type="button"
                className={`segment ${settings.mode === 'conversation' ? 'is-active' : ''}`}
                onClick={() => updateSettings({ mode: 'conversation' })}
              >
                Conversación
                <small>Detección automática es/en</small>
              </button>
            </div>
          </section>

          <section className="settings-group">
            <h3 className="settings-label">Velocidad de voz</h3>
            <div className="rate-buttons">
              {RATES.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  className={`rate-btn ${settings.speechRate === r.value ? 'is-active' : ''}`}
                  onClick={() => updateSettings({ speechRate: r.value })}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </section>

          <section className="settings-group">
            <h3 className="settings-label">Tamaño de subtítulos</h3>
            <div className="rate-buttons">
              {SIZES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  className={`rate-btn ${settings.subtitleSize === s.value ? 'is-active' : ''}`}
                  onClick={() => updateSettings({ subtitleSize: s.value })}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </section>

          <section className="settings-group">
            <label className="switch-row">
              <span>
                <strong>Reproducir traducción automáticamente</strong>
                <small>Escucharás la traducción en inglés al terminar cada frase</small>
              </span>
              <input
                type="checkbox"
                checked={settings.autoSpeak}
                onChange={(e) => updateSettings({ autoSpeak: e.target.checked })}
                className="switch"
              />
            </label>
          </section>
        </div>

        <footer className="modal-foot">
          <p className="privacy-note">
            🔒 Necesitamos acceso al micrófono para escuchar tu voz. El audio se procesa en tu
            navegador y solo se envía el texto para traducirlo. No guardamos conversaciones.
          </p>
        </footer>
      </div>
    </div>
  )
}