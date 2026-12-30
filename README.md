<div align="center">

<img src="./docs/banner.svg" alt="Calendar Finance — Calendario de Suscripciones y Gastos Zero-Knowledge E2EE" width="100%" />

<br />

<p>
  <strong>Controla tus suscripciones, gastos e ingresos en un calendario físico con arillos, animaciones 3D, ahorro inteligente y cifrado real de extremo a extremo (Zero-Knowledge).</strong>
</p>

<p>
  <a href="https://calendar-finance-liart.vercel.app"><img src="https://img.shields.io/badge/App_en_vivo-calendar--finance-10B981?style=for-the-badge&logo=vercel&logoColor=white" alt="Abrir Calendar Finance en vivo" /></a>
</p>

<p>
  <a href="https://github.com/DavidAngulo02/calendar-finance/actions/workflows/ci.yml"><img src="https://github.com/DavidAngulo02/calendar-finance/actions/workflows/ci.yml/badge.svg" alt="CI Build" /></a>
  <img src="https://img.shields.io/badge/Autor-David_Angulo-10B981?style=flat-square&logo=github&logoColor=white" alt="Autor David Angulo" />
  <img src="https://img.shields.io/badge/Version-1.22.2-34D399?style=flat-square" alt="Version 1.22.2" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0A0B0E" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Framer_Motion-12-0055FF?style=flat-square&logo=framer&logoColor=white" alt="Framer Motion" />
  <img src="https://img.shields.io/badge/E2EE-AES--256--GCM-10B981?style=flat-square&logo=letsencrypt&logoColor=white" alt="E2EE AES-256-GCM" />
  <img src="https://img.shields.io/badge/Supabase-Free_Tier-3ECF8E?style=flat-square&logo=supabase&logoColor=052E16" alt="Supabase" />
  <img src="https://img.shields.io/badge/Vercel-Live-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
  <img src="https://img.shields.io/badge/Licencia-All_Rights_Reserved-F43F5E?style=flat-square" alt="All Rights Reserved" />
</p>

<p>
  <a href="#-demo-animada"><strong>Demo</strong></a> ·
  <a href="#-vista-previa"><strong>Capturas</strong></a> ·
  <a href="#-características"><strong>Características</strong></a> ·
  <a href="#-arquitectura-zero-knowledge-e2ee"><strong>Seguridad E2EE</strong></a> ·
  <a href="#-arquitectura-de-alto-nivel"><strong>Arquitectura</strong></a> ·
  <a href="#-despliegue-gratis-supabase--vercel"><strong>Despliegue</strong></a>
</p>

</div>

---

## Por qué lo construí

Quería una app para llevar todas mis **suscripciones y gastos recurrentes** en un calendario visual e interactivo —tan fluida en **iPhone y Android** como una app nativa—, pero con **privacidad real**: que ni el servidor ni la base de datos puedan ver jamás en qué gasto ni cuánto pago.

---

## Demo animada

<div align="center">
  <img src="./docs/demo.gif" alt="Demo animada de Calendar Finance — flip 3D entre meses, modal de emojis y estadísticas" width="310" style="border-radius: 24px;" />
  <br />
  <sub>Transición <i>page-flip 3D</i> entre meses, contador héroe animado, selector de marcas/emojis y estadísticas en tiempo real.</sub>
</div>

---

## Vista previa

> Diseñada **dark-first (OLED)** e instalable como app nativa (**PWA**) en **iPhone** y **Android**, con soporte opcional de modo claro.

<div align="center">

### Calendario principal, cambio de mes y estadísticas

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/screenshots/calendar-dark.png" alt="Calendario principal Modo Oscuro" width="230" /><br />
      <sub><b>Calendario principal</b><br />Arillos metálicos, íconos y contador animado</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/calendar-next-month.png" alt="Cambio de mes Enero 2027" width="230" /><br />
      <sub><b>Cambio de mes (flip 3D)</b><br />Botón <i>Hoy</i> y lista sincronizada</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/stats.png" alt="Estadísticas y proyección" width="230" /><br />
      <sub><b>Estadísticas</b><br />Promedio mensual, anual y 6 meses</sub>
    </td>
  </tr>
</table>

### Catálogo de marcas y gastos con emojis

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/modal-brands.png" alt="Selector de marcas SVG" width="235" /><br />
      <sub><b>32+ plataformas integradas (SVG offline)</b><br />Netflix, Spotify, ChatGPT, Claude, Figma, Dropbox, iCloud+…</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/modal-emojis.png" alt="Selector de emojis y colores" width="235" /><br />
      <sub><b>Gastos generales con emojis</b><br />Renta, luz, internet, súper, gimnasio, gasolina, tarjeta…</sub>
    </td>
  </tr>
