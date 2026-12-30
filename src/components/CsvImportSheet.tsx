import React, { useEffect, useState } from 'react'
import { Check, FileSpreadsheet, AlertTriangle } from 'lucide-react'
import type { CsvImportCandidate, CsvImportResult } from '../core/services/CsvImportService'
import { recurrenceEngine } from '../core'
import { hapticSuccess, hapticTap } from '../lib/haptics'
import { BottomSheet } from './ui'

interface CsvImportSheetProps {
  open: boolean
  result: CsvImportResult | null
  onClose: () => void
  onConfirmImport: (selected: CsvImportCandidate[]) => Promise<void>
}

export const CsvImportSheet: React.FC<CsvImportSheetProps> = ({
  open,
  result,
  onClose,
  onConfirmImport,
}) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open || !result) return
    setSelectedIds(new Set(result.candidates.filter((c) => !c.isDuplicate).map((c) => c.id)))
    setBusy(false)
  }, [open, result])

  if (!result) return null

  const toggle = (id: string) => {
    hapticTap()
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectedItems = result.candidates.filter((c) => selectedIds.has(c.id))

  const handleConfirm = async () => {
    if (selectedItems.length === 0 || busy) return
    setBusy(true)
    try {
      await onConfirmImport(selectedItems)
      hapticSuccess()
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Importar movimientos CSV"
      subtitle={`${result.candidates.length} filas leídas · ${result.duplicateCount} posibles duplicados`}
      titleBadge={<FileSpreadsheet className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />}
    >
      <div className="space-y-3">
        {result.duplicateCount > 0 && (
          <div className="rounded-2xl p-3 bg-amber-500/12 border border-amber-500/25 flex items-start gap-2 text-[12px] text-amber-400">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Desmarcamos automáticamente {result.duplicateCount}{' '}
              {result.duplicateCount === 1 ? 'duplicado' : 'duplicados'} para evitar cobros repetidos.
            </span>
          </div>
        )}

        <div className="flex items-center justify-between text-[12px] px-0.5">
          <span style={{ color: 'var(--text-muted)' }}>
            Delimitador detectado: <code>{result.delimiter === '\t' ? 'TAB' : result.delimiter}</code>
          </span>
          <button
            type="button"
            onClick={() => {
              if (selectedIds.size === result.candidates.length) {
                setSelectedIds(new Set())
              } else {
                setSelectedIds(new Set(result.candidates.map((c) => c.id)))
              }
            }}
            className="font-semibold cursor-pointer hover:underline"
            style={{ color: 'var(--accent)' }}
          >
            {selectedIds.size === result.candidates.length ? 'Desmarcar todo' : 'Seleccionar todo'}
          </button>
        </div>

        <div
          className="rounded-2xl overflow-hidden divide-y max-h-[42dvh] overflow-y-auto sheet-scroll border"
          style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface-elevated)' }}
        >
          {result.candidates.map((c) => {
            const checked = selectedIds.has(c.id)
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggle(c.id)}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                    checked ? 'border-transparent text-zinc-950' : 'border-current/25'
                  }`}
                  style={checked ? { background: 'var(--accent-solid)' } : undefined}
                >
                  {checked && <Check className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" />}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[13px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                      {c.title}
                    </span>
                    {c.isDuplicate && (
                      <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-500/15 text-amber-400 shrink-0">
                        Duplicado
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {c.dateStr} · {c.category}
                  </div>
                </div>
                <span
                  className={`text-[13px] font-bold tabular-nums shrink-0 ${
                    c.kind === 'income' ? 'text-emerald-400' : ''
                  }`}
                  style={c.kind === 'income' ? undefined : { color: 'var(--text-primary)' }}
                >
                  {c.kind === 'income' ? '+' : '-'}
                  {recurrenceEngine.formatMoney(c.amount, c.currency)}
                </span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          disabled={selectedItems.length === 0 || busy}
          onClick={handleConfirm}
          className="w-full h-[46px] rounded-2xl text-[14px] font-bold text-zinc-950 cursor-pointer disabled:opacity-45"
          style={{ background: 'var(--accent-solid)' }}
        >
          {busy
            ? 'Cifrando e importando…'
            : `Importar ${selectedItems.length} ${selectedItems.length === 1 ? 'movimiento' : 'movimientos'}`}
        </button>
      </div>
    </BottomSheet>
  )
}
