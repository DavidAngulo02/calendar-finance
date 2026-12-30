import type { BillingCycle, CurrencyCode, EntryKind, SubscriptionEntry } from '../../types'
import { APP_CONFIG } from '../config/app.config'
import { quickEntryParser } from './QuickEntryParser'

export interface CsvImportCandidate {
  id: string
  dateStr: string
  title: string
  amount: number
  currency: CurrencyCode
  kind: EntryKind
  cycle: BillingCycle
  category: string
  iconType: 'brand' | 'emoji'
  iconKey: string
  color: string
  markAsPaid: boolean
  notes: string
  isDuplicate: boolean
  duplicateReason?: string
}

export interface CsvImportResult {
  candidates: CsvImportCandidate[]
  delimiter: string
  totalRows: number
  duplicateCount: number
  skippedRows: number
}

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim()
}

function detectDelimiter(headerLine: string): string {
  const candidates = [',', ';', '\t']
  let best = ','
  let maxCount = -1
  for (const delim of candidates) {
    const count = headerLine.split(delim).length - 1
    if (count > maxCount) {
      maxCount = count
      best = delim
    }
  }
  return best
}

function parseCsvRows(text: string, delimiter: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    const next = clean[i + 1]
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"'
        i += 1
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
      continue
    }
    if (ch === '"') {
      inQuotes = true
    } else if (ch === delimiter) {
      row.push(field.trim())
      field = ''
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim())
      if (row.some((c) => c.length > 0)) rows.push(row)
      row = []
      field = ''
      i += 1
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim())
      if (row.some((c) => c.length > 0)) rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }

  row.push(field.trim())
  if (row.some((c) => c.length > 0)) rows.push(row)
  return rows
}

function parseAmountCell(raw: string): number | null {
  if (!raw) return null
  const cleaned = raw.replace(/[^0-9.,-]/g, '').trim()
  if (!cleaned || cleaned === '-') return null
  const isNeg = cleaned.startsWith('-')
  const unsigned = cleaned.replace(/-/g, '')
  const lastComma = unsigned.lastIndexOf(',')
  const lastDot = unsigned.lastIndexOf('.')

  let numStr = unsigned
  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) {
      // Formato europeo: 1.234,56
      numStr = unsigned.replace(/\./g, '').replace(',', '.')
    } else {
      // Formato México / US: 1,234.56
      numStr = unsigned.replace(/,/g, '')
    }
  } else if (lastComma > -1) {
    const decimals = unsigned.length - lastComma - 1
    numStr = decimals === 2 ? unsigned.replace(',', '.') : unsigned.replace(/,/g, '')
  }

  const parsed = Number.parseFloat(numStr)
  if (!Number.isFinite(parsed) || parsed === 0) return null
  return isNeg ? -Math.abs(parsed) : Math.abs(parsed)
}

function parseDateCell(raw: string, fallbackDate: string): string {
  const s = (raw || '').trim()
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/)
  if (dmy) {
    const day = Number(dmy[1])
    const month = Number(dmy[2])
    const rawYear = Number(dmy[3])
    const year = rawYear < 100 ? 2000 + rawYear : rawYear
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }
  return fallbackDate
}

const VALID_CURRENCIES = new Set<CurrencyCode>(
  Object.keys(APP_CONFIG.currencies) as CurrencyCode[]
)

function parseCycleLabel(raw: string): BillingCycle {
  const n = normalize(raw)
  if (n.includes('unico') || n.includes('once')) return 'once'
  if (n.includes('quincenal') || n.includes('biweekly')) return 'biweekly'
  if (n.includes('catorcenal') || n.includes('fortnight')) return 'fortnightly'
  if (n.includes('semanal') || n.includes('weekly')) return 'weekly'
  if (n.includes('trimestral') || n.includes('quarter')) return 'quarterly'
  if (n.includes('anual') || n.includes('year')) return 'yearly'
  return 'once'
}

/**
 * Importador 100% local de archivos CSV (exportaciones propias o estados de cuenta
 * de BBVA, Nu, Santander, Mercado Pago y bancos genéricos) con detección de duplicados.
 */
