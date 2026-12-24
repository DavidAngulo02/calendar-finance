<div align="center">

<img src="./docs/banner.svg" alt="Calendar Finance — Calendario de Suscripciones y Gastos Zero-Knowledge E2EE" width="100%" />

<br />

<p>
  <strong>Controla tus suscripciones, fechas de pago y gastos diarios en un calendario físico con arillos, animaciones 3D y cifrado real de extremo a extremo (Zero-Knowledge).</strong>
</p>

<p>
  <img src="https://img.shields.io/badge/Autor-David_Angulo-10B981?style=flat-square&logo=github&logoColor=white" alt="Autor David Angulo" />
  <img src="https://img.shields.io/badge/Version-1.0.0-34D399?style=flat-square" alt="Version 1.0.0" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0A0B0E" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Framer_Motion-12-0055FF?style=flat-square&logo=framer&logoColor=white" alt="Framer Motion" />
  <img src="https://img.shields.io/badge/E2EE-AES--256--GCM-10B981?style=flat-square&logo=letsencrypt&logoColor=white" alt="E2EE AES-256-GCM" />
  <img src="https://img.shields.io/badge/Supabase-Free_Tier-3ECF8E?style=flat-square&logo=supabase&logoColor=052E16" alt="Supabase" />
  <img src="https://img.shields.io/badge/Vercel-Ready-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
  <img src="https://img.shields.io/badge/Licencia-All_Rights_Reserved-F43F5E?style=flat-square" alt="All Rights Reserved" />
</p>

<p>
  <a href="#-demo-animada"><strong>Demo</strong></a> ·
  <a href="#-vista-previa"><strong>Capturas</strong></a> ·
  <a href="#-características"><strong>Características</strong></a> ·
  <a href="#-arquitectura-zero-knowledge-e2ee"><strong>Seguridad E2EE</strong></a> ·
  <a href="#-arquitectura-poo-y-modular"><strong>Arquitectura</strong></a> ·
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

### Bóveda Zero-Knowledge e Inspector E2EE en vivo

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./docs/screenshots/setup-vault.png" alt="Configurar frase maestra" width="180" /><br />
      <sub><b>1. Crear bóveda</b><br />Frase maestra local</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/screenshots/recovery-key.png" alt="Llave de recuperación de 24 caracteres" width="180" /><br />
      <sub><b>2. Recovery Key</b><br />24 caracteres offline</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/screenshots/vault-e2ee.png" alt="Ajustes de Bóveda E2EE" width="180" /><br />
      <sub><b>3. Bóveda y ajustes</b><br />Huella SHA-256 y .ICS</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/screenshots/inspector-e2ee.png" alt="Inspector Zero-Knowledge en vivo" width="180" /><br />
      <sub><b>4. Inspector E2EE</b><br />Ciphertext real opaco</sub>
    </td>
  </tr>
</table>

</div>

---

## Características

- **Ingresos, egresos y balance neto** — Registra **suscripciones**, **gastos** e **ingresos** con filtro rápido **`Todo | Ingresos | Egresos`**, balance mensual en el héroe, comparativa mes actual vs. anterior y proyección acumulada a **12 meses**.
- **Ahorro sin sacrificar tu vida** — Planificador inteligente en *Stats* que descuenta tus fijos y protege **despensa, transporte, salidas sociales y antojos** (3 perfiles sugeridos o montos personalizados) para calcular cuánto ahorrar al mes, por quincena y al año, además de tu presupuesto semanal para gustos.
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
- **Funciona desde el primer segundo** — Sin variables de entorno entra en **Bóveda Local E2EE**; al agregar Supabase activa cuentas multi-tenant en la nube sin cambiar código.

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

## Arquitectura POO y modular

Toda la lógica crítica está centralizada en [`src/core/`](./src/core/index.ts) aplicando separación de responsabilidades y patrones de diseño:

