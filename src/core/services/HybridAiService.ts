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
import { supabase } from '../../lib/supabase'
import { recurrenceEngine } from '../domain/RecurrenceEngine'
import type { StatsSnapshot } from './StatsService'
import type { MoneyAdviceResult } from './MoneyAdvisorService'
import { quickEntryParser, type ParsedQuickEntry } from './QuickEntryParser'

export type BuiltInAiAvailability = 'available' | 'downloading' | 'downloadable' | 'unavailable'

export interface HybridCapabilities {
  chromePromptApi: BuiltInAiAvailability
  chromeSummarizerApi: BuiltInAiAvailability
  speechInput: boolean
  cloudProxyConfigured: boolean
  cloudOptInEnabled: boolean
  mode: AiEngineMode
  proxyUrl: string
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
  maxDimension = 1280,
  quality = 0.82
): Promise<{ base64: string; mimeType: 'image/jpeg' }> {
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

    ctx.drawImage(img, 0, 0, width, height)
    const dataUrl = canvas.toDataURL('image/jpeg', quality)
    const base64 = dataUrl.split(',')[1] ?? ''
    if (!base64) throw new Error('No se pudo codificar la imagen para analizarla.')
    return { base64, mimeType: 'image/jpeg' }
  } finally {
    URL.revokeObjectURL(bitmapUrl)
  }
}

export class HybridAiService {
  public getProxyUrl(settings?: Partial<VaultSettings>): string {
    const custom = settings?.aiProxyUrl?.trim()
    const envUrl = import.meta.env.VITE_AI_PROXY_URL?.trim()
    return (custom || envUrl || '').replace(/\/+$/, '')
  }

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

    const proxyUrl = this.getProxyUrl(settings)
    return {
      chromePromptApi,
      chromeSummarizerApi,
      speechInput: this.isSpeechInputSupported(),
      cloudProxyConfigured: Boolean(proxyUrl),
      cloudOptInEnabled: Boolean(settings?.aiCloudEnabled),
      mode: settings?.aiMode ?? 'hybrid',
      proxyUrl,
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

  private async getAuthHeaders(): Promise<Record<string, string>> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (supabase) {
      try {
        const { data } = await supabase.auth.getSession()
        if (data.session?.access_token) {
          headers.Authorization = `Bearer ${data.session.access_token}`
        }
      } catch {
        // Proceed without Bearer token (local vault mode)
      }
    }
    return headers
  }

