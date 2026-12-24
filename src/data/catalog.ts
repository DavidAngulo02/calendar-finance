import type { BillingCycle, CurrencyCode, EntryKind, SubscriptionEntry } from '../types'
import { toDateStr } from '../lib/dates'

export interface BrandDefinition {
  id: string
  name: string
  category: string
  color: string
  defaultAmount?: number
  defaultCycle?: BillingCycle
  keywords: string[]
}

export interface EmojiPreset {
  emoji: string
  label: string
  category: string
  color: string
  defaultKind?: EntryKind
}

export const CATEGORIES = [
  'Streaming',
  'Música',
  'IA & Productividad',
  'Nube & Dev',
  'Gaming',
  'Hogar & Servicios',
  'Comida & Súper',
  'Transporte',
  'Salud & Gym',
  'Finanzas',
  'Educación',
  'Compras',
  'Mascotas',
  'Viajes',
  'Otros',
] as const

export const INCOME_CATEGORIES = [
  'Salario',
  'Freelance',
  'Negocio',
  'Inversiones',
  'Renta cobrada',
  'Bono',
  'Reembolso',
  'Otros ingresos',
] as const

export const INCOME_EMOJI_PRESETS: EmojiPreset[] = [
  { emoji: '💼', label: 'Salario / Nómina', category: 'Salario', color: '#10B981', defaultKind: 'income' },
  { emoji: '💻', label: 'Freelance', category: 'Freelance', color: '#059669', defaultKind: 'income' },
  { emoji: '🏪', label: 'Ventas / Negocio', category: 'Negocio', color: '#14B8A6', defaultKind: 'income' },
  { emoji: '📈', label: 'Rendimientos', category: 'Inversiones', color: '#0D9488', defaultKind: 'income' },
  { emoji: '🪙', label: 'Dividendos', category: 'Inversiones', color: '#0891B2', defaultKind: 'income' },
  { emoji: '💵', label: 'Pago recibido', category: 'Otros ingresos', color: '#16A34A', defaultKind: 'income' },
  { emoji: '🎁', label: 'Bono / Aguinaldo', category: 'Bono', color: '#22C55E', defaultKind: 'income' },
  { emoji: '🏠', label: 'Renta cobrada', category: 'Renta cobrada', color: '#0EA5E9', defaultKind: 'income' },
  { emoji: '🔄', label: 'Reembolso', category: 'Reembolso', color: '#06B6D4', defaultKind: 'income' },
  { emoji: '🤝', label: 'Comisión', category: 'Negocio', color: '#10B981', defaultKind: 'income' },
  { emoji: '💳', label: 'Cashback', category: 'Reembolso', color: '#0F766E', defaultKind: 'income' },
  { emoji: '🎓', label: 'Beca / Apoyo', category: 'Otros ingresos', color: '#0284C7', defaultKind: 'income' },
]

