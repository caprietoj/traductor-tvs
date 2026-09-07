import React, { useState } from 'react'
import Header from './components/Header.jsx'
import ConversationArea from './components/ConversationArea.jsx'
import MainButton from './components/MainButton.jsx'
import ControlsBar from './components/ControlsBar.jsx'
import SettingsModal from './components/SettingsModal.jsx'
import ErrorBanner from './components/ErrorBanner.jsx'
import { useApp } from './state/AppContext.jsx'

export default function App() {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { supported } = useApp()

  return (
    <div className="app-shell">
      <Header onOpenSettings={() => setSettingsOpen(true)} />

      {!supported && (
        <div className="browser-warning" role="alert">
          <strong>Navegador no compatible</strong> — El reconocimiento de voz necesita Chrome,
          Edge o Safari. Usa uno de estos navegadores para traducir con tu voz.
        </div>
      )}

      <ErrorBanner />
      <ConversationArea />

      <footer className="app-footer">
        <ControlsBar />
        <MainButton />
        <p className="privacy-hint">🔒 Necesitas permitir el acceso al micrófono para traducir tu voz.</p>
      </footer>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}