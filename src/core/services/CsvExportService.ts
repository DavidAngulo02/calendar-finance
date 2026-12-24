import type { SubscriptionEntry } from '../../types'
import { APP_CONFIG } from '../config/app.config'
import { RecurrenceEngine, recurrenceEngine } from '../domain/RecurrenceEngine'

/**
 * Exportador POO de archivos .csv compatibles con Excel y Google Sheets (UTF-8 BOM).
 * Generación 100% local en el cliente (Zero-Knowledge).
 */
export class CsvExportService {
  constructor(private readonly calendar: RecurrenceEngine = recurrenceEngine) {}

  public download(entries: SubscriptionEntry[], monthsAhead = 12): void {
    const now = new Date()
    const rows: string[][] = [
      [
        'Fecha',
        'Tipo',
        'Nombre',
        'Categoría',
        'Frecuencia',
        'Monto',
        'Moneda',
        'Estado',
        'Método / Cuenta',
        'Notas',
      ],
    ]

    for (let i = 0; i < monthsAhead; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
      const occs = this.calendar.getMonthOccurrences(entries, d.getFullYear(), d.getMonth())

      for (const occ of occs) {
        const isIncome = occ.entry.kind === 'income'
        const amount = this.calendar.getOccurrenceAmount(occ)
        const signedAmount = isIncome ? amount : -amount
        const typeLabel =
          occ.entry.kind === 'subscription'
            ? 'Suscripción'
            : isIncome
              ? 'Ingreso'
              : 'Gasto'
        const statusLabel = occ.isPaid
          ? isIncome
            ? 'Recibido'
            : 'Pagado'
          : 'Pendiente'

        rows.push([
          occ.dateStr,
          typeLabel,
          occ.entry.title,
          occ.entry.category,
          APP_CONFIG.cycleLabels[occ.entry.cycle],
          signedAmount.toFixed(2),
          occ.entry.currency,
          statusLabel,
          occ.entry.paymentMethod ?? '',
          occ.entry.notes ?? '',
        ])
      }
    }

    const csvBody = rows
      .map((cols) => cols.map((cell) => this.escapeCell(cell)).join(','))
      .join('\r\n')

    // BOM UTF-8 (\uFEFF) para que Microsoft Excel respete acentos y ñ
    const blob = new Blob([`\uFEFF${csvBody}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `calendar-finance-resumen-${this.calendar.toDateStr(now)}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  private escapeCell(value: string): string {
    const str = String(value ?? '')
    // Neutralizar inyección de fórmulas en Excel (=, +, -, @) salvo números firmados válidos
    const safe =
      /^[=@]/.test(str) || (/^[+-]/.test(str) && !/^[+-]?\d+(\.\d+)?$/.test(str))
        ? `'${str}`
        : str
    if (/[",\n\r]/.test(safe)) {
      return `"${safe.replace(/"/g, '""')}"`
    }
    return safe
  }
}

export const csvExportService = new CsvExportService()
