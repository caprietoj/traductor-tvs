export const LANGS = {
  es: {
    code: 'es',
    bcp47: 'es-ES',
    label: 'Español',
    short: 'ES',
    flag: '🇪🇸'
  },
  en: {
    code: 'en',
    bcp47: 'en-US',
    label: 'English',
    short: 'EN',
    flag: '🇺🇸'
  }
}

export const DEFAULT_SETTINGS = {
  autoSpeak: false, // reproducir la traducción automáticamente
  speechRate: 1, // velocidad de voz 0.5 - 2
  subtitleSize: 'normal', // 'small' | 'normal' | 'large'
  mode: 'translation' // 'translation' | 'conversation'
}

export const STORAGE_KEY = 'tvs.settings.v1'

export function getStorage() {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function loadSettings() {
  const storage = getStorage()
  if (!storage) return { ...DEFAULT_SETTINGS }
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings) {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // almacenamiento no disponible; lo ignoramos silenciosamente
  }
}

export function buildLangPair(source, target, mode) {
  if (mode === 'conversation') {
    return {
      mode: 'auto',
      recog: 'es', // el reconocimiento continuo detecta; empezamos en es
      alternate: 'en'
    }
  }
  return { mode: 'fixed', source, target }
}