  private canUseCloud(settings?: Partial<VaultSettings>): boolean {
    if (!settings?.aiCloudEnabled) return false
    if (settings.aiMode === 'local_only' || settings.aiMode === 'off') return false
    return Boolean(this.getProxyUrl(settings))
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

    // Re-enriquecer logo/emoji usando el título refinado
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

    // 1) Capa on-device: Chrome Built-in AI (cero red, 100% Zero-Knowledge)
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
        // Continúa hacia nube opt-in o motor determinístico
      }
    }

    // 2) Capa nube opt-in: micro-proxy Cloud Run + Gemini API (solo si el usuario lo activó)
    if (this.canUseCloud(settings)) {
      try {
        const proxyUrl = this.getProxyUrl(settings)
        const headers = await this.getAuthHeaders()
        const res = await fetch(`${proxyUrl}/api/ai/parse-entry`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            text: text.trim(),
            today: todayStr,
            defaultCurrency: currency,
          }),
        })
        if (res.ok) {
          const data = (await res.json()) as { entry?: Record<string, unknown> }
          if (data.entry) {
            return this.mergeParsedWithCatalog(data.entry, deterministic, 'cloud-gemini')
          }
        }
      } catch {
        // Fallback determinístico silencioso
      }
    }

    // 3) Capa offline determinística (siempre disponible en iOS/Android/desktop)
    return deterministic
  }

  public async parseReceiptImage(
    file: File,
    settings?: Partial<VaultSettings>
  ): Promise<{ entry?: ParsedQuickEntry; requiresCloudSetup?: boolean; message?: string }> {
    const currency = settings?.currency ?? 'MXN'
    const todayStr = recurrenceEngine.toDateStr(new Date())
    const compressed = await compressImageForAi(file)
    const emptyFallback = quickEntryParser.parse(file.name.replace(/\.[a-z0-9]+$/i, ''), new Date(), currency)

    // 1) Intentar primero con Chrome Built-in AI multimodal si está disponible en el equipo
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
                      value: `Lee este ticket, factura o captura bancaria. Hoy es ${todayStr} (${currency}). Extrae title, amount total, currency, kind, cycle (normalmente 'once' en tickets), startDate ('YYYY-MM-DD'), category y markAsPaid=true si ya fue cobrado.`,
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
        // Fallback al micro-proxy Cloud Run
      }
    }

    // 2) Micro-proxy Cloud Run + Gemini API Multimodal (opt-in explícito)
    if (!this.canUseCloud(settings)) {
      const proxyUrl = this.getProxyUrl(settings)
      return {
        requiresCloudSetup: true,
        message: proxyUrl
          ? 'Activa «IA en la nube (opt-in)» en Bóveda para escanear fotos de tickets con Gemini.'
          : 'Conecta el micro-proxy de Cloud Run + Gemini en Bóveda para leer fotos de tickets.',
      }
    }

    try {
      const proxyUrl = this.getProxyUrl(settings)
      const headers = await this.getAuthHeaders()
      const res = await fetch(`${proxyUrl}/api/ai/parse-entry`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          imageBase64: compressed.base64,
          mimeType: compressed.mimeType,
          today: todayStr,
          defaultCurrency: currency,
        }),
      })
      if (!res.ok) {
        const errText = await res.text().catch(() => '')
        return {
          message: errText || 'El micro-proxy de Cloud Run no pudo procesar el ticket.',
        }
      }
      const data = (await res.json()) as { entry?: Record<string, unknown> }
      if (!data.entry) {
        return { message: 'No se detectaron montos claros en la imagen.' }
      }
      return {
        entry: this.mergeParsedWithCatalog(data.entry, emptyFallback, 'cloud-gemini'),
      }
    } catch {
      return { message: 'No se pudo conectar con el micro-proxy de Cloud Run.' }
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

    // Payload numérico 100% anónimo (nunca incluye notas ni descripciones privadas)
    const anonymousMetrics = {
      currency,
      monthlyIncome: Math.round(stats.monthlyIncome),
      monthlyOutflows: Math.round(stats.monthlyTotal),
      monthlySubs: Math.round(stats.monthlySubs),
      monthlyExpenses: Math.round(stats.monthlyExpenses),
      lifestyleTotal: Math.round(lifestyleTotal),
      savingsGoal: Math.round(goal),
      duplicateAlerts: stats.duplicates.length,
      currMonth: stats.comparison.currLabel,
      prevMonth: stats.comparison.prevLabel,
      outflowDeltaPct: stats.comparison.outflowDeltaPct !== null ? Math.round(stats.comparison.outflowDeltaPct) : null,
      topCategories: stats.categories.slice(0, 4).map((c) => ({ name: c.name, pct: Math.round(c.pct) })),
    }

    const metricsNarrative =
      `Resumen financiero del mes (${anonymousMetrics.currMonth}) en ${currency}: ` +
      `Ingresos mensuales ${anonymousMetrics.monthlyIncome}, egresos fijos ${anonymousMetrics.monthlyOutflows} ` +
      `(suscripciones ${anonymousMetrics.monthlySubs}, otros ${anonymousMetrics.monthlyExpenses}), ` +
      `presupuesto de estilo de vida ${anonymousMetrics.lifestyleTotal}, meta de ahorro ${anonymousMetrics.savingsGoal}. ` +
      `Alertas de duplicados: ${anonymousMetrics.duplicateAlerts}. ` +
      (anonymousMetrics.outflowDeltaPct !== null
        ? `Cambio vs ${anonymousMetrics.prevMonth}: ${anonymousMetrics.outflowDeltaPct}%.`
        : '')

    // 1) Capa on-device: Chrome Summarizer API o LanguageModel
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
        // Probar siguiente capa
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
        // Probar nube o fallback determinístico
      }
    }

    // 2) Capa nube opt-in: solo totales anónimos
    if (this.canUseCloud(settings)) {
      try {
        const proxyUrl = this.getProxyUrl(settings)
        const headers = await this.getAuthHeaders()
        const res = await fetch(`${proxyUrl}/api/ai/summarize`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ metrics: anonymousMetrics }),
        })
        if (res.ok) {
          const data = (await res.json()) as Partial<MonthlySummaryReport>
          if (data.headline && Array.isArray(data.bullets) && data.bullets.length > 0) {
            return {
              headline: data.headline,
              bullets: data.bullets.slice(0, 3),
              tip: data.tip || fallback.tip,
              engine: 'cloud-gemini',
            }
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

    const anonymousPayload = {
      currency,
      totalBalance: advice.totalBalance,
      reservedTotal: advice.reservedTotal,
      remaining: advice.remaining,
      isShort: advice.isShort,
      shortBy: advice.shortBy,
      pendingCount,
      monthlySavingsGoal: goal,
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
        // Probar siguiente capa
      }
    }

    if (this.canUseCloud(settings)) {
      try {
        const proxyUrl = this.getProxyUrl(settings)
        const headers = await this.getAuthHeaders()
        const res = await fetch(`${proxyUrl}/api/ai/advise`, {
          method: 'POST',
          headers,
          body: JSON.stringify(anonymousPayload),
        })
        if (res.ok) {
          const data = (await res.json()) as { advice?: string }
          if (data.advice && data.advice.trim().length > 10) {
            return { text: data.advice.trim(), engine: 'cloud-gemini' }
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
