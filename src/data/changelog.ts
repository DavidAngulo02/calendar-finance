export type ReleaseNoteType = 'feat' | 'improve' | 'fix'

export interface ReleaseNoteItem {
  type: ReleaseNoteType
  text: string
}

export interface ReleaseEntry {
  /** Versión SemVer sincronizada con package.json y APP_CONFIG.version */
  version: string
  /** Fecha de publicación en formato YYYY-MM-DD */
  date: string
  /** Título breve de la versión */
  title: string
  /** Origen: cambio manual o mejora propuesta por la tarea automatizada diaria */
  source?: 'manual' | 'auto'
  /** Lista concisa de mejoras, funciones o correcciones */
  changes: readonly ReleaseNoteItem[]
}

/**
 * Fuente única de verdad del versionado y notas de parche de Calendar Finance.
 * Ordenado de la versión más reciente a la más antigua.
 * Este módulo no debe importar nada de src/core para evitar ciclos.
 */
export const CHANGELOG: readonly ReleaseEntry[] = [
  {
    version: '1.22.1',
    date: '2026-12-30',
    title: 'Notas de versión más visibles',
    source: 'manual',
    changes: [
      {
        type: 'improve',
        text: 'Acceso rápido a la versión en la parte superior de Bóveda, sin necesidad de desplazarse hasta abajo.',
      },
      {
        type: 'improve',
        text: 'Enlace discreto con la versión actual y acceso a las notas en la pantalla de inicio de sesión.',
      },
    ],
  },
  {
    version: '1.22.0',
    date: '2026-12-30',
    title: 'Notas de versión y control de cambios',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Panel «Notas de la versión» en Bóveda con historial de mejoras, funciones y correcciones.',
      },
      {
        type: 'improve',
        text: 'Versión unificada entre la app, package.json y el caché de la PWA (v22).',
      },
      {
        type: 'improve',
        text: 'Soporte para etiqueta «Auto» en el historial y prueba en CI que valida la sincronía de versión.',
      },
    ],
  },
  {
    version: '1.21.0',
    date: '2026-12-30',
    title: 'OCR local, multimoneda e importador CSV',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Escaneo local de recibos con Tesseract.js (sin enviar imágenes a servidores externos).',
      },
      {
        type: 'feat',
        text: 'Conversión multimoneda con tasas de respaldo offline y actualización opcional.',
      },
      {
        type: 'feat',
        text: 'Importación de estados de cuenta CSV con detección automática de duplicados.',
      },
      {
        type: 'feat',
        text: 'Metas de ahorro y sobres de presupuesto por categoría en Estadísticas.',
      },
      {
        type: 'feat',
        text: 'Desbloqueo rápido con biometría (WebAuthn) o PIN local en dispositivos confiables.',
      },
      {
        type: 'feat',
        text: 'Notificaciones Push con Supabase, atajo rápido en PWA y snapshot para widgets.',
      },
    ],
  },
  {
    version: '1.20.0',
    date: '2026-12-30',
    title: 'Registro rápido inteligente',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Entrada rápida por texto o voz para detectar monto, fecha y tipo de movimiento.',
      },
      {
        type: 'improve',
        text: 'Diagnóstico mensual local y mejor limpieza de verbos en español al interpretar notas.',
      },
    ],
  },
  {
    version: '1.19.0',
    date: '2026-12-29',
    title: 'Base modular y suite de pruebas',
    source: 'manual',
    changes: [
      {
        type: 'improve',
        text: 'Primitivas reutilizables (BottomSheet, MoneyInput, ToggleSwitch) y carga diferida de vistas.',
      },
      {
        type: 'improve',
        text: 'Pulido visual V1b en la pantalla de acceso y pruebas unitarias con Vitest.',
      },
    ],
  },
  {
    version: '1.18.0',
    date: '2026-12-29',
    title: 'Reinicio limpio de saldo',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Botón para reiniciar saldo y proyecciones desde hoy conservando pagos recurrentes.',
      },
    ],
  },
  {
    version: '1.17.0',
    date: '2026-12-25',
    title: 'Pagos únicos pasados y modo demo',
    source: 'manual',
    changes: [
      {
        type: 'fix',
        text: 'Evita volver a descontar gastos únicos pasados marcados como pagados en el divisor.',
      },
      {
        type: 'feat',
        text: 'Modo demo en 1 clic en memoria e integración continua (CI) en GitHub Actions.',
      },
    ],
  },
  {
    version: '1.16.0',
    date: '2026-12-25',
    title: 'Distribuidor de saldo',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Hoja «¿Cuánto tienes hoy?» para apartar pagos pendientes y sugerir cómo usar lo libre.',
      },
    ],
  },
  {
    version: '1.15.0',
    date: '2026-12-25',
    title: 'Rediseño V1b y Estadísticas',
    source: 'manual',
    changes: [
      {
        type: 'improve',
        text: 'Rediseño de Estadísticas, tarjeta de ahorro inteligente y lista agrupada por día.',
      },
      {
        type: 'improve',
        text: 'Hero de balance minimalista con tarjeta plegable, dock difuminado y ayudas InfoTip.',
      },
      {
        type: 'feat',
        text: 'Opción de ingreso único y opción para sumar un ingreso directo al ahorro.',
      },
    ],
  },
  {
    version: '1.14.0',
    date: '2026-12-24',
    title: 'Ahorro según estilo de vida',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Planificador de ahorro considerando despensa, transporte, salidas y antojos.',
      },
      {
        type: 'feat',
        text: 'Fecha de inicio de ahorro con prorrateo real para evitar metas irreales a mitad de mes.',
      },
    ],
  },
  {
    version: '1.13.0',
    date: '2026-12-24',
    title: 'Ingresos, ciclos y día extra',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Seguimiento de ingresos, balance neto, gráfica comparativa y proyección a 12 meses.',
      },
      {
        type: 'feat',
        text: 'Ciclos quincenal y catorcenal, ajuste por fecha (+1 día en meses de 31) y marcas de México.',
      },
      {
        type: 'fix',
        text: 'Corrección de desbordes en selectores de fecha en iOS y preservación de historial.',
      },
    ],
  },
  {
    version: '1.12.0',
    date: '2026-12-24',
    title: 'Bóveda confiable y gestos',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Recordar dispositivo confiable con clave no exportable en IndexedDB.',
      },
      {
        type: 'feat',
        text: 'Deslizar para actuar, aviso para deshacer, actualización discreta PWA y recuperación por correo.',
      },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-22',
    title: 'Lanzamiento inicial',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Calendario animado de suscripciones y gastos con cifrado Zero-Knowledge (AES-256-GCM).',
      },
      {
        type: 'improve',
        text: 'Políticas RLS endurecidas y search_path protegido en Supabase.',
      },
    ],
  },
] as const

export const CURRENT_VERSION = CHANGELOG[0].version
