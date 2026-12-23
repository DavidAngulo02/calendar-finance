import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Pencil, Plus, X } from 'lucide-react'
import type { CurrencyCode, OccurrenceItem } from '../types'
import { CYCLE_LABELS, MONTHS_ES, formatMoney, parseDateStr } from '../lib/dates'
import { EntryIcon } from './EntryIcon'

interface DayDetailSheetProps {
  dateStr: string | null
  occurrences: OccurrenceItem[]
  currency: CurrencyCode
  onClose: () => void
  onTogglePaid: (entryId: string, dateStr: string) => void
  onEditEntry: (entryId: string) => void
  onAddForDate: (dateStr: string) => void
}

export const DayDetailSheet: React.FC<DayDetailSheetProps> = ({
  dateStr,
  occurrences,
  currency,
  onClose,
  onTogglePaid,
  onEditEntry,
  onAddForDate,
}) => {
  const dateObj = dateStr ? parseDateStr(dateStr) : null
  const totalDay = occurrences.reduce((sum, o) => sum + o.entry.amount, 0)

  return (
    <AnimatePresence>
      {dateStr && dateObj && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[480px] rounded-t-[30px] p-5 pb-safe shadow-2xl"
            style={{
              background: 'var(--bg-surface)',
              borderTop: '1px solid var(--border-strong)',
            }}
          >
            <div className="w-10 h-1 rounded-full mx-auto mb-4 opacity-25 bg-current" />

            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-[20px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  {dateObj.getDate()} de {MONTHS_ES[dateObj.getMonth()]}
                </h3>
                <p className="text-[13px] mt-0.5 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  {occurrences.length === 0
                    ? 'Sin pagos programados'
                    : `${occurrences.length} ${occurrences.length === 1 ? 'pago' : 'pagos'} · Total ${formatMoney(totalDay, currency)}`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {occurrences.length > 0 && (
              <div className="space-y-2 max-h-[42vh] overflow-y-auto mb-4 pr-0.5">
                {occurrences.map((occ) => (
                  <div
                    key={`${occ.entry.id}-${occ.dateStr}`}
                    className="flex items-center gap-3 rounded-2xl p-3"
                    style={{
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <EntryIcon
                      iconType={occ.entry.iconType}
                      iconKey={occ.entry.iconKey}
                      color={occ.entry.color}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <div
                        className={`text-[15px] font-semibold truncate ${occ.isPaid ? 'line-through opacity-60' : ''}`}
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {occ.entry.title}
                      </div>
                      <div className="text-[12px] truncate" style={{ color: 'var(--text-secondary)' }}>
                        {CYCLE_LABELS[occ.entry.cycle]} · {occ.entry.category}
                      </div>
                    </div>
                    <div className="text-right shrink-0 mr-1">
                      <div className="text-[14.5px] font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                        {formatMoney(occ.entry.amount, occ.entry.currency)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTogglePaid(occ.entry.id, occ.dateStr)}
                      title={occ.isPaid ? 'Marcar pendiente' : 'Marcar pagado'}
                      className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                        occ.isPaid
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'border border-[var(--border-strong)] hover:border-emerald-400'
                      }`}
                    >
                      <Check className={`w-4 h-4 ${occ.isPaid ? '' : 'opacity-40'}`} strokeWidth={3} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onEditEntry(occ.entry.id)
                      }}
                      title="Editar"
                      className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onClose()
                onAddForDate(dateStr)
              }}
              className="w-full py-3.5 rounded-2xl font-semibold text-[14.5px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform bg-emerald-500 text-zinc-950"
            >
              <Plus className="w-4.5 h-4.5" strokeWidth={2.5} />
              Agregar pago para el {dateObj.getDate()} de {MONTHS_ES[dateObj.getMonth()].toLowerCase()}
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
