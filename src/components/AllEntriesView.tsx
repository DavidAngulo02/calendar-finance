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

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-3.5"
    >
      {/* Buscador con botón para limpiar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar ingreso, suscripción o gasto..."
          className="w-full pl-10 pr-10 py-3 rounded-2xl text-[14px] outline-none focus:ring-2 focus:ring-emerald-500/40"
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

      {/* Filtros con contadores */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {(
          [
            ['all', 'Todas'],
            ['income', 'Ingresos'],
            ['subscription', 'Suscripciones'],
            ['expense', 'Gastos'],
            ['paused', 'Pausadas'],
          ] as [FilterTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold shrink-0 cursor-pointer transition-colors tabular-nums ${
              filter === id
                ? 'bg-emerald-500 text-zinc-950'
                : 'text-[var(--text-secondary)] hover:bg-black/5 dark:hover:bg-white/10'
            }`}
            style={filter === id ? undefined : { background: 'var(--bg-pill)' }}
          >
            {label} <span className={filter === id ? 'opacity-75' : 'opacity-60'}>({counts[id]})</span>
          </button>
        ))}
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold bg-emerald-500 text-zinc-950 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nuevo registro
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {filtered.map((entry) => {
              const next = getNextOccurrence(entry)
              const isIncome = entry.kind === 'income'
              return (
                <motion.div
                  key={entry.id}
                  layout="position"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, height: 0, marginBottom: 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                >
                  <SwipeRow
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
                      className={`flex items-center gap-2.5 pl-3.5 pr-2 py-2.5 ${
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
                          size="lg"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-[15px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                            {entry.title}
                          </div>
                          <div className="text-[12px] truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {entry.active && next
                              ? `Próximo: ${formatRelativeDateEs(next.date)}`
                              : entry.active
                                ? CYCLE_LABELS[entry.cycle]
                                : 'Pausada'}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`text-[15px] font-bold tabular-nums ${isIncome ? 'text-emerald-400' : ''}`}
                            style={isIncome ? undefined : { color: 'var(--text-primary)' }}
                          >
                            {isIncome ? '+' : ''}
                            {formatMoney(entry.amount, entry.currency)}
                          </div>
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {CYCLE_LABELS[entry.cycle]}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleActive(entry.id)}
                        title={entry.active ? 'Pausar' : 'Reanudar'}
                        aria-label={entry.active ? `Pausar ${entry.title}` : `Reanudar ${entry.title}`}
                        className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-all hover:bg-black/5 dark:hover:bg-white/10"
                        style={{ color: entry.active ? 'var(--text-secondary)' : 'var(--accent)' }}
                      >
                        {entry.active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>
                    </div>
                  </SwipeRow>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  )
}
