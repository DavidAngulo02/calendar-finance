import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { CalendarRange, TrendingUp } from 'lucide-react'
import type { CurrencyCode, SubscriptionEntry } from '../types'
import { recurrenceEngine, statsService } from '../core'
import { EntryIcon } from './EntryIcon'

interface StatsViewProps {
  entries: SubscriptionEntry[]
  currency: CurrencyCode
  onEditEntry: (id: string) => void
}

const CAT_COLORS = [
  '#10B981', '#6366F1', '#F59E0B', '#EC4899', '#0EA5E9', '#8B5CF6', '#F43F5E', '#14B8A6',
]

export const StatsView: React.FC<StatsViewProps> = ({ entries, currency, onEditEntry }) => {
  const stats = useMemo(() => statsService.compute(entries), [entries])
  const subsShare = stats.subsSharePct
  const formatMoney = (val: number, cur: CurrencyCode) => recurrenceEngine.formatMoney(val, cur)

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[24px] p-4 calendar-card-surface">
          <div className="flex items-center gap-1.5 text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            <CalendarRange className="w-3.5 h-3.5 text-emerald-400" />
            Promedio mensual
          </div>
          <div className="text-[22px] font-bold tabular-nums tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {formatMoney(stats.monthlyTotal, currency)}
          </div>
        </div>
        <div className="rounded-[24px] p-4 calendar-card-surface">
          <div className="flex items-center gap-1.5 text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
            Proyección anual
          </div>
          <div className="text-[22px] font-bold tabular-nums tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {formatMoney(stats.annualTotal, currency)}
          </div>
        </div>
      </div>

      {/* Suscripciones vs Gastos */}
      <div className="rounded-[24px] p-4 calendar-card-surface">
        <div className="flex items-center justify-between text-[13px] font-semibold mb-2.5">
          <span style={{ color: 'var(--text-primary)' }}>Suscripciones vs. Gastos</span>
          <span className="tabular-nums text-[12px]" style={{ color: 'var(--text-muted)' }}>
            {Math.round(subsShare)}% / {Math.round(100 - subsShare)}%
          </span>
        </div>
        <div className="h-3 rounded-full overflow-hidden flex" style={{ background: 'var(--bg-pill)' }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${subsShare}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="h-full bg-emerald-500"
          />
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${100 - subsShare}%` }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.08 }}
            className="h-full bg-indigo-500"
          />
        </div>
        <div className="flex items-center justify-between mt-3 text-[12.5px]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span style={{ color: 'var(--text-secondary)' }}>Suscripciones:</span>
            <strong className="tabular-nums" style={{ color: 'var(--text-primary)' }}>
              {formatMoney(stats.monthlySubs, currency)}
            </strong>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
            <span style={{ color: 'var(--text-secondary)' }}>Gastos:</span>
            <strong className="tabular-nums" style={{ color: 'var(--text-primary)' }}>
              {formatMoney(stats.monthlyExpenses, currency)}
            </strong>
          </div>
        </div>
      </div>

      {/* Flujo próximos 6 meses */}
      <div className="rounded-[24px] p-4 calendar-card-surface">
        <h3 className="text-[14.5px] font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
          Próximos 6 meses
        </h3>
        <div className="grid grid-cols-6 gap-2 items-end h-[132px]">
          {stats.next6Months.map((m, i) => {
            const pct = Math.max(8, (m.total / stats.maxMonthTotal) * 100)
            return (
              <div key={m.label + i} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[10px] font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {m.total >= 1000 ? `${(m.total / 1000).toFixed(1)}k` : Math.round(m.total)}
                </span>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${pct}%` }}
                  transition={{ type: 'spring', stiffness: 180, damping: 20, delay: i * 0.05 }}
                  className="w-full rounded-t-xl rounded-b-md"
                  style={{
                    background: m.isCurrent
                      ? 'linear-gradient(180deg, #34D399, #10B981)'
                      : 'var(--bg-pill)',
                  }}
                />
                <span
                  className="text-[11px] font-medium capitalize"
                  style={{ color: m.isCurrent ? 'var(--accent)' : 'var(--text-secondary)' }}
                >
                  {m.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Desglose por categoría */}
      {stats.categories.length > 0 && (
        <div className="rounded-[24px] p-4 calendar-card-surface space-y-3">
          <h3 className="text-[14.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
            Por categoría (mensual)
          </h3>
          {stats.categories.map((cat, idx) => {
            const pct = stats.monthlyTotal > 0 ? (cat.value / stats.monthlyTotal) * 100 : 0
            return (
              <div key={cat.name} className="space-y-1">
                <div className="flex items-center justify-between text-[13px]">
                  <span style={{ color: 'var(--text-primary)' }} className="font-medium">
                    {cat.name}
                  </span>
                  <span className="tabular-nums font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {formatMoney(cat.value, currency)} · {Math.round(pct)}%
                  </span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-pill)' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.5, delay: idx * 0.04 }}
                    className="h-full rounded-full"
                    style={{ background: CAT_COLORS[idx % CAT_COLORS.length] }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Mayores cargos */}
      {stats.topEntries.length > 0 && (
        <div className="rounded-[24px] p-4 calendar-card-surface space-y-2.5">
          <h3 className="text-[14.5px] font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
            Mayores gastos mensuales
          </h3>
          {stats.topEntries.map(({ entry, monthly }) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onEditEntry(entry.id)}
              className="w-full flex items-center gap-3 py-1.5 text-left cursor-pointer hover:opacity-85 transition-opacity"
            >
              <EntryIcon iconType={entry.iconType} iconKey={entry.iconKey} color={entry.color} size="md" />
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {entry.title}
                </div>
                <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                  {entry.category}
                </div>
              </div>
              <div className="text-[14px] font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                {formatMoney(monthly, currency)}
              </div>
            </button>
          ))}
        </div>
      )}
    </motion.div>
  )
}