export const BRAND_CATALOG: BrandDefinition[] = [
  // Streaming
  { id: 'netflix', name: 'Netflix', category: 'Streaming', color: '#141414', defaultAmount: 219, defaultCycle: 'monthly', keywords: ['video', 'peliculas', 'series'] },
  { id: 'prime', name: 'Prime Video', category: 'Streaming', color: '#00A8E1', defaultAmount: 99, defaultCycle: 'monthly', keywords: ['amazon', 'video'] },
  { id: 'disney', name: 'Disney+', category: 'Streaming', color: '#0A1E5E', defaultAmount: 219, defaultCycle: 'monthly', keywords: ['disney', 'marvel', 'star'] },
  { id: 'max', name: 'Max', category: 'Streaming', color: '#002BE7', defaultAmount: 199, defaultCycle: 'monthly', keywords: ['hbo', 'video', 'series'] },
  { id: 'youtube', name: 'YouTube Premium', category: 'Streaming', color: '#FF0000', defaultAmount: 159, defaultCycle: 'monthly', keywords: ['yt', 'video', 'musica'] },
  { id: 'appletv', name: 'Apple TV+', category: 'Streaming', color: '#1C1C1E', defaultAmount: 129, defaultCycle: 'monthly', keywords: ['apple', 'tv'] },
  { id: 'crunchyroll', name: 'Crunchyroll', category: 'Streaming', color: '#F47521', defaultAmount: 119, defaultCycle: 'monthly', keywords: ['anime'] },
  { id: 'twitch', name: 'Twitch', category: 'Streaming', color: '#9146FF', defaultAmount: 85, defaultCycle: 'monthly', keywords: ['stream', 'gaming'] },
  { id: 'paramount', name: 'Paramount+', category: 'Streaming', color: '#0064FF', defaultAmount: 109, defaultCycle: 'monthly', keywords: ['video'] },

  // Música
  { id: 'spotify', name: 'Spotify', category: 'Música', color: '#1DB954', defaultAmount: 129, defaultCycle: 'monthly', keywords: ['musica', 'podcast', 'audio'] },
  { id: 'applemusic', name: 'Apple Music', category: 'Música', color: '#FA243C', defaultAmount: 129, defaultCycle: 'monthly', keywords: ['apple', 'musica'] },
  { id: 'audible', name: 'Audible', category: 'Música', color: '#F8991D', defaultAmount: 199, defaultCycle: 'monthly', keywords: ['audiolibros', 'amazon'] },

  // IA & Productividad
  { id: 'chatgpt', name: 'ChatGPT Plus', category: 'IA & Productividad', color: '#10A37F', defaultAmount: 399, defaultCycle: 'monthly', keywords: ['openai', 'ai', 'ia', 'gpt'] },
  { id: 'claude', name: 'Claude Pro', category: 'IA & Productividad', color: '#D97757', defaultAmount: 399, defaultCycle: 'monthly', keywords: ['anthropic', 'ai', 'ia'] },
  { id: 'notion', name: 'Notion', category: 'IA & Productividad', color: '#191919', defaultAmount: 199, defaultCycle: 'monthly', keywords: ['notas', 'docs'] },
  { id: 'figma', name: 'Figma', category: 'IA & Productividad', color: '#1E1E1E', defaultAmount: 299, defaultCycle: 'monthly', keywords: ['diseño', 'ui', 'ux'] },
  { id: 'adobe', name: 'Adobe CC', category: 'IA & Productividad', color: '#FF0000', defaultAmount: 650, defaultCycle: 'monthly', keywords: ['photoshop', 'illustrator', 'premiere'] },
  { id: 'microsoft', name: 'Microsoft 365', category: 'IA & Productividad', color: '#0078D4', defaultAmount: 169, defaultCycle: 'monthly', keywords: ['office', 'word', 'excel'] },
  { id: 'slack', name: 'Slack', category: 'IA & Productividad', color: '#4A154B', defaultAmount: 150, defaultCycle: 'monthly', keywords: ['chat', 'trabajo'] },
  { id: 'zoom', name: 'Zoom', category: 'IA & Productividad', color: '#2D8CFF', defaultAmount: 299, defaultCycle: 'monthly', keywords: ['reuniones', 'video'] },

  // Nube & Dev
  { id: 'icloud', name: 'iCloud+', category: 'Nube & Dev', color: '#1F8CF0', defaultAmount: 49, defaultCycle: 'monthly', keywords: ['apple', 'almacenamiento', 'fotos'] },
  { id: 'googleone', name: 'Google One', category: 'Nube & Dev', color: '#1F2937', defaultAmount: 49, defaultCycle: 'monthly', keywords: ['drive', 'fotos', 'google'] },
  { id: 'dropbox', name: 'Dropbox', category: 'Nube & Dev', color: '#0061FF', defaultAmount: 219, defaultCycle: 'monthly', keywords: ['nube', 'archivos'] },
  { id: 'github', name: 'GitHub Pro', category: 'Nube & Dev', color: '#161B22', defaultAmount: 80, defaultCycle: 'monthly', keywords: ['codigo', 'git', 'copilot'] },
  { id: 'vercel', name: 'Vercel', category: 'Nube & Dev', color: '#0B0B0F', defaultAmount: 399, defaultCycle: 'monthly', keywords: ['hosting', 'deploy'] },
  { id: 'supabase', name: 'Supabase', category: 'Nube & Dev', color: '#121816', defaultAmount: 499, defaultCycle: 'monthly', keywords: ['database', 'postgres'] },
  { id: '1password', name: '1Password', category: 'Nube & Dev', color: '#0094F5', defaultAmount: 59, defaultCycle: 'monthly', keywords: ['contraseñas', 'seguridad'] },

  // Gaming & Estilo de vida
  { id: 'xbox', name: 'Xbox Game Pass', category: 'Gaming', color: '#107C10', defaultAmount: 299, defaultCycle: 'monthly', keywords: ['juegos', 'microsoft'] },
  { id: 'playstation', name: 'PlayStation Plus', category: 'Gaming', color: '#003791', defaultAmount: 199, defaultCycle: 'monthly', keywords: ['ps5', 'ps4', 'sony'] },
  { id: 'nintendo', name: 'Nintendo Online', category: 'Gaming', color: '#E60012', defaultAmount: 99, defaultCycle: 'monthly', keywords: ['switch', 'juegos'] },
  { id: 'uberone', name: 'Uber One', category: 'Transporte', color: '#111111', defaultAmount: 70, defaultCycle: 'monthly', keywords: ['eats', 'delivery', 'viajes'] },
  { id: 'duolingo', name: 'Duolingo Super', category: 'Educación', color: '#58CC02', defaultAmount: 129, defaultCycle: 'monthly', keywords: ['idiomas', 'ingles'] },

  // México (Servicios, Streaming & Bancos)
  { id: 'meliplus', name: 'Meli+', category: 'Streaming', color: '#8B1FA9', defaultAmount: 99, defaultCycle: 'monthly', keywords: ['mercado libre', 'envios', 'mexico', 'meli'] },
  { id: 'vix', name: 'ViX Premium', category: 'Streaming', color: '#F04E23', defaultAmount: 119, defaultCycle: 'monthly', keywords: ['televisa', 'univision', 'futbol', 'mexico'] },
  { id: 'telcel', name: 'Telcel', category: 'Hogar & Servicios', color: '#003B8E', defaultAmount: 399, defaultCycle: 'monthly', keywords: ['celular', 'plan', 'amigo', 'mexico'] },
  { id: 'telmex', name: 'Telmex Infinitum', category: 'Hogar & Servicios', color: '#0052A5', defaultAmount: 389, defaultCycle: 'monthly', keywords: ['internet', 'wifi', 'telefono', 'mexico'] },
  { id: 'izzi', name: 'Izzi', category: 'Hogar & Servicios', color: '#FF5A00', defaultAmount: 450, defaultCycle: 'monthly', keywords: ['internet', 'cable', 'wifi', 'mexico'] },
  { id: 'totalplay', name: 'Totalplay', category: 'Hogar & Servicios', color: '#111827', defaultAmount: 559, defaultCycle: 'monthly', keywords: ['internet', 'fibra', 'tv', 'mexico'] },
  { id: 'cfe', name: 'CFE', category: 'Hogar & Servicios', color: '#008B46', defaultAmount: 450, defaultCycle: 'monthly', keywords: ['luz', 'electricidad', 'recibo', 'mexico'] },
  { id: 'bbva', name: 'BBVA', category: 'Finanzas', color: '#004481', defaultAmount: 500, defaultCycle: 'monthly', keywords: ['banco', 'tarjeta', 'credito', 'mexico'] },
  { id: 'nu', name: 'Nu', category: 'Finanzas', color: '#820AD1', defaultAmount: 500, defaultCycle: 'monthly', keywords: ['nubank', 'tarjeta', 'cajita', 'mexico'] },
]