</table>

### Bóveda Zero-Knowledge e Inspector E2EE *(bóveda de demostración)*

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./docs/screenshots/setup-vault.png" alt="Configurar frase maestra" width="180" /><br />
      <sub><b>1. Crear bóveda</b><br />Frase maestra local</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/screenshots/recovery-key.png" alt="Llave de recuperación de ejemplo" width="180" /><br />
      <sub><b>2. Recovery Key</b><br />24 caracteres (demo)</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/screenshots/vault-e2ee.png" alt="Ajustes de Bóveda E2EE" width="180" /><br />
      <sub><b>3. Bóveda y ajustes</b><br />Huella SHA-256 y .ICS</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/screenshots/inspector-e2ee.png" alt="Inspector Zero-Knowledge en vivo" width="180" /><br />
      <sub><b>4. Inspector E2EE</b><br />Ciphertext opaco (demo)</sub>
    </td>
  </tr>
</table>

</div>

---

## Características

- **Ingresos, egresos y balance neto** — Registra **suscripciones**, **gastos** e **ingresos** (recurrentes o de pago único) con filtro rápido **`Todo | Ingresos | Egresos`**, balance mensual en el héroe, movimientos **agrupados por día** con neto diario, comparativa mes actual vs. anterior y proyección acumulada a **12 meses**.
- **Repartidor de saldo (*Money Splitter*)** — Ingresa tu saldo actual y la app reparte automáticamente cuánto apartar para pagos pendientes, ahorro y libre para gastar, evitando descontar dos veces pagos únicos ya cubiertos.
- **Ahorro sin sacrificar tu vida** — Planificador inteligente en *Stats* que descuenta tus fijos y protege **despensa, transporte, salidas sociales y antojos** (3 perfiles sugeridos o montos personalizados) con prorrateo real desde la fecha de inicio de ahorro.
- **Cuentas multi-tenant y recuperación de contraseña** — Registro, inicio de sesión y flujo de *«¿Olvidaste tu contraseña?»* por correo electrónico, totalmente separado de la frase maestra E2EE para preservar el cifrado Zero-Knowledge.
- **Calendario físico animado** — Tarjeta con arillos metálicos, perforaciones y transición *page-flip 3D* al cambiar de mes (con flechas o gesto *swipe* en móvil).
- **Contador héroe con física spring** — El balance o total pendiente del mes se anima suavemente al navegar, agregar movimientos o marcar pagos como pagados/recibidos.
- **Ajuste de monto real por fecha (incluyendo día extra 31)** — Ideal para quincenas de meses de 31 días, horas extras o recibos variables. Toca el monto desde el detalle del día (o el badge **`+1 día · Ajustar`**) para guardar el depósito exacto en `paymentHistory` sin alterar tus demás fechas.
- **41+ marcas vectoriales integradas (sin CDNs externos)** — Streaming, IA, cloud y servicios de **México**: Netflix, Prime Video, Disney+, Max, YouTube Premium, Apple TV+, Apple Music, Crunchyroll, Twitch, Paramount+, Spotify, Audible, **Meli+**, **ViX**, **Telcel**, **Telmex**, **Izzi**, **Totalplay**, **CFE**, **BBVA**, **Nu**, ChatGPT, Claude, Notion, Figma, Adobe CC, Microsoft 365, Slack, Zoom, iCloud+, Google One, Dropbox, GitHub, Vercel, Supabase, 1Password, Xbox, PlayStation, Nintendo, Uber One y Duolingo.
- **Gastos e ingresos con emojis y colores personalizados** — Catálogo por categoría más selector de emoji libre y paleta de colores.
- **Temas y color de acento personalizable** — Modo oscuro (OLED) / claro + 5 colores de acento (**Esmeralda, Cielo, Violeta, Ámbar y Rosa**).
- **Presupuesto mensual, meta de ahorro y duplicados** — Barras de progreso con alertas visuales (80% ámbar / >100% rojo) y detección automática de posibles cobros duplicados.
- **UX móvil fluida** — Deslizar filas para marcar/eliminar, **Deshacer** con toast, *drag-to-dismiss* en modales, marcar todos los pendientes del día, búsqueda con contadores y duplicar movimientos.
- **Agrupación inteligente por día** — Si 2 o más movimientos caen el mismo día, se apilan visualmente con badge `+N` y abren una hoja de detalle al tocar.
- **Recordatorios y exportaciones 100% privados** — Notificaciones locales evaluadas en el dispositivo, exportación **`.ics`** con alarmas `VALARM` para Apple/Google Calendar, **CSV / Excel** (UTF-8 BOM) y respaldo cifrado portátil **`.json`**.
- **Multimoneda y multi-ciclo** — `MXN`, `USD`, `EUR`, `COP`, `ARS`, `CLP`, `PEN`, `GBP` con ciclos **mensual, quincenal, catorcenal (14d), semanal, trimestral, anual y pago único**.
- **Dispositivo confiable + PWA moderna** — Opción de recordar el navegador con `CryptoKey` **no extraíble** en IndexedDB, aviso discreto de actualización (*Service Worker*), **shortcuts** de pantalla de inicio (`Nuevo gasto`, `Nuevo ingreso`, `Estadísticas`) y soporte `safe-area-inset` para iPhone y Android.
- **Funciona desde el primer segundo (Demo en 1 clic)** — Incluye **«Probar demo sin crear cuenta»** en memoria (con cifrado `AES-256-GCM` real e Inspector E2EE activo, sin tocar Supabase ni crear datos basura), **Bóveda Local E2EE** sin variables de entorno y **Supabase multi-tenant** al conectar el backend.

