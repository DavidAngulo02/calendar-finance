import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import type {
  CurrencyCode,
  LifestyleBudget,
  OccurrenceItem,
  VaultSettings,
} from '../types'
import {
  APP_CONFIG,
  currencyService,
  hybridAiService,
  moneyAdvisorService,
  recurrenceEngine,
  type BalanceAdviceResponse,
  type MoneyStrategyId,
} from '../core'
import { parseDecimalInput } from '../lib/format'
import { hapticSuccess, hapticTap } from '../lib/haptics'
import { EntryIcon } from './EntryIcon'
import { InfoTip } from './InfoTip'
import { BottomSheet, MoneyInput } from './ui'

interface MoneySplitterSheetProps {
  open: boolean
  onClose: () => void
  monthLabel: string
  pendingOutflows: OccurrenceItem[]
  currency: CurrencyCode
  savedBalance?: number
  lifestyleBudget?: LifestyleBudget
  monthlySavingsGoal?: number
  vaultSettings?: Partial<VaultSettings>
  onSaveBalance: (balance: number | undefined) => void
  onMarkSelectedPaid: (items: OccurrenceItem[], totalAmount: number) => Promise<void>
  onMarkAlreadyPaid?: (item: OccurrenceItem) => Promise<void> | void
  onApplySavingsGoal?: (monthlyGoal: number) => void
}

function isPastOnce(item: OccurrenceItem): boolean {
  return item.entry.cycle === 'once' && item.isPast && !item.isToday
}

function occKey(item: OccurrenceItem): string {
  return `${item.entry.id}::${item.dateStr}`
}

function shortDate(date: Date): string {
  const day = date.getDate()
  const month = APP_CONFIG.monthsEs[date.getMonth()]?.slice(0, 3).toLowerCase() ?? ''
  return `${day} ${month}`
}

