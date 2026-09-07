import React, { useEffect, useRef } from 'react'
import { useApp } from '../state/AppContext.jsx'
import { LANGS } from '../services/config.js'
import MessageBubble from './MessageBubble.jsx'
import { MicIcon } from './Icons.jsx'

export default function ConversationArea() {
  const { conversation, provisional, isListening, status, sourceLang, settings } = useApp()
  const scrollRef = useRef(null)
  const likeRef = useRef(false)

  const sourceInfo = LANGS[sourceLang] || LANGS.es

  useEffect(() => {
    if (likeRef.current) {
      const el = scrollRef.current
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    }
  }, [conversation, provisional])

  useEffect(() => {
    likeRef.current = true
  }, [])

  const liveLabel = isListening ? 'Escuchando…' : status === 'translating' ? 'Traduciendo…' : ''

  return (
    <div className="conversation-area">
      {conversation.length === 0 && !provisional ? (
        <div className="empty-state">
          <div className="empty-icon">
            <MicIcon size={40} />
          </div>
          <h2 className="empty-title">Presiona el micrófono para comenzar</h2>
          <p className="empty-text">
            Habla en <strong>{sourceInfo.label}</strong> y verás la traducción al instante debajo
            de cada frase.
          </p>
        </div>
      ) : (
        <div className="conversation-scroll" ref={scrollRef}>
          <div className={`conversation-list subtitle-size-${settings.subtitleSize}`}>
            {conversation.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}

            {provisional && (
              <div className={`provisional ${isListening ? 'is-live' : ''}`}>
                <div className="provisional-head">
                  <span>{liveLabel || 'Escuchando…'}</span>
                  <span className="provisional-live-dot" aria-hidden="true" />
                </div>
                <p className="provisional-text">{provisional.text}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}