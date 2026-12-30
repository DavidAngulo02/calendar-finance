import type {
  AiEngineSource,
  BillingCycle,
  CurrencyCode,
  EntryKind,
  IconType,
  LifestyleBudget,
} from '../../types'
import { BRAND_CATALOG, EMOJI_PRESETS, INCOME_EMOJI_PRESETS } from '../../data/catalog'
import type { StatsSnapshot } from './StatsService'
import type { MoneyAdviceResult } from './MoneyAdvisorService'

export interface ParsedQuickEntry {
  title: string
  amount: number | null
  currency?: CurrencyCode
  kind: EntryKind
  cycle: BillingCycle
  startDate: string // YYYY-MM-DD
  category: string
  iconType: IconType
  iconKey: string
  color: string
  markAsPaid: boolean
  addToSavings: boolean
  notes?: string
  confidence: number // 0..1
  engine: AiEngineSource
  matchedFields: string[]
}

const MONTH_NAME_MAP: Record<string, number> = {
  enero: 0,
  ene: 0,
  febrero: 1,
  feb: 1,
  marzo: 2,
  mar: 2,
  abril: 3,
  abr: 3,
  mayo: 4,
  may: 4,
  junio: 5,
  jun: 5,
  julio: 6,
  jul: 6,
  agosto: 7,
  ago: 7,
  septiembre: 8,
  setiembre: 8,
  sep: 8,
  octubre: 9,
  oct: 9,
  noviembre: 10,
  nov: 10,
  diciembre: 11,
  dic: 11,
}

const EXTRA_KEYWORD_HINTS: Array<{
  keywords: string[]
  emoji: string
  color: string
  category: string
  kind?: EntryKind
  fallbackTitle?: string
}> = [
  { keywords: ['oxxo', '7eleven', 'tienda', 'despensa', 'mandado', 'super', 'walmart', 'soriana', 'heb', 'costco', 'chedraui'], emoji: '🛒', color: '#22C55E', category: 'Comida & Súper', kind: 'expense', fallbackTitle: 'Súper / Tienda' },
  { keywords: ['cafe', 'starbucks', 'cafeteria'], emoji: '☕', color: '#92400E', category: 'Comida & Súper', kind: 'expense', fallbackTitle: 'Café' },
  { keywords: ['tacos', 'cena', 'comida', 'almuerzo', 'desayuno', 'restaurante', 'rappi', 'didi food', 'uber eats'], emoji: '🍣', color: '#F43F5E', category: 'Comida & Súper', kind: 'expense', fallbackTitle: 'Comida' },
  { keywords: ['gasolina', 'pemex', 'magna', 'premium', 'uber', 'didi', 'camion', 'metro', 'caseta'], emoji: '⛽', color: '#EA580C', category: 'Transporte', kind: 'expense', fallbackTitle: 'Transporte / Gasolina' },
  { keywords: ['luz', 'recibo luz', 'electricidad'], emoji: '⚡', color: '#F59E0B', category: 'Hogar & Servicios', kind: 'expense', fallbackTitle: 'Luz' },
  { keywords: ['agua', 'siapa', 'sacmex'], emoji: '💧', color: '#06B6D4', category: 'Hogar & Servicios', kind: 'expense', fallbackTitle: 'Agua' },
  { keywords: ['gas', 'estacionario', 'cilindro'], emoji: '🔥', color: '#F97316', category: 'Hogar & Servicios', kind: 'expense', fallbackTitle: 'Gas' },
  { keywords: ['renta', 'alquiler', 'hipoteca', 'departamento'], emoji: '🏠', color: '#6366F1', category: 'Hogar & Servicios', kind: 'expense', fallbackTitle: 'Renta' },
  { keywords: ['gym', 'gimnasio', 'smart fit', 'sport'], emoji: '💪', color: '#EC4899', category: 'Salud & Gym', kind: 'subscription', fallbackTitle: 'Gimnasio' },
  { keywords: ['farmacia', 'medicina', 'doctor', 'consulta', 'clinica'], emoji: '💊', color: '#10B981', category: 'Salud & Gym', kind: 'expense', fallbackTitle: 'Salud / Farmacia' },
  { keywords: ['tarjeta', 'credito', 'mensualidad', 'banco', 'prestamo'], emoji: '💳', color: '#334155', category: 'Finanzas', kind: 'expense', fallbackTitle: 'Pago tarjeta' },
  { keywords: ['cine', 'boletos', 'concierto', 'salida', 'fiesta', 'antojo'], emoji: '🎬', color: '#9333EA', category: 'Otros', kind: 'expense', fallbackTitle: 'Salida / Entretenimiento' },
]

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

