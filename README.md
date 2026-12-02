# Traductor TVS

App web en **React** para traducir conversaciones en tiempo real (Español ⇄ English), inspirada en la experiencia de Google Traductor.

```
Micrófono → reconocimiento de voz → texto en español → traducción → texto en inglés → voz opcional
```

## Funcionalidades

- 🎙️ Conversación continua con Web Speech API (sessiones continuas + reinicio automático).
- 🪧 Subtítulos en tiempo real: resultados parciales mientras hablas, finales al terminar la frase.
- 🔄 Traducción por frases con estado claro: *Escuchando… → Traduciendo… → Traducido*.
- 🌍 Traducción bidireccional (Español↔English) y modo **Conversación** con detección automática de idioma.
- 🔊 Síntesis de voz (TTS) encolada, sin solapamientos; velocidad configurable.
- 📋 Copiar, reproducir nuevamente y limpiar conversación.
- ⚙️ Ajustes: modo de uso, velocidad de voz, tamaño de subtítulos, auto-voz.
- 🧹 Historial de sesión únicamente; no se almacenan conversaciones.

## Requisitos

- Node.js 18+ 
- Navegador con **Chrome o Edge** para el reconocimiento de voz.

## Arranque

### Desarrollo (dos procesos con Vite + API Express)

```bash
npm install
npm run dev
```

- Frontend (Vite): https://localhost:5173 — los `/api/*` se proxyan al backend.
- Backend (Express): https://localhost:4000

### Producción (un solo puerto)

```bash
npm run build
npm start
```

Abre **https://localhost:4000**: Express sirve el `dist/` y la API de traducción.

> Si no hay certificados (`certs/`), los enlaces serán `http://`. Para el micrófono en el celular se necesita HTPS (ver abajo).

## 📱 Acceso desde el celular (misma red)

1. **Genera los certificados HTTPS** (una sola vez, y de nuevo si cambia tu IP):

   ```bash
   npm run cert:create
   ```

   Requiere `tools/mkcert.exe` (se usa mkcert para firmar con una CA local) y reiniciar el servidor.

2. **Instala la CA en tu celular** para que confíe en el sitio. El archivo es `certs/rootCA.pem` (envíatelo por WhatsApp/Drive/cable):

   - **Android**: Ajustes → Seguridad → Cifrado y credenciales → Instalar un certificado → Certificado de CA → selecciona `rootCA.pem`.
   - **iPhone/iPad**: abre `rootCA.pem` en Safari → instala el perfil en *Ajustes → Perfil descargado* → tras instalarlo ve a *Ajustes → General → Información → Ajustes de confianza de certificados* y activa **Confianza total**.

3. **Arranca la app** (`npm run dev` o `npm start`) y abre en el celular la URL que imprime la consola, por ejemplo:

   ```
   https://172.16.1.100:5173   (desarrollo, Vite)
   https://172.16.1.100:4000   (producción, Express)
   ```

4. Si el celular sigue sin cargar, permite Node en el **Firewall de Windows** (como administrador):

   ```
   netsh advfirewall firewall add rule name="Traductor TVS 4000" dir=in action=allow protocol=TCP localport=4000
   netsh advfirewall firewall add rule name="Traductor TVS 5173" dir=in action=allow protocol=TCP localport=5173
   ```

   > El micrófono (Web Speech API) solo funciona en contextos seguros (HTTPS o `localhost`). Por eso se genera el certificado con `npm run cert:create`; en `http://IP` la app se ve pero el micrófono no se activa.

## Traducción (gratuita, sin clave)

El backend expone `POST /api/translate` con cadena de proveedores gratuitos:

1. **Google Translate** (endpoint web gratuito, sin clave).
2. **MyMemory** (respaldo).

## Arquitectura

```
server/index.js              # API Express + proxy de traducción + estáticos
src/
  services/
    config.js                # idiomas, ajustes, persistencia
    speech.js                # reconocimiento de voz continuo (Web Speech API)
    translation.js           # cliente de /api/translate
    speechSynthesis.js       # TTS encolado (evita solapamientos)
    langdetect.js            # detección heurística es/en
  state/AppContext.jsx       # estado global: conversación, pipeline, ajustes
  components/
    Header.jsx               # selectores de idioma + intercambio + ajustes
    ConversationArea.jsx     # área de burbujas + scroll automático
    MessageBubble.jsx        # burbuja original/traducción, fases, acciones
    MainButton.jsx           # botón grande Iniciar/Detener + pulso
    ControlsBar.jsx          # voz automática, micrófono, limpiar
    SettingsModal.jsx        # modo, velocidad, tamaño, auto-voz
    ErrorBanner.jsx          # errores legibles + reintentar
    Icons.jsx                # iconos SVG locales
```

## Privacidad

El audio se procesa localmente (Web Speech API). Solo el texto se envía al proxy de traducción. El historial es solo de sesión y se limpia al recargar o con el botón 🗑️.

## Licencia

Distribuido bajo la licencia [MIT](LICENSE).