export const BRAND_MAP = new Map<string, BrandDefinition>(BRAND_CATALOG.map((b) => [b.id, b]))

export const EMOJI_PRESETS: EmojiPreset[] = [
  // Hogar & Servicios
  { emoji: '🏠', label: 'Renta / Hipoteca', category: 'Hogar & Servicios', color: '#6366F1', defaultKind: 'expense' },
  { emoji: '⚡', label: 'Luz / CFE', category: 'Hogar & Servicios', color: '#F59E0B', defaultKind: 'expense' },
  { emoji: '📶', label: 'Internet', category: 'Hogar & Servicios', color: '#0EA5E9', defaultKind: 'expense' },
  { emoji: '📱', label: 'Plan celular', category: 'Hogar & Servicios', color: '#3B82F6', defaultKind: 'subscription' },
  { emoji: '💧', label: 'Agua', category: 'Hogar & Servicios', color: '#06B6D4', defaultKind: 'expense' },
  { emoji: '🔥', label: 'Gas', category: 'Hogar & Servicios', color: '#F97316', defaultKind: 'expense' },
  { emoji: '🧹', label: 'Limpieza', category: 'Hogar & Servicios', color: '#14B8A6', defaultKind: 'expense' },
  { emoji: '🛠️', label: 'Mantenimiento', category: 'Hogar & Servicios', color: '#64748B', defaultKind: 'expense' },

  // Comida & Súper
  { emoji: '🛒', label: 'Súper / Despensa', category: 'Comida & Súper', color: '#22C55E', defaultKind: 'expense' },
  { emoji: '☕', label: 'Café', category: 'Comida & Súper', color: '#92400E', defaultKind: 'expense' },
  { emoji: '🍕', label: 'Comida rápida', category: 'Comida & Súper', color: '#EF4444', defaultKind: 'expense' },
  { emoji: '🍣', label: 'Restaurante', category: 'Comida & Súper', color: '#F43F5E', defaultKind: 'expense' },
  { emoji: '🥑', label: 'Mercado', category: 'Comida & Súper', color: '#16A34A', defaultKind: 'expense' },

  // Transporte
  { emoji: '⛽', label: 'Gasolina', category: 'Transporte', color: '#EA580C', defaultKind: 'expense' },
  { emoji: '🚗', label: 'Auto / Seguro', category: 'Transporte', color: '#475569', defaultKind: 'expense' },
  { emoji: '🚇', label: 'Transporte', category: 'Transporte', color: '#2563EB', defaultKind: 'expense' },
  { emoji: '🅿️', label: 'Estacionamiento', category: 'Transporte', color: '#0284C7', defaultKind: 'expense' },

  // Salud & Gym
  { emoji: '💪', label: 'Gimnasio', category: 'Salud & Gym', color: '#EC4899', defaultKind: 'subscription' },
  { emoji: '💊', label: 'Farmacia', category: 'Salud & Gym', color: '#10B981', defaultKind: 'expense' },
  { emoji: '🩺', label: 'Consulta médica', category: 'Salud & Gym', color: '#0EA5E9', defaultKind: 'expense' },
  { emoji: '🧠', label: 'Terapia', category: 'Salud & Gym', color: '#8B5CF6', defaultKind: 'expense' },
  { emoji: '🦷', label: 'Dentista', category: 'Salud & Gym', color: '#38BDF8', defaultKind: 'expense' },
  { emoji: '🧘', label: 'Yoga / Pilates', category: 'Salud & Gym', color: '#A855F7', defaultKind: 'subscription' },

  // Finanzas
  { emoji: '💳', label: 'Tarjeta crédito', category: 'Finanzas', color: '#334155', defaultKind: 'expense' },
  { emoji: '🏦', label: 'Préstamo', category: 'Finanzas', color: '#1D4ED8', defaultKind: 'expense' },
  { emoji: '🛡️', label: 'Seguro', category: 'Finanzas', color: '#0F766E', defaultKind: 'subscription' },
  { emoji: '📈', label: 'Inversión', category: 'Finanzas', color: '#059669', defaultKind: 'expense' },
  { emoji: '💰', label: 'Ahorro', category: 'Finanzas', color: '#CA8A04', defaultKind: 'expense' },
  { emoji: '🧾', label: 'Impuestos', category: 'Finanzas', color: '#52525B', defaultKind: 'expense' },

  // Mascotas, Educación, Compras, Viajes, Otros
  { emoji: '🐾', label: 'Veterinario', category: 'Mascotas', color: '#D97706', defaultKind: 'expense' },
  { emoji: '🐶', label: 'Comida mascota', category: 'Mascotas', color: '#B45309', defaultKind: 'expense' },
  { emoji: '📚', label: 'Curso / Libros', category: 'Educación', color: '#4F46E5', defaultKind: 'subscription' },
  { emoji: '🎓', label: 'Colegiatura', category: 'Educación', color: '#1E40AF', defaultKind: 'expense' },
  { emoji: '🛍️', label: 'Compras', category: 'Compras', color: '#DB2777', defaultKind: 'expense' },
  { emoji: '👕', label: 'Ropa', category: 'Compras', color: '#7C3AED', defaultKind: 'expense' },
  { emoji: '✈️', label: 'Vuelo / Viaje', category: 'Viajes', color: '#0369A1', defaultKind: 'expense' },
  { emoji: '🏨', label: 'Hotel', category: 'Viajes', color: '#0D9488', defaultKind: 'expense' },
  { emoji: '🎁', label: 'Regalo', category: 'Otros', color: '#E11D48', defaultKind: 'expense' },
  { emoji: '🎬', label: 'Cine / Eventos', category: 'Otros', color: '#9333EA', defaultKind: 'expense' },
  { emoji: '💈', label: 'Barbería / Salón', category: 'Otros', color: '#4338CA', defaultKind: 'expense' },
]

