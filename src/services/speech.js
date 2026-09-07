const SUPPORTED_RESTART_MS = 350
const MAX_RESTART_DELAY_MS = 3000

let recognitionRef = null

function getRecognition() {
  const W = window
  const Ctor =
    W.SpeechRecognition ||
    W.webkitSpeechRecognition ||
    W.msSpeechRecognition ||
    W.mozSpeechRecognition
  if (!Ctor) return null
  return new Ctor()
}

function normalizeError(event) {
  const code = event && event.error
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return { code, message: 'El micrófono no está disponible o el acceso fue denegado. Revisa los permisos del navegador.' }
    case 'audio-capture':
      return { code, message: 'No se encontró ningún micrófono en este dispositivo.' }
    case 'network':
      return { code, message: 'Error de red en el reconocimiento de voz. Comprueba tu conexión a internet.' }
    case 'aborted':
      return { code, message: 'El reconocimiento de voz se detuvo.' }
    case 'no-speech':
      return { code, message: 'No se detectó voz. Intenta hablar de nuevo.' }
    case 'language-not-supported':
      return { code, message: 'El idioma de reconocimiento no es compatible con tu navegador.' }
    case 'audio-request':
      return { code, message: 'No se pudo acceder al micrófono.' }
    case 'busy':
      return { code, message: 'El reconocimiento de voz está ocupado. Inténtalo de nuevo.' }
    default:
      return { code, message: 'El reconocimiento de voz no está disponible en este momento.' }
  }
}

/**
 * Activa el reconocimiento de voz continuo (Web Speech API).
 * No debe crearse bajo el estado "bloqueado" de Chrome: por eso se fuerza
 * a crear una nueva instancia incluso tras un permiso denegado.
 */
function setupRecognition(handlers) {
  const recognition = getRecognition()
  if (!recognition) {
    handlers.onError?.({
      code: 'unsupported',
      message:
        'Tu navegador no soporta el reconocimiento de voz. Prueba con Chrome o Edge.'
    })
    return null
  }

  recognition.lang = handlers.lang || 'es-ES'
  recognition.continuous = true
  recognition.interimResults = true
  recognition.maxAlternatives = 1

  let restartTimer = null
  let wantsRestart = true

  const scheduleRestart = () => {
    if (!wantsRestart) return
    clearTimeout(restartTimer)
    // Escalada moderada para no machacar la CPU si el navegador corta seguido.
    restartTimer = setTimeout(() => {
      if (!wantsRestart) return
      try {
        recognition.start()
      } catch (_err) {
        // ignora: ya estaba corriendo o en transición
      }
    }, SUPPORTED_RESTART_MS)
  }

  recognition.onstart = () => {
    handlers.onStatus?.('starting')
    handlers.onStart?.()
  }

  recognition.onspeechstart = () => {
    handlers.onSpeaking?.()
  }

  recognition.onspeechend = () => {
    handlers.onIdle?.()
  }

  recognition.onresult = (event) => {
    let interim = ''
    let finalText = ''
    let isFinal = false

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i]
      const transcript = result[0]?.transcript || ''
      if (result.isFinal) {
        finalText += transcript
        isFinal = true
      } else {
        interim += transcript
      }
    }

    if (interim.trim()) {
      handlers.onInterim?.(interim)
    }
    if (isFinal && finalText.trim()) {
      handlers.onFinal?.(finalText)
    }
  }

  recognition.onerror = (event) => {
    // 'no-speech' es normal en sesión continua: se reintenta solo.
    if (event.error === 'no-speech') {
      scheduleRestart()
      return
    }
    // 'aborted' ocurre al parar manualmente; no es un error real.
    if (event.error === 'aborted') {
      handlers.onStatus?.('stopped')
      return
    }

    const normalized = normalizeError(event)
    handlers.onError?.(normalized)

    const retryable = ['network', 'audio-capture', 'service-not-allowed']
    if (retryable.includes(event.error) && wantsRestart) {
      // forzar una instancia nueva (Chrome bloquea reintentar la misma)
      try {
        recognition.stop()
      } catch (_err) {
        /* noop */
      }
      scheduleRestart()
    } else {
      // Error definitivo (permiso denegado, etc.): detener el reintento automático.
      wantsRestart = false
      clearTimeout(restartTimer)
      try {
        recognition.abort()
      } catch (_err) {
        /* noop */
      }
    }
  }

  recognition.onend = () => {
    handlers.onStatus?.('ended')
    if (wantsRestart) {
      handlers.onAutoRestart?.()
      scheduleRestart()
    } else {
      handlers.onEnd?.()
    }
  }

  const wrappedStart = () => {
    wantsRestart = true
    clearTimeout(restartTimer)
    try {
      recognition.start()
    } catch (err) {
      // Chrome lanza InvalidStateError si start() se llama dos veces seguidas.
      if (err && err.name === 'InvalidStateError') return
      handlers.onError?.({
        code: 'start-failed',
        message: 'No se pudo iniciar el reconocimiento de voz.'
      })
    }
  }

  const stop = () => {
    wantsRestart = false
    clearTimeout(restartTimer)
    try {
      recognition.stop()
    } catch (_err) {
      /* noop */
    }
  }

  const abort = () => {
    wantsRestart = false
    clearTimeout(restartTimer)
    try {
      recognition.abort()
    } catch (_err) {
      /* noop */
    }
  }

  const setLang = (lang) => {
    if (recognition) recognition.lang = lang
  }

  const isRunning = () => wantsRestart

  return { start: wrappedStart, stop, abort, setLang, isRunning }
}

export function createSpeechRecognizer(handlers) {
  return setupRecognition(handlers || {})
}

export function getSpeechRecognitionSupport() {
  return typeof window !== 'undefined' && !!getRecognition()
}

export { recognitionRef }