---

## Arquitectura Zero-Knowledge (E2EE)

En **Calendar Finance**, el servidor **nunca** conoce tus suscripciones, montos, notas, categorías, fechas ni íconos. Todo se cifra en el navegador con la **Web Crypto API** nativa antes de salir del dispositivo.

```mermaid
flowchart LR
    A["Frase Maestra<br/>(solo en tu dispositivo)"] -->|"PBKDF2-SHA256<br/>600,000 iter + salt 32B"| B["KEK<br/>(llave envolvente)"]
    R["Recovery Key<br/>(24 caracteres)"] -->|"PBKDF2-SHA256<br/>600,000 iter + salt 32B"| BR["KEK Recuperación"]
    B -->|"AES-256-GCM wrap"| D["DEK aleatoria 256-bit"]
    BR -->|"AES-256-GCM wrap"| D
    D -->|"Cifra cada entrada<br/>con IV único 12B"| C["Ciphertext opaco Base64"]
    C -->|"RLS auth.uid() = user_id"| S[("Supabase Postgres<br/>(nunca ve texto plano)")]
```

| Propiedad criptográfica | Implementación |
|---|---|
| **Algoritmo simétrico** | `AES-256-GCM` autenticado |
| **Derivación de llave (KDF)** | `PBKDF2-HMAC-SHA256` con **600,000 iteraciones** |
| **Salts y Nonces** | `salt` único de **32 bytes** por usuario · `IV` aleatorio de **12 bytes** por escritura |
| **Envelope Encryption** | La `DEK` cifra los datos; cambiar la frase maestra solo re-envuelve la `DEK` |
| **Aislamiento multi-tenant** | Políticas **Row Level Security (RLS)** en [`supabase/schema.sql`](./supabase/schema.sql) |
| **Transparencia** | **Inspector E2EE** integrado para ver en vivo exactamente qué almacena el servidor |

---

## Arquitectura de alto nivel

El proyecto sigue una arquitectura modular orientada a objetos (**POO**) separando interfaz, lógica de dominio, cifrado y persistencia:

| Capa | Patrón / Rol | Responsabilidad |
|---|---|---|
| **Configuración** | *Single Source of Truth* | Parámetros criptográficos, monedas, ciclos y locale centralizados. |
| **Motor Criptográfico** | Encapsulación (`Web Crypto API` + `IndexedDB`) | Derivación `PBKDF2`, cifrado `AES-256-GCM`, *Envelope Encryption*, `Recovery Key` y llave no extraíble para dispositivo confiable. |
| **Dominio** | *Domain Model* & Motor de recurrencias | Validación de entradas, historial de montos reales por fecha y recurrencias (mensual, quincenal, catorcenal, semanal, trimestral, anual y única). |
| **Repositorios** | *Repository / Strategy / Factory* | Intercambio transparente entre **Supabase multi-tenant** y **Bóveda Local**. |
| **Servicios** | *Facade* | Orquestación de bóveda, autenticación/recuperación, métricas, ahorro inteligente, repartidor de saldo, alertas y exportaciones (`.ics`, `.csv`, `.json`). |
| **Presentación** | React + Hooks + Framer Motion | Componentes animados con ayudas contextuales (*InfoTip*), *swipe*, *Deshacer* y aviso de actualización PWA. |

