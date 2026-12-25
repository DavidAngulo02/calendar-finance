import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Pause, Play, Plus, Search, Trash2, X } from 'lucide-react'
import type { SubscriptionEntry } from '../types'
import {
  CYCLE_LABELS,
  formatMoney,
  formatRelativeDateEs,
  getNextOccurrence,
} from '../lib/dates'
import { SubscriptionModel } from '../core'
import { EntryIcon } from './EntryIcon'
import { SwipeRow } from './SwipeRow'

interface AllEntriesViewProps {
  entries: SubscriptionEntry[]
  onEditEntry: (id: string) => void
  onToggleActive: (id: string) => void
  onDeleteEntry: (id: string) => void
  onAddNew: () => void
}

type FilterTab = 'all' | 'income' | 'subscription' | 'expense' | 'paused'

interface EntryGroup {
  id: string
  label: string
  isIncome: boolean
  monthlyTotal: number
  currency: SubscriptionEntry['currency']
  items: SubscriptionEntry[]
}

export const AllEntriesView: React.FC<AllEntriesViewProps> = ({
  entries,
  onEditEntry,
  onToggleActive,
  onDeleteEntry,
  onAddNew,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all')
  const [query, setQuery] = useState('')

  const counts = useMemo<Record<FilterTab, number>>(() => {
    let income = 0
    let subscription = 0
    let expense = 0
    let paused = 0
    for (const e of entries) {
      if (!e.active) {
        paused++
      } else if (e.kind === 'income') {
        income++
      } else if (e.kind === 'subscription') {
        subscription++
      } else {
        expense++
      }
    }
    return {
      all: entries.length,
      income,
      subscription,
      expense,
      paused,
    }
  }, [entries])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries
      .filter((e) => {
        if (filter === 'paused') return !e.active
        if (filter === 'income') return e.active && e.kind === 'income'
        if (filter === 'subscription') return e.active && e.kind === 'subscription'
        if (filter === 'expense') return e.active && e.kind === 'expense'
        return true
      })
      .filter(
        (e) =>
          !q ||
          e.title.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          e.notes.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(b.active) - Number(a.active) || b.amount - a.amount)
  }, [entries, filter, query])

  const groups = useMemo<EntryGroup[]>(() => {
    const buckets: Array<{ id: string; label: string; isIncome: boolean; items: SubscriptionEntry[] }> = [
      { id: 'income', label: 'INGRESOS', isIncome: true, items: [] },
      { id: 'subscription', label: 'SUSCRIPCIONES', isIncome: false, items: [] },
      { id: 'expense', label: 'GASTOS', isIncome: false, items: [] },
      { id: 'paused', label: 'PAUSADAS', isIncome: false, items: [] },
    ]
    for (const e of filtered) {
      if (!e.active) buckets[3].items.push(e)
      else if (e.kind === 'income') buckets[0].items.push(e)
      else if (e.kind === 'subscription') buckets[1].items.push(e)
      else buckets[2].items.push(e)
    }
    return buckets
      .filter((b) => b.items.length > 0)
      .map((b) => ({
        ...b,
        currency: b.items[0].currency,
        monthlyTotal: b.items.reduce((sum, item) => sum + new SubscriptionModel(item).monthlyEquivalent(), 0),
      }))
  }, [filtered])

  const renderEntryRow = (entry: SubscriptionEntry) => {
    const next = getNextOccurrence(entry)
    const isIncome = entry.kind === 'income'
    const cycleLabel =
      isIncome && entry.cycle === 'once' ? 'Ingreso único' : CYCLE_LABELS[entry.cycle]

    return (
      <SwipeRow
        grouped
        rightAction={{
          label: entry.active ? 'Pausar' : 'Reanudar',
          icon: entry.active ? (
            <Pause className="w-4 h-4" strokeWidth={2.4} />
          ) : (
            <Play className="w-4 h-4" strokeWidth={2.4} />
          ),
          bgClass: entry.active ? 'bg-amber-400' : 'bg-emerald-500',
          textClass: 'text-zinc-950',
          onTrigger: () => onToggleActive(entry.id),
        }}
        leftAction={{
          label: 'Eliminar',
          icon: <Trash2 className="w-4 h-4" strokeWidth={2.4} />,
          bgClass: 'bg-rose-500',
          textClass: 'text-white',
          onTrigger: () => onDeleteEntry(entry.id),
        }}
      >
        <div
          className={`flex items-center gap-2.5 px-3.5 py-2.5 ${
            !entry.active ? 'opacity-65' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => onEditEntry(entry.id)}
            className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer py-0.5"
          >
            <EntryIcon
              iconType={entry.iconType}
              iconKey={entry.iconKey}
              color={entry.color}
              size="md"
            />
            <div className="flex-1 min-w-0">
              <div className="text-[14.5px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {entry.title}
              </div>
              <div className="text-[11.5px] truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {entry.active && next
                  ? `Próx: ${formatRelativeDateEs(next.date)}`
                  : entry.active
                    ? cycleLabel
                    : 'Pausada'}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div
                className={`text-[14.5px] font-bold tabular-nums leading-tight ${isIncome ? 'text-emerald-400' : ''}`}
                style={isIncome ? undefined : { color: 'var(--text-primary)' }}
              >
                {isIncome ? '+' : ''}
                {formatMoney(entry.amount, entry.currency)}
              </div>
              <div className="text-[10.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {cycleLabel}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onToggleActive(entry.id)}
            title={entry.active ? 'Pausar' : 'Reanudar'}
            aria-label={entry.active ? `Pausar ${entry.title}` : `Reanudar ${entry.title}`}
            className="w-7.5 h-7.5 rounded-full flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-all hover:bg-black/5 dark:hover:bg-white/10"
            style={{
              border: '1px solid var(--border-subtle)',
              color: entry.active ? 'var(--text-muted)' : 'var(--accent)',
            }}
          >
            {entry.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        </div>
      </SwipeRow>
    )
  }

  const filterTabs: Array<[FilterTab, string]> = [
    ['all', 'Todo'],
    ['income', 'Ingresos'],
    ['subscription', 'Suscrips'],
    ['expense', 'Gastos'],
    ...(counts.paused > 0 ? ([['paused', 'Pausadas']] as Array<[FilterTab, string]>) : []),
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Buscador limpio */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar ingreso, suscripción o gasto..."
          className="w-full pl-10 pr-10 py-2.5 rounded-2xl text-[14px] outline-none"
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Limpiar búsqueda"
            className="w-7 h-7 rounded-full absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer transition-opacity hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filtros compactos estilo V1b */}
      <div
        className="flex items-center gap-1 p-1 rounded-full overflow-x-auto no-scrollbar"
        style={{ background: 'var(--bg-pill)', border: '1px solid var(--border-subtle)' }}
        role="tablist"
        aria-label="Filtrar movimientos"
      >
        {filterTabs.map(([id, label]) => {
          const active = filter === id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(id)}
              className="flex-1 min-w-fit px-2.5 py-1.5 rounded-full text-[12px] font-semibold shrink-0 cursor-pointer transition-colors tabular-nums whitespace-nowrap"
              style={
                active
                  ? { background: 'var(--bg-surface)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {label}
              {counts[id] > 0 && (
                <span className="ml-1 opacity-55 text-[11px]">{counts[id]}</span>
              )}
            </button>
          )
        })}
      </div>

      {filtered.length === 0 ? (
        <div
          className="rounded-3xl p-8 text-center"
          style={{ background: 'var(--bg-surface)', border: '1px dashed var(--border-strong)' }}
        >
          <p className="text-[14px] font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>
            No hay elementos que coincidan.
          </p>
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold cursor-pointer"
              style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
            >
              <X className="w-4 h-4" /> Limpiar búsqueda
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold text-zinc-950 cursor-pointer"
              style={{ background: 'var(--accent-solid)' }}
            >
              <Plus className="w-4 h-4" /> Nuevo registro
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {groups.map((group) => (
              <motion.section
                key={group.id}
                layout="position"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <div className="flex items-center justify-between px-1 mb-1.5">
                  <span
                    className="text-[10.5px] font-bold tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {group.label}
                  </span>
                  {group.id !== 'paused' && group.monthlyTotal > 0 && (
                    <span
                      className={`text-[11.5px] font-semibold tabular-nums ${
                        group.isIncome ? 'text-emerald-400' : ''
                      }`}
                      style={group.isIncome ? undefined : { color: 'var(--text-secondary)' }}
                    >
                      {group.isIncome ? '+' : ''}
                      {formatMoney(group.monthlyTotal, group.currency)}/mes
                    </span>
                  )}
                </div>

                <div
                  className="rounded-[20px] overflow-hidden divide-y"
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {group.items.map((entry) => (
                    <div key={entry.id} style={{ borderColor: 'var(--border-subtle)' }}>
                      {renderEntryRow(entry)}
                    </div>
                  ))}
                </div>
              </motion.section>
            ))}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  )
}