export const MoneySplitterSheet: React.FC<MoneySplitterSheetProps> = ({
  open,
  onClose,
  monthLabel,
  pendingOutflows,
  currency,
  savedBalance,
  lifestyleBudget,
  monthlySavingsGoal = 0,
  vaultSettings,
  onSaveBalance,
  onMarkSelectedPaid,
  onMarkAlreadyPaid,
  onApplySavingsGoal,
}) => {
  const [balanceInput, setBalanceInput] = useState<string>(
    savedBalance && savedBalance > 0 ? String(savedBalance) : ''
  )
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())
  const [activeStrategyId, setActiveStrategyId] = useState<MoneyStrategyId>('balanced')
  const [applyingPaid, setApplyingPaid] = useState(false)
  const [aiAdvice, setAiAdvice] = useState<BalanceAdviceResponse | null>(null)
  const [aiBusy, setAiBusy] = useState(false)
  const wasOpenRef = useRef(false)

  // Solo reiniciamos el estado en la transición cerrado -> abierto para que escribir
  // en el saldo (que persiste vía onSaveBalance) o marcar "Ya lo pagué" no borre
  // decimales, casillas desmarcadas, estrategia elegida ni consejo IA.
  // (No auto-marcamos gastos únicos pasados para evitar descontarlos dos veces.)
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setBalanceInput(savedBalance && savedBalance > 0 ? String(savedBalance) : '')
      setSelectedKeys(new Set(pendingOutflows.filter((o) => !isPastOnce(o)).map(occKey)))
      setActiveStrategyId(lifestyleBudget ? 'lifestyle' : 'balanced')
      setAiAdvice(null)
      setAiBusy(false)
    }
    wasOpenRef.current = open
  }, [open, savedBalance, pendingOutflows, lifestyleBudget])

  // Si un pendiente deja de existir mientras el sheet está abierto, solo lo quitamos
  // de la selección sin volver a marcar movimientos que el usuario desmarcó.
  useEffect(() => {
    if (!open) return
    const validKeys = new Set(pendingOutflows.map(occKey))
    setSelectedKeys((prev) => {
      let changed = false
      const next = new Set<string>()
      for (const key of prev) {
        if (validKeys.has(key)) next.add(key)
        else changed = true
      }
      return changed ? next : prev
    })
  }, [open, pendingOutflows])

  const parsedBalance = useMemo(() => parseDecimalInput(balanceInput) ?? 0, [balanceInput])

  const handleBalanceChange = (raw: string) => {
    setBalanceInput(raw)
    if (!raw.trim()) {
      onSaveBalance(undefined)
      return
    }
    const parsed = parseDecimalInput(raw)
    if (parsed !== null) {
      onSaveBalance(parsed)
    }
  }

  const toggleItem = (key: string) => {
    hapticTap()
    setSelectedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const allSelected = pendingOutflows.length > 0 && selectedKeys.size === pendingOutflows.length

  const toggleAll = () => {
    hapticTap()
    if (allSelected) {
      setSelectedKeys(new Set())
    } else {
      setSelectedKeys(new Set(pendingOutflows.map(occKey)))
    }
  }

  const selectedItems = useMemo(
    () => pendingOutflows.filter((o) => selectedKeys.has(occKey(o))),
    [pendingOutflows, selectedKeys]
  )

  const occurrenceAmounts = useMemo(() => {
    const map = new Map<string, { raw: number; converted: number }>()
    for (const occ of pendingOutflows) {
      const raw = recurrenceEngine.getOccurrenceAmount(occ)
      const converted = currencyService.convert(
        raw,
        occ.entry.currency,
        currency,
        vaultSettings?.exchangeRates
      )
      map.set(occKey(occ), { raw, converted })
    }
    return map
  }, [pendingOutflows, currency, vaultSettings?.exchangeRates])

  const selectedTotal = useMemo(() => {
    const sum = selectedItems.reduce(
      (acc, o) => acc + (occurrenceAmounts.get(occKey(o))?.converted ?? 0),
      0
    )
    return Math.round(sum * 100) / 100
  }, [selectedItems, occurrenceAmounts])

  const advice = useMemo(
    () =>
      moneyAdvisorService.compute(
        parsedBalance,
        selectedTotal,
        lifestyleBudget,
        monthlySavingsGoal
      ),
    [parsedBalance, selectedTotal, lifestyleBudget, monthlySavingsGoal]
  )

  const activeStrategy = useMemo(() => {
    if (advice.strategies.length === 0) return null
    return advice.strategies.find((s) => s.id === activeStrategyId) ?? advice.strategies[0]
  }, [advice.strategies, activeStrategyId])

  const formatMoney = (val: number) => recurrenceEngine.formatMoney(val, currency)

  const handleConfirmPaid = async () => {
    if (selectedItems.length === 0 || applyingPaid) return
    setApplyingPaid(true)
    try {
      await onMarkSelectedPaid(selectedItems, selectedTotal)
      hapticSuccess()
      const nextBalance = Math.max(0, Math.round((parsedBalance - selectedTotal) * 100) / 100)
      setBalanceInput(nextBalance > 0 ? String(nextBalance) : '')
      onSaveBalance(nextBalance > 0 ? nextBalance : undefined)
      setSelectedKeys(new Set())
    } finally {
      setApplyingPaid(false)
    }
  }

  const remainingTone = advice.isShort
    ? 'text-rose-400'
    : parsedBalance > 0 && advice.remaining > 0
      ? 'text-emerald-400'
      : ''

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={
        <>
          <Wallet className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <span className="truncate">Distribuir mi dinero</span>
        </>
      }
      titleBadge={
        <InfoTip
          title="Distribuir mi dinero"
          description="Escribe cuánto dinero tienes disponible hoy, marca los pagos pendientes que vas a cubrir y mira cuánto te queda libre junto con opciones sugeridas para distribuirlo."
          formula="Saldo actual − Pagos marcados = Sobrante"
        />
      }
      subtitle={`Pagos pendientes de ${monthLabel.toLowerCase()}`}
    >
      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto sheet-scroll px-4 py-3.5 space-y-4 pb-8">
        <MoneyInput
          label="¿Cuánto dinero tienes en total hoy?"
          value={balanceInput}
          onChange={handleBalanceChange}
          currency={currency}
          onReset={() => {
            hapticTap()
            setBalanceInput('')
            onSaveBalance(undefined)
          }}
        />

              {/* 2. Resumen vivo: Tienes / Apartas / Te queda */}
              <div
                className="rounded-2xl p-3 grid grid-cols-3 divide-x text-center"
                style={{
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="px-1.5 min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    Tienes
                  </div>
                  <div
                    className="text-[13.5px] font-bold tabular-nums truncate mt-0.5"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {formatMoney(parsedBalance)}
                  </div>
                </div>
                <div className="px-1.5 min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    Apartas ({selectedItems.length})
                  </div>
                  <div className="text-[13.5px] font-bold tabular-nums text-rose-400 truncate mt-0.5">
                    −{formatMoney(selectedTotal)}
                  </div>
                </div>
                <div className="px-1.5 min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    {advice.isShort ? 'Falta' : 'Te queda'}
                  </div>
                  <div
                    className={`text-[13.5px] font-bold tabular-nums truncate mt-0.5 ${remainingTone}`}
                    style={!remainingTone ? { color: 'var(--text-primary)' } : undefined}
                  >
                    {advice.isShort ? `−${formatMoney(advice.shortBy)}` : formatMoney(advice.remaining)}
                  </div>
                </div>
              </div>

              {/* Alerta si falta dinero */}
              {advice.isShort && parsedBalance > 0 && (
                <div
                  className="rounded-2xl p-3 flex items-start gap-2.5 border text-[12px]"
                  style={{
                    background: 'rgba(244, 63, 94, 0.08)',
                    borderColor: 'rgba(244, 63, 94, 0.25)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    Te faltan <strong className="text-rose-400 tabular-nums">{formatMoney(advice.shortBy)}</strong>{' '}
                    para cubrir los pagos marcados. Desmarca los que no necesites pagar hoy.
                  </div>
                </div>
              )}

              {/* 3. Lista de pagos pendientes con checkboxes */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Pagos pendientes ({pendingOutflows.length})
                  </span>
                  {pendingOutflows.length > 0 && (
                    <button
                      type="button"
                      onClick={toggleAll}
                      className="text-[11.5px] font-semibold cursor-pointer hover:underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      {allSelected ? 'Ninguno' : 'Todos'}
                    </button>
                  )}
                </div>

                {pendingOutflows.length === 0 ? (
                  <div
                    className="rounded-2xl p-4 text-center text-[12.5px]"
                    style={{
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    No tienes pagos pendientes en {monthLabel.toLowerCase()}. Todo tu saldo queda libre.
                  </div>
                ) : (
                  <div
                    className="rounded-2xl overflow-hidden divide-y border"
                    style={{
                      background: 'var(--bg-surface-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    {pendingOutflows.map((occ) => {
                      const key = occKey(occ)
                      const checked = selectedKeys.has(key)
                      const amounts = occurrenceAmounts.get(key)
                      const amount = amounts?.raw ?? recurrenceEngine.getOccurrenceAmount(occ)
                      const convertedAmount = amounts?.converted ?? amount
                      const isForeignCurrency = occ.entry.currency !== currency
                      const pastOnce = isPastOnce(occ)
                      return (
                        <div
                          key={key}
                          className="w-full flex items-center gap-3 px-3 py-2.5"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          <button
                            type="button"
                            onClick={() => toggleItem(key)}
                            className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer active:opacity-80 transition-opacity"
                          >
                            <span
                              className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors border"
                              style={
                                checked
                                  ? {
                                      background: 'var(--accent-solid)',
                                      borderColor: 'var(--accent-solid)',
                                      color: '#090a0d',
                                    }
                                  : {
                                      background: 'transparent',
                                      borderColor: 'var(--border-strong)',
                                    }
                              }
                            >
                              {checked && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                            </span>

                            <EntryIcon
                              iconType={occ.entry.iconType}
                              iconKey={occ.entry.iconKey}
                              color={occ.entry.color}
                              size="sm"
                            />

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className="text-[13.5px] font-semibold truncate"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {occ.entry.title}
                                </span>
                                {occ.isToday && (
                                  <span
                                    className="px-1.5 py-0.5 rounded-full text-[9px] font-bold shrink-0"
                                    style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                                  >
                                    Hoy
                                  </span>
                                )}
                                {pastOnce && (
                                  <span
                                    className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold shrink-0"
                                    style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
                                  >
                                    Único
                                  </span>
                                )}
                                {occ.isPast && !occ.isToday && !pastOnce && (
                                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/15 text-amber-500 shrink-0">
                                    Vencido
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                                {shortDate(occ.date)} · {pastOnce ? 'No se descuenta si ya pagaste' : occ.entry.category}
                              </div>
                            </div>
                          </button>

                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <div
                              className="text-[13.5px] font-bold tabular-nums"
                              style={{ color: checked ? 'var(--text-primary)' : 'var(--text-muted)' }}
                            >
                              {formatMoney(convertedAmount)}
                            </div>
                            {isForeignCurrency && (
                              <div
                                className="text-[10px] tabular-nums"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {recurrenceEngine.formatMoney(amount, occ.entry.currency)} {occ.entry.currency}
                              </div>
                            )}
                            {pastOnce && onMarkAlreadyPaid && (
                              <button
                                type="button"
                                onClick={() => onMarkAlreadyPaid(occ)}
                                className="px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer hover:opacity-85 transition-opacity"
                                style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                              >
                                Ya lo pagué
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {selectedItems.length > 0 && !advice.isShort && parsedBalance > 0 && (
                  <button
                    type="button"
                    onClick={handleConfirmPaid}
                    disabled={applyingPaid}
                    className="w-full h-[42px] rounded-2xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-transform disabled:opacity-60"
                    style={{
                      background: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    <CheckCheck className="w-4 h-4" />
                    {applyingPaid
                      ? 'Actualizando...'
                      : `Marcar ${selectedItems.length} como ${selectedItems.length === 1 ? 'pagado' : 'pagados'} y descontar`}
                  </button>
                )}
              </div>

              {/* 4. Sugerencias para distribuir el sobrante */}
              {advice.strategies.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <span
                      className="text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 min-w-0"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                      <span className="truncate">¿Qué hacer con tus {formatMoney(advice.remaining)}?</span>
                    </span>
                    {vaultSettings?.aiMode !== 'off' && (
                      <button
                        type="button"
                        disabled={aiBusy}
                        onClick={async () => {
                          if (aiBusy) return
                          hapticTap()
                          setAiBusy(true)
                          try {
                            const res = await hybridAiService.adviseBalance(
                              advice,
                              selectedItems.length,
                              { ...vaultSettings, currency, monthlySavingsGoal }
                            )
                            setAiAdvice(res)
                          } finally {
                            setAiBusy(false)
                          }
                        }}
                        className="px-2.5 py-1 rounded-full text-[10.5px] font-bold shrink-0 cursor-pointer disabled:opacity-50"
                        style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        {aiBusy ? 'Pensando…' : aiAdvice ? 'Actualizar consejo' : 'Consejo IA'}
                      </button>
                    )}
                  </div>

                  <p className="text-[11.5px] leading-snug px-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {advice.tip}
                  </p>

                  {aiAdvice && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="rounded-2xl p-3 space-y-1 border text-[12px] leading-snug"
                      style={{
                        background: 'var(--bg-surface-elevated)',
                        borderColor: 'var(--accent)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                        <span style={{ color: 'var(--accent)' }}>
                          {aiAdvice.engine === 'chrome-local'
                            ? 'Chrome IA Local (100% privado)'
                            : 'Recomendación local'}
                        </span>
                      </div>
                      <p>{aiAdvice.text}</p>
                    </div>
                  )}

                  <div className="space-y-2">
                    {advice.strategies.map((strategy) => {
                      const active = activeStrategy?.id === strategy.id
                      return (
                        <button
                          key={strategy.id}
                          type="button"
                          onClick={() => setActiveStrategyId(strategy.id)}
                          className="w-full text-left rounded-2xl p-3 space-y-2 cursor-pointer transition-colors border"
                          style={{
                            background: 'var(--bg-surface-elevated)',
                            borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-[13.5px] font-bold truncate"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {strategy.title}
                            </span>
                            {strategy.badge && (
                              <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                                style={
                                  active
                                    ? { background: 'var(--accent-soft)', color: 'var(--accent)' }
                                    : { background: 'var(--bg-pill)', color: 'var(--text-secondary)' }
                                }
                              >
                                {strategy.badge}
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                            {strategy.description}
                          </p>

                          {/* Barra proporcional */}
                          <div
                            className="h-2 rounded-full overflow-hidden flex"
                            style={{ background: 'var(--bg-pill)' }}
                          >
                            {strategy.slices.map((slice) => (
                              <div
                                key={slice.label}
                                className="h-full"
                                style={{ width: `${slice.pct}%`, background: slice.color }}
                              />
                            ))}
                          </div>

                          {/* Montos exactos */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-0.5">
                            {strategy.slices.map((slice) => (
                              <div key={slice.label} className="min-w-0">
                                <div className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ background: slice.color }}
                                  />
                                  <span className="truncate">{slice.label}</span>
                                </div>
                                <div
                                  className="text-[12px] font-bold tabular-nums truncate"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {formatMoney(slice.amount)}
                                </div>
                              </div>
                            ))}
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  {onApplySavingsGoal && activeStrategy && activeStrategy.savingsAmount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onApplySavingsGoal(Math.round(activeStrategy.savingsAmount))
                      }
                      className="w-full h-[42px] rounded-2xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-transform text-zinc-950"
                      style={{ background: 'var(--accent-solid)' }}
                    >
                      <Check className="w-4 h-4" strokeWidth={2.8} />
                      Usar {formatMoney(Math.round(activeStrategy.savingsAmount))} como meta de ahorro
                    </button>
                  )}
                </div>
              )}
      </div>
    </BottomSheet>
  )
}
