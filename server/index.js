import express from 'express'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import https from 'node:https'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT = path.join(__dirname, '..')
const DIST = path.join(ROOT, 'dist')

const app = express()
app.use(express.json())

const CERT_FILE = path.join(ROOT, 'certs', 'cert.pem')
const KEY_FILE = path.join(ROOT, 'certs', 'key.pem')
const hasCerts = fs.existsSync(CERT_FILE) && fs.existsSync(KEY_FILE)

const PORT = process.env.PORT || 4000
const HOST = process.env.HOST || '0.0.0.0'

function getLanUrls(port) {
  const interfaces = os.networkInterfaces()
  const urls = []
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        urls.push({ name, address: iface.address })
      }
    }
  }
  return urls
}

/**
 * Proveedores de traducción gratuitos, sin clave de API.
 * Cadena con fallback automático.
 */

async function translateWithGoogleFree(text, source, target) {
  const url = new URL('https://translate.googleapis.com/translate_a/single')
  url.searchParams.set('client', 'gtx')
  url.searchParams.set('sl', source)
  url.searchParams.set('tl', target)
  url.searchParams.set('dt', 't')
  url.searchParams.set('q', text)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)

  let res
  try {
    res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    })
  } catch (err) {
    clearTimeout(timer)
    if (err.name === 'AbortError') throw new Error('Tiempo de espera agotado en Google Translate')
    throw err
  }
  clearTimeout(timer)

  if (!res.ok) throw new Error(`Google Translate respondió ${res.status}`)

  const data = await res.json()
  const segments = Array.isArray(data) ? data[0] : null
  if (!segments) throw new Error('Google Translate devolvió una respuesta vacía')

  const translated = segments.map((seg) => seg && seg[0]).filter(Boolean).join('')
  if (!translated) throw new Error('Google Translate devolvió una respuesta vacía')

  return translated
}

async function translateWithMyMemory(text, source, target) {
  const url = new URL('https://api.mymemory.translated.net/get')
  url.searchParams.set('q', text)
  url.searchParams.set('langpair', `${source}|${target}`)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)

  let res
  try {
    res = await fetch(url.toString(), { signal: controller.signal })
  } catch (err) {
    clearTimeout(timer)
    if (err.name === 'AbortError') throw new Error('Tiempo de espera agotado en MyMemory')
    throw err
  }
  clearTimeout(timer)

  if (!res.ok) throw new Error(`MyMemory respondió ${res.status}`)

  const data = await res.json()
  const translated = data?.responseData?.translatedText
  if (!translated) throw new Error('MyMemory devolvió una respuesta vacía')

  if (/QUERY LENGTH|INVALID|TOO MANY REQUESTS|MYMEMORY WARNING/i.test(translated)) {
    throw new Error('MyMemory no pudo traducir el texto')
  }

  return translated
}

const providerChain = [
  { id: 'google', fn: translateWithGoogleFree },
  { id: 'mymemory', fn: translateWithMyMemory }
]

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, providers: providerChain.map((p) => p.id) })
})

app.get('/api/status', (_req, res) => {
  res.json({
    providers: providerChain.map((p) => p.id),
    free: true,
    message:
      'Traducción 100% gratuita, sin clave de API. Proveedor principal: Google Translate (gratuito) con respaldo MyMemory.'
  })
})

app.post('/api/translate', async (req, res) => {
  const { text, source, target } = req.body || {}

  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Se requiere el campo "text".' })
  }
  if (!source || !target) {
    return res.status(400).json({ error: 'Se requieren los campos "source" y "target".' })
  }

  const trimmed = text.trim()
  if (!trimmed) {
    return res.status(400).json({ error: 'El texto está vacío.' })
  }

  let lastError = null
  for (const provider of providerChain) {
    try {
      const translated = await provider.fn(trimmed, source, target)
      return res.json({ translatedText: translated, provider: provider.id })
    } catch (err) {
      lastError = err
    }
  }

  return res.status(502).json({
    error:
      'Los servicios de traducción gratuitos no están disponibles en este momento. Inténtalo de nuevo.',
    detail: lastError && lastError.message
  })
})

// Servir la app React compilada si existe la build de producción.
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { index: 'index.html' }))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST, 'index.html'))
  })
}

const scheme = hasCerts ? 'https' : 'http'
const server = hasCerts
  ? https.createServer(
      { cert: fs.readFileSync(CERT_FILE), key: fs.readFileSync(KEY_FILE) },
      app
    )
  : app

server.listen(PORT, HOST, () => {
  console.log(`[Traductor TVS] servidor escuchando en ${scheme}://localhost:${PORT}`)
  console.log('[Traductor TVS] traducción 100% gratuita, sin clave de API.')
  providerChain.forEach((p) => console.log(`  - ${p.id}`))
  if (hasCerts) {
    console.log('[Traductor TVS] HTTPS activo ✅ (micrófono disponible desde el celular)')
  } else {
    console.log('[Traductor TVS] HTTPS desactivado: genera certificados con "npm run cert:create"')
  }
  console.log('[Traductor TVS] accede desde tu celular (misma red Wi-Fi):')
  const urls = getLanUrls(PORT)
  if (urls.length) urls.forEach((u) => console.log(`  ${scheme}://${u.address}:${PORT}  (${u.name})`))
  else console.log('  (no se detectó ninguna interfaz de red local)')
})