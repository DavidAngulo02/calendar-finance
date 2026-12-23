import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Pause, Play, Plus, Search } from 'lucide-react'
import type { SubscriptionEntry } from '../types'
import {
  CYCLE_LABELS,
  formatMoney,
  formatRelativeDateEs,
  getNextOccurrence,
} from '../lib/dates'
import { EntryIcon } from './EntryIcon'

interface AllEntriesViewProps {
  entries: SubscriptionEntry[]
  onEditEntry: (id: string) => void
  onToggleActive: (id: string) => void
  onAddNew: () => void
}

type FilterTab = 'all' | 'subscription' | 'expense' | 'paused'

export const AllEntriesView: React.FC<AllEntriesViewProps> = ({
  entries,
  onEditEntry,
  onToggleActive,
  onAddNew,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries
      .filter((e) => {
        if (filter === 'paused') return !e.active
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
      {/* Buscador */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar suscripción, gasto o categoría..."
          className="w-full pl-10 pr-4 py-3 rounded-2xl text-[14px] outline-none focus:ring-2 focus:ring-emerald-500/40"
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {(
          [
            ['all', 'Todas'],
            ['subscription', 'Suscripciones'],
            ['expense', 'Gastos'],
            ['paused', 'Pausadas'],
          ] as [FilterTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold shrink-0 cursor-pointer transition-colors ${
              filter === id
                ? 'bg-emerald-500 text-zinc-950'
                : 'text-[var(--text-secondary)] hover:bg-black/5 dark:hover:bg-white/10'
            }`}
            style={filter === id ? undefined : { background: 'var(--bg-pill)' }}
          >
            {label}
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
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold bg-emerald-500 text-zinc-950 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Nuevo registro
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {filtered.map((entry) => {
              const next = getNextOccurrence(entry)
              return (
                <motion.div
                  key={entry.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className={`flex items-center gap-3 rounded-[20px] px-3.5 py-3 ${
                    !entry.active ? 'opacity-60' : ''
                  }`}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onEditEntry(entry.id)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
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
                      <div className="text-[15px] font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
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
                    className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
                    style={{ color: entry.active ? 'var(--text-secondary)' : 'var(--accent)' }}
                  >
                    {entry.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  )
}
