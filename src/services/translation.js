const SUPPORTED = ['en', 'es']

export class TranslationError extends Error {
  constructor(message, retryable = true) {
    super(message)
    this.retryable = retryable
    this.name = 'TranslationError'
  }
}

export function normalizeLang(code) {
  const base = String(code || '').split('-')[0].toLowerCase()
  return SUPPORTED.includes(base) ? base : undefined
}

function isNetworkError(err) {
  if (!err) return true
  return (
    (typeof TypeError !== 'undefined' && err instanceof TypeError) ||
    /fetch|network|failed|load/i.test(err.message || '')
  )
}

export async function translateText({ text, source, target, signal }) {
  let res
  try {
    res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, source, target }),
      signal
    })
  } catch (err) {
    if (err && err.name === 'AbortError') throw err
    throw new TranslationError(
      'No se pudo conectar con el servicio de traducción. Comprueba tu conexión a internet.',
      true
    )
  }

  if (res.status === 502) {
    throw new TranslationError(
      'El servicio de traducción está temporalmente no disponible. Inténtalo de nuevo en unos segundos.',
      true
    )
  }

  let data
  try {
    data = await res.json()
  } catch (err) {
    throw new TranslationError('El servicio de traducción devolvió una respuesta inválida.', true)
  }

  if (!res.ok) {
    throw new TranslationError(
      data?.error || 'No se pudo traducir el texto. Inténtalo de nuevo.',
      true
    )
  }

  const translated = data?.translatedText
  if (!translated || !translated.trim()) {
    throw new TranslationError(
      'El servicio no devolvió ninguna traducción. Inténtalo de nuevo.',
      true
    )
  }

  return translated.trim()
}

export { isNetworkError }