export const QUICK_EMOJIS = [
  '🏠', '⚡', '📶', '📱', '💧', '🔥', '🛒', '☕', '🍕', '🍣',
  '⛽', '🚗', '💪', '💊', '🩺', '🧠', '💳', '🏦', '🛡️', '📈',
  '💰', '🧾', '🐾', '🐶', '📚', '🎓', '🛍️', '✈️', '🎁', '🎬',
  '💈', '🧹', '🎧', '💻', '🎮', '🪴', '📦', '🍼', '⚽', '🎵',
]

export const TILE_COLORS = [
  '#10B981', '#1DB954', '#0EA5E9', '#0061FF', '#6366F1',
  '#8B5CF6', '#EC4899', '#F43F5E', '#EF4444', '#F97316',
  '#F59E0B', '#14B8A6', '#334155', '#1F2937',
]

/** Genera datos iniciales de ejemplo (solo usados en bóveda demo / al crear bóveda si el usuario elige incluir ejemplos). */
export function buildDemoEntries(currency: CurrencyCode = 'MXN'): SubscriptionEntry[] {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  const dayDate = (day: number) => {
    const max = new Date(y, m + 1, 0).getDate()
    return toDateStr(new Date(y, m, Math.min(day, max)))
  }
  const stamp = now.toISOString()

  return [
    {
      id: crypto.randomUUID(),
      title: 'Spotify Duo',
      amount: 169,
      currency,
      kind: 'subscription',
      iconType: 'brand',
      iconKey: 'spotify',
      color: '#1DB954',
      cycle: 'monthly',
      startDate: dayDate(Math.max(1, now.getDate() - 3)),
      reminderDaysBefore: 2,
      category: 'Música',
      notes: 'Plan compartido mensual.',
      paymentMethod: 'Tarjeta ••4242',
      paidDates: [dayDate(Math.max(1, now.getDate() - 3))],
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: crypto.randomUUID(),
      title: 'Figma Pro',
      amount: 299,
      currency,
      kind: 'subscription',
      iconType: 'brand',
      iconKey: 'figma',
      color: '#1E1E1E',
      cycle: 'monthly',
      startDate: dayDate(Math.min(28, now.getDate() + 1)),
      reminderDaysBefore: 2,
      category: 'IA & Productividad',
      notes: 'Licencia de diseño.',
      paymentMethod: 'Tarjeta ••4242',
      paidDates: [],
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: crypto.randomUUID(),
      title: 'iCloud+ 200 GB',
      amount: 49,
      currency,
      kind: 'subscription',
      iconType: 'brand',
      iconKey: 'icloud',
      color: '#1F8CF0',
      cycle: 'monthly',
      startDate: dayDate(4),
      reminderDaysBefore: 1,
      category: 'Nube & Dev',
      notes: 'Respaldo de fotos y iPhone.',
      paymentMethod: 'Apple Pay',
      paidDates: now.getDate() > 4 ? [dayDate(4)] : [],
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: crypto.randomUUID(),
      title: 'ChatGPT Plus',
      amount: 399,
      currency,
      kind: 'subscription',
      iconType: 'brand',
      iconKey: 'chatgpt',
      color: '#10A37F',
      cycle: 'monthly',
      startDate: dayDate(Math.min(28, now.getDate() + 4)),
      reminderDaysBefore: 3,
      category: 'IA & Productividad',
      notes: 'Asistente IA diario.',
      paymentMethod: 'Virtual ••9012',
      paidDates: [],
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: crypto.randomUUID(),
      title: 'Netflix Estándar',
      amount: 219,
      currency,
      kind: 'subscription',
      iconType: 'brand',
      iconKey: 'netflix',
      color: '#141414',
      cycle: 'monthly',
      startDate: dayDate(12),
      reminderDaysBefore: 2,
      category: 'Streaming',
      notes: 'Sin anuncios, 2 pantallas.',
      paymentMethod: 'Tarjeta ••4242',
      paidDates: now.getDate() > 12 ? [dayDate(12)] : [],
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: crypto.randomUUID(),
      title: 'Dropbox Plus',
      amount: 219,
      currency,
      kind: 'subscription',
      iconType: 'brand',
      iconKey: 'dropbox',
      color: '#0061FF',
      cycle: 'monthly',
      startDate: dayDate(18),
      reminderDaysBefore: 2,
      category: 'Nube & Dev',
      notes: 'Documentos personales.',
      paymentMethod: 'PayPal',
      paidDates: now.getDate() > 18 ? [dayDate(18)] : [],
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: crypto.randomUUID(),
      title: 'Gimnasio',
      amount: 650,
      currency,
      kind: 'expense',
      iconType: 'emoji',
      iconKey: '💪',
      color: '#EC4899',
      cycle: 'monthly',
      startDate: dayDate(Math.min(27, now.getDate() + 6)),
      reminderDaysBefore: 3,
      category: 'Salud & Gym',
      notes: 'Membresía mensual.',
      paymentMethod: 'Domiciliado',
      paidDates: [],
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: crypto.randomUUID(),
      title: 'Internet fibra',
      amount: 549,
      currency,
      kind: 'expense',
      iconType: 'emoji',
      iconKey: '📶',
      color: '#0EA5E9',
      cycle: 'monthly',
      startDate: dayDate(26),
      reminderDaysBefore: 3,
      category: 'Hogar & Servicios',
      notes: 'Casa 300 Mbps.',
      paymentMethod: 'Transferencia',
      paidDates: [],
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: crypto.randomUUID(),
      title: 'Súper semanal',
      amount: 1200,
      currency,
      kind: 'expense',
      iconType: 'emoji',
      iconKey: '🛒',
      color: '#22C55E',
      cycle: 'weekly',
      startDate: dayDate(Math.min(28, now.getDate() + 2)),
      reminderDaysBefore: 0,
      category: 'Comida & Súper',
      notes: 'Despensa básica de la semana.',
      paymentMethod: 'Débito',
      paidDates: [],
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: crypto.randomUUID(),
      title: 'Google One',
      amount: 49,
      currency,
      kind: 'subscription',
      iconType: 'brand',
      iconKey: 'googleone',
      color: '#1F2937',
      cycle: 'monthly',
      startDate: dayDate(7),
      reminderDaysBefore: 1,
      category: 'Nube & Dev',
      notes: '100 GB almacenamiento.',
      paymentMethod: 'Google Play',
      paidDates: now.getDate() > 7 ? [dayDate(7)] : [],
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: crypto.randomUUID(),
      title: 'Salario mensual',
      amount: 18500,
      currency,
      kind: 'income',
      iconType: 'emoji',
      iconKey: '💼',
      color: '#10B981',
      cycle: 'monthly',
      startDate: dayDate(1),
      reminderDaysBefore: 0,
      category: 'Salario',
      notes: 'Depósito mensual de ejemplo.',
      paymentMethod: 'Transferencia',
      paidDates: [dayDate(1)],
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
  ]
}
