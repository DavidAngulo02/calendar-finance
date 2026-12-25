import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Calendar,
  Car,
  Check,
  ChevronDown,
  Coffee,
  ShoppingBasket,
  Sparkles,
  Users,
} from 'lucide-react'
import type {
  CurrencyCode,
  LifestyleBudget,
  LifestyleProfile,
  SubscriptionEntry,
} from '../types'
import {
  LIFESTYLE_PRESETS,
  recurrenceEngine,
  savingsPlannerService,
} from '../core'
import { InfoTip } from './InfoTip'

interface SmartSavingsCardProps {
  entries: SubscriptionEntry[]
  monthlyIncome: number
  fixedOutflows: number
  currency: CurrencyCode
  savedBudget?: LifestyleBudget
  currentSavingsGoal: number
  savingsStartDate?: string
  onSaveSavingsStartDate?: (dateStr: string | undefined) => void
  onSaveBudget?: (budget: LifestyleBudget) => void
  onApplySavingsGoal?: (monthlyGoal: number) => void
}

const FIELDS: Array<{
  key: 'groceries' | 'transport' | 'social' | 'treats'
  label: string
  hint: string
  color: string
  icon: React.ReactNode
}> = [
  {
    key: 'groceries',
    label: 'Despensa',
    hint: 'Súper y básicos',
    color: '#0EA5E9',
    icon: <ShoppingBasket className="w-3.5 h-3.5" />,
  },
  {
    key: 'transport',
    label: 'Transporte',
    hint: 'Gasolina, Uber, pasaje',
    color: '#6366F1',
    icon: <Car className="w-3.5 h-3.5" />,
  },
  {
    key: 'social',
    label: 'Salidas',
    hint: 'Comidas, cine, amigos',
    color: '#F59E0B',
    icon: <Users className="w-3.5 h-3.5" />,
  },
  {
    key: 'treats',
    label: 'Antojos',
    hint: 'Cafés y gustos',
    color: '#EC4899',
    icon: <Coffee className="w-3.5 h-3.5" />,
  },
]

