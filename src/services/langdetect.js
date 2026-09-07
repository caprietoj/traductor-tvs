const SPANISH_STOPWORDS = [
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'y', 'o', 'pero', 'porque', 'que',
  'de', 'del', 'en', 'a', 'al', 'con', 'por', 'para', 'no', 'si', 'es', 'está', 'estan',
  'me', 'te', 'se', 'nos', 'lo', 'mi', 'tu', 'su', 'cómo', 'qué', 'quién', 'cuándo', 'dónde',
  'hablo', 'habla', 'quiero', 'puedo', 'puedes', 'estoy', 'buenos', 'buenas', 'hola', 'gracias',
  'por', 'favor', 'mañana', 'hoy', 'ayer', 'cuánto', 'porque', 'entonces'
]

const ENGLISH_STOPWORDS = [
  'the', 'and', 'but', 'because', 'of', 'to', 'for', 'with', 'from', 'this', 'that', 'it',
  'is', 'are', 'was', 'were', 'i', 'you', 'he', 'she', 'we', 'they', 'my', 'your', 'his',
  'her', 'do', 'does', 'did', 'can', 'could', 'would', 'will', 'want', 'need', 'please',
  'hello', 'thanks', 'morning', 'today', 'yesterday', 'what', 'where', 'when', 'who', 'how',
  'good', 'very'
]

const SPANISH_ACCENT_PATTERN = /[áéíóúñü¿¡´]/

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[¿?¡!.,;:"'“”\-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

/**
 * Detección heurística de idioma es/en.
 * @returns {'es'|'en'} el idioma detectado
 */
export function detectLanguage(text) {
  const tokens = tokenize(text)
  if (tokens.length === 0) return 'es'

  let esScore = 0
  let enScore = 0

  for (const token of tokens) {
    if (SPANISH_STOPWORDS.includes(token)) esScore += 2
    if (ENGLISH_STOPWORDS.includes(token)) enScore += 2
    if (SPANISH_ACCENT_PATTERN.test(token)) esScore += 1

    const clean = token.replace(/[áéíóúüñ]/, (m) => {
      const map = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u', ñ: 'n' }
      return map[m]
    })
    if (clean.length > 4 && clean === token && !SPANISH_STOPWORDS.includes(token)) enScore += 1
  }

  if (esScore === enScore) {
    return SPANISH_ACCENT_PATTERN.test(text) ? 'es' : 'en'
  }
  return esScore > enScore ? 'es' : 'en'
}