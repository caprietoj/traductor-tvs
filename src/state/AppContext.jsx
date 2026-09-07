import React, {
  createContext,
  useContext,
  useReducer,
  useRef,
  useState,
  useEffect,
  useCallback
} from 'react'
import {
  LANGS,
  loadSettings,
  saveSettings
} from '../services/config.js'
import { translateText, TranslationError } from '../services/translation.js'
import { createSpeechRecognizer, getSpeechRecognitionSupport } from '../services/speech.js'
import {
  playSpeech,
  stopSpeech,
  getSpeakSupport,
  subscribeVoices
} from '../services/speechSynthesis.js'
import { detectLanguage } from '../services/langdetect.js'

const AppContext = createContext(null)

const initialState = {
  isListening: false,
  isStarting: false,
  status: 'idle', // idle | listening | processing | translating | error
  error: null,
  conversation: [],
  provisional: null,
  speakingId: null
}

function reducer(state, action) {
  switch (action.type) {
    case 'START_LISTENING': {
      return { ...state, isStarting: true, status: 'listening', error: null }
    }
    case 'LISTENING_STARTED': {
      return { ...state, isListening: true, isStarting: false, status: 'listening', error: null }
    }
    case 'STOP_LISTENING': {
      return { ...state, isListening: false, isStarting: false, status: 'idle' }
    }
    case 'SET_STATUS': {
      return { ...state, status: action.status }
    }
    case 'SET_ERROR': {
      return {
        ...state,
        isListening: false,
        isStarting: false,
        status: 'error',
        error: action.error
      }
    }
    case 'CLEAR_ERROR': {
      return { ...state, error: null, status: 'idle' }
    }
    case 'PROVISIONAL_UPDATE': {
      return { ...state, provisional: action.provisional }
    }
    case 'PROVISIONAL_CLEAR': {
      return { ...state, provisional: null }
    }
    case 'ADD_MESSAGE': {
      const exists = state.conversation.some((m) => m.id === action.message.id)
      if (exists) return state
      return { ...state, conversation: [...state.conversation, action.message] }
    }
    case 'UPDATE_MESSAGE': {
      return {
        ...state,
        conversation: state.conversation.map((m) =>
          m.id === action.id ? { ...m, ...action.patch } : m
        )
      }
    }
    case 'CLEAR_CONVERSATION': {
      return {
        ...state,
        conversation: [],
        provisional: null,
        speakingId: null,
        status: state.isListening ? 'listening' : 'idle'
      }
    }
    case 'SET_SPEAKING': {
      return { ...state, speakingId: action.id || null }
    }
    default:
      return state
  }
}

