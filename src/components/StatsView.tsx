import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  CheckCircle2,
  GitCompareArrows,
  Plus,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import type { CurrencyCode, LifestyleBudget, SubscriptionEntry } from '../types'
import { recurrenceEngine, savingsPlannerService, statsService } from '../core'
import { EntryIcon } from './EntryIcon'
import { SmartSavingsCard } from './SmartSavingsCard'
import { InfoTip } from './InfoTip'

interface StatsViewProps {
  entries: SubscriptionEntry[]
  currency: CurrencyCode
  monthlyBudget?: number
  monthlySavingsGoal?: number
  savingsStartDate?: string
  lifestyleBudget?: LifestyleBudget
  onSaveLifestyleBudget?: (budget: LifestyleBudget) => void
  onSaveSavingsStartDate?: (dateStr: string | undefined) => void
  onApplySavingsGoal?: (monthlyGoal: number) => void
  onEditEntry: (id: string) => void
  onAddIncome?: () => void
}

const CAT_COLORS = [
  '#10B981', '#6366F1', '#F59E0B', '#EC4899', '#0EA5E9', '#8B5CF6', '#F43F5E', '#14B8A6',
]

function formatCompact(val: number): string {
  const abs = Math.abs(val)
  const sign = val < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}k`
  return `${sign}${Math.round(abs)}`
}

export const StatsView: React.FC<StatsViewProps> = ({
  entries,
  currency,
  monthlyBudget = 0,
  monthlySavingsGoal = 0,
  savingsStartDate,
  lifestyleBudget,
  onSaveLifestyleBudget,
  onSaveSavingsStartDate,
  onApplySavingsGoal,
  onEditEntry,
  onAddIncome,
}) => {
  const stats = useMemo(() => statsService.compute(entries), [entries])
  const subsShare = stats.subsSharePct
  const formatMoney = (val: number, cur: CurrencyCode) => recurrenceEngine.formatMoney(val, cur)

  // Escala SVG para gráfica acumulada de 12 meses
  const chartData = useMemo(() => {
    const pts = stats.next12MonthsCumulative
    const vals = pts.map((p) => p.cumulative)
    const min = Math.min(...vals, 0)
    const max = Math.max(...vals, 1)
    const range = Math.max(max - min, 1)
    const width = 320
    const height = 104
    const padX = 8
    const padY = 10

    const coords = pts.map((p, idx) => {
      const x = padX + (idx / Math.max(pts.length - 1, 1)) * (width - padX * 2)
      const y = padY + (1 - (p.cumulative - min) / range) * (height - padY * 2)
      return { ...p, x, y }
    })

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ')
    const zeroY = padY + (1 - (0 - min) / range) * (height - padY * 2)
    const areaPath =
      coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${zeroY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${zeroY.toFixed(1)} Z`
        : ''

    return { coords, linePath, areaPath, zeroY, width, height }
  }, [stats.next12MonthsCumulative])

  const annualPositive = stats.projected12MonthNet >= 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Hero de Balance Anual cuando existen ingresos */}
      {stats.hasIncome ? (
        <>
          <div className="space-y-1.5">
            <div className="text-[10.5px] font-bold tracking-wider px-1" style={{ color: 'var(--text-muted)' }}>
              RESUMEN
            </div>
            <div className="rounded-[22px] p-4 calendar-card-surface space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div
                    className="flex items-center gap-1.5 text-[12px] font-medium mb-1"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <Wallet className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                    <span className="truncate">Proyección anual</span>
                    <InfoTip
                      title="Proyección anual"
                      description="Balance estimado acumulado en 12 meses con tus ingresos y egresos fijos actuales (antes de gastos variables de estilo de vida)."
                      formula="(Ingresos − Fijos) × 12"
                    />
                  </div>
                  <div
                    className={`text-[30px] font-bold tabular-nums tracking-tight leading-none ${
                      annualPositive ? 'text-emerald-300' : 'text-rose-400'
                    }`}
                  >
                  {annualPositive && stats.projected12MonthNet > 0 ? '+' : ''}
                  {formatMoney(stats.projected12MonthNet, currency)}
                </div>
              </div>
              {stats.monthlyIncome > 0 && (
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
                    stats.monthlyBalance >= 0
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {stats.monthlyBalance >= 0 ? 'Ahorro' : 'Déficit'} {Math.round(Math.abs(stats.savingsRatePct))}%
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="pt-2">
                <div className="flex items-center gap-1 text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                  Ingresos / mes
                </div>
                <div className="text-[17px] font-bold tabular-nums text-emerald-400 mt-0.5">
                  +{formatMoney(stats.monthlyIncome, currency)}
                </div>
                <div className="text-[10.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {formatMoney(stats.annualIncome, currency)} / año
                </div>
              </div>

              <div className="pt-2">
                <div className="flex items-center gap-1 text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                  <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
                  Egresos / mes
                </div>
                <div className="text-[17px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {formatMoney(stats.monthlyTotal, currency)}
                </div>
                <div className="text-[10.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {formatMoney(stats.annualTotal, currency)} / año
                </div>
              </div>
            </div>
            </div>
          </div>

          {/* Proyección acumulada 12 meses */}
          <div className="rounded-[24px] p-4 calendar-card-surface space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[14.5px] font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                {annualPositive ? (
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-rose-400" />
                )}
                Proyección acumulada (12 meses)
                <InfoTip
                  title="Proyección a 12 meses"
                  description="Muestra cómo crecería tu balance neto acumulado si mantienes tus ingresos y gastos fijos actuales durante los próximos 12 meses (sin contar gastos variables no registrados)."
                />
              </h3>
              <span
                className={`text-[11.5px] font-semibold tabular-nums ${
                  annualPositive ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {stats.monthlyBalance >= 0 ? '+' : ''}
                {formatMoney(stats.monthlyBalance, currency)}/mes
              </span>
            </div>

            <div className="w-full overflow-hidden">
              <svg
                viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                className="w-full h-[108px] overflow-visible"
                role="img"
                aria-label="Gráfica de balance acumulado proyectado a 12 meses"
              >
                <defs>
                  <linearGradient id="netAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={annualPositive ? '#10B981' : '#F43F5E'} stopOpacity="0.32" />
                    <stop offset="100%" stopColor={annualPositive ? '#10B981' : '#F43F5E'} stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Línea base cero */}
                <line
                  x1="8"
                  x2={chartData.width - 8}
                  y1={chartData.zeroY}
                  y2={chartData.zeroY}
                  stroke="currentColor"
                  strokeOpacity="0.14"
                  strokeDasharray="3 3"
                />

                {/* Área y línea */}
                <path d={chartData.areaPath} fill="url(#netAreaGrad)" />
                <motion.path
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  d={chartData.linePath}
                  fill="none"
                  stroke={annualPositive ? '#10B981' : '#F43F5E'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Puntos inicial y final */}
                {chartData.coords.length > 0 && (
                  <>
                    <circle
                      cx={chartData.coords[0].x}
                      cy={chartData.coords[0].y}
                      r="3"
                      fill={annualPositive ? '#10B981' : '#F43F5E'}
                    />
                    <circle
                      cx={chartData.coords[chartData.coords.length - 1].x}
                      cy={chartData.coords[chartData.coords.length - 1].y}
                      r="4"
                      fill={annualPositive ? '#34D399' : '#FB7185'}
                      stroke="var(--bg-surface)"
                      strokeWidth="1.5"
                    />
                  </>
                )}
              </svg>

              <div className="flex items-center justify-between text-[10.5px] font-medium px-1 -mt-1 capitalize" style={{ color: 'var(--text-muted)' }}>
                <span>{stats.next12MonthsCumulative[0]?.label}</span>
                <span className="tabular-nums">
                  {formatCompact(stats.next12MonthsCumulative[0]?.cumulative ?? 0)} →{' '}
                  <strong className={annualPositive ? 'text-emerald-400' : 'text-rose-400'}>
                    {formatCompact(stats.projected12MonthNet)}
                  </strong>
                </span>
                <span>{stats.next12MonthsCumulative[11]?.label}</span>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* KPIs clásicos cuando aún no hay ingresos */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[24px] p-4 calendar-card-surface">
              <div className="flex items-center gap-1.5 text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                <CalendarRange className="w-3.5 h-3.5 text-emerald-400" />
                Egresos / mes
              </div>
              <div className="text-[22px] font-bold tabular-nums tracking-tight" style={{ color: 'var(--text-primary)' }}>
                {formatMoney(stats.monthlyTotal, currency)}
              </div>
            </div>
            <div className="rounded-[24px] p-4 calendar-card-surface">
              <div className="flex items-center gap-1.5 text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
                Egresos / año
              </div>
              <div className="text-[22px] font-bold tabular-nums tracking-tight" style={{ color: 'var(--text-primary)' }}>
                {formatMoney(stats.annualTotal, currency)}
              </div>
            </div>
          </div>

          {onAddIncome && (
            <button
              type="button"
              onClick={onAddIncome}
              className="w-full rounded-[22px] p-3.5 border border-dashed border-emerald-500/35 bg-emerald-500/8 hover:bg-emerald-500/12 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[13.5px] font-bold text-emerald-400">
                  Agrega tus ingresos
                </div>
                <div className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  Desbloquea tu balance mensual, comparativa y proyección de ganancias anuales.
                </div>
              </div>
              <span className="w-9 h-9 rounded-xl bg-emerald-500 text-zinc-950 flex items-center justify-center shrink-0">
                <Plus className="w-4.5 h-4.5" strokeWidth={2.8} />
              </span>
            </button>
          )}
        </>
      )}

      {/* Alerta de posibles cobros duplicados */}
      {stats.duplicates.length > 0 && (
        <div
          className="rounded-[24px] p-4 space-y-2.5 border"
          style={{
            background: 'rgba(245, 158, 11, 0.08)',
            borderColor: 'rgba(245, 158, 11, 0.28)',
          }}
        >
          <div className="flex items-center gap-2 text-[14px] font-bold text-amber-500">
            <AlertTriangle className="w-4.5 h-4.5 shrink-0" />
            <span>
              {stats.duplicates.length === 1
                ? 'Posible cobro duplicado'
                : `${stats.duplicates.length} posibles cobros duplicados`}
            </span>
          </div>
          <div className="space-y-2">
            {stats.duplicates.map((group) => (
              <div
                key={group.key}
                className="rounded-2xl p-2.5 space-y-1.5"
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="text-[12px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {group.label} · {group.entries.length} registros activos
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.entries.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onEditEntry(entry.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer hover:opacity-85 transition-opacity"
                      style={{
                        background: 'var(--bg-pill)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span className="truncate max-w-[140px]">{entry.title}</span>
                      <span className="tabular-nums text-amber-500">
                        {formatMoney(entry.amount, entry.currency)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Presupuesto y meta de ahorro mensual */}
      {(monthlyBudget > 0 || monthlySavingsGoal > 0) && (() => {
        const now = new Date()
        const currMonthOccs = recurrenceEngine.getMonthOccurrences(
          entries,
          now.getFullYear(),
          now.getMonth()
        )
        const goalInfo = savingsPlannerService.computeMonthSavingsGoal(
          monthlySavingsGoal,
          savingsStartDate,
          now.getFullYear(),
          now.getMonth(),
          currMonthOccs
        )
        const currExtraSavings = currMonthOccs
          .filter((o) => o.entry.kind === 'income' && o.entry.addToSavings)
          .reduce((s, o) => s + recurrenceEngine.getOccurrenceAmount(o), 0)
        const lifestyleTotal = lifestyleBudget
          ? Math.max(0, lifestyleBudget.groceries) +
            Math.max(0, lifestyleBudget.transport) +
            Math.max(0, lifestyleBudget.social) +
            Math.max(0, lifestyleBudget.treats)
          : 0

        const budgetPct = monthlyBudget > 0 ? (stats.comparison.currOutflows / monthlyBudget) * 100 : 0
        const budgetBarColor =
          budgetPct > 100 ? '#F43F5E' : budgetPct >= 80 ? '#F59E0B' : 'var(--accent-solid)'
        const effectiveGoal = goalInfo.effectiveGoal
        const savingsActual = lifestyleTotal > 0 ? stats.comparison.currNet - lifestyleTotal : stats.comparison.currNet
        const savingsPct =
          effectiveGoal > 0 ? Math.max(0, (savingsActual / effectiveGoal) * 100) : 0
        const savingsReached = effectiveGoal > 0 && savingsActual >= effectiveGoal

        return (
          <div className="rounded-[24px] p-4 calendar-card-surface space-y-3.5">
            <div className="flex items-center gap-2 text-[14.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
              <Target className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              Metas de {stats.comparison.currLabel}
            </div>

            {monthlyBudget > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Presupuesto mensual
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      budgetPct > 100 ? 'text-rose-400' : budgetPct >= 80 ? 'text-amber-500' : ''
                    }`}
                    style={budgetPct < 80 ? { color: 'var(--text-primary)' } : undefined}
                  >
                    {formatMoney(stats.comparison.currOutflows, currency)} / {formatMoney(monthlyBudget, currency)}
                  </span>
                </div>
                <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-pill)' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, Math.max(0, budgetPct))}%` }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                    className="h-full rounded-full"
                    style={{ background: budgetBarColor }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  <span>{Math.round(budgetPct)}% utilizado</span>
                  <span>
                    {budgetPct > 100
                      ? `Excedido por ${formatMoney(stats.comparison.currOutflows - monthlyBudget, currency)}`
                      : `Disponible: ${formatMoney(monthlyBudget - stats.comparison.currOutflows, currency)}`}
                  </span>
                </div>
              </div>
            )}

            {monthlySavingsGoal > 0 && (
              <div className="space-y-1.5 pt-1 border-t first:border-t-0 first:pt-0" style={{ borderColor: 'var(--border-subtle)' }}>
                {goalInfo.status === 'not_started' ? (
                  <div className="text-[12px] py-1 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                    <div>
                      Tu ahorro inicia el{' '}
                      <strong style={{ color: 'var(--text-primary)' }}>{goalInfo.startDateLabel}</strong>.
                      Meta mensual configurada: <strong className="tabular-nums">{formatMoney(monthlySavingsGoal, currency)}</strong>.
                    </div>
                    {currExtraSavings > 0 && (
                      <div className="text-emerald-400 font-semibold tabular-nums">
                        Ingresos marcados directo al ahorro: +{formatMoney(currExtraSavings, currency)}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 text-[12.5px]">
                      <span className="font-medium inline-flex items-center gap-1 min-w-0" style={{ color: 'var(--text-secondary)' }}>
                        {savingsReached && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        <span className="truncate">
                          {goalInfo.status === 'partial' && goalInfo.totalCount > 0
                            ? `Meta (${goalInfo.includedCount}/${goalInfo.totalCount} quinc. · ${goalInfo.startDateLabel})`
                            : goalInfo.status === 'partial'
                              ? `Meta (desde ${goalInfo.startDateLabel})`
                              : 'Meta de ahorro'}
                        </span>
                      </span>
                      <span
                        className={`font-bold tabular-nums shrink-0 ${
                          savingsReached ? 'text-emerald-400' : savingsActual < 0 ? 'text-rose-400' : ''
                        }`}
                        style={!savingsReached && savingsActual >= 0 ? { color: 'var(--text-primary)' } : undefined}
                      >
                        {savingsActual > 0 ? '+' : ''}
                        {formatMoney(savingsActual, currency)} / {formatMoney(effectiveGoal, currency)}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-pill)' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, savingsPct)}%` }}
                        transition={{ duration: 0.55, ease: 'easeOut', delay: 0.05 }}
                        className="h-full rounded-full"
                        style={{ background: savingsReached ? '#10B981' : 'var(--accent-solid)' }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      <span>{Math.round(savingsPct)}% de la meta{lifestyleTotal > 0 ? ' (tras estilo de vida)' : ''}</span>
                      <span>
                        {savingsReached
                          ? '¡Meta alcanzada!'
                          : `Faltan ${formatMoney(effectiveGoal - savingsActual, currency)}`}
                      </span>
                    </div>
                    {currExtraSavings > 0 && (
                      <div className="text-[11px] font-semibold text-emerald-400 tabular-nums">
                        Incluye +{formatMoney(currExtraSavings, currency)} de ingresos directos al ahorro
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )
      })()}

      {/* Algoritmo de ahorro realista sin afectar el estilo de vida */}
      <SmartSavingsCard
        entries={entries}
        monthlyIncome={stats.monthlyIncome}
        fixedOutflows={stats.monthlyTotal}
        currency={currency}
        savedBudget={lifestyleBudget}
        currentSavingsGoal={monthlySavingsGoal}
        savingsStartDate={savingsStartDate}
        onSaveSavingsStartDate={onSaveSavingsStartDate}
        onSaveBudget={onSaveLifestyleBudget}
        onApplySavingsGoal={onApplySavingsGoal}
      />

      {/* Comparativa mes actual vs mes anterior */}
      <div className="rounded-[24px] p-4 calendar-card-surface space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[14.5px] font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
            <GitCompareArrows className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            Comparativa mensual
            <InfoTip
              title="Comparativa mensual"
              description="Compara tus egresos y balance del mes actual contra el mes anterior usando tus montos reales ajustados cuando existan."
            />
          </h3>
          <span className="text-[11px] font-semibold uppercase tracking-wider shrink-0" style={{ color: 'var(--text-muted)' }}>
            {stats.comparison.prevLabel.slice(0, 3)} vs. {stats.comparison.currLabel.slice(0, 3)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div
            className="rounded-2xl p-3"
            style={{ background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="text-[11px] font-medium capitalize" style={{ color: 'var(--text-muted)' }}>
              Egresos {stats.comparison.currLabel}
            </div>
            <div className="text-[16px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
              {formatMoney(stats.comparison.currOutflows, currency)}
            </div>
            <div className="text-[10.5px] tabular-nums mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Antes: {formatMoney(stats.comparison.prevOutflows, currency)}
            </div>
            {stats.comparison.outflowDeltaPct !== null && (
              <div
                className={`text-[11px] font-bold tabular-nums mt-1 ${
                  stats.comparison.outflowDelta > 0
                    ? 'text-rose-400'
                    : stats.comparison.outflowDelta < 0
                      ? 'text-emerald-400'
                      : ''
                }`}
                style={stats.comparison.outflowDelta === 0 ? { color: 'var(--text-muted)' } : undefined}
              >
                {stats.comparison.outflowDelta > 0 ? '↑ +' : stats.comparison.outflowDelta < 0 ? '↓ ' : '= '}
                {Math.round(Math.abs(stats.comparison.outflowDeltaPct))}% vs. mes ant.
              </div>
            )}
          </div>

          <div
            className="rounded-2xl p-3"
            style={{ background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="text-[11px] font-medium capitalize" style={{ color: 'var(--text-muted)' }}>
              {stats.hasIncome ? `Balance ${stats.comparison.currLabel}` : 'Diferencia en egresos'}
            </div>
            {stats.hasIncome ? (
              <>
                <div
                  className={`text-[16px] font-bold tabular-nums mt-0.5 ${
                    stats.comparison.currNet >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {stats.comparison.currNet > 0 ? '+' : ''}
                  {formatMoney(stats.comparison.currNet, currency)}
                </div>
                <div className="text-[10.5px] tabular-nums mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Antes: {stats.comparison.prevNet > 0 ? '+' : ''}
                  {formatMoney(stats.comparison.prevNet, currency)}
                </div>
                <div
                  className={`text-[11px] font-bold tabular-nums mt-1 ${
                    stats.comparison.netDelta > 0
                      ? 'text-emerald-400'
                      : stats.comparison.netDelta < 0
                        ? 'text-rose-400'
                        : ''
                  }`}
                  style={stats.comparison.netDelta === 0 ? { color: 'var(--text-muted)' } : undefined}
                >
                  {stats.comparison.netDelta > 0 ? '↑ +' : stats.comparison.netDelta < 0 ? '↓ ' : '= '}
                  {formatMoney(Math.abs(stats.comparison.netDelta), currency)}
                </div>
              </>
            ) : (
              <>
                <div
                  className={`text-[16px] font-bold tabular-nums mt-0.5 ${
                    stats.comparison.outflowDelta > 0
                      ? 'text-rose-400'
                      : stats.comparison.outflowDelta < 0
                        ? 'text-emerald-400'
                        : ''
                  }`}
                  style={stats.comparison.outflowDelta === 0 ? { color: 'var(--text-primary)' } : undefined}
                >
                  {stats.comparison.outflowDelta > 0 ? '+' : ''}
                  {formatMoney(stats.comparison.outflowDelta, currency)}
                </div>
                <div className="text-[10.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {stats.comparison.outflowDelta > 0
                    ? 'Más gasto este mes'
                    : stats.comparison.outflowDelta < 0
                      ? 'Menos gasto este mes'
                      : 'Sin cambios'}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Flujo próximos 6 meses (Ingresos vs. Egresos) */}
      <div className="rounded-[24px] p-4 calendar-card-surface">
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="text-[14.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
            Próximos 6 meses
          </h3>
          {stats.hasIncome && (
            <div className="flex items-center gap-2.5 text-[10.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Ingresos
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                Egresos
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-6 gap-1.5 items-end h-[142px]">
          {stats.next6Months.map((m, i) => {
            const incPct = m.income > 0 ? Math.max(8, (m.income / stats.maxMonthTotal) * 100) : 0
            const outPct = m.outflows > 0 ? Math.max(8, (m.outflows / stats.maxMonthTotal) * 100) : 0
            return (
              <div key={m.label + i} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span
                  className={`text-[9.5px] font-bold tabular-nums leading-none ${
                    stats.hasIncome
                      ? m.net >= 0
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                      : ''
                  }`}
                  style={stats.hasIncome ? undefined : { color: 'var(--text-muted)' }}
                >
                  {stats.hasIncome
                    ? `${m.net > 0 ? '+' : ''}${formatCompact(m.net)}`
                    : formatCompact(m.outflows)}
                </span>

                <div className="w-full flex-1 flex items-end justify-center gap-1 px-0.5">
                  {stats.hasIncome ? (
                    <>
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${incPct}%` }}
                        transition={{ type: 'spring', stiffness: 180, damping: 20, delay: i * 0.04 }}
                        className="w-1/2 rounded-t-md rounded-b-sm"
                        style={{
                          background: m.isCurrent
                            ? 'linear-gradient(180deg, #34D399, #10B981)'
                            : 'rgba(16, 185, 129, 0.72)',
                        }}
                      />
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${outPct}%` }}
                        transition={{ type: 'spring', stiffness: 180, damping: 20, delay: i * 0.04 + 0.04 }}
                        className="w-1/2 rounded-t-md rounded-b-sm"
                        style={{
                          background: m.isCurrent
                            ? 'linear-gradient(180deg, #818CF8, #6366F1)'
                            : 'rgba(99, 102, 241, 0.65)',
                        }}
                      />
                    </>
                  ) : (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(8, outPct)}%` }}
                      transition={{ type: 'spring', stiffness: 180, damping: 20, delay: i * 0.05 }}
                      className="w-full rounded-t-xl rounded-b-md"
                      style={{
                        background: m.isCurrent
                          ? 'linear-gradient(180deg, #34D399, #10B981)'
                          : 'var(--bg-pill)',
                      }}
                    />
                  )}
                </div>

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

      {/* Suscripciones vs Gastos (solo egresos) */}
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

      {/* Ingresos por categoría */}
      {stats.incomeCategories.length > 0 && (
        <div className="rounded-[24px] p-4 calendar-card-surface space-y-3">
          <h3 className="text-[14.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
            Ingresos por categoría (mensual)
          </h3>
          {stats.incomeCategories.map((cat, idx) => (
            <div key={cat.name} className="space-y-1">
              <div className="flex items-center justify-between text-[13px]">
                <span style={{ color: 'var(--text-primary)' }} className="font-medium">
                  {cat.name}
                </span>
                <span className="tabular-nums font-semibold text-emerald-400">
                  +{formatMoney(cat.value, currency)} · {Math.round(cat.pct)}%
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-pill)' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${cat.pct}%` }}
                  transition={{ duration: 0.5, delay: idx * 0.04 }}
                  className="h-full rounded-full bg-emerald-500"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Desglose de egresos por categoría */}
      {stats.categories.length > 0 && (
        <div className="rounded-[24px] p-4 calendar-card-surface space-y-3">
          <h3 className="text-[14.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
            Egresos por categoría (mensual)
          </h3>
          {stats.categories.map((cat, idx) => (
            <div key={cat.name} className="space-y-1">
              <div className="flex items-center justify-between text-[13px]">
                <span style={{ color: 'var(--text-primary)' }} className="font-medium">
                  {cat.name}
                </span>
                <span className="tabular-nums font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {formatMoney(cat.value, currency)} · {Math.round(cat.pct)}%
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-pill)' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${cat.pct}%` }}
                  transition={{ duration: 0.5, delay: idx * 0.04 }}
                  className="h-full rounded-full"
                  style={{ background: CAT_COLORS[idx % CAT_COLORS.length] }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Mayores ingresos */}
      {stats.topIncomes.length > 0 && (
        <div className="rounded-[24px] p-4 calendar-card-surface space-y-2.5">
          <h3 className="text-[14.5px] font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
            Mayores ingresos mensuales
          </h3>
          {stats.topIncomes.map(({ entry, monthly }) => (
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
              <div className="text-[14px] font-bold tabular-nums text-emerald-400">
                +{formatMoney(monthly, currency)}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Mayores gastos */}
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
