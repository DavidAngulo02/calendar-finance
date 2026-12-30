import type {
  AiEngineMode,
  AiEngineSource,
  BillingCycle,
  CurrencyCode,
  EntryKind,
  LifestyleBudget,
  VaultSettings,
} from '../../types'
import { BRAND_CATALOG, CATEGORIES, INCOME_CATEGORIES } from '../../data/catalog'
import { recurrenceEngine } from '../domain/RecurrenceEngine'
import type { StatsSnapshot } from './StatsService'
import type { MoneyAdviceResult } from './MoneyAdvisorService'
import { quickEntryParser, type ParsedQuickEntry } from './QuickEntryParser'

export type BuiltInAiAvailability = 'available' | 'downloading' | 'downloadable' | 'unavailable'

export interface HybridCapabilities {
  chromePromptApi: BuiltInAiAvailability
  chromeSummarizerApi: BuiltInAiAvailability
  speechInput: boolean
  localOcrReady: boolean
  mode: AiEngineMode
}

export interface MonthlySummaryReport {
  headline: string
  bullets: string[]
  tip: string
  engine: AiEngineSource
}

export interface BalanceAdviceResponse {
  text: string
  engine: AiEngineSource
}

interface ChromeDownloadProgressEvent {
  loaded?: number
}

interface ChromeLanguageModelSession {
  prompt: (
    input: unknown,
    options?: { responseConstraint?: unknown; signal?: AbortSignal }
  ) => Promise<string>
  destroy?: () => void
}

interface ChromeLanguageModelStatic {
  availability?: (options?: Record<string, unknown>) => Promise<string>
  create?: (options?: {
    systemPrompt?: string
    initialPrompts?: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>
    expectedInputs?: Array<{ type: string; languages?: string[] }>
    expectedOutputs?: Array<{ type: string; languages?: string[] }>
    signal?: AbortSignal
    monitor?: (m: { addEventListener: (ev: string, cb: (e: ChromeDownloadProgressEvent) => void) => void }) => void
  }) => Promise<ChromeLanguageModelSession>
}

interface ChromeSummarizerSession {
  summarize: (input: string, options?: { context?: string; signal?: AbortSignal }) => Promise<string>
  destroy?: () => void
}

interface ChromeSummarizerStatic {
  availability?: (options?: Record<string, unknown>) => Promise<string>
  create?: (options?: {
    type?: 'key-points' | 'tldr' | 'teaser' | 'headline'
    format?: 'markdown' | 'plain-text'
    length?: 'short' | 'medium' | 'long'
    expectedInputLanguages?: string[]
    outputLanguage?: string
    sharedContext?: string
    signal?: AbortSignal
  }) => Promise<ChromeSummarizerSession>
}

const VALID_CYCLES = new Set<BillingCycle>([
  'monthly',
  'biweekly',
  'fortnightly',
  'yearly',
  'weekly',
  'quarterly',
  'once',
])

const VALID_CURRENCIES = new Set<CurrencyCode>(['MXN', 'USD', 'EUR', 'COP', 'ARS', 'CLP', 'PEN', 'GBP'])

const ENTRY_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    amount: { type: ['number', 'null'] },
    currency: { type: 'string', enum: ['MXN', 'USD', 'EUR', 'COP', 'ARS', 'CLP', 'PEN', 'GBP'] },
    kind: { type: 'string', enum: ['subscription', 'expense', 'income'] },
    cycle: { type: 'string', enum: ['monthly', 'biweekly', 'fortnightly', 'yearly', 'weekly', 'quarterly', 'once'] },
    startDate: { type: 'string' },
    category: { type: 'string' },
    markAsPaid: { type: 'boolean' },
    addToSavings: { type: 'boolean' },
    notes: { type: 'string' },
  },
  required: ['title', 'amount', 'kind', 'cycle', 'startDate', 'category'],
}

