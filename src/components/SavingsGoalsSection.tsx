import React, { useState } from 'react'
import { Plus, Target, Trash2, WalletCards } from 'lucide-react'
import type { CurrencyCode, SavingsGoal } from '../types'
import { CATEGORIES } from '../data/catalog'
import { recurrenceEngine, savingsPlannerService } from '../core'
import { parseDecimalInput } from '../lib/format'
import { hapticSuccess, hapticTap } from '../lib/haptics'
import { InfoTip } from './InfoTip'
import { SectionLabel } from './ui'

interface SavingsGoalsSectionProps {
  currency: CurrencyCode
  goals: SavingsGoal[]
  categorySpend: Record<string, number>
  categoryBudgets: Record<string, number>
  onSaveGoals?: (goals: SavingsGoal[]) => void
  onSaveCategoryBudgets?: (budgets: Record<string, number>) => void
}

const GOAL_EMOJIS = ['🛡️', '✈️', '🏠', '🚗', '💻', '🎓', '🎁', '💰']
const GOAL_COLORS = ['#10B981', '#0EA5E9', '#8B5CF6', '#F59E0B', '#F43F5E']

export const SavingsGoalsSection: React.FC<SavingsGoalsSectionProps> = ({
  currency,
  goals,
  categorySpend,
  categoryBudgets,
  onSaveGoals,
  onSaveCategoryBudgets,
}) => {
  const [addingGoal, setAddingGoal] = useState(false)
  const [goalName, setGoalName] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalCurrent, setGoalCurrent] = useState('')
  const [goalDeadline, setGoalDeadline] = useState('')
  const [goalEmoji, setGoalEmoji] = useState('🛡️')
  const [addingEnvelope, setAddingEnvelope] = useState(false)
  const [envCat, setEnvCat] = useState<string>(CATEGORIES[6] ?? 'Comida & Súper')
  const [envLimit, setEnvLimit] = useState('')

  const formatMoney = (val: number) => recurrenceEngine.formatMoney(val, currency)
  const envelopes = savingsPlannerService.computeCategoryBudgets(categorySpend, categoryBudgets)

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault()
    if (!onSaveGoals) return
    const cleanName = goalName.trim()
    const target = parseDecimalInput(goalTarget) ?? 0
    const current = Math.max(0, parseDecimalInput(goalCurrent) ?? 0)
    if (!cleanName || target <= 0) return

    const nextGoal: SavingsGoal = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `goal-${Date.now()}`,
      name: cleanName.slice(0, 40),
      targetAmount: target,
      currentAmount: current,
      emoji: goalEmoji,
      color: GOAL_COLORS[goals.length % GOAL_COLORS.length],
      deadline: goalDeadline || undefined,
    }
    onSaveGoals([...goals, nextGoal])
    setGoalName('')
    setGoalTarget('')
    setGoalCurrent('')
    setGoalDeadline('')
    setAddingGoal(false)
    hapticSuccess()
  }

  const handleDepositGoal = (goalId: string, delta: number) => {
    if (!onSaveGoals) return
    hapticTap()
    onSaveGoals(
      goals.map((g) =>
        g.id === goalId
          ? { ...g, currentAmount: Math.max(0, Math.round((g.currentAmount + delta) * 100) / 100) }
          : g
      )
    )
  }

  const handleDeleteGoal = (goalId: string) => {
    if (!onSaveGoals) return
    hapticTap()
    onSaveGoals(goals.filter((g) => g.id !== goalId))
  }

  const handleSaveEnvelope = (e: React.FormEvent) => {
    e.preventDefault()
    if (!onSaveCategoryBudgets) return
    const limit = parseDecimalInput(envLimit) ?? 0
    if (limit <= 0) return
    onSaveCategoryBudgets({ ...categoryBudgets, [envCat]: limit })
    setEnvLimit('')
    setAddingEnvelope(false)
    hapticSuccess()
  }

  const handleRemoveEnvelope = (cat: string) => {
    if (!onSaveCategoryBudgets) return
    hapticTap()
    const next = { ...categoryBudgets }
    delete next[cat]
    onSaveCategoryBudgets(next)
  }

  return (
    <>
      {/* Metas separadas de ahorro */}
      <div className="space-y-1.5">
        <SectionLabel
          right={
            onSaveGoals && (
              <button
                type="button"
                onClick={() => setAddingGoal((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Nueva meta
              </button>
            )
          }
        >
          <span className="inline-flex items-center gap-1.5">
            Metas de ahorro
            <InfoTip
              title="Metas separadas"
              description="Divide tu ahorro en objetivos concretos (fondo de emergencia, viaje, compras) y registra abonos rápidos con +$500."
            />
          </span>
        </SectionLabel>

        <div className="rounded-[22px] p-4 calendar-card-surface space-y-3">
          {addingGoal && (
            <form
              onSubmit={handleCreateGoal}
              className="rounded-2xl p-3 space-y-2.5 border"
              style={{ background: 'var(--bg-surface-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {GOAL_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setGoalEmoji(em)}
                    className={`w-9 h-9 rounded-xl text-[16px] shrink-0 cursor-pointer flex items-center justify-center ${
                      goalEmoji === em ? 'ring-2 ring-[var(--accent)]' : 'opacity-70'
                    }`}
                    style={{ background: 'var(--bg-pill)' }}
                    aria-label={`Elegir emoji ${em}`}
                  >
                    {em}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="Ej. Fondo de emergencia o Viaje"
                className="w-full h-[42px] px-3 rounded-xl text-[13px] outline-none"
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  required
                  min="1"
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  placeholder={`Meta (${currency})`}
                  className="w-full min-w-0 max-w-full h-[42px] px-3 rounded-xl text-[13px] tabular-nums outline-none"
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={goalCurrent}
                  onChange={(e) => setGoalCurrent(e.target.value)}
                  placeholder="Ya tengo"
                  className="w-full min-w-0 max-w-full h-[42px] px-3 rounded-xl text-[13px] tabular-nums outline-none"
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <input
                type="date"
                value={goalDeadline}
                onChange={(e) => setGoalDeadline(e.target.value)}
                aria-label="Fecha objetivo opcional"
                className="block w-full min-w-0 max-w-full h-[42px] appearance-none px-3 rounded-xl text-[13px] outline-none"
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddingGoal(false)}
                  className="px-3 h-[38px] rounded-xl text-[12px] font-semibold cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 h-[38px] rounded-xl text-[12.5px] font-bold text-zinc-950 cursor-pointer"
                  style={{ background: 'var(--accent-solid)' }}
                >
                  Guardar meta
                </button>
              </div>
            </form>
          )}

          {goals.length === 0 ? (
            <div className="flex items-center gap-2.5 text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
              <Target className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <span>Aún no tienes metas separadas. Crea una para ver tu avance mes a mes.</span>
            </div>
          ) : (
            <div className="space-y-3 divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {goals.map((g, idx) => {
                const prog = savingsPlannerService.computeGoalProgress(g)
                return (
                  <div key={g.id} className={idx > 0 ? 'pt-3 space-y-2' : 'space-y-2'}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[18px] shrink-0" aria-hidden="true">
                          {g.emoji}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                            {g.name}
                          </div>
                          <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                            {formatMoney(g.currentAmount)} de {formatMoney(g.targetAmount)}
                            {prog.suggestedMonthly ? ` · ${formatMoney(prog.suggestedMonthly)}/mes` : ''}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[12px] font-bold tabular-nums shrink-0 ${
                          prog.reached ? 'text-emerald-400' : ''
                        }`}
                        style={prog.reached ? undefined : { color: 'var(--accent)' }}
                      >
                        {prog.pct}%
                      </span>
                    </div>

                    <progress
                      aria-label={`Avance de ${g.name}`}
                      value={prog.pct}
                      max={100}
                      className="cf-progress w-full h-2.5"
                      style={{ ['--progress-bar-fill' as string]: prog.reached ? '#10B981' : g.color }}
                    />

                    {onSaveGoals && (
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDepositGoal(g.id, 500)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer tabular-nums"
                            style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                          >
                            +500
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDepositGoal(g.id, 1000)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer tabular-nums"
                            style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
                          >
                            +1,000
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteGoal(g.id)}
                          aria-label={`Eliminar meta ${g.name}`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-400/80 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Presupuestos / topes por categoría (sobres) */}
      <div className="space-y-1.5">
        <SectionLabel
          right={
            onSaveCategoryBudgets && (
              <button
                type="button"
                onClick={() => setAddingEnvelope((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Agregar tope
              </button>
            )
          }
        >
          <span className="inline-flex items-center gap-1.5">
            Topes por categoría
            <InfoTip
              title="Sobres mensuales"
              description="Define un límite mensual por categoría. Se pinta en ámbar al 80% y en rojo si superas el tope en el mes actual."
            />
          </span>
        </SectionLabel>

        <div className="rounded-[22px] p-4 calendar-card-surface space-y-3">
          {addingEnvelope && (
            <form
              onSubmit={handleSaveEnvelope}
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 p-3 rounded-2xl border"
              style={{ background: 'var(--bg-surface-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <select
                value={envCat}
                onChange={(e) => setEnvCat(e.target.value)}
                aria-label="Categoría del tope"
                className="w-full min-w-0 max-w-full h-[42px] px-2.5 rounded-xl text-[12.5px] font-semibold outline-none"
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                inputMode="decimal"
                required
                min="1"
                value={envLimit}
                onChange={(e) => setEnvLimit(e.target.value)}
                placeholder={`Tope (${currency})`}
                className="w-full min-w-0 max-w-full h-[42px] px-3 rounded-xl text-[13px] tabular-nums outline-none"
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <div className="col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddingEnvelope(false)}
                  className="px-3 h-[36px] rounded-xl text-[12px] font-semibold cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 h-[36px] rounded-xl text-[12px] font-bold text-zinc-950 cursor-pointer"
                  style={{ background: 'var(--accent-solid)' }}
                >
                  Guardar tope
                </button>
              </div>
            </form>
          )}

          {envelopes.length === 0 ? (
            <div className="flex items-center gap-2.5 text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
              <WalletCards className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <span>Configura límites mensuales por categoría (ej. Comida, Salidas, Transporte).</span>
            </div>
          ) : (
            <div className="space-y-3">
              {envelopes.map((row) => {
                const fill =
                  row.status === 'over' ? '#F43F5E' : row.status === 'warning' ? '#F59E0B' : 'var(--accent-solid)'
                return (
                  <div key={row.category} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[12.5px]">
                      <span className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                        {row.category}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`tabular-nums font-bold ${
                            row.status === 'over'
                              ? 'text-rose-400'
                              : row.status === 'warning'
                                ? 'text-amber-500'
                                : ''
                          }`}
                          style={row.status === 'ok' ? { color: 'var(--text-secondary)' } : undefined}
                        >
                          {formatMoney(row.spent)} / {formatMoney(row.limit)} ({row.pct}%)
                        </span>
                        {onSaveCategoryBudgets && (
                          <button
                            type="button"
                            onClick={() => handleRemoveEnvelope(row.category)}
                            aria-label={`Quitar tope de ${row.category}`}
                            className="w-6 h-6 rounded-md flex items-center justify-center opacity-50 hover:opacity-100 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                    <progress
                      aria-label={`Uso de tope en ${row.category}`}
                      value={Math.min(100, row.pct)}
                      max={100}
                      className="cf-progress w-full h-2"
                      style={{ ['--progress-bar-fill' as string]: fill }}
                    />
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
