import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Plus, Repeat } from 'lucide-react'
import type { CurrencyCode, OccurrenceItem, SortMode } from '../types'
import { CYCLE_LABELS, formatMoney, formatRelativeDateEs } from '../lib/dates'
import { EntryIcon } from './EntryIcon'

interface UpcomingListProps {
  title: string
  occurrences: OccurrenceItem[]
  sortMode: SortMode
  onSortChange: (mode: SortMode) => void
  onTogglePaid: (entryId: string, dateStr: string) => void
  onEditEntry: (entryId: string) => void
  onAddNew: () => void
  fallbackCurrency: CurrencyCode
}

const SORT_LABELS: Record<SortMode, string> = {
  date: 'Por fecha',
  amount: 'Por monto',
  name: 'Por nombre',
}

export const UpcomingList: React.FC<UpcomingListProps> = ({
  title,
  occurrences,
  sortMode,
  onSortChange,
  onTogglePaid,
  onEditEntry,
  onAddNew,
}) => {
  const [sortOpen, setSortOpen] = useState(false)

  const sorted = useMemo(() => {
    const copy = [...occurrences]
    if (sortMode === 'amount') {
      copy.sort((a, b) => Number(a.isPaid) - Number(b.isPaid) || b.entry.amount - a.entry.amount)
    } else if (sortMode === 'name') {
      copy.sort(
        (a, b) =>
          Number(a.isPaid) - Number(b.isPaid) || a.entry.title.localeCompare(b.entry.title, 'es')
      )
    } else {
      copy.sort(
        (a, b) =>
          Number(a.isPaid) - Number(b.isPaid) ||
          a.date.getTime() - b.date.getTime() ||
          b.entry.amount - a.entry.amount
      )
    }
    return copy
  }, [occurrences, sortMode])

  return (
    <section className="mt-7">
      <div className="flex items-center justify-between mb-3 px-0.5">
        <div className="flex items-center gap-2">
          <h3 className="text-[17px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {title}
          </h3>
          <span
            className="text-[12px] font-semibold px-2 py-0.5 rounded-full tabular-nums"
            style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
          >
            {occurrences.length}
          </span>
        </div>

        {/* Selector de orden estilo pill del video */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setSortOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-[13px] font-medium px-2.5 py-1 rounded-full cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--text-secondary)' }}
          >
            {SORT_LABELS[sortMode]}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${sortOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <AnimatePresence>
            {sortOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setSortOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-1.5 z-40 w-36 rounded-2xl p-1.5 glass-panel shadow-xl"
                >
                  {(['date', 'amount', 'name'] as SortMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        onSortChange(m)
                        setSortOpen(false)
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-[13px] font-medium flex items-center justify-between cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                      style={{
                        color: sortMode === m ? 'var(--accent)' : 'var(--text-primary)',
                      }}
                    >
                      {SORT_LABELS[m]}
                      {sortMode === m && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {sorted.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl p-6 text-center"
          style={{
            background: 'var(--bg-surface)',
            border: '1px dashed var(--border-strong)',
          }}
        >
          <p className="text-[14px] font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
            Sin pagos programados en este mes
          </p>
          <p className="text-[12.5px] mb-4" style={{ color: 'var(--text-muted)' }}>
            Agrega una suscripción o gasto recurrente para verlo en el calendario.
          </p>
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold cursor-pointer active:scale-95 transition-transform bg-emerald-500 text-zinc-950"
          >
            <Plus className="w-4 h-4" />
            Agregar pago
          </button>
        </motion.div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {sorted.map((occ) => (
              <motion.div
                key={`${occ.entry.id}-${occ.dateStr}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{
                  duration: 0.18,
                  ease: 'easeOut',
                }}
                className="group flex items-center gap-3 rounded-[20px] px-3.5 py-3 transition-colors"
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {/* Toggle pagado rápido */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onTogglePaid(occ.entry.id, occ.dateStr)
                  }}
                  aria-label={occ.isPaid ? 'Marcar como pendiente' : 'Marcar como pagado'}
                  className={`relative shrink-0 cursor-pointer active:scale-90 transition-transform ${
                    occ.isPaid ? 'opacity-60' : ''
                  }`}
                >
                  <EntryIcon
                    iconType={occ.entry.iconType}
                    iconKey={occ.entry.iconKey}
                    color={occ.entry.color}
                    size="lg"
                  />
                  {occ.isPaid && (
                    <span className="absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center ring-2 ring-[var(--bg-surface)]">
                      <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                    </span>
                  )}
                </button>

                {/* Info principal */}
                <button
                  type="button"
                  onClick={() => onEditEntry(occ.entry.id)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[15px] font-semibold truncate ${
                        occ.isPaid ? 'line-through opacity-55' : ''
                      }`}
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {occ.entry.title}
                    </span>
                    {occ.entry.kind === 'subscription' && occ.entry.cycle !== 'once' && (
                      <Repeat
                        className="w-3 h-3 shrink-0 opacity-50"
                        style={{ color: 'var(--text-secondary)' }}
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[12.5px]">
                    <span
                      className={`truncate ${
                        occ.isToday && !occ.isPaid ? 'font-semibold' : ''
                      }`}
                      style={{
                        color:
                          occ.isToday && !occ.isPaid
                            ? 'var(--accent)'
                            : occ.isPast && !occ.isPaid
                              ? 'var(--danger)'
                              : 'var(--text-secondary)',
                      }}
                    >
                      {occ.isPaid
                        ? `Pagado · ${formatRelativeDateEs(occ.date)}`
                        : formatRelativeDateEs(occ.date)}
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>·</span>
                    <span className="truncate text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                      {CYCLE_LABELS[occ.entry.cycle]}
                    </span>
                  </div>
                </button>

                {/* Precio */}
                <button
                  type="button"
                  onClick={() => onEditEntry(occ.entry.id)}
                  className="text-right shrink-0 cursor-pointer"
                >
                  <div
                    className={`text-[15.5px] font-bold tabular-nums ${
                      occ.isPaid ? 'opacity-50' : ''
                    }`}
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {formatMoney(occ.entry.amount, occ.entry.currency)}
                  </div>
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </section>
  )
}