export const SmartSavingsCard: React.FC<SmartSavingsCardProps> = ({
  entries,
  monthlyIncome,
  fixedOutflows,
  currency,
  savedBudget,
  currentSavingsGoal,
  savingsStartDate,
  onSaveSavingsStartDate,
  onSaveBudget,
  onApplySavingsGoal,
}) => {
  const [expanded, setExpanded] = useState(false)
  const formatMoney = (val: number) => recurrenceEngine.formatMoney(val, currency)

  const plan = useMemo(
    () => savingsPlannerService.compute(entries, monthlyIncome, fixedOutflows, savedBudget),
    [entries, monthlyIncome, fixedOutflows, savedBudget]
  )

  const handlePreset = (profile: Exclude<LifestyleProfile, 'custom'>) => {
    if (!onSaveBudget) return
    const next = savingsPlannerService.suggestBudget(plan.freeAfterFixed, profile)
    onSaveBudget(next)
  }

  const handleFieldChange = (
    key: 'groceries' | 'transport' | 'social' | 'treats',
    rawValue: string
  ) => {
    if (!onSaveBudget) return
    const parsed = Math.max(0, Number.parseFloat(rawValue.replace(/,/g, '.')) || 0)
    onSaveBudget({
      ...plan.budget,
      profile: 'custom',
      [key]: Math.round(parsed * 100) / 100,
    })
  }

  const totalBar = Math.max(plan.monthlyIncome, plan.fixedOutflows + plan.lifestyleTotal, 1)
  const fixedPct = (plan.fixedOutflows / totalBar) * 100
  const groceriesPct = (plan.budget.groceries / totalBar) * 100
  const transportPct = (plan.budget.transport / totalBar) * 100
  const socialPct = (plan.budget.social / totalBar) * 100
  const treatsPct = (plan.budget.treats / totalBar) * 100
  const savingsPct = Math.max(0, (plan.safeMonthlySavings / totalBar) * 100)

  const goalRounded = Math.max(0, Math.round(plan.safeMonthlySavings))
  const goalAlreadyApplied =
    goalRounded > 0 && Math.abs(currentSavingsGoal - goalRounded) < 1

  const statusTone =
    plan.status === 'over'
      ? 'text-rose-400'
      : plan.status === 'tight'
        ? 'text-amber-500'
        : 'text-emerald-400'

  return (
    <div className="rounded-[22px] p-4 calendar-card-surface space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex-1 min-w-0 text-left cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-[14px] font-bold" style={{ color: 'var(--text-primary)' }}>
            <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span className="truncate">Ahorro sin sacrificar tu vida</span>
          </div>
          <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
            Despensa, transporte, salidas y antojos
          </div>
        </button>
        <div className="flex items-center gap-1.5 shrink-0">
          <InfoTip
            title="Ahorro sin sacrificar tu vida"
            description="Calcula cuánto puedes ahorrar al mes respetando tus gastos fijos y tu presupuesto variable de despensa, transporte, salidas y antojos."
            formula="Ingresos − Fijos − Estilo de vida"
          />
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors"
            style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
          >
            <span>{expanded ? 'Ocultar' : 'Ver'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {!expanded && plan.monthlyIncome > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="w-full text-left space-y-2 cursor-pointer"
        >
          <div className="h-2 rounded-full overflow-hidden flex" style={{ background: 'var(--bg-pill)' }}>
            {fixedPct > 0 && <div className="h-full bg-slate-500" style={{ width: `${fixedPct}%` }} />}
            {groceriesPct > 0 && <div className="h-full" style={{ width: `${groceriesPct}%`, background: '#0EA5E9' }} />}
            {transportPct > 0 && <div className="h-full" style={{ width: `${transportPct}%`, background: '#6366F1' }} />}
            {socialPct > 0 && <div className="h-full" style={{ width: `${socialPct}%`, background: '#F59E0B' }} />}
            {treatsPct > 0 && <div className="h-full" style={{ width: `${treatsPct}%`, background: '#EC4899' }} />}
            {savingsPct > 0 && <div className="h-full bg-emerald-500" style={{ width: `${savingsPct}%` }} />}
          </div>
          <div className="flex items-center justify-between gap-2 text-[10.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            <span>Fijos {formatMoney(plan.fixedOutflows)}</span>
            <span>Estilo {formatMoney(plan.lifestyleTotal)}</span>
            <span className={`font-bold ${statusTone}`}>
              {plan.safeMonthlySavings > 0 ? '+' : ''}
              {formatMoney(plan.safeMonthlySavings)}
            </span>
          </div>
        </button>
      )}

      {expanded && (
        <div className="space-y-3.5 pt-1">
          {/* Resumen principal del ahorro seguro */}
          <div
            className="rounded-2xl p-3.5 space-y-2"
            style={{
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-medium inline-flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                  <span>Ahorro seguro mensual</span>
                  <InfoTip
                    title="Ahorro seguro mensual"
                    description="Cantidad realista que puedes apartar cada mes sin descuidar tus pagos fijos ni tu estilo de vida."
                    formula="Ingresos − Fijos − Estilo de vida"
                  />
                </div>
                <div className={`text-[24px] font-bold tabular-nums leading-tight ${statusTone}`}>
                  {plan.safeMonthlySavings > 0 ? '+' : ''}
                  {formatMoney(plan.safeMonthlySavings)}
                </div>
              </div>
              {plan.monthlyIncome > 0 && (
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
                    plan.status === 'over'
                      ? 'bg-rose-500/15 text-rose-400'
                      : plan.status === 'tight'
                        ? 'bg-amber-500/15 text-amber-500'
                        : 'bg-emerald-500/15 text-emerald-400'
                  }`}
                >
                  {Math.round(plan.savingsRateOfIncomePct)}% del ingreso
                </span>
              )}
            </div>

            {plan.monthlyIncome > 0 && (
              <div className="grid grid-cols-3 gap-2 pt-2 border-t text-center" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Por quincena</div>
                  <div className={`text-[12.5px] font-bold tabular-nums ${statusTone}`}>
                    {formatMoney(plan.safeBiweeklySavings)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Por año</div>
                  <div className={`text-[12.5px] font-bold tabular-nums ${statusTone}`}>
                    {formatMoney(plan.projectedAnnualSavings)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] inline-flex items-center justify-center gap-0.5" style={{ color: 'var(--text-muted)' }}>
                    <span>Gustos / sem</span>
                    <InfoTip
                      title="Gustos por semana"
                      description="Presupuesto semanal libre para salir, ir al cine o darte un antojo sin salirte de tu plan."
                      formula="(Salidas + Antojos) ÷ 4.33"
                    />
                  </div>
                  <div className="text-[12.5px] font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(plan.funWeeklyAllowance)}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Barra visual de distribución del ingreso */}
          {plan.monthlyIncome > 0 && (
            <div className="space-y-1.5">
              <div className="h-3 rounded-full overflow-hidden flex" style={{ background: 'var(--bg-pill)' }}>
                {fixedPct > 0 && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${fixedPct}%` }}
                    transition={{ duration: 0.45 }}
                    className="h-full bg-slate-500"
                    title="Gastos fijos"
                  />
                )}
                {groceriesPct > 0 && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${groceriesPct}%` }}
                    transition={{ duration: 0.45, delay: 0.04 }}
                    className="h-full"
                    style={{ background: '#0EA5E9' }}
                    title="Despensa"
                  />
                )}
                {transportPct > 0 && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${transportPct}%` }}
                    transition={{ duration: 0.45, delay: 0.08 }}
                    className="h-full"
                    style={{ background: '#6366F1' }}
                    title="Transporte"
                  />
                )}
                {socialPct > 0 && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${socialPct}%` }}
                    transition={{ duration: 0.45, delay: 0.12 }}
                    className="h-full"
                    style={{ background: '#F59E0B' }}
                    title="Salidas sociales"
                  />
                )}
                {treatsPct > 0 && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${treatsPct}%` }}
                    transition={{ duration: 0.45, delay: 0.16 }}
                    className="h-full"
                    style={{ background: '#EC4899' }}
                    title="Antojos"
                  />
                )}
                {savingsPct > 0 && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${savingsPct}%` }}
                    transition={{ duration: 0.45, delay: 0.2 }}
                    className="h-full bg-emerald-500"
                    title="Ahorro seguro"
                  />
                )}
              </div>
              <div className="flex items-center justify-between text-[10.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                <span>Fijos: {formatMoney(plan.fixedOutflows)}</span>
                <span>Estilo de vida: {formatMoney(plan.lifestyleTotal)}</span>
              </div>
            </div>
          )}

          {/* Perfiles sugeridos */}
          {onSaveBudget && plan.monthlyIncome > 0 && (
            <div className="grid grid-cols-3 gap-1.5">
              {LIFESTYLE_PRESETS.map((preset) => {
                const active = plan.budget.profile === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePreset(preset.id)}
                    title={preset.description}
                    className="px-2 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer transition-colors text-center"
                    style={
                      active
                        ? { background: 'var(--accent-soft)', color: 'var(--accent)' }
                        : { background: 'var(--bg-pill)', color: 'var(--text-secondary)' }
                    }
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
          )}

          {/* Campos editables por rubro */}
          <div className="grid grid-cols-2 gap-2">
            {FIELDS.map((field) => (
              <div
                key={field.key}
                className="rounded-2xl p-2.5 min-w-0"
                style={{
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span style={{ color: field.color }} className="shrink-0">{field.icon}</span>
                    <span className="text-[11.5px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                      {field.label}
                    </span>
                  </div>
                  <span className="text-[9.5px] font-medium shrink-0" style={{ color: 'var(--text-muted)' }}>
                    / mes
                  </span>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="50"
                  value={plan.budget[field.key] || ''}
                  onChange={(e) => handleFieldChange(field.key, e.target.value)}
                  placeholder="0"
                  disabled={!onSaveBudget}
                  className="w-full min-w-0 rounded-lg px-2 py-1 text-[13.5px] font-bold tabular-nums outline-none"
                  style={{
                    background: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
                <div className="text-[9.5px] mt-1 truncate" style={{ color: 'var(--text-muted)' }}>
                  {field.hint}
                </div>
              </div>
            ))}
          </div>

          {/* Nota si ya existen gastos similares en el calendario */}
          {plan.overlappingCategories.length > 0 && (
            <div
              className="text-[11px] rounded-xl px-3 py-2"
              style={{
                background: 'rgba(245, 158, 11, 0.08)',
                color: 'var(--text-secondary)',
                border: '1px solid rgba(245, 158, 11, 0.22)',
              }}
            >
              Ojo: ya tienes gastos fijos de{' '}
              <strong className="text-amber-500">{plan.overlappingCategories.join(', ')}</strong>.
              Pon aquí solo el extra variable para no contarlos doble.
            </div>
          )}

          {/* Fecha desde la que inicia el ahorro */}
          {onSaveSavingsStartDate && (
            <div
              className="rounded-2xl p-3 space-y-1.5"
              style={{
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  ¿Desde cuándo inicia tu ahorro?
                </label>
                {savingsStartDate && (
                  <button
                    type="button"
                    onClick={() => onSaveSavingsStartDate(undefined)}
                    className="text-[10.5px] font-semibold cursor-pointer hover:underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    Limpiar
                  </button>
                )}
              </div>
              <input
                type="date"
                value={savingsStartDate ?? ''}
                onChange={(e) => onSaveSavingsStartDate(e.target.value || undefined)}
                className="block w-full min-w-0 max-w-full h-[38px] appearance-none px-3 rounded-xl text-[13px] font-semibold outline-none"
                style={{
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
              <div className="text-[10.5px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                Si empiezas el día 31, tu app no te exigirá el mes completo: solo contará las quincenas desde esa fecha.
              </div>
            </div>
          )}

          {/* Consejo y botón para aplicar como meta */}
          <div className="text-[11.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
            {plan.tip}
          </div>

          {onApplySavingsGoal && goalRounded > 0 && (
            <button
              type="button"
              onClick={() => onApplySavingsGoal(goalRounded)}
              disabled={goalAlreadyApplied}
              className="w-full py-2.5 rounded-2xl text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-transform disabled:opacity-65 disabled:cursor-default text-zinc-950"
              style={{
                background: goalAlreadyApplied ? 'var(--accent-soft)' : 'var(--accent-solid)',
                color: goalAlreadyApplied ? 'var(--accent)' : undefined,
              }}
            >
              <Check className="w-4 h-4" strokeWidth={2.8} />
              {goalAlreadyApplied
                ? `Ya es tu meta mensual (${formatMoney(goalRounded)})`
                : `Usar ${formatMoney(goalRounded)} como meta mensual`}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