function getGlobalLanguageModel(): ChromeLanguageModelStatic | null {
  const g = globalThis as Record<string, unknown>
  const lm = g.LanguageModel as ChromeLanguageModelStatic | undefined
  if (lm && typeof lm.availability === 'function' && typeof lm.create === 'function') return lm
  return null
}

function getGlobalSummarizer(): ChromeSummarizerStatic | null {
  const g = globalThis as Record<string, unknown>
  const sum = g.Summarizer as ChromeSummarizerStatic | undefined
  if (sum && typeof sum.availability === 'function' && typeof sum.create === 'function') return sum
  return null
}

function normalizeAvailability(raw: string | undefined): BuiltInAiAvailability {
  if (raw === 'available' || raw === 'readily') return 'available'
  if (raw === 'downloading') return 'downloading'
  if (raw === 'downloadable' || raw === 'after-download') return 'downloadable'
  return 'unavailable'
}

export async function compressImageForAi(
  file: File,
  maxDimension = 1400,
  quality = 0.88
): Promise<{ blob: Blob; dataUrl: string }> {
  const bitmapUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'))
      el.src = bitmapUrl
    })

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
    const width = Math.max(1, Math.round((img.naturalWidth || maxDimension) * scale))
    const height = Math.max(1, Math.round((img.naturalHeight || maxDimension) * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('El navegador no pudo procesar la imagen localmente.')

    // Escala de grises con ligero contraste para mejorar OCR de tickets térmicos
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, width, height)
    ctx.filter = 'grayscale(1) contrast(1.25)'
    ctx.drawImage(img, 0, 0, width, height)
    ctx.filter = 'none'

    const dataUrl = canvas.toDataURL('image/jpeg', quality)
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('No se pudo preparar la imagen.'))),
        'image/jpeg',
        quality
      )
    })
    return { blob, dataUrl }
  } finally {
    URL.revokeObjectURL(bitmapUrl)
  }
}

/**
 * Extrae monto total, fecha y comercio desde texto crudo de un ticket o recibo en español.
 */