function toLocalYmd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  next.setDate(next.getDate() + days)
  return next
}

function parseLocaleAmount(raw: string): number | null {
  const cleaned = raw.replace(/\s+/g, '').replace(/[^0-9.,]/g, '')
  if (!cleaned) return null
  const lastComma = cleaned.lastIndexOf(',')
  const lastDot = cleaned.lastIndexOf('.')
  let normalized = cleaned
  if (lastComma > -1 && lastDot > -1) {
    normalized =
      lastComma > lastDot
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned.replace(/,/g, '')
  } else if (lastComma > -1) {
    const decimals = cleaned.length - lastComma - 1
    normalized = decimals <= 2 ? cleaned.replace(',', '.') : cleaned.replace(/,/g, '')
  }
  const n = Number(normalized)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null
}

function capitalizeTitle(text: string): string {
  const trimmed = text.trim()
  if (!trimmed) return ''
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

export class QuickEntryParser {
  public parse(
    input: string,
    referenceDate = new Date(),
    fallbackCurrency: CurrencyCode = 'MXN'
  ): ParsedQuickEntry {
    const raw = input.trim()
    const norm = normalizeText(raw)
    const matchedFields: string[] = []

    // 1. Detectar moneda explícita
    let currency: CurrencyCode | undefined = fallbackCurrency
    if (/\b(usd|dolares?|dolar)\b/.test(norm)) {
      currency = 'USD'
      matchedFields.push('currency')
    } else if (/\b(eur|euros?)\b/.test(norm)) {
      currency = 'EUR'
      matchedFields.push('currency')
    } else if (/\b(mxn|pesos?)\b/.test(norm)) {
      currency = 'MXN'
      matchedFields.push('currency')
    }

    // 2. Detectar fecha
    let targetDate = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate())
    let explicitDateMatched = false

    const isoMatch = raw.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/)
    const slashMatch = raw.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](20\d{2}))?\b/)
    const monthTextMatch = norm.match(/\b(\d{1,2})\s*(?:de\s+)?([a-z]{3,10})\b/)
    const dayOnlyMatch = norm.match(/\b(?:el\s+dia|dia|el)\s+(\d{1,2})\b/)

    if (/\banteayer\b/.test(norm)) {
      targetDate = addDays(targetDate, -2)
      explicitDateMatched = true
    } else if (/\bayer\b/.test(norm)) {
      targetDate = addDays(targetDate, -1)
      explicitDateMatched = true
    } else if (/\bpasado\s+manana\b/.test(norm)) {
      targetDate = addDays(targetDate, 2)
      explicitDateMatched = true
    } else if (/\bmanana\b/.test(norm)) {
      targetDate = addDays(targetDate, 1)
      explicitDateMatched = true
    } else if (/\bhoy\b/.test(norm)) {
      explicitDateMatched = true
    } else if (isoMatch) {
      targetDate = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]))
      explicitDateMatched = true
    } else if (slashMatch) {
      const y = slashMatch[3] ? Number(slashMatch[3]) : referenceDate.getFullYear()
      targetDate = new Date(y, Number(slashMatch[2]) - 1, Number(slashMatch[1]))
      explicitDateMatched = true
    } else if (monthTextMatch && MONTH_NAME_MAP[monthTextMatch[2]] !== undefined) {
      const mIdx = MONTH_NAME_MAP[monthTextMatch[2]]
      const day = Math.max(1, Math.min(31, Number(monthTextMatch[1])))
      const maxInMonth = new Date(referenceDate.getFullYear(), mIdx + 1, 0).getDate()
      targetDate = new Date(referenceDate.getFullYear(), mIdx, Math.min(day, maxInMonth))
      explicitDateMatched = true
    } else if (dayOnlyMatch) {
      const day = Number(dayOnlyMatch[1])
      if (day >= 1 && day <= 31) {
        const y = referenceDate.getFullYear()
        const m = referenceDate.getMonth()
        const maxInMonth = new Date(y, m + 1, 0).getDate()
        targetDate = new Date(y, m, Math.min(day, maxInMonth))
        explicitDateMatched = true
      }
    }
    if (explicitDateMatched) matchedFields.push('startDate')

    // 3. Detectar monto (evitando confundir "el 15" o "14 días")
    let amount: number | null = null
    const maskedDateNorm = raw
      .replace(/\b20\d{2}-\d{2}-\d{2}\b/g, ' ')
      .replace(/\b\d{1,2}[/-]\d{1,2}(?:[/-]20\d{2})?\b/g, ' ')
      .replace(/\b(?:el\s+día|el\s+dia|día|dia|el)\s+\d{1,2}\b/gi, ' ')
      .replace(/\bcada\s+\d+\s+d[ií]as?\b/gi, ' ')
      .replace(/\b\d+\s*(?:d[ií]as?|mes(?:es)?|a[ñn]os?)\b/gi, ' ')

    const kMatch = maskedDateNorm.match(/\$?\s*(\d+(?:[.,]\d+)?)\s*(?:k|mil)\b/i)
    const dollarMatch = maskedDateNorm.match(/\$\s*([\d.,]+)/)
    const bareNumberMatch = maskedDateNorm.match(/\b(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:[.,]\d{1,2})?)\b/)

    if (kMatch) {
      const base = parseLocaleAmount(kMatch[1])
      if (base !== null) amount = Math.round(base * 1000 * 100) / 100
    } else if (dollarMatch) {
      amount = parseLocaleAmount(dollarMatch[1])
    } else if (bareNumberMatch) {
      amount = parseLocaleAmount(bareNumberMatch[1])
    }
    if (amount !== null) matchedFields.push('amount')

    // 4. Detectar frecuencia / ciclo
    let cycle: BillingCycle = 'monthly'
    let cycleExplicit = false
    if (/\b(pago\s+unico|ingreso\s+unico|unico|unica|una\s+sola\s+vez|sola\s+vez|solo\s+hoy)\b/.test(norm)) {
      cycle = 'once'
      cycleExplicit = true
    } else if (/\b(semanal|cada\s+semana|por\s+semana)\b/.test(norm)) {
      cycle = 'weekly'
      cycleExplicit = true
    } else if (/\b(catorcenal|cada\s+14\s*dias?|cada\s+dos\s+semanas)\b/.test(norm)) {
      cycle = 'fortnightly'
      cycleExplicit = true
    } else if (/\b(quincenal|quincena|cada\s+15\s*dias?)\b/.test(norm)) {
      cycle = 'biweekly'
      cycleExplicit = true
    } else if (/\b(trimestral|cada\s+3\s*meses)\b/.test(norm)) {
      cycle = 'quarterly'
      cycleExplicit = true
    } else if (/\b(anual|cada\s+ano|al\s+ano)\b/.test(norm)) {
      cycle = 'yearly'
      cycleExplicit = true
    } else if (/\b(mensual|cada\s+mes|al\s+mes)\b/.test(norm)) {
      cycle = 'monthly'
      cycleExplicit = true
    }

    // 5. Detectar estado ya pagado / directo al ahorro
    const addToSavings = /\b(directo\s+al\s+ahorro|para\s+ahorro|al\s+ahorro|a\s+mi\s+ahorro)\b/.test(norm)
    const pastAction = /\b(gaste|pague|compre|me\s+cobraron|cobraron|ya\s+lo\s+pague|ya\s+pagado|pagado|recibi|me\s+cayo|me\s+depositaron|depositaron|ayer|anteayer)\b/.test(norm)
    const markAsPaid = (pastAction && !/\b(por\s+pagar|pendiente|vence|manana|pasado)\b/.test(norm))

    if (
      !cycleExplicit &&
      /\b(gaste|compre|pague|ayer|anteayer|cayo|depositaron|reembolso|transferencia)\b/.test(norm) &&
      !/\b(nomina|salario|sueldo|renta|internet|luz|agua|telefono|plan|colegiatura|seguro|gimnasio)\b/.test(norm)
    ) {
      cycle = 'once'
      matchedFields.push('cycle')
    }
    if (cycleExplicit) matchedFields.push('cycle')
    if (addToSavings) matchedFields.push('addToSavings')
    if (markAsPaid && cycle === 'once') matchedFields.push('markAsPaid')

    // 6. Detectar marca, categoría, ícono y tipo (ingreso / suscripción / gasto)
    const incomeSignal = /\b(ingreso|salario|nomina|sueldo|bono|aguinaldo|freelance|venta|ventas|rendimiento|rendimientos|dividendo|dividendos|reembolso|cashback|beca|comision|cobre|depositaron|me\s+cayo|me\s+pagaron|recibi)\b/.test(norm)

    let kind: EntryKind = incomeSignal ? 'income' : 'expense'
    let iconType: IconType = 'emoji'
    let iconKey = incomeSignal ? '💼' : '🧾'
    let color = incomeSignal ? '#10B981' : '#6366F1'
    let category = incomeSignal ? 'Salario' : 'Otros'
    let suggestedTitle = ''

    const matchedBrand = !incomeSignal
      ? BRAND_CATALOG.find((b) => {
          const bName = normalizeText(b.name)
          return (
            norm.includes(bName) ||
            norm.includes(normalizeText(b.id)) ||
            b.keywords.some((kw) => new RegExp(`\\b${normalizeText(kw)}\\b`).test(norm))
          )
        })
      : undefined

    if (matchedBrand) {
      kind = 'subscription'
      iconType = 'brand'
      iconKey = matchedBrand.id
      color = matchedBrand.color
      category = matchedBrand.category
      suggestedTitle = matchedBrand.name
      if (!cycleExplicit && matchedBrand.defaultCycle) cycle = matchedBrand.defaultCycle
      matchedFields.push('brand', 'category')
    } else if (incomeSignal) {
      kind = 'income'
      iconType = 'emoji'
      const matchedIncomePreset = INCOME_EMOJI_PRESETS.find((p) =>
        normalizeText(p.label)
          .split(/[\s/]+/)
          .some((tok) => tok.length >= 4 && norm.includes(tok))
      )
      if (matchedIncomePreset) {
        iconKey = matchedIncomePreset.emoji
        color = matchedIncomePreset.color
        category = matchedIncomePreset.category
        suggestedTitle = matchedIncomePreset.label.split('/')[0].trim()
      } else if (/\bbono|aguinaldo\b/.test(norm)) {
        iconKey = '🎁'
        color = '#22C55E'
        category = 'Bono'
        suggestedTitle = norm.includes('aguinaldo') ? 'Aguinaldo' : 'Bono'
      } else if (/\bquincena\b/.test(norm)) {
        iconKey = '💼'
        color = '#10B981'
        category = 'Salario'
        suggestedTitle = 'Quincena'
      } else {
        iconKey = '💵'
        color = '#10B981'
        category = 'Otros ingresos'
      }
      matchedFields.push('kind', 'category')
    } else {
      const hint = EXTRA_KEYWORD_HINTS.find((h) =>
        h.keywords.some((kw) => new RegExp(`\\b${kw}\\b`).test(norm))
      )
      if (hint) {
        iconType = 'emoji'
        iconKey = hint.emoji
        color = hint.color
        category = hint.category
        if (hint.kind) kind = hint.kind
        suggestedTitle = hint.fallbackTitle ?? ''
        matchedFields.push('category')
      } else {
        const preset = EMOJI_PRESETS.find((p) =>
          normalizeText(p.label)
            .split(/[\s/]+/)
            .some((tok) => tok.length >= 4 && norm.includes(tok))
        )
        if (preset) {
          iconType = 'emoji'
          iconKey = preset.emoji
          color = preset.color
          category = preset.category
          if (preset.defaultKind) kind = preset.defaultKind
          suggestedTitle = preset.label.split('/')[0].trim()
          matchedFields.push('category')
        }
      }
    }

    // 7. Construir título limpio si el usuario escribió un comercio/concepto
    const cleanedTitle = ` ${raw} `
      .replace(/(?:^|\s)(?:el\s+d[ií]a|d[ií]a|el)\s+\d{1,2}(?=\s|$)/gi, ' ')
      .replace(/\$?\s*\d+(?:[.,]\d+)?\s*(?:k|mil)?/gi, ' ')
      .replace(/[,.;:!?()¡¿"]+/g, ' ')
      .replace(/(?:^|\s)(?:anteayer|ayer|hoy|mañana|manana|pasado\s+mañana|pasado\s+manana)(?=\s|$)/gi, ' ')
      .replace(/(?:^|\s)(?:pago\s+[uú]nico|ingreso\s+[uú]nico|[uú]nico|[uú]nica|una\s+sola\s+vez|mensual|quincenal|catorcenal|semanal|trimestral|anual|cada\s+mes|cada\s+semana)(?=\s|$)/gi, ' ')
      .replace(/(?:^|\s)(?:directo\s+al\s+ahorro|para\s+ahorro|al\s+ahorro|a\s+mi\s+ahorro|ya\s+lo\s+pagu[eé]|ya\s+pagado)(?=\s|$)/gi, ' ')
      .replace(/(?:^|\s)(?:gast[eé]|pagu[eé]|compr[eé]|recib[ií]|me\s+cay[oó]|me\s+depositaron|me\s+pagaron|cobr[eé]|pesos|mxn|usd|eur|en\s+la|en\s+el|en|de|por|con|para|un|una)(?=\s|$)/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    const title = matchedBrand
      ? matchedBrand.name
      : cleanedTitle.length >= 2
        ? capitalizeTitle(cleanedTitle)
        : suggestedTitle || (kind === 'income' ? 'Ingreso' : 'Gasto rápido')

    if (title) matchedFields.push('title')

    const confidence = Math.min(
      0.95,
      (amount !== null ? 0.45 : 0.1) +
        (matchedBrand || matchedFields.includes('category') ? 0.25 : 0.1) +
        (title.length >= 2 ? 0.2 : 0)
    )

    return {
      title,
      amount,
      currency,
      kind,
      cycle,
      startDate: toLocalYmd(targetDate),
      category,
      iconType,
      iconKey,
      color,
      markAsPaid: cycle === 'once' ? markAsPaid : false,
      addToSavings: kind === 'income' ? addToSavings : false,
      confidence,
      engine: 'offline-rules',
      matchedFields: Array.from(new Set(matchedFields)),
    }
  }

  public buildLocalMonthlyReport(
    stats: StatsSnapshot,
    lifestyleBudget: LifestyleBudget | undefined,
    currency: CurrencyCode,
    monthlySavingsGoal: number,
    formatMoney: (val: number, cur: CurrencyCode) => string
  ): { headline: string; bullets: string[]; tip: string } {
    const lifestyleTotal = lifestyleBudget
      ? Math.max(0, lifestyleBudget.groceries) +
        Math.max(0, lifestyleBudget.transport) +
        Math.max(0, lifestyleBudget.social) +
        Math.max(0, lifestyleBudget.treats)
      : 0
    const realBalance = stats.monthlyBalance - lifestyleTotal
    const bullets: string[] = []

    if (stats.hasIncome) {
      const rate = stats.monthlyIncome > 0 ? Math.round((realBalance / stats.monthlyIncome) * 100) : 0
      bullets.push(
        realBalance >= 0
          ? `Tu margen real estimado es ${formatMoney(realBalance, currency)}/mes (${rate}% de tus ingresos${lifestyleTotal > 0 ? ' ya descontando estilo de vida' : ''}).`
          : `Tus compromisos actuales superan tus ingresos por ${formatMoney(Math.abs(realBalance), currency)}/mes.`
      )
    } else {
      bullets.push(
        `Tus compromisos fijos suman ${formatMoney(stats.monthlyTotal, currency)}/mes (${Math.round(stats.subsSharePct)}% en suscripciones).`
      )
    }

    if (stats.topEntries.length > 0) {
      const top = stats.topEntries[0]
      bullets.push(
        `Tu mayor egreso mensual es «${top.entry.title}» (${formatMoney(top.monthly, currency)}/mes en ${top.entry.category}).`
      )
    }

    if (stats.duplicates.length > 0) {
      bullets.push(
        `Detectamos ${stats.duplicates.length} posible(s) cobro(s) duplicado(s); revisarlos podría liberar flujo inmediato.`
      )
    } else if (stats.comparison.outflowDeltaPct !== null) {
      const dir = stats.comparison.outflowDelta > 0 ? 'subieron' : 'bajaron'
      bullets.push(
        `Tus egresos de ${stats.comparison.currLabel.toLowerCase()} ${dir} ${Math.round(Math.abs(stats.comparison.outflowDeltaPct))}% respecto a ${stats.comparison.prevLabel.toLowerCase()}.`
      )
    }

    let tip = 'Mantén tus pagos únicos ya realizados marcados como pagados para que el saldo disponible sea exacto.'
    if (monthlySavingsGoal > 0 && realBalance >= monthlySavingsGoal) {
      tip = `Vas en camino a cumplir tu meta de ${formatMoney(monthlySavingsGoal, currency)}/mes; aparta tu ahorro apenas llegue tu próximo ingreso.`
    } else if (monthlySavingsGoal > 0 && stats.hasIncome) {
      const gap = Math.max(0, monthlySavingsGoal - Math.max(0, realBalance))
      tip = `Te faltan ${formatMoney(gap, currency)}/mes para tu meta de ahorro; ajusta salidas/antojos o destina extras directo al ahorro.`
    } else if (!stats.hasIncome) {
      tip = 'Agrega tu ingreso o quincena para desbloquear tu tasa de ahorro y proyecciones reales a 12 meses.'
    }

    const headline = stats.hasIncome
      ? realBalance >= 0
        ? `Mes equilibrado · +${formatMoney(realBalance, currency)} libre estimado`
        : 'Atención · Egresos por encima del ingreso mensual'
      : `Resumen de gastos · ${formatMoney(stats.monthlyTotal, currency)}/mes`

    return { headline, bullets: bullets.slice(0, 3), tip }
  }

  public buildLocalBalanceTip(
    advice: MoneyAdviceResult,
    currency: CurrencyCode,
    formatMoney: (val: number, cur: CurrencyCode) => string
  ): string {
    if (advice.totalBalance <= 0) {
      return 'Ingresa cuánto dinero tienes disponible hoy para recibir un plan de distribución personalizado.'
    }
    if (advice.isShort) {
      return `Prioriza los pagos vencidos o de hoy y deja pendientes los que tengan holgura de fecha: te faltan ${formatMoney(advice.shortBy, currency)}.`
    }
    const balanced = advice.strategies.find((s) => s.id === 'lifestyle') ?? advice.strategies[0]
    if (!balanced) return advice.tip
    return `Con ${formatMoney(advice.remaining, currency)} libres tras apartar tus pagos, el plan «${balanced.title}» reserva ${formatMoney(balanced.savingsAmount, currency)} para ahorro desde hoy.`
  }
}

export const quickEntryParser = new QuickEntryParser()