```text
calendar-finance/
├── docs/                        # Banner SVG, demo GIF y capturas oficiales
├── public/                      # PWA manifest, Service Worker e iconos PNG/SVG
├── supabase/
│   └── schema.sql               # Tablas E2EE (user_vaults, encrypted_entries) + RLS
└── src/
    ├── core/
    │   ├── config/
    │   │   └── app.config.ts    # Single Source of Truth (crypto, storage, monedas, locale)
    │   ├── crypto/
    │   │   ├── CryptoEngine.ts    # Motor E2EE (PBKDF2, AES-256-GCM, Envelope, Recovery Key)
    │   │   └── DeviceKeyStore.ts  # CryptoKey no extraíble en IndexedDB (dispositivo confiable)
    │   ├── domain/
    │   │   ├── SubscriptionModel.ts  # Entidad de dominio, paymentHistory y reglas
    │   │   └── RecurrenceEngine.ts   # Motor de recurrencias (incl. quincenal/catorcenal)
    │   ├── repositories/
    │   │   ├── IVaultRepository.ts         # Contrato Repository / Strategy
    │   │   ├── SupabaseVaultRepository.ts  # Persistencia cloud multi-tenant E2EE
    │   │   ├── LocalVaultRepository.ts     # Persistencia local cifrada
    │   │   └── VaultRepositoryFactory.ts   # Factory según entorno
    │   └── services/
    │       ├── VaultService.ts           # Facade que orquesta CryptoEngine + Repository
    │       ├── StatsService.ts           # KPIs, comparativa, duplicados y proyección 12 meses
    │       ├── SavingsPlannerService.ts  # Algoritmo de ahorro según estilo de vida
    │       ├── NotificationService.ts    # Recordatorios locales Zero-Knowledge
    │       ├── IcsExportService.ts       # Exportador .ics con alarmas VALARM
    │       └── CsvExportService.ts       # Exportador .csv para Excel / Google Sheets
    ├── hooks/
    │   └── useVault.ts          # Controlador React delgado conectado a VaultService
    ├── data/
    │   └── catalog.ts           # Catálogo de 41+ marcas (incl. MX), emojis y datos demo
    ├── components/              # UI animada (SpiralCalendar, EntryModal, StatsView, SmartSavingsCard…)
    ├── types/                   # Tipos TypeScript compartidos
    └── App.tsx                  # Shell principal, filtros y navegación móvil
```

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

---

## Roadmap

- [x] Calendario físico con arillos y animación *flip 3D*
- [x] 41+ íconos de marcas SVG (incl. México: Meli+, ViX, Telcel, Telmex, Izzi, Totalplay, CFE, BBVA, Nu) + emojis
- [x] Arquitectura Zero-Knowledge E2EE (`PBKDF2 600k` + `AES-256-GCM`) y dispositivo confiable (IndexedDB)
- [x] Arquitectura POO modular centralizada (`src/core/`)
- [x] Ingresos, balance neto, gráfica comparativa y proyección acumulada a 12 meses
- [x] Frecuencias quincenal y catorcenal (14d) + ajuste de monto real por fecha (`+1 día` en mes de 31)
- [x] Algoritmo **Ahorro sin sacrificar tu vida** (despensa, transporte, salidas sociales y antojos)
- [x] Filtro rápido en calendario (`Todo | Ingresos | Egresos`)
- [x] Comparativa mes actual vs. anterior y detección automática de cobros duplicados
- [x] Presupuesto mensual y meta de ahorro con alertas visuales
- [x] Selector de color de acento (5 paletas)
- [x] Exportación `.ics`, **`.csv` (Excel/Sheets)** y respaldos cifrados `.json`
- [x] UX móvil (swipe, Deshacer, drag-to-dismiss, actualización discreta PWA y shortcuts)
- [ ] Conversión automática multimoneda (tipo de cambio)
- [ ] Widgets nativos / accesos rápidos de pantalla de bloqueo

---

## Licencia

**Todos los derechos reservados — Copyright © 2026 David Angulo (`@DavidAngulo02`).**  
Consulta el archivo [`LICENSE`](./LICENSE) para más detalles.

---

<div align="center">
  <sub>Hecho por <a href="https://github.com/DavidAngulo02"><strong>David Angulo (@DavidAngulo02)</strong></a> · <strong>Calendar Finance</strong></sub>
</div>
