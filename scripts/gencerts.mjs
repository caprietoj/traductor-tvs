/**
 * Genera certificados locales firmados por la CA de mkcert para servir HTTPS
 * y que el micrófono funcione desde el celular en la misma red.
 *
 * Uso: node scripts/gencerts.mjs
 * Requiere: el binario de mkcert en tools/mkcert.exe (o MKCERT_BIN).
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..')
const CERTS_DIR = path.join(ROOT, 'certs')
const MKCERT_BIN = process.env.MKCERT_BIN || path.join(ROOT, 'tools', 'mkcert.exe')

function lanAddresses() {
  const result = new Set()
  const ifaces = os.networkInterfaces()
  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal && iface.address !== '0.0.0.0') {
        result.add(iface.address)
      }
    }
  }
  return [...result]
}

if (!fs.existsSync(MKCERT_BIN)) {
  console.error(
    `No se encontró mkcert en ${MKCERT_BIN}.\nDescárgalo de https://github.com/FiloSottile/mkcert/releases y ponlo en tools/mkcert.exe, o define MKCERT_BIN.`
  )
  process.exit(1)
}

console.log('[certs] instalando CA local de mkcert en el sistema…')
try {
  execFileSync(MKCERT_BIN, ['-install'], { stdio: 'inherit' })
} catch (err) {
  console.error('[certs] Error al instalar la CA (¿se requiere permiso de administrador?):', err.message)
  process.exit(1)
}

fs.mkdirSync(CERTS_DIR, { recursive: true })

const names = ['localhost', '127.0.0.1', ...lanAddresses()]
console.log(`[certs] generando certificado para: ${names.join(', ')}`)
execFileSync(
  MKCERT_BIN,
  ['-cert-file', path.join(CERTS_DIR, 'cert.pem'), '-key-file', path.join(CERTS_DIR, 'key.pem'), ...names],
  { stdio: 'inherit' }
)

let caSearch
const mkcertHome = process.env.MKCERT_HOME
if (mkcertHome) {
  caSearch = [path.join(mkcertHome, 'rootCA.pem')]
} else if (process.platform === 'win32') {
  caSearch = [
    path.join(process.env.LOCALAPPDATA || os.homedir(), 'mkcert', 'rootCA.pem'),
    path.join(os.homedir(), '.local', 'share', 'mkcert', 'rootCA.pem')
  ]
} else {
  caSearch = [path.join(os.homedir(), '.local', 'share', 'mkcert', 'rootCA.pem')]
}
const caPath = caSearch.find((p) => fs.existsSync(p))
if (caPath) {
  const copy = path.join(CERTS_DIR, 'rootCA.pem')
  fs.copyFileSync(caPath, copy)
  console.log(`[certs] CA copiada a ${copy} — instálala en tu celular para confiar en el sitio.`)
}

console.log('[certs] listo. Reinicia el servidor ("npm run dev" o "npm start").')