export function extractReceiptSummaryText(rawOcrText: string): string {
  const lines = rawOcrText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 2)

  // 1) Buscar línea de TOTAL / IMPORTE / A PAGAR
  const totalRegex = /(?:^|\b)(?:total(?:\s+a\s+pagar|\s+mxn|\s+mn)?|importe\s+total|gran\s+total|monto\s+pagado|pagado)\s*[:$]?\s*\$?\s*(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})|\d+(?:[.,]\d{1,2})?)/i
  let detectedTotal: string | null = null
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = lines[i].match(totalRegex)
    if (m) {
      detectedTotal = m[1]
      break
    }
  }
  if (!detectedTotal) {
    // Tomar el monto con decimales más grande del ticket
    let maxVal = 0
    for (const line of lines) {
      const matches = line.matchAll(/\$?\s*(\d{1,3}(?:,\d{3})*\.\d{2}|\d+\.\d{2})/g)
      for (const m of matches) {
        const val = Number.parseFloat(m[1].replace(/,/g, ''))
        if (Number.isFinite(val) && val > maxVal && val < 500_000) {
          maxVal = val
          detectedTotal = val.toFixed(2)
        }
      }
    }
  }

  // 2) Detectar fecha del ticket
  let detectedDate = ''
  for (const line of lines) {
    const iso = line.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/)
    if (iso) {
      detectedDate = `${iso[1]}-${iso[2]}-${iso[3]}`
      break
    }
    const dmy = line.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2}|\d{2})\b/)
    if (dmy) {
      const d = Number(dmy[1])
      const m = Number(dmy[2])
      const y = Number(dmy[3]) < 100 ? 2000 + Number(dmy[3]) : Number(dmy[3])
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        detectedDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
        break
      }
    }
  }

  // 3) Detectar comercio (primera línea útil no numérica ni genérica)
  const genericHeader = /^(ticket|recibo|factura|cfdi|rfc|folio|caja|sucursal|fecha|hora|tel|iva|subtotal|total|gracias|copia|cliente|visa|mastercard|spei|comprobante)/i
  const merchantLine = lines.find(
    (l) => !genericHeader.test(l) && /[a-zA-ZáéíóúÁÉÍÓÚñÑ]{3,}/.test(l) && l.length <= 42
  )

  const parts = []
  if (merchantLine) parts.push(merchantLine.replace(/[$#*_=|]+/g, ' ').trim())
  if (detectedTotal) parts.push(`$${detectedTotal}`)
  if (detectedDate) parts.push(detectedDate)
  parts.push('pago único ya pagado')
  return parts.join(' ')
}

/**
 * Motor inteligente 100% local (sin servidores ni APIs en la nube):
 *  1) Chrome Built-in AI (LanguageModel / Summarizer) cuando el navegador lo soporta.
 *  2) OCR local bajo demanda (Tesseract.js en WebAssembly) para fotos de tickets.
 *  3) Parser determinístico y reglas en español de México (siempre disponible offline).
 */
export class HybridAiService {
  public isSpeechInputSupported(): boolean {
    if (typeof window === 'undefined') return false
    const w = window as unknown as Record<string, unknown>
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition)
  }

  public startVoiceCapture(options: {
    onTranscript: (text: string, isFinal: boolean) => void
    onError: (msg: string) => void
    onEnd: () => void
  }): (() => void) | null {
    if (typeof window === 'undefined') return null
    const w = window as unknown as Record<string, unknown>
    const Ctor = (w.SpeechRecognition || w.webkitSpeechRecognition) as
      | (new () => {
          lang: string
          interimResults: boolean
          continuous: boolean
          maxAlternatives: number
          onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
          onerror: ((ev: { error?: string }) => void) | null
          onend: (() => void) | null
          start: () => void
          stop: () => void
        })
      | undefined

    if (!Ctor) return null

    const rec = new Ctor()
    rec.lang = 'es-MX'
    rec.interimResults = true
    rec.continuous = false
    rec.maxAlternatives = 1

    rec.onresult = (ev) => {
      let full = ''
      let anyFinal = false
      for (let i = 0; i < ev.results.length; i++) {
        const res = ev.results[i]
        full += res[0]?.transcript ?? ''
        if (res.isFinal) anyFinal = true
      }
      options.onTranscript(full.trim(), anyFinal)
    }

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed') {
        options.onError('Permiso de micrófono denegado en el navegador.')
      } else if (ev.error !== 'aborted') {
        options.onError('No se pudo escuchar con claridad. Intenta de nuevo.')
      }
    }

    rec.onend = () => {
      options.onEnd()
    }

    rec.start()
    return () => {
      try {
        rec.stop()
      } catch {
        // Ignore stop when already stopped
      }
    }
  }

  public async getCapabilities(settings?: Partial<VaultSettings>): Promise<HybridCapabilities> {
    let chromePromptApi: BuiltInAiAvailability = 'unavailable'
    let chromeSummarizerApi: BuiltInAiAvailability = 'unavailable'

    const lm = getGlobalLanguageModel()
    if (lm?.availability) {
      try {
        chromePromptApi = normalizeAvailability(
          await lm.availability({
            expectedInputs: [{ type: 'text', languages: ['es', 'en'] }],
            expectedOutputs: [{ type: 'text', languages: ['es'] }],
          })
        )
      } catch {
        try {
          chromePromptApi = normalizeAvailability(await lm.availability())
        } catch {
          chromePromptApi = 'unavailable'
        }
      }
    }

    const sum = getGlobalSummarizer()
    if (sum?.availability) {
      try {
        chromeSummarizerApi = normalizeAvailability(
          await sum.availability({
            expectedInputLanguages: ['es', 'en'],
            outputLanguage: 'es',
          })
        )
      } catch {
        try {
          chromeSummarizerApi = normalizeAvailability(await sum.availability())
        } catch {
          chromeSummarizerApi = 'unavailable'
        }
      }
    }

    return {
      chromePromptApi,
      chromeSummarizerApi,
      speechInput: this.isSpeechInputSupported(),
      localOcrReady: typeof WebAssembly !== 'undefined',
      mode: settings?.aiMode === 'off' ? 'off' : 'local',
    }
  }

  public async warmUpLocalModel(onProgress?: (pct: number) => void): Promise<BuiltInAiAvailability> {
    const lm = getGlobalLanguageModel()
    if (!lm?.create || !lm?.availability) return 'unavailable'
    const current = normalizeAvailability(await lm.availability())
    if (current === 'unavailable') return 'unavailable'
    const session = await lm.create({
      expectedInputs: [{ type: 'text', languages: ['es', 'en'] }],
      expectedOutputs: [{ type: 'text', languages: ['es'] }],
      monitor(m) {
        m.addEventListener('downloadprogress', (e) => {
          if (typeof e.loaded === 'number' && onProgress) {
            onProgress(Math.min(100, Math.round(e.loaded * 100)))
          }
        })
      },
    })
    session.destroy?.()
    return normalizeAvailability(await lm.availability())
  }

  private mergeParsedWithCatalog(
    rawObj: Record<string, unknown>,
    fallback: ParsedQuickEntry,
    engine: AiEngineSource
  ): ParsedQuickEntry {
    const kind: EntryKind =
      rawObj.kind === 'income' || rawObj.kind === 'subscription' || rawObj.kind === 'expense'
        ? rawObj.kind
        : fallback.kind
    const cycle: BillingCycle =
      typeof rawObj.cycle === 'string' && VALID_CYCLES.has(rawObj.cycle as BillingCycle)
        ? (rawObj.cycle as BillingCycle)
        : fallback.cycle
    const currency: CurrencyCode | undefined =
      typeof rawObj.currency === 'string' && VALID_CURRENCIES.has(rawObj.currency as CurrencyCode)
        ? (rawObj.currency as CurrencyCode)
        : fallback.currency
    const startDate =
      typeof rawObj.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawObj.startDate)
        ? rawObj.startDate
        : fallback.startDate

    const parsedNum = Number(rawObj.amount)
    const amount =
      Number.isFinite(parsedNum) && parsedNum > 0
        ? Math.round(parsedNum * 100) / 100
        : fallback.amount

    const title =
      typeof rawObj.title === 'string' && rawObj.title.trim().length >= 2
        ? rawObj.title.trim().slice(0, 60)
        : fallback.title

    const allowedCats = kind === 'income' ? INCOME_CATEGORIES : CATEGORIES
    const matchedCat =
      typeof rawObj.category === 'string' &&
      (allowedCats as readonly string[]).includes(rawObj.category)
        ? rawObj.category
        : fallback.category

    const catalogSeed = quickEntryParser.parse(title, new Date(), currency)
    const matchedBrand =
      kind !== 'income'
        ? BRAND_CATALOG.find((b) => title.toLowerCase().includes(b.name.toLowerCase()))
        : undefined

    return {
      title,
      amount,
      currency,
      kind: matchedBrand ? 'subscription' : kind,
      cycle,
      startDate,
      category: matchedBrand ? matchedBrand.category : matchedCat,
      iconType: matchedBrand ? 'brand' : catalogSeed.iconType,
      iconKey: matchedBrand ? matchedBrand.id : catalogSeed.iconKey,
      color: matchedBrand ? matchedBrand.color : catalogSeed.color,
      markAsPaid:
        typeof rawObj.markAsPaid === 'boolean' && cycle === 'once'
          ? rawObj.markAsPaid
          : fallback.markAsPaid,
      addToSavings:
        typeof rawObj.addToSavings === 'boolean' && kind === 'income'
          ? rawObj.addToSavings
          : fallback.addToSavings,
      notes: typeof rawObj.notes === 'string' ? rawObj.notes.trim().slice(0, 140) : undefined,
      confidence: 0.92,
      engine,
      matchedFields: Array.from(new Set([...fallback.matchedFields, 'title', 'category'])),
    }
  }

  public async parseQuickText(
    text: string,
    settings?: Partial<VaultSettings>
  ): Promise<ParsedQuickEntry> {
    const currency = settings?.currency ?? 'MXN'
    const deterministic = quickEntryParser.parse(text, new Date(), currency)
    if (!text.trim() || settings?.aiMode === 'off') {
      return deterministic
    }

    const todayStr = recurrenceEngine.toDateStr(new Date())
    const lm = getGlobalLanguageModel()

    if (lm?.availability && lm?.create) {
      try {
        const status = normalizeAvailability(await lm.availability())
        if (status === 'available') {
          const controller = new AbortController()
          const timer = globalThis.setTimeout(() => controller.abort(), 7000)
          const session = await lm.create({
            expectedInputs: [{ type: 'text', languages: ['es', 'en'] }],
            expectedOutputs: [{ type: 'text', languages: ['es'] }],
            initialPrompts: [
              {
                role: 'system',
                content:
                  `Eres un extractor financiero para México. Hoy es ${todayStr} y la moneda predeterminada es ${currency}. ` +
                  `Responde exclusivamente JSON válido con kind ('subscription'|'expense'|'income'), cycle ('monthly'|'biweekly'|'fortnightly'|'yearly'|'weekly'|'quarterly'|'once'), startDate ('YYYY-MM-DD'), category, amount, title, markAsPaid y addToSavings.`,
              },
            ],
            signal: controller.signal,
          })
          try {
            const raw = await session.prompt(`Extrae este movimiento: "${text.trim()}"`, {
              responseConstraint: ENTRY_JSON_SCHEMA,
              signal: controller.signal,
            })
            const parsedJson = JSON.parse(raw) as Record<string, unknown>
            return this.mergeParsedWithCatalog(parsedJson, deterministic, 'chrome-local')
          } finally {
            globalThis.clearTimeout(timer)
            session.destroy?.()
          }
        }
      } catch {
        // Fallback determinístico local
      }
    }

    return deterministic
  }

  public async parseReceiptImage(
    file: File,
    settings?: Partial<VaultSettings>,
    onProgress?: (statusText: string) => void
  ): Promise<{ entry?: ParsedQuickEntry; message?: string }> {
    const currency = settings?.currency ?? 'MXN'
    const todayStr = recurrenceEngine.toDateStr(new Date())
    const emptyFallback = quickEntryParser.parse(file.name.replace(/\.[a-z0-9]+$/i, ''), new Date(), currency)

    // 1) Chrome Built-in AI multimodal (si está disponible en el dispositivo)
    const lm = getGlobalLanguageModel()
    if (lm?.availability && lm?.create && settings?.aiMode !== 'off') {
      try {
        const imgStatus = normalizeAvailability(
          await lm.availability({
            expectedInputs: [{ type: 'image' }, { type: 'text', languages: ['es', 'en'] }],
            expectedOutputs: [{ type: 'text', languages: ['es'] }],
          })
        )
        if (imgStatus === 'available') {
          onProgress?.('Analizando ticket con Chrome IA local…')
          const session = await lm.create({
            expectedInputs: [{ type: 'image' }, { type: 'text', languages: ['es', 'en'] }],
            expectedOutputs: [{ type: 'text', languages: ['es'] }],
          })
          try {
            const raw = await session.prompt(
              [
                {
                  role: 'user',
                  content: [
                    {
                      type: 'text',
                      value: `Lee este ticket, factura o captura bancaria. Hoy es ${todayStr} (${currency}). Extrae title, amount total, currency, kind, cycle ('once' en tickets), startDate ('YYYY-MM-DD'), category y markAsPaid=true si ya fue cobrado.`,
                    },
                    { type: 'image', value: file },
                  ],
                },
              ],
              { responseConstraint: ENTRY_JSON_SCHEMA }
            )
            const parsedJson = JSON.parse(raw) as Record<string, unknown>
            return { entry: this.mergeParsedWithCatalog(parsedJson, emptyFallback, 'chrome-local') }
          } finally {
            session.destroy?.()
          }
        }
      } catch {
        // Continúa hacia OCR local con Tesseract.js
      }
    }

    // 2) OCR 100% local en WebAssembly (tesseract.js cargado bajo demanda — la foto jamás sale del dispositivo)
    try {
      onProgress?.('Preparando imagen en tu dispositivo…')
      const { blob } = await compressImageForAi(file)
      onProgress?.('Cargando motor OCR local…')
      const { createWorker } = await import('tesseract.js')
      const worker = await createWorker('spa', undefined, {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            onProgress?.(`Leyendo texto del ticket (${Math.round(m.progress * 100)}%)…`)
          }
        },
      })
      let rawText = ''
      try {
        const result = await worker.recognize(blob)
        rawText = result.data?.text ?? ''
      } finally {
        await worker.terminate()
      }

      if (!rawText.trim()) {
        return {
          message: 'No se detectó texto legible. Intenta con mejor luz o captura más cercana.',
        }
      }

      const synthetic = extractReceiptSummaryText(rawText)
      const parsed = quickEntryParser.parse(synthetic, new Date(), currency)
      return {
        entry: {
          ...parsed,
          cycle: 'once',
          markAsPaid: true,
          engine: 'local-ocr',
          notes: `OCR local: ${rawText.replace(/\s+/g, ' ').trim().slice(0, 90)}`,
        },
      }
    } catch {
      return {
        message: 'No se pudo ejecutar el OCR local en este navegador. Intenta escribir o dictar el movimiento.',
      }
    }
  }

  public async summarizeMonth(
    stats: StatsSnapshot,
    lifestyleBudget: LifestyleBudget | undefined,
    settings?: Partial<VaultSettings>
  ): Promise<MonthlySummaryReport> {
    const currency = settings?.currency ?? 'MXN'
    const goal = settings?.monthlySavingsGoal ?? 0
    const formatMoney = (v: number, cur: CurrencyCode) => recurrenceEngine.formatMoney(v, cur)
    const fallback = quickEntryParser.buildLocalMonthlyReport(
      stats,
      lifestyleBudget,
      currency,
      goal,
      formatMoney
    )

    if (settings?.aiMode === 'off') {
      return { ...fallback, engine: 'offline-rules' }
    }

    const lifestyleTotal = lifestyleBudget
      ? Math.max(0, lifestyleBudget.groceries) +
        Math.max(0, lifestyleBudget.transport) +
        Math.max(0, lifestyleBudget.social) +
        Math.max(0, lifestyleBudget.treats)
      : 0

    const metricsNarrative =
      `Resumen financiero del mes (${stats.comparison.currLabel}) en ${currency}: ` +
      `Ingresos mensuales ${Math.round(stats.monthlyIncome)}, egresos fijos ${Math.round(stats.monthlyTotal)} ` +
      `(suscripciones ${Math.round(stats.monthlySubs)}, otros ${Math.round(stats.monthlyExpenses)}), ` +
      `presupuesto de estilo de vida ${Math.round(lifestyleTotal)}, meta de ahorro ${Math.round(goal)}. ` +
      `Alertas de duplicados: ${stats.duplicates.length}.`

    const sum = getGlobalSummarizer()
    if (sum?.availability && sum?.create) {
      try {
        const status = normalizeAvailability(await sum.availability())
        if (status === 'available') {
          const session = await sum.create({
            type: 'key-points',
            format: 'plain-text',
            length: 'short',
            expectedInputLanguages: ['es'],
            outputLanguage: 'es',
            sharedContext: 'Diagnóstico financiero personal claro y breve en español de México.',
          })
          try {
            const raw = await session.summarize(`${metricsNarrative}\n${fallback.bullets.join(' ')}`)
            const lines = raw
              .split('\n')
              .map((l) => l.replace(/^[-•*\d.)\s]+/, '').trim())
              .filter(Boolean)
            if (lines.length >= 2) {
              return {
                headline: fallback.headline,
                bullets: lines.slice(0, 3),
                tip: fallback.tip,
                engine: 'chrome-local',
              }
            }
          } finally {
            session.destroy?.()
          }
        }
      } catch {
        // Fallback siguiente
      }
    }

    const lm = getGlobalLanguageModel()
    if (lm?.availability && lm?.create) {
      try {
        const status = normalizeAvailability(await lm.availability())
        if (status === 'available') {
          const session = await lm.create({
            expectedInputs: [{ type: 'text', languages: ['es'] }],
            expectedOutputs: [{ type: 'text', languages: ['es'] }],
          })
          try {
            const raw = await session.prompt(
              `Con estos números agregados responde en JSON { "headline": string, "bullets": string[3], "tip": string } en español de México: ${metricsNarrative}`,
              {
                responseConstraint: {
                  type: 'object',
                  properties: {
                    headline: { type: 'string' },
                    bullets: { type: 'array', items: { type: 'string' } },
                    tip: { type: 'string' },
                  },
                  required: ['headline', 'bullets', 'tip'],
                },
              }
            )
            const parsed = JSON.parse(raw) as Partial<MonthlySummaryReport>
            if (parsed.headline && Array.isArray(parsed.bullets) && parsed.bullets.length > 0) {
              return {
                headline: parsed.headline,
                bullets: parsed.bullets.slice(0, 3),
                tip: parsed.tip || fallback.tip,
                engine: 'chrome-local',
              }
            }
          } finally {
            session.destroy?.()
          }
        }
      } catch {
        // Fallback offline
      }
    }

    return { ...fallback, engine: 'offline-rules' }
  }

  public async adviseBalance(
    advice: MoneyAdviceResult,
    pendingCount: number,
    settings?: Partial<VaultSettings>
  ): Promise<BalanceAdviceResponse> {
    const currency = settings?.currency ?? 'MXN'
    const goal = settings?.monthlySavingsGoal ?? 0
    const formatMoney = (v: number, cur: CurrencyCode) => recurrenceEngine.formatMoney(v, cur)
    const fallbackText = quickEntryParser.buildLocalBalanceTip(advice, currency, formatMoney)

    if (settings?.aiMode === 'off' || advice.totalBalance <= 0) {
      return { text: fallbackText, engine: 'offline-rules' }
    }

    const lm = getGlobalLanguageModel()
    if (lm?.availability && lm?.create) {
      try {
        const status = normalizeAvailability(await lm.availability())
        if (status === 'available') {
          const session = await lm.create({
            expectedInputs: [{ type: 'text', languages: ['es'] }],
            expectedOutputs: [{ type: 'text', languages: ['es'] }],
          })
          try {
            const raw = await session.prompt(
              `Da un consejo práctico de máximo 2 oraciones en español de México con estos montos agregados (sin mencionar marcas): saldo=${advice.totalBalance} ${currency}, apartado para ${pendingCount} pagos=${advice.reservedTotal}, libre=${advice.remaining}, meta ahorro=${goal}.`
            )
            if (raw.trim().length > 10) {
              return { text: raw.trim(), engine: 'chrome-local' }
            }
          } finally {
            session.destroy?.()
          }
        }
      } catch {
        // Fallback offline
      }
    }

    return { text: fallbackText, engine: 'offline-rules' }
  }
}

export const hybridAiService = new HybridAiService()