function createMessageId() {
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

function detectedToTarget(lang) {
  return lang === 'es' ? 'en' : 'es'
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  // ---- ajustes (persistidos en localStorage) ----
  const [settings, setSettings] = useState(() => loadSettings())
  const settingsRef = useRef(settings)

  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  // ---- refs espejo de estado ----
  const isListeningRef = useRef(false)
  const sessionActiveRef = useRef(false)
  const recognitionRef = useRef(null)
  const autoDetectRef = useRef(buildAutoDetect(settings))
  const lastFinalRef = useRef(null)
  const DUPLICATE_WINDOW_MS = 1500
  const voiceUnsubRef = useRef(null)

  useEffect(() => {
    isListeningRef.current = state.isListening
  }, [state.isListening])

  // ---- suscripción a voces del sistema ----
  useEffect(() => {
    const unsub = subscribeVoices(() => {})
    voiceUnsubRef.current = unsub
    return () => {
      if (voiceUnsubRef.current) voiceUnsubRef.current()
      if (recognitionRef.current) recognitionRef.current.abort()
      stopSpeech()
    }
  }, [])

  // ---- arranque / detención del reconocimiento ----
  const startRecognition = useCallback(
    (recogLang, handlers) => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch (_err) {
          /* noop */
        }
        recognitionRef.current = null
      }
      const recognizer = createSpeechRecognizer({
        lang: recogLang,
        onInterim: handlers.onInterim,
        onFinal: handlers.onFinal,
        onStart: () => dispatch({ type: 'LISTENING_STARTED' }),
        onStatus: () => {},
        onEnd: () => {
          /* el recognizer reintenta solo en modo continuo */
        },
        onError: (err) => {
          if (!sessionActiveRef.current) return
          dispatch({ type: 'SET_ERROR', error: err.message })
        }
      })
      recognitionRef.current = recognizer
      return recognizer
    },
    []
  )

  const speakTranslation = useCallback((text, lang) => {
    if (!getSpeakSupport() || !text) return
    playSpeech(text, lang, settingsRef.current.speechRate)
  }, [])

  // ---- pipeline de traducción ----
  const processTranslation = useCallback(
    async (message) => {
      const { id, text, lang } = message

      dispatch({ type: 'SET_STATUS', status: 'translating' })
      dispatch({ type: 'UPDATE_MESSAGE', id, patch: { phase: 'translating' } })

      const pair = autoDetectRef.current
      let source = lang
      let target = 'en'

      if (pair.mode === 'auto') {
        const detected = detectLanguage(text)
        source = detected
        target = detectedToTarget(detected)
        dispatch({ type: 'UPDATE_MESSAGE', id, patch: { lang: detected } })
      } else {
        source = pair.source
        target = pair.target
      }

      try {
        const translated = await translateText({ text, source, target })
        dispatch({
          type: 'UPDATE_MESSAGE',
          id,
          patch: { translatedText: translated, phase: 'done', error: null }
        })

        // Reproducción automática opcional, encolada (no solapa).
        if (settingsRef.current.autoSpeak) {
          speakTranslation(translated, LANGS[target].bcp47)
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return
        const messageText =
          err instanceof TranslationError
            ? err.message
            : 'No se pudo traducir el texto. Inténtalo de nuevo.'
        dispatch({
          type: 'UPDATE_MESSAGE',
          id,
          patch: { phase: 'error', error: messageText }
        })
      } finally {
        dispatch({ type: 'SET_STATUS', status: isListeningRef.current ? 'listening' : 'idle' })
      }
    },
    [speakTranslation]
  )

  // ---- resultado final de reconocimiento -> mensaje ----
  const handleFinalTranscript = useCallback(
    (text) => {
      const trimmed = text.trim()
      if (!trimmed) return
      const now = Date.now()
      const last = lastFinalRef.current
      if (last && last.text === trimmed && now - last.ts < DUPLICATE_WINDOW_MS) return
      lastFinalRef.current = { text: trimmed, ts: now }

      const id = createMessageId()
      const pair = autoDetectRef.current

      const message = {
        id,
        text,
        lang: pair.mode === 'auto' ? 'auto' : pair.source,
        translatedText: null,
        phase: 'received',
        timestamp: Date.now(),
        error: null,
        provider: null
      }

      dispatch({ type: 'PROVISIONAL_CLEAR' })
      dispatch({ type: 'ADD_MESSAGE', message })
      processTranslation(message)
    },
    [processTranslation]
  )

  // ---- resultado parcial ----
  const handleInterimTranscript = useCallback((text) => {
    const trimmed = text.trim()
    if (!trimmed) {
      dispatch({ type: 'PROVISIONAL_CLEAR' })
      return
    }
    dispatch({
      type: 'PROVISIONAL_UPDATE',
      provisional: { text: trimmed, startedAt: Date.now() }
    })
  }, [])

  // ---- métodos expuestos ----
  const start = useCallback(async () => {
    if (!getSpeechRecognitionSupport()) {
      dispatch({
        type: 'SET_ERROR',
        error: 'Tu navegador no soporta el reconocimiento de voz. Prueba con Chrome o Edge.'
      })
      return
    }

    dispatch({ type: 'START_LISTENING' })
    sessionActiveRef.current = true

    const mode = settingsRef.current.mode
    let recogLang = LANGS.es.bcp47
    if (mode === 'conversation') {
      autoDetectRef.current = { mode: 'auto' }
    } else {
      const source = settingsRef.current.source || 'es'
      const target = settingsRef.current.target || 'en'
      autoDetectRef.current = { mode: 'fixed', source, target }
      recogLang = LANGS[source].bcp47
    }

    const recognizer = startRecognition(recogLang, {
      onInterim: handleInterimTranscript,
      onFinal: handleFinalTranscript
    })

    if (!recognizer) {
      dispatch({
        type: 'SET_ERROR',
        error: 'No se pudo iniciar el reconocimiento de voz. Prueba con Chrome o Edge.'
      })
      return
    }

    recognizer.start()
  }, [startRecognition, handleInterimTranscript, handleFinalTranscript])

  const stop = useCallback(() => {
    sessionActiveRef.current = false
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    stopSpeech()
    dispatch({ type: 'PROVISIONAL_CLEAR' })
    dispatch({ type: 'STOP_LISTENING' })
  }, [])

  const toggle = useCallback(() => {
    if (isListeningRef.current) stop()
    else start()
  }, [start, stop])

  const retry = useCallback(() => {
    dispatch({ type: 'CLEAR_ERROR' })
    start()
  }, [start])

  const clearConversation = useCallback(() => {
    stopSpeech()
    dispatch({ type: 'CLEAR_CONVERSATION' })
  }, [])

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      settingsRef.current = next
      saveSettings(next)
      return next
    })
    if (patch.autoSpeak === false) stopSpeech()
  }, [])

  const swapLanguages = useCallback(() => {
    stopSpeech()
    setSettings((prev) => {
      const source = prev.source === 'es' ? 'en' : 'es'
      const target = prev.target === 'en' ? 'es' : 'en'
      const next = { ...prev, source, target }
      settingsRef.current = next
      autoDetectRef.current = { mode: 'fixed', source, target }
      saveSettings(next)
      return next
    })
  }, [])

  const replayTranslation = useCallback((message) => {
    if (!message || !message.translatedText) return
    const pair = autoDetectRef.current
    const target = pair.mode === 'auto' ? detectedToTarget(message.lang) : pair.target
    dispatch({ type: 'SET_SPEAKING', id: message.id })
    playSpeech(message.translatedText, LANGS[target].bcp47, settingsRef.current.speechRate, () => {
      dispatch({ type: 'SET_SPEAKING', id: null })
    })
  }, [])

  const value = {
    ...state,
    settings,
    supported: getSpeechRecognitionSupport(),
    speakSupported: getSpeakSupport(),
    start,
    stop,
    toggle,
    retry,
    clearConversation,
    updateSettings,
    swapLanguages,
    replayTranslation,
    sourceLang: settings.source || 'es',
    targetLang: settings.target || 'en'
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  return useContext(AppContext)
}

function buildAutoDetect(settings) {
  if (settings.mode === 'conversation') {
    return { mode: 'auto' }
  }
  return { mode: 'fixed', source: settings.source || 'es', target: settings.target || 'en' }
}

export function useConversation() {
  return useApp()
}