export class CsvImportService {
  public parse(
    csvText: string,
    existingEntries: SubscriptionEntry[],
    defaultCurrency: CurrencyCode = 'MXN',
    referenceDate = new Date()
  ): CsvImportResult {
    const todayStr = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, '0')}-${String(referenceDate.getDate()).padStart(2, '0')}`
    const firstNonEmpty =
      csvText
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .find((l) => l.trim().length > 0) ?? ''
    const delimiter = detectDelimiter(firstNonEmpty)
    const rows = parseCsvRows(csvText, delimiter)
    if (rows.length < 2) {
      return { candidates: [], delimiter, totalRows: 0, duplicateCount: 0, skippedRows: 0 }
    }

    const headers = rows[0].map((h) => normalize(h))
    const findCol = (...aliases: string[]) =>
      headers.findIndex((h) => aliases.some((a) => h === a || h.includes(a)))

    const dateIdx = findCol('fecha', 'date', 'dia', 'operacion')
    const titleIdx = findCol(
      'nombre',
      'concepto',
      'descripcion',
      'description',
      'comercio',
      'referencia',
      'movimiento',
      'detalle'
    )
    const amountIdx = findCol('monto', 'importe', 'amount', 'total', 'cantidad')
    const cargoIdx = findCol('cargo', 'debito', 'retiro', 'egreso', 'salida')
    const abonoIdx = findCol('abono', 'credito', 'deposito', 'ingreso', 'entrada')
    const typeIdx = findCol('tipo', 'type')
    const catIdx = findCol('categoria', 'category')
    const cycleIdx = findCol('frecuencia', 'ciclo', 'cycle')
    const curIdx = findCol('moneda', 'currency', 'divisa')
    const statusIdx = findCol('estado', 'status')
    const notesIdx = findCol('notas', 'notes', 'observaciones')

    if (titleIdx === -1 && amountIdx === -1 && cargoIdx === -1 && abonoIdx === -1) {
      throw new Error('No se encontraron columnas válidas de concepto y monto en el CSV.')
    }

    const candidates: CsvImportCandidate[] = []
    let skippedRows = 0

    for (let r = 1; r < rows.length; r++) {
      const cols = rows[r]
      const rawTitle = (titleIdx >= 0 ? cols[titleIdx] : cols[0])?.trim() ?? ''
      if (!rawTitle) {
        skippedRows += 1
        continue
      }

      let signedAmount: number | null = null
      if (amountIdx >= 0) {
        signedAmount = parseAmountCell(cols[amountIdx] ?? '')
      } else {
        const cargo = cargoIdx >= 0 ? parseAmountCell(cols[cargoIdx] ?? '') : null
        const abono = abonoIdx >= 0 ? parseAmountCell(cols[abonoIdx] ?? '') : null
        if (abono !== null && Math.abs(abono) > 0) signedAmount = Math.abs(abono)
        else if (cargo !== null && Math.abs(cargo) > 0) signedAmount = -Math.abs(cargo)
      }

      if (signedAmount === null) {
        skippedRows += 1
        continue
      }

      const dateStr = parseDateCell(dateIdx >= 0 ? cols[dateIdx] : '', todayStr)
      const rawType = typeIdx >= 0 ? normalize(cols[typeIdx] ?? '') : ''
      const isIncome =
        rawType.includes('ingreso') || rawType.includes('income') || signedAmount > 0
      const amount = Math.round(Math.abs(signedAmount) * 100) / 100
      const rawCur = (curIdx >= 0 ? cols[curIdx] : '').toUpperCase().trim() as CurrencyCode
      const currency = VALID_CURRENCIES.has(rawCur) ? rawCur : defaultCurrency
      const cycle = cycleIdx >= 0 ? parseCycleLabel(cols[cycleIdx] ?? '') : 'once'
      const rawStatus = statusIdx >= 0 ? normalize(cols[statusIdx] ?? '') : ''
      const markAsPaid =
        rawStatus.length > 0
          ? rawStatus.includes('pagado') || rawStatus.includes('recibido')
          : dateStr <= todayStr

      const enriched = quickEntryParser.parse(rawTitle, referenceDate, currency)
      const kind: EntryKind = rawType.includes('suscrip')
        ? 'subscription'
        : isIncome
          ? 'income'
          : enriched.kind === 'subscription' && cycle !== 'once'
            ? 'subscription'
            : 'expense'

      const category = (catIdx >= 0 && cols[catIdx]?.trim()) || enriched.category
      const normTitle = normalize(rawTitle)

      const duplicateEntry = existingEntries.find((e) => {
        const sameAmount = Math.abs(e.amount - amount) <= 0.02
        if (!sameAmount) return false
        const eNorm = normalize(e.title)
        const similarTitle =
          eNorm === normTitle ||
          (normTitle.length >= 4 && (eNorm.includes(normTitle) || normTitle.includes(eNorm)))
        if (!similarTitle) return false
        return e.startDate === dateStr || (e.cycle !== 'once' && e.paidDates.includes(dateStr))
      })

      const duplicateWithinBatch = candidates.some(
        (c) =>
          c.dateStr === dateStr &&
          Math.abs(c.amount - amount) <= 0.02 &&
          normalize(c.title) === normTitle
      )

      const isDuplicate = Boolean(duplicateEntry || duplicateWithinBatch)

      candidates.push({
        id: `csv-${r}-${dateStr}-${amount}`,
        dateStr,
        title: rawTitle.slice(0, 60),
        amount,
        currency,
        kind,
        cycle,
        category,
        iconType: enriched.iconType,
        iconKey: kind === 'income' && enriched.kind !== 'income' ? '💼' : enriched.iconKey,
        color: kind === 'income' && enriched.kind !== 'income' ? '#10B981' : enriched.color,
        markAsPaid,
        notes: (notesIdx >= 0 ? cols[notesIdx] : '')?.trim() || 'Importado desde CSV',
        isDuplicate,
        duplicateReason: duplicateEntry
          ? 'Ya existe en tu bóveda'
          : duplicateWithinBatch
            ? 'Repetido en el archivo'
            : undefined,
      })
    }

    return {
      candidates,
      delimiter,
      totalRows: rows.length - 1,
      duplicateCount: candidates.filter((c) => c.isDuplicate).length,
      skippedRows,
    }
  }

  public toSubscriptionEntry(candidate: CsvImportCandidate): SubscriptionEntry {
    const now = new Date().toISOString()
    return {
      id: typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: candidate.title,
      amount: candidate.amount,
      currency: candidate.currency,
      kind: candidate.kind,
      iconType: candidate.iconType,
      iconKey: candidate.iconKey,
      color: candidate.color,
      cycle: candidate.cycle,
      startDate: candidate.dateStr,
      reminderDaysBefore: candidate.cycle === 'once' ? 0 : 2,
      category: candidate.category,
      notes: candidate.notes,
      paidDates: candidate.markAsPaid ? [candidate.dateStr] : [],
      paymentHistory: {},
      active: true,
      createdAt: now,
      updatedAt: now,
    }
  }
}

export const csvImportService = new CsvImportService()
