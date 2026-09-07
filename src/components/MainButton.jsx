import React from 'react'
import { useApp } from '../state/AppContext.jsx'
import { MicIcon, PauseIcon, SpinnerIcon } from './Icons.jsx'

export default function MainButton() {
  const { isListening, isStarting, toggle, start, error } = useApp()

  let content
  if (isStarting) {
    content = (
      <>
        <SpinnerIcon size={24} />
        <span>Iniciando…</span>
      </>
    )
  } else if (isListening) {
    content = (
      <>
        <PauseIcon size={24} />
        <span>Detener</span>
      </>
    )
  } else {
    content = (
      <>
        <MicIcon size={24} />
        <span>Iniciar conversación</span>
      </>
    )
  }

  const handleClick = () => {
    if (error) start()
    else toggle()
  }

  return (
    <div className="main-control">
      <button
        type="button"
        className={`main-button ${isListening ? 'is-listening' : ''} ${isStarting ? 'is-starting' : ''}`}
        onClick={handleClick}
        aria-label={isListening ? 'Detener conversación' : 'Iniciar conversación'}
      >
        {content}
      </button>
      {isListening && <span className="pulse-ring" aria-hidden="true" />}
    </div>
  )
}