> **Para revisión técnica / reclutadores:** puedes abrir directamente las 5 piezas clave de `src/core/` y el esquema SQL en [`supabase/schema.sql`](./supabase/schema.sql) (multi-tenancy, RLS con `(select auth.uid()) = user_id` y funciones con `search_path = ''`):
> - [`CryptoEngine.ts`](./src/core/crypto/CryptoEngine.ts) — `PBKDF2-SHA256` (600,000 iter.), `AES-256-GCM`, *Envelope Encryption* y *Recovery Key*.
> - [`VaultService.ts`](./src/core/services/VaultService.ts) — *Facade* que orquesta cifrado, autenticación, dispositivo confiable y sincronización.
> - [`VaultRepositoryFactory.ts`](./src/core/repositories/VaultRepositoryFactory.ts) — *Factory / Strategy* entre Supabase multi-tenant y Bóveda Local.
> - [`RecurrenceEngine.ts`](./src/core/domain/RecurrenceEngine.ts) — motor de recurrencias y ajuste de montos reales por fecha.
> - [`SavingsPlannerService.ts`](./src/core/services/SavingsPlannerService.ts) — planificador de ahorro inteligente con prorrateo real (junto con [`MoneyAdvisorService.ts`](./src/core/services/MoneyAdvisorService.ts)).

### Decisiones de ingeniería

- **¿Por qué Zero-Knowledge (E2EE) con Envelope Encryption?** — Si la base de datos fuera comprometida, solo expondría blobs `AES-256-GCM` opacos. Al separar la `DEK` de la frase maestra (`PBKDF2 600k`), cambiar la contraseña o usar la `Recovery Key` no requiere re-cifrar cada registro.
- **¿Por qué SPA (Vite) + PWA en lugar de SSR?** — Garantiza por diseño que ningún dato financiero en texto plano pase jamás por un servidor intermedio, ofrece arranques instantáneos en iPhone/Android y funciona offline con *Service Worker*.
- **¿Por qué `Repository / Strategy` + `Facade`?** — Permite intercambiar Supabase cloud, bóveda local cifrada y el modo demo en memoria manteniendo intacta la UI y las reglas de dominio.
- **¿Por qué RLS endurecida en Postgres?** — Defensa en profundidad: aunque los datos ya van cifrados, cada usuario solo puede acceder a sus propias filas (`(select auth.uid()) = user_id`).

---

## Inicio rápido local

```bash
git clone https://github.com/DavidAngulo02/calendar-finance.git
cd calendar-finance
npm install
npm run dev
```

Abre `http://localhost:5173` *(usa `localhost`, ya que los navegadores exigen `localhost` o `HTTPS` para `crypto.subtle`)*.

---

## Despliegue gratis (Supabase + Vercel)

### 1. Configurar Supabase (Free Tier)
1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. En **SQL Editor**, ejecuta completo [`supabase/schema.sql`](./supabase/schema.sql).
3. En **Authentication → Providers → Email**, deja activo Email/Password.
4. En **Project Settings → API**, copia `Project URL` y `anon public key`.

### 2. Variables de entorno
Copia `.env.example` a `.env.local` (para desarrollo) y agrégalas también en **Vercel → Settings → Environment Variables**:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_anon_public_key
```

### 3. Desplegar en Vercel (Free Tier)
1. Importa [`DavidAngulo02/calendar-finance`](https://github.com/DavidAngulo02/calendar-finance) en [vercel.com](https://vercel.com) (preset **Vite**, `vercel.json` ya está listo).
2. Haz **Deploy** y agrega tu URL `https://tu-app.vercel.app` en Supabase → **Authentication → URL Configuration**.

### 4. Configurar correos con Brevo (Custom SMTP gratis)
El SMTP integrado de Supabase **solo envía a miembros de tu organización** y tiene un límite de **2 correos por hora** en todo el proyecto. Para que cualquier usuario pueda confirmar su cuenta o restablecer su contraseña (hasta **300 correos/día gratis**, sin dominio propio):

