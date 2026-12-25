import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Plus, RotateCcw, Trash2 } from 'lucide-react'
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

interface DayGroup {
  dateStr: string
  label: string
  isToday: boolean
  netTotal: number
  hasIncome: boolean
  items: OccurrenceItem[]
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
  fallbackCurrency,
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
          a.date.getTime() - b.date.getTime() ||
          Number(a.isPaid) - Number(b.isPaid) ||
          getOccurrenceAmount(b) - getOccurrenceAmount(a)
      )
    }
    return copy
  }, [occurrences, sortMode, hidePaid])

  const dayGroups = useMemo<DayGroup[]>(() => {
    if (sortMode !== 'date') return []
    const map = new Map<string, DayGroup>()
    for (const occ of sorted) {
      const amt = getOccurrenceAmount(occ)
      const isIncome = occ.entry.kind === 'income'
      const signed = isIncome ? amt : -amt
      const existing = map.get(occ.dateStr)
      if (existing) {
        existing.items.push(occ)
        existing.netTotal += signed
        if (isIncome) existing.hasIncome = true
      } else {
        map.set(occ.dateStr, {
          dateStr: occ.dateStr,
          label: formatRelativeDateEs(occ.date).toUpperCase(),
          isToday: occ.isToday,
          netTotal: signed,
          hasIncome: isIncome,
          items: [occ],
        })
      }
    }
    return Array.from(map.values())
  }, [sorted, sortMode])

  const renderRow = (occ: OccurrenceItem, grouped: boolean) => {
    const isIncome = occ.entry.kind === 'income'
    const cycleLabel =
      isIncome && occ.entry.cycle === 'once' ? 'Ingreso único' : CYCLE_LABELS[occ.entry.cycle]
    const statusPrefix = occ.isPaid ? (isIncome ? 'Recibido' : 'Pagado') : null

    return (
      <SwipeRow
        grouped={grouped}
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
        <div className="group flex items-center gap-3 px-3.5 py-3">
          <button
            type="button"
            onClick={() => onEditEntry(occ.entry.id)}
            className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
          >
            <div className={`relative shrink-0 transition-opacity ${occ.isPaid ? 'opacity-55' : ''}`}>
              <EntryIcon
                iconType={occ.entry.iconType}
                iconKey={occ.entry.iconKey}
                color={occ.entry.color}
                size="md"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div
                className={`text-[15px] font-semibold truncate leading-snug ${
                  occ.isPaid ? 'line-through opacity-55' : ''
                }`}
                style={{ color: 'var(--text-primary)' }}
              >
                {occ.entry.title}
              </div>

              <div className="flex items-center gap-1.5 mt-0.5 text-[12px] min-w-0">
                {!grouped && (
                  <>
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
                      {statusPrefix
                        ? `${statusPrefix} · ${formatRelativeDateEs(occ.date)}`
                        : formatRelativeDateEs(occ.date)}
                    </span>
                    <span className="shrink-0" style={{ color: 'var(--text-muted)' }}>·</span>
                  </>
                )}
                <span
                  className="truncate"
                  style={{
                    color:
                      grouped && occ.isPast && !occ.isPaid && !isIncome
                        ? 'var(--danger)'
                        : grouped && statusPrefix
                          ? 'var(--accent)'
                          : 'var(--text-secondary)',
                  }}
                >
                  {grouped && statusPrefix ? `${statusPrefix} · ${cycleLabel}` : cycleLabel}
                </span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div
                className={`text-[15px] font-bold tabular-nums leading-tight ${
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
                  className="inline-block text-[10px] font-semibold leading-tight mt-1 px-1.5 py-0.5 rounded-full"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  {isIncome && occ.entry.addToSavings ? 'Ajustado · Ahorro' : 'Ajustado'}
                </span>
              ) : isIncome && occ.entry.addToSavings ? (
                <span className="inline-block text-[10px] font-semibold leading-tight mt-1 px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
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
                    className="inline-block text-[10px] font-semibold leading-tight mt-1 px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500"
                  >
                    +1 día · Ajustar
                  </span>
                )
              )}
            </div>
          </button>

          {/* Check discreto */}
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
            className={`w-7.5 h-7.5 rounded-full flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-all ${
              occ.isPaid
                ? 'bg-emerald-500 text-zinc-950'
                : 'border border-[var(--border-subtle)] hover:border-emerald-400/70 text-[var(--text-muted)] hover:text-emerald-400'
            }`}
          >
            <Check
              className={`w-3.5 h-3.5 ${occ.isPaid ? '' : 'opacity-40'}`}
              strokeWidth={occ.isPaid ? 3.2 : 2.3}
            />
          </button>
        </div>
      </SwipeRow>
    )
  }

  return (
    <section className="mt-7">
      <div className="flex items-center justify-between mb-3.5 px-0.5">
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
      ) : sortMode === 'date' ? (
        /* Opción A: agrupado por fecha con una sola tarjeta por día y neto diario */
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {dayGroups.map((group) => {
              const cur = group.items[0]?.entry.currency ?? fallbackCurrency
              const netPositive = group.netTotal > 0
              const netNegative = group.netTotal < 0
              return (
                <motion.div
                  key={group.dateStr}
                  layout="position"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                >
                  <div className="flex items-center justify-between px-1 mb-1.5">
                    <span
                      className="text-[11px] font-semibold tracking-wider"
                      style={{ color: group.isToday ? 'var(--accent)' : 'var(--text-muted)' }}
                    >
                      {group.label}
                    </span>
                    <span
                      className={`text-[12px] font-semibold tabular-nums ${
                        netPositive ? 'text-emerald-400' : ''
                      }`}
                      style={netPositive ? undefined : { color: netNegative ? 'var(--text-secondary)' : 'var(--text-muted)' }}
                    >
                      {netPositive ? '+' : ''}
                      {formatMoney(group.netTotal, cur)}
                    </span>
                  </div>

                  <div
                    className="rounded-[20px] overflow-hidden divide-y"
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    {group.items.map((occ) => (
                      <div
                        key={`${occ.entry.id}-${occ.dateStr}`}
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        {renderRow(occ, true)}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {sorted.map((occ) => (
              <motion.div
                key={`${occ.entry.id}-${occ.dateStr}`}
                layout="position"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, height: 0, marginBottom: 0 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                {renderRow(occ, false)}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </section>
  )
}
