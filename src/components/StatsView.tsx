import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  CheckCircle2,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import type {
  CurrencyCode,
  LifestyleBudget,
  SavingsGoal,
  SubscriptionEntry,
  VaultSettings,
} from '../types'
import {
  hybridAiService,
  recurrenceEngine,
  savingsPlannerService,
  statsService,
  type MonthlySummaryReport,
} from '../core'
import { sumLifestyleBudget } from '../lib/format'
import { hapticTap } from '../lib/haptics'
import { EntryIcon } from './EntryIcon'
import { SmartSavingsCard } from './SmartSavingsCard'
import { SavingsGoalsSection } from './SavingsGoalsSection'
import { InfoTip } from './InfoTip'

interface StatsViewProps {
  entries: SubscriptionEntry[]
  currency: CurrencyCode
  monthlyBudget?: number
  monthlySavingsGoal?: number
  savingsStartDate?: string
  lifestyleBudget?: LifestyleBudget
  vaultSettings?: Partial<VaultSettings>
  onSaveLifestyleBudget?: (budget: LifestyleBudget) => void
  onSaveSavingsStartDate?: (dateStr: string | undefined) => void
  onApplySavingsGoal?: (monthlyGoal: number) => void
  onSaveSavingsGoals?: (goals: SavingsGoal[]) => void
  onSaveCategoryBudgets?: (budgets: Record<string, number>) => void
  onEditEntry: (id: string) => void
  onAddIncome?: () => void
  savedBalance?: number
  onOpenSplitter?: () => void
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
  vaultSettings,
  onSaveLifestyleBudget,
  onSaveSavingsStartDate,
  onApplySavingsGoal,
  onSaveSavingsGoals,
  onSaveCategoryBudgets,
  onEditEntry,
  onAddIncome,
  savedBalance,
  onOpenSplitter,
}) => {
  const stats = useMemo(
    () =>
      statsService.compute(entries, new Date(), {
        baseCurrency: currency,
        exchangeRates: vaultSettings?.exchangeRates,
      }),
    [entries, currency, vaultSettings?.exchangeRates]
  )
  const [aiReport, setAiReport] = useState<MonthlySummaryReport | null>(null)
  const [aiBusy, setAiBusy] = useState(false)
  const subsShare = stats.subsSharePct
  const formatMoney = (val: number, cur: CurrencyCode) => recurrenceEngine.formatMoney(val, cur)

  const handleGenerateAiSummary = async () => {
    if (aiBusy) return
    hapticTap()
    setAiBusy(true)
    try {
      const report = await hybridAiService.summarizeMonth(stats, lifestyleBudget, {
        ...vaultSettings,
        currency,
        monthlySavingsGoal,
      })
      setAiReport(report)
    } finally {
      setAiBusy(false)
    }
  }

  const lifestyleTotal = useMemo(() => sumLifestyleBudget(lifestyleBudget), [lifestyleBudget])

  const effectiveMonthlyBalance =
    lifestyleTotal > 0 ? stats.monthlyBalance - lifestyleTotal : stats.monthlyBalance
  const effectiveAnnualNet =
    lifestyleTotal > 0 ? effectiveMonthlyBalance * 12 : stats.projected12MonthNet
  const effectiveSavingsRatePct =
    stats.monthlyIncome > 0 ? (effectiveMonthlyBalance / stats.monthlyIncome) * 100 : 0

  const projectedSeries = useMemo(
    () =>
      stats.next12MonthsCumulative.map((p, idx) => ({
        ...p,
        cumulative: p.cumulative - lifestyleTotal * (idx + 1),
      })),
    [stats.next12MonthsCumulative, lifestyleTotal]
  )

  // Escala SVG para gráfica acumulada de 12 meses
  const chartData = useMemo(() => {
    const pts = projectedSeries
    const vals = pts.map((p) => p.cumulative)
    const min = Math.min(...vals, 0)
    const max = Math.max(...vals, 1)
    const range = Math.max(max - min, 1)
    const width = 320
    const height = 68
    const padX = 6
    const padY = 8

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
  }, [projectedSeries])

  const annualPositive = effectiveAnnualNet >= 0
  const prevShort = stats.comparison.prevLabel.slice(0, 3)
  const currShort = stats.comparison.currLabel.slice(0, 3)

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Hero unificado de Resumen + Proyección 12 meses */}
      {stats.hasIncome ? (
        <div className="space-y-1.5">
          <div className="text-[10.5px] font-bold tracking-wider uppercase px-1" style={{ color: 'var(--text-muted)' }}>
            Resumen
          </div>
          <div className="rounded-[22px] p-4 calendar-card-surface space-y-3">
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
                    description={
                      lifestyleTotal > 0
                        ? `Balance estimado en 12 meses descontando tus gastos fijos y tu estilo de vida (${formatMoney(lifestyleTotal, currency)}/mes).`
                        : 'Balance estimado acumulado en 12 meses con tus ingresos y egresos fijos actuales (sin gastos variables de estilo de vida).'
                    }
                    formula={
                      lifestyleTotal > 0
                        ? '(Ingresos − Fijos − Estilo de vida) × 12'
                        : '(Ingresos − Fijos) × 12'
                    }
                  />
                </div>
                <div
                  className={`text-[30px] font-bold tabular-nums tracking-tight leading-none ${
                    annualPositive ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {annualPositive && effectiveAnnualNet > 0 ? '+' : ''}
                  {formatMoney(effectiveAnnualNet, currency)}
                </div>
              </div>
              {stats.monthlyIncome > 0 && (
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
                    effectiveMonthlyBalance >= 0
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {effectiveMonthlyBalance >= 0 ? 'Ahorro' : 'Déficit'}{' '}
                  {Math.round(Math.abs(effectiveSavingsRatePct))}%
                </span>
              )}
            </div>

            <div
              className="grid grid-cols-2 divide-x pt-2.5 border-t"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="pr-3 min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">Ingresos / mes</span>
                </div>
                <div className="text-[16px] font-bold tabular-nums text-emerald-400 mt-0.5 truncate">
                  +{formatMoney(stats.monthlyIncome, currency)}
                </div>
              </div>

              <div className="pl-3 min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <ArrowDownRight className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span className="truncate">Egresos / mes</span>
                </div>
                <div className="text-[16px] font-bold tabular-nums mt-0.5 truncate" style={{ color: 'var(--text-primary)' }}>
                  {formatMoney(stats.monthlyTotal, currency)}
                </div>
              </div>
            </div>

            {/* Gráfica acumulada integrada dentro de la misma tarjeta */}
            <div className="w-full overflow-hidden pt-1">
              <svg
                viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                className="w-full h-[70px] overflow-visible"
                role="img"
                aria-label="Gráfica de balance acumulado proyectado a 12 meses"
              >
                <defs>
                  <linearGradient id="netAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={annualPositive ? '#10B981' : '#F43F5E'} stopOpacity="0.32" />
                    <stop offset="100%" stopColor={annualPositive ? '#10B981' : '#F43F5E'} stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                <line
                  x1="6"
                  x2={chartData.width - 6}
                  y1={chartData.zeroY}
                  y2={chartData.zeroY}
                  stroke="currentColor"
                  strokeOpacity="0.14"
                  strokeDasharray="3 3"
                />

                <path d={chartData.areaPath} fill="url(#netAreaGrad)" />
                <motion.path
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  d={chartData.linePath}
                  fill="none"
                  stroke={annualPositive ? '#34D399' : '#FB7185'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {chartData.coords.length > 0 && (
                  <>
                    <circle
                      cx={chartData.coords[0].x}
                      cy={chartData.coords[0].y}
                      r="2.8"
                      fill={annualPositive ? '#10B981' : '#F43F5E'}
                    />
                    <circle
                      cx={chartData.coords[chartData.coords.length - 1].x}
                      cy={chartData.coords[chartData.coords.length - 1].y}
                      r="3.8"
                      fill={annualPositive ? '#6EE7B7' : '#FB7185'}
                      stroke="var(--bg-surface)"
                      strokeWidth="1.5"
                    />
                  </>
                )}
              </svg>

              <div
                className="flex items-center justify-between text-[10.5px] font-medium px-0.5 mt-0.5 capitalize"
                style={{ color: 'var(--text-muted)' }}
              >
                <span>{projectedSeries[0]?.label}</span>
                <span className="tabular-nums normal-case">
                  <strong className={annualPositive ? 'text-emerald-400' : 'text-rose-400'}>
                    {annualPositive && effectiveAnnualNet > 0 ? '+' : ''}
                    {formatCompact(effectiveAnnualNet)}
                  </strong>{' '}
                  en 12 meses
                </span>
                <span>{projectedSeries[11]?.label}</span>
              </div>
            </div>
          </div>
        </div>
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

      {/* Sección Metas y Ahorro */}
      <div className="space-y-2.5">
        <div className="text-[10.5px] font-bold tracking-wider uppercase px-1" style={{ color: 'var(--text-muted)' }}>
          Metas y ahorro
        </div>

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

          const budgetPct = monthlyBudget > 0 ? (stats.comparison.currOutflows / monthlyBudget) * 100 : 0
          const budgetBarColor =
            budgetPct > 100 ? '#F43F5E' : budgetPct >= 80 ? '#F59E0B' : 'var(--accent-solid)'
          const effectiveGoal = goalInfo.effectiveGoal
          const savingsActual = lifestyleTotal > 0 ? stats.comparison.currNet - lifestyleTotal : stats.comparison.currNet
          const savingsPct =
            effectiveGoal > 0 ? Math.max(0, (savingsActual / effectiveGoal) * 100) : 0
          const savingsReached = effectiveGoal > 0 && savingsActual >= effectiveGoal

          return (
            <div className="rounded-[22px] p-4 calendar-card-surface space-y-3">
              <div className="flex items-center gap-2 text-[14px] font-bold" style={{ color: 'var(--text-primary)' }}>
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

      {onOpenSplitter && (
        <button
          type="button"
          onClick={onOpenSplitter}
          className="w-full rounded-[22px] px-4 py-3 calendar-card-surface flex items-center justify-between gap-2.5 text-left cursor-pointer active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Wallet className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                Distribuir mi dinero
              </div>
              <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                {savedBalance && savedBalance > 0
                  ? `Saldo actual: ${formatMoney(savedBalance, currency)}`
                  : 'Pon cuánto tienes y aparta tus pagos pendientes'}
              </div>
            </div>
          </div>
          <span
            className="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            Abrir
          </span>
        </button>
      )}
      </div>

      {/* Diagnóstico inteligente del mes (100% local en tu dispositivo) */}
      {vaultSettings?.aiMode !== 'off' && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10.5px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
              Resumen inteligente
            </span>
            <InfoTip
              title="Diagnóstico 100% local"
              description="Analiza tus totales del mes directamente en tu dispositivo con Chrome Built-in AI o nuestro motor financiero offline. Nada sale a la nube."
            />
          </div>

          <div className="rounded-[22px] p-4 calendar-card-surface space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                    {aiReport ? aiReport.headline : 'Diagnóstico de tu mes'}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {aiReport
                      ? aiReport.engine === 'chrome-local'
                        ? 'Procesado 100% local en Chrome'
                        : 'Motor financiero local'
                      : '100% privado en tu dispositivo'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={aiBusy}
                onClick={handleGenerateAiSummary}
                className="px-3 py-1.5 rounded-full text-[11.5px] font-bold shrink-0 cursor-pointer disabled:opacity-50"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                {aiBusy ? 'Analizando…' : aiReport ? 'Actualizar' : 'Analizar mes'}
              </button>
            </div>

            {stats.convertedFromCount > 0 && (
              <p className="text-[11px] rounded-xl px-2.5 py-1.5" style={{ background: 'var(--bg-surface-elevated)', color: 'var(--text-secondary)' }}>
                Incluye {stats.convertedFromCount}{' '}
                {stats.convertedFromCount === 1 ? 'movimiento convertido' : 'movimientos convertidos'} a {currency} con tus tasas de cambio.
              </p>
            )}

            {aiReport && (
              <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <ul className="space-y-1.5 text-[12px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {aiReport.bullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                        style={{ background: 'var(--accent)' }}
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
                <p
                  className="text-[11.5px] font-medium rounded-xl px-3 py-2"
                  style={{ background: 'var(--bg-surface-elevated)', color: 'var(--text-primary)' }}
                >
                  {aiReport.tip}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Metas separadas de ahorro y topes por categoría (sobres) */}
      <SavingsGoalsSection
        currency={currency}
        goals={vaultSettings?.savingsGoals ?? []}
        categorySpend={stats.currMonthCategorySpend}
        categoryBudgets={vaultSettings?.categoryBudgets ?? {}}
        onSaveGoals={onSaveSavingsGoals}
        onSaveCategoryBudgets={onSaveCategoryBudgets}
      />

      {/* Comparativa mes actual vs mes anterior */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[10.5px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
            Comparativa · {prevShort} vs. {currShort}
          </span>
          <InfoTip
            title="Comparativa mensual"
            description="Compara tus egresos y balance del mes actual contra el mes anterior usando tus montos reales ajustados cuando existan."
          />
        </div>

        <div className="rounded-[22px] p-3.5 calendar-card-surface">
          <div className="grid grid-cols-2 divide-x" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="pr-3 min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                Egresos {currShort.toLowerCase()}
              </div>
              <div className="text-[16px] font-bold tabular-nums mt-0.5 truncate" style={{ color: 'var(--text-primary)' }}>
                {formatMoney(stats.comparison.currOutflows, currency)}
              </div>
              <div className="text-[10.5px] tabular-nums mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                Antes {formatMoney(stats.comparison.prevOutflows, currency)}
              </div>
              {stats.comparison.outflowDeltaPct !== null && (
                <div
                  className={`text-[10.5px] font-bold tabular-nums mt-1 ${
                    stats.comparison.outflowDelta > 0
                      ? 'text-rose-400'
                      : stats.comparison.outflowDelta < 0
                        ? 'text-emerald-400'
                        : ''
                  }`}
                  style={stats.comparison.outflowDelta === 0 ? { color: 'var(--text-muted)' } : undefined}
                >
                  {stats.comparison.outflowDelta > 0 ? '↑ +' : stats.comparison.outflowDelta < 0 ? '↓ ' : '= '}
                  {Math.round(Math.abs(stats.comparison.outflowDeltaPct))}% vs. {prevShort.toLowerCase()}
                </div>
              )}
            </div>

            <div className="pl-3 min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {stats.hasIncome ? `Balance ${currShort.toLowerCase()}` : 'Diferencia'}
              </div>
              {stats.hasIncome ? (
                <>
                  <div
                    className={`text-[16px] font-bold tabular-nums mt-0.5 truncate ${
                      stats.comparison.currNet >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {stats.comparison.currNet > 0 ? '+' : ''}
                    {formatMoney(stats.comparison.currNet, currency)}
                  </div>
                  <div className="text-[10.5px] tabular-nums mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                    Antes {stats.comparison.prevNet > 0 ? '+' : ''}
                    {formatMoney(stats.comparison.prevNet, currency)}
                  </div>
                  <div
                    className={`text-[10.5px] font-bold tabular-nums mt-1 ${
                      stats.comparison.netDelta > 0
                        ? 'text-emerald-400'
                        : stats.comparison.netDelta < 0
                          ? 'text-rose-400'
                          : ''
                    }`}
                    style={stats.comparison.netDelta === 0 ? { color: 'var(--text-muted)' } : undefined}
                  >
                    {stats.comparison.netDelta > 0 ? '↑ +' : stats.comparison.netDelta < 0 ? '↓ ' : '= '}
                    {formatMoney(Math.abs(stats.comparison.netDelta), currency)} vs. {prevShort.toLowerCase()}
                  </div>
                </>
              ) : (
                <>
                  <div
                    className={`text-[16px] font-bold tabular-nums mt-0.5 truncate ${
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
      </div>

      {/* Flujo próximos 6 meses (Ingresos vs. Egresos) */}
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-bold tracking-wider uppercase px-1" style={{ color: 'var(--text-muted)' }}>
          Flujo 6 meses
        </div>
        <div className="rounded-[22px] p-4 calendar-card-surface">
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
      </div>

      {/* Sección Desglose */}
      <div className="space-y-2.5">
        <div className="text-[10.5px] font-bold tracking-wider uppercase px-1" style={{ color: 'var(--text-muted)' }}>
          Desglose
        </div>

      {/* Suscripciones vs Gastos (solo egresos) */}
      <div className="rounded-[22px] p-4 calendar-card-surface">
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
            className="h-full"
            style={{ background: 'var(--accent-solid)' }}
          />
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${100 - subsShare}%` }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.08 }}
            className="h-full bg-indigo-500"
          />
        </div>
        <div className="flex items-center justify-between mt-3 text-[12px] gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: 'var(--accent-solid)' }} />
            <span style={{ color: 'var(--text-secondary)' }} className="truncate">Suscripciones:</span>
            <strong className="tabular-nums shrink-0" style={{ color: 'var(--text-primary)' }}>
              {formatMoney(stats.monthlySubs, currency)}
            </strong>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0" />
            <span style={{ color: 'var(--text-secondary)' }} className="truncate">Gastos:</span>
            <strong className="tabular-nums shrink-0" style={{ color: 'var(--text-primary)' }}>
              {formatMoney(stats.monthlyExpenses, currency)}
            </strong>
          </div>
        </div>
      </div>

      {/* Ingresos por categoría */}
      {stats.incomeCategories.length > 0 && (
        <div className="rounded-[22px] p-4 calendar-card-surface space-y-3">
          <h3 className="text-[14px] font-bold" style={{ color: 'var(--text-primary)' }}>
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
        <div className="rounded-[22px] p-4 calendar-card-surface space-y-3">
          <h3 className="text-[14px] font-bold" style={{ color: 'var(--text-primary)' }}>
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
        <div className="rounded-[22px] p-4 calendar-card-surface">
          <h3 className="text-[14px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
            Mayores ingresos mensuales
          </h3>
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {stats.topIncomes.map(({ entry, monthly }) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onEditEntry(entry.id)}
                className="w-full flex items-center gap-3 py-2.5 text-left cursor-pointer hover:opacity-85 transition-opacity"
                style={{ borderColor: 'var(--border-subtle)' }}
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
        </div>
      )}

      {/* Mayores gastos */}
      {stats.topEntries.length > 0 && (
        <div className="rounded-[22px] p-4 calendar-card-surface">
          <h3 className="text-[14px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
            Mayores gastos mensuales
          </h3>
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {stats.topEntries.map(({ entry, monthly }) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onEditEntry(entry.id)}
                className="w-full flex items-center gap-3 py-2.5 text-left cursor-pointer hover:opacity-85 transition-opacity"
                style={{ borderColor: 'var(--border-subtle)' }}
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
        </div>
      )}
      </div>
    </motion.div>
  )
}
