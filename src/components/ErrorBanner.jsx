import React from 'react'
import { useApp } from '../state/AppContext.jsx'

export default function ErrorBanner() {
  const { error, retry } = useApp()
  if (!error) return null

  return (
    <div className="error-banner" role="alert">
      <div className="error-banner-icon" aria-hidden="true">
        !
      </div>
      <div className="error-banner-content">
        <strong>Algo salió mal</strong>
        <span>{error}</span>
      </div>
      <button type="button" className="error-retry" onClick={retry}>
        Reintentar
      </button>
    </div>
  )
}