import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Plus, Repeat, RotateCcw, Trash2 } from 'lucide-react'
import type { CurrencyCode, OccurrenceItem, SortMode } from '../types'
import { CYCLE_LABELS, formatMoney, formatRelativeDateEs, getOccurrenceAmount } from '../lib/dates'
import { EntryIcon } from './EntryIcon'
import { SwipeRow } from './SwipeRow'

interface UpcomingListProps {
  title: string
  occurrences: OccurrenceItem[]
  sortMode: SortMode
  hidePaid?: boolean
  onSortChange: (mode: SortMode) => void
  onTogglePaid: (entryId: string, dateStr: string) => void
  onDeleteEntry: (entryId: string) => void
  onEditEntry: (entryId: string) => void
  onSelectDate?: (dateStr: string) => void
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
  hidePaid = false,
  onSortChange,
  onTogglePaid,
  onDeleteEntry,
  onEditEntry,
  onSelectDate,
  onAddNew,
}) => {
  const [sortOpen, setSortOpen] = useState(false)

  const sorted = useMemo(() => {
    const base = hidePaid ? occurrences.filter((o) => !o.isPaid) : occurrences
    const copy = [...base]
    if (sortMode === 'amount') {
      copy.sort(
        (a, b) =>
          Number(a.isPaid) - Number(b.isPaid) ||
          getOccurrenceAmount(b) - getOccurrenceAmount(a)
      )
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
          getOccurrenceAmount(b) - getOccurrenceAmount(a)
      )
    }
    return copy
  }, [occurrences, sortMode, hidePaid])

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
            {sorted.length}
          </span>
        </div>

        {/* Selector de orden estilo pill */}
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
            {hidePaid && occurrences.length > 0
              ? '¡Todo pagado este mes!'
              : 'Sin pagos programados en este mes'}
          </p>
          <p className="text-[12.5px] mb-4" style={{ color: 'var(--text-muted)' }}>
            {hidePaid && occurrences.length > 0
              ? 'Desactiva el filtro de pendientes para ver los pagos completados.'
              : 'Agrega una suscripción o gasto recurrente para verlo en el calendario.'}
          </p>
          {!(hidePaid && occurrences.length > 0) && (
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold cursor-pointer active:scale-95 transition-transform bg-emerald-500 text-zinc-950"
            >
              <Plus className="w-4 h-4" />
              Agregar pago
            </button>
          )}
        </motion.div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {sorted.map((occ) => {
              const isIncome = occ.entry.kind === 'income'
              return (
                <motion.div
                  key={`${occ.entry.id}-${occ.dateStr}`}
                  layout="position"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, height: 0, marginBottom: 0 }}
                  transition={{
                    duration: 0.18,
                    ease: 'easeOut',
                  }}
                >
                  <SwipeRow
                    rightAction={{
                      label: occ.isPaid ? 'Pendiente' : isIncome ? 'Recibido' : 'Pagado',
                      icon: occ.isPaid ? (
                        <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
                      ) : (
                        <Check className="w-4 h-4" strokeWidth={3} />
                      ),
                      bgClass: occ.isPaid ? 'bg-amber-400' : 'bg-emerald-500',
                      textClass: 'text-zinc-950',
                      onTrigger: () => onTogglePaid(occ.entry.id, occ.dateStr),
                    }}
                    leftAction={{
                      label: 'Eliminar',
                      icon: <Trash2 className="w-4 h-4" strokeWidth={2.4} />,
                      bgClass: 'bg-rose-500',
                      textClass: 'text-white',
                      onTrigger: () => onDeleteEntry(occ.entry.id),
                    }}
                  >
                    <div className="group flex items-center gap-2.5 px-3 py-2.5">
                      {/* Área unificada para editar (icono + título + precio) */}
                      <button
                        type="button"
                        onClick={() => onEditEntry(occ.entry.id)}
                        className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className={`relative shrink-0 transition-opacity ${occ.isPaid ? 'opacity-60' : ''}`}>
                          <EntryIcon
                            iconType={occ.entry.iconType}
                            iconKey={occ.entry.iconKey}
                            color={occ.entry.color}
                            size="md"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[14.5px] font-semibold truncate ${
                                occ.isPaid ? 'line-through opacity-55' : ''
                              }`}
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {occ.entry.title}
                            </span>
                            {(occ.entry.kind === 'subscription' || isIncome) && occ.entry.cycle !== 'once' && (
                              <Repeat
                                className="w-3 h-3 shrink-0 opacity-50"
                                style={{ color: isIncome ? 'var(--accent)' : 'var(--text-secondary)' }}
                              />
                            )}
                          </div>
                          <div className="flex items-center gap-1 mt-0.5 text-[11.5px] min-w-0">
                            <span
                              className={`shrink-0 whitespace-nowrap ${
                                occ.isToday && !occ.isPaid ? 'font-semibold' : ''
                              }`}
                              style={{
                                color:
                                  occ.isToday && !occ.isPaid
                                    ? 'var(--accent)'
                                    : occ.isPast && !occ.isPaid && !isIncome
                                      ? 'var(--danger)'
                                      : 'var(--text-secondary)',
                              }}
                            >
                              {occ.isPaid
                                ? `${isIncome ? 'Recibido' : 'Pagado'} · ${formatRelativeDateEs(occ.date)}`
                                : formatRelativeDateEs(occ.date)}
                            </span>
                            <span className="shrink-0" style={{ color: 'var(--text-muted)' }}>·</span>
                            <span className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              {isIncome && occ.entry.cycle === 'once'
                                ? 'Ingreso único'
                                : CYCLE_LABELS[occ.entry.cycle]}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div
                            className={`text-[14.5px] font-bold tabular-nums leading-tight ${
                              occ.isPaid ? 'opacity-50' : ''
                            } ${isIncome ? 'text-emerald-400' : ''}`}
                            style={isIncome ? undefined : { color: 'var(--text-primary)' }}
                          >
                            {isIncome ? '+' : ''}
                            {formatMoney(getOccurrenceAmount(occ), occ.entry.currency)}
                          </div>
                          {Math.abs(getOccurrenceAmount(occ) - occ.entry.amount) >= 0.005 ? (
                            <span
                              onClick={(e) => {
                                if (!onSelectDate) return
                                e.stopPropagation()
                                onSelectDate(occ.dateStr)
                              }}
                              className="inline-block text-[10px] font-semibold leading-tight mt-0.5 px-1.5 py-0.5 rounded-full"
                              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                            >
                              {isIncome && occ.entry.addToSavings ? 'Ajustado · Ahorro' : 'Ajustado'}
                            </span>
                          ) : isIncome && occ.entry.addToSavings ? (
                            <span className="inline-block text-[10px] font-semibold leading-tight mt-0.5 px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                              → Ahorro
                            </span>
                          ) : (
                            occ.entry.cycle === 'biweekly' &&
                            occ.dayOfMonth === 31 && (
                              <span
                                onClick={(e) => {
                                  if (!onSelectDate) return
                                  e.stopPropagation()
                                  onSelectDate(occ.dateStr)
                                }}
                                className="inline-block text-[10px] font-semibold leading-tight mt-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500"
                              >
                                +1 día · Ajustar
                              </span>
                            )
                          )}
                        </div>
                      </button>

                      {/* Check visible para marcar como pagado / recibido */}
                      <button
                        type="button"
                        onClick={() => onTogglePaid(occ.entry.id, occ.dateStr)}
                        aria-label={
                          occ.isPaid
                            ? 'Marcar como pendiente'
                            : isIncome
                              ? 'Marcar como recibido'
                              : 'Marcar como pagado'
                        }
                        title={
                          occ.isPaid
                            ? 'Marcar como pendiente'
                            : isIncome
                              ? 'Marcar como recibido'
                              : 'Marcar como pagado'
                        }
                        className={`w-8.5 h-8.5 rounded-full flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-all ${
                          occ.isPaid
                            ? 'bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/25'
                            : 'border border-[var(--border-strong)] hover:border-emerald-400 text-[var(--text-muted)] hover:text-emerald-400'
                        }`}
                      >
                        <Check
                          className={`w-4 h-4 ${occ.isPaid ? '' : 'opacity-45'}`}
                          strokeWidth={occ.isPaid ? 3.2 : 2.5}
                        />
                      </button>
                    </div>
                  </SwipeRow>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  )
}