1. Crea una cuenta gratuita en [brevo.com](https://www.brevo.com) y verifica tu correo remitente en **Senders, Domains & Dedicated IPs → Senders**.
2. En **SMTP & API → SMTP**, copia tu `Login` y genera una `SMTP Key`.
3. En **Supabase → Authentication → Emails → SMTP Settings**, activa **Enable Custom SMTP** y completa:
   - **Host:** `smtp-relay.brevo.com`
   - **Port:** `587`
   - **Username:** tu `Login` SMTP de Brevo
   - **Password:** tu `SMTP Key` de Brevo *(nunca la pongas en `.env` ni en Vercel)*
   - **Sender email:** tu correo verificado en Brevo
   - **Sender name:** `Calendar Finance`
4. En **Supabase → Authentication → URL Configuration**, confirma que tu URL de producción (`https://tu-app.vercel.app`) esté en **Site URL** y en **Redirect URLs**.

### 5. Instalar en iPhone o Android
- **iPhone (Safari):** botón **Compartir** → **Agregar a pantalla de inicio**.
- **Android (Chrome):** menú **⋮** → **Instalar aplicación**.

### 6. Notificaciones Push opcionales con Supabase (sin Google Cloud)
1. Ejecuta el bloque `push_subscriptions` de [`supabase/schema.sql`](./supabase/schema.sql) en el **SQL Editor** de Supabase.
2. Agrega `VITE_FIREBASE_VAPID_KEY` (tu llave pública VAPID) en **Vercel**.
3. Despliega la Edge Function [`supabase/functions/send-daily-push/index.ts`](./supabase/functions/send-daily-push/index.ts) y configura los secretos `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` y `CRON_SECRET`.
4. Para accesos rápidos y widgets (Scriptable iOS / KWGT Android / futuro Capacitor), consulta [`docs/WIDGETS_Y_ATAJOS.md`](./docs/WIDGETS_Y_ATAJOS.md).

---

## Roadmap

- [x] Calendario físico con arillos y animación *flip 3D*
- [x] 41+ íconos de marcas SVG (incl. México: Meli+, ViX, Telcel, Telmex, Izzi, Totalplay, CFE, BBVA, Nu) + emojis
- [x] Arquitectura Zero-Knowledge E2EE (`PBKDF2 600k` + `AES-256-GCM`) y dispositivo confiable (IndexedDB)
- [x] Desbloqueo rápido local en dispositivos confiables (**Face ID / Touch ID / Huella vía WebAuthn** o **PIN de 4–6 dígitos**)
- [x] Arquitectura POO modular centralizada (`src/core/`)
- [x] Ingresos, balance neto, gráfica comparativa y proyección acumulada a 12 meses
- [x] Frecuencias quincenal y catorcenal (14d) + ajuste de monto real por fecha (`+1 día` en mes de 31)
- [x] Algoritmo **Ahorro sin sacrificar tu vida** (con prorrateo desde fecha de inicio)
- [x] **Metas de ahorro separadas** (con abonos rápidos) y **topes mensuales por categoría (sobres)**
- [x] Repartidor de saldo actual y pagos pendientes (*Money Splitter*)
- [x] **Registro rápido inteligente 100% local**: texto en español, dictado por voz (`es-MX`), Chrome Built-in AI opcional y **OCR local de tickets (`tesseract.js` WASM)** sin enviar datos a la nube
- [x] **Conversión multimoneda** (offline por defecto + actualización pública opcional)
- [x] **Importador CSV / estados de cuenta bancarios** (con detección de duplicados)
- [x] Movimientos agrupados por día con neto diario y ayudas contextuales (`InfoTip`)
- [x] Modo **Demo en 1 clic** en memoria (sin crear cuenta) + CI automático (GitHub Actions Node 24)
- [x] Recuperación de contraseña de acceso por correo (separada de la bóveda E2EE)
- [x] Filtro rápido en calendario (`Todo | Ingresos | Egresos`)
- [x] Comparativa mes actual vs. anterior y detección automática de cobros duplicados
- [x] Presupuesto mensual y meta de ahorro con alertas visuales
- [x] Selector de color de acento (5 paletas)
- [x] Exportación `.ics`, **`.csv` (Excel/Sheets)**, respaldos cifrados `.json` y **JSON para widgets (Scriptable/KWGT)**
- [x] UX móvil (swipe, Deshacer, drag-to-dismiss, actualización discreta PWA y shortcut `Registro rápido`)
- [x] Tabla y Edge Function de Web Push en Supabase (Zero-Knowledge, sin Google Cloud)
- [ ] Widgets nativos de pantalla de bloqueo (requiere wrapper nativo Capacitor / WidgetKit / Glance)

---

## Licencia

**Todos los derechos reservados — Copyright © 2026 David Angulo (`@DavidAngulo02`).**  
Consulta el archivo [`LICENSE`](./LICENSE) para más detalles.

---

<div align="center">
  <sub>Hecho por <a href="https://github.com/DavidAngulo02"><strong>David Angulo (@DavidAngulo02)</strong></a> · <strong>Calendar Finance</strong></sub>
  <!-- Añade aquí tu LinkedIn y correo profesional si deseas mostrarlos al pie -->
</div>
