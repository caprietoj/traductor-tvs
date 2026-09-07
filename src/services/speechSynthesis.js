const VOICE_CHANGE_WAIT_MS = 6

let voicesCache = []
let listenedVoices = new Set()
let currentUtterance = null
let pendingQueue = []
let isSpeaking = false
let voicesChangedListener = null

function loadVoices() {
  if (!('speechSynthesis' in window)) return []
  const voices = window.speechSynthesis.getVoices()
  voicesCache = voices
  return voices
}

function onVoicesChanged() {
  voicesCache = window.speechSynthesis.getVoices()
  if (voicesChangedListener) voicesChangedListener(voicesCache)
}

function getModifiedVoices(langPrefix) {
  if (!voicesCache.length) loadVoices()
  const match = voicesCache.filter(
    (v) => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(langPrefix.toLowerCase())
  )
  return match
}

function pickVoice(langCode) {
  const langPrefix = langCode.split('-')[0]
  const preferred = getModifiedVoices(langPrefix)

  const google = preferred.find((v) => /Google/i.test(v.name))
  if (google) return google
  const natural = preferred.find((v) => /natural|neural|online/i.test(v.name))
  if (natural) return natural
  return preferred.find((v) => /^[A-Za-z]{2}-[A-Za-z]{2}/.test(v.lang)) || preferred[0]
}

export function getSpeakSupport() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function subscribeVoices(listener) {
  if (!getSpeakSupport()) return () => {}
  voicesChangedListener = listener
  loadVoices()
  window.speechSynthesis.onvoiceschanged = onVoicesChanged
  return () => {
    voicesChangedListener = null
    window.speechSynthesis.onvoiceschanged = null
  }
}

export function playSpeech(text, lang, rate, onDone) {
  if (!getSpeakSupport() || !text) return false
  if (!window.speechSynthesis.speaking) {
    // speak() a veces no ha terminado de "limpiar" el gesto del usuario.
    window.speechSynthesis.cancel()
  }

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = lang
  utterance.rate = rate
  const voice = pickVoice(lang)
  if (voice) utterance.voice = voice
  utterance.onend = () => {
    currentUtterance = null
    maybeNext()
    onDone?.()
  }
  utterance.onerror = () => {
    currentUtterance = null
    maybeNext()
    onDone?.()
  }

  pendingQueue.push({ utterance, onDone })

  if (isSpeaking) return true

  isSpeaking = true
  const next = () => {
    if (!pendingQueue.length) {
      isSpeaking = false
      if (onDone) onDone()
      return
    }
    const item = pendingQueue.shift()
    currentUtterance = item.utterance
    window.speechSynthesis.speak(item.utterance)
  }
  window.setTimeout(next, VOICE_CHANGE_WAIT_MS)
  return true
}

function maybeNext() {
  if (!isSpeaking) return
  window.setTimeout(() => {
    if (pendingQueue.length) {
      const item = pendingQueue.shift()
      currentUtterance = item.utterance
      window.speechSynthesis.speak(item.utterance)
    } else {
      isSpeaking = false
    }
  }, 60)
}

export function stopSpeech() {
  if (!getSpeakSupport()) return
  pendingQueue = []
  currentUtterance = null
  isSpeaking = false
  window.speechSynthesis.cancel()
}

export function isSpeakingNow() {
  return getSpeakSupport() && (isSpeaking || window.speechSynthesis.speaking)
}

export { getModifiedVoices }