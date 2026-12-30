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
  /** Título breve y comprensible para el usuario final */
  title: string
  /** Origen interno opcional (no se muestra al público) */
  source?: 'manual' | 'auto'
  /**
   * Lista concisa orientada al público general.
   * No incluyas nombres de componentes internos, librerías, pruebas, CI ni detalles de código.
   */
  changes: readonly ReleaseNoteItem[]
}

/**
 * Fuente única de verdad del versionado y notas de versión públicas de Calendar Finance.
 * Ordenado de la versión más reciente a la más antigua.
 * Este módulo no debe importar nada de src/core para evitar ciclos.
 */
export const CHANGELOG: readonly ReleaseEntry[] = [
  {
    version: '1.22.2',
    date: '2026-12-30',
    title: 'Notas de versión más claras',
    source: 'manual',
    changes: [
      {
        type: 'improve',
        text: 'Simplificamos las notas de versión con lenguaje sencillo y sin detalles técnicos internos.',
      },
    ],
  },
  {
    version: '1.22.1',
    date: '2026-12-30',
    title: 'Notas de versión más visibles',
    source: 'manual',
    changes: [
      {
        type: 'improve',
        text: 'Acceso rápido a la versión actual en la parte superior de Bóveda, sin desplazarte hasta abajo.',
      },
      {
        type: 'improve',
        text: 'Enlace discreto con la versión actual en la pantalla de inicio de sesión.',
      },
    ],
  },
  {
    version: '1.22.0',
    date: '2026-12-30',
    title: 'Historial de novedades',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Nueva sección «Notas de la versión» en Bóveda para consultar qué incluye cada actualización.',
      },
      {
        type: 'improve',
        text: 'Aviso discreto cuando hay mejoras nuevas que aún no has revisado.',
      },
    ],
  },
  {
    version: '1.21.0',
    date: '2026-12-30',
    title: 'Escaneo de recibos, multimoneda e importación',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Escaneo de recibos directo en tu dispositivo, sin enviar imágenes a servidores externos.',
      },
      {
        type: 'feat',
        text: 'Conversión automática entre monedas con respaldo sin conexión y actualización opcional.',
      },
      {
        type: 'feat',
        text: 'Importación de movimientos desde archivos CSV detectando posibles duplicados.',
      },
      {
        type: 'feat',
        text: 'Metas de ahorro y límites de presupuesto por categoría en Estadísticas.',
      },
      {
        type: 'feat',
        text: 'Desbloqueo rápido con Face ID, huella o PIN en tus dispositivos de confianza.',
      },
      {
        type: 'feat',
        text: 'Recordatorios de pago por notificación y atajo rápido para registrar movimientos.',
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
        text: 'Escribe o dicta un gasto o ingreso y la app detecta el monto, la fecha y el tipo automáticamente.',
      },
      {
        type: 'improve',
        text: 'Diagnóstico mensual más claro y mejor comprensión de frases cotidianas en español.',
      },
    ],
  },
  {
    version: '1.19.0',
    date: '2026-12-29',
    title: 'Navegación más fluida',
    source: 'manual',
    changes: [
      {
        type: 'improve',
        text: 'Pantalla de acceso más clara y controles más consistentes en toda la app.',
      },
      {
        type: 'improve',
        text: 'Carga más rápida al cambiar entre Calendario, Movimientos, Estadísticas y Bóveda.',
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
        text: 'Opción para reiniciar tu saldo y proyecciones desde hoy conservando tus pagos recurrentes.',
      },
    ],
  },
  {
    version: '1.17.0',
    date: '2026-12-25',
    title: 'Pagos únicos y modo demo',
    source: 'manual',
    changes: [
      {
        type: 'fix',
        text: 'Los gastos únicos pasados ya marcados como pagados no se vuelven a descontar al repartir tu saldo.',
      },
      {
        type: 'feat',
        text: 'Modo demo para explorar la app en un toque sin crear una cuenta.',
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
        text: 'Herramienta «¿Cuánto tienes hoy?» para apartar pagos pendientes y ver qué hacer con tu dinero libre.',
      },
    ],
  },
  {
    version: '1.15.0',
    date: '2026-12-25',
    title: 'Estadísticas y vista renovada',
    source: 'manual',
    changes: [
      {
        type: 'improve',
        text: 'Estadísticas renovadas, tarjeta de ahorro inteligente y lista de pagos agrupada por día.',
      },
      {
        type: 'improve',
        text: 'Resumen de balance más limpio, tarjeta de ahorro desplegable y ayudas contextuales «?».',
      },
      {
        type: 'feat',
        text: 'Ahora puedes registrar ingresos únicos o enviarlos directamente a tu ahorro.',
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
        text: 'Planificador de ahorro que contempla despensa, transporte, salidas y antojos.',
      },
      {
        type: 'feat',
        text: 'Elige desde cuándo empiezas a ahorrar para calcular metas reales a mitad de mes.',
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
        text: 'Control de ingresos, balance neto, gráfica comparativa y proyección anual a 12 meses.',
      },
      {
        type: 'feat',
        text: 'Ciclos quincenal y catorcenal, ajuste del día extra en meses de 31 días y logos de marcas locales.',
      },
      {
        type: 'fix',
        text: 'Correcciones de acomodo en selectores de fecha para pantallas de iPhone.',
      },
    ],
  },
  {
    version: '1.12.0',
    date: '2026-12-24',
    title: 'Dispositivos de confianza y gestos',
    source: 'manual',
    changes: [
      {
        type: 'feat',
        text: 'Recuerda tu dispositivo de confianza para entrar sin escribir siempre tu frase maestra.',
      },
      {
        type: 'feat',
        text: 'Desliza para actuar, deshaz acciones al instante, actualiza con un toque y recupera tu contraseña por correo.',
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
        text: 'Calendario animado para organizar suscripciones, gastos y recordatorios con cifrado privado.',
      },
      {
        type: 'improve',
        text: 'Protección reforzada para mantener tu información privada y aislada por cuenta.',
      },
    ],
  },
] as const

export const CURRENT_VERSION = CHANGELOG[0].version
