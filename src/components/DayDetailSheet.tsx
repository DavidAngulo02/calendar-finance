import React, { useEffect, useId, useState } from 'react'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { Check, CheckCheck, Pencil, Plus, RotateCcw, X } from 'lucide-react'
import type { CurrencyCode, OccurrenceItem } from '../types'
import { CYCLE_LABELS, MONTHS_ES, formatMoney, getOccurrenceAmount, parseDateStr } from '../lib/dates'
import { EntryIcon } from './EntryIcon'

interface DayDetailSheetProps {
  dateStr: string | null
  occurrences: OccurrenceItem[]
  currency: CurrencyCode
  onClose: () => void
  onTogglePaid: (entryId: string, dateStr: string) => void
  onSetOccurrenceAmount?: (entryId: string, dateStr: string, amount: number | null, markPaid?: boolean) => void
  onMarkAllPaid?: (dateStr: string, unpaidItems: OccurrenceItem[]) => void
  onEditEntry: (entryId: string) => void
  onAddForDate: (dateStr: string) => void
}

export const DayDetailSheet: React.FC<DayDetailSheetProps> = ({
  dateStr,
  occurrences,
  currency,
  onClose,
  onTogglePaid,
  onSetOccurrenceAmount,
  onMarkAllPaid,
  onEditEntry,
  onAddForDate,
}) => {
  const dragControls = useDragControls()
  const headingId = useId()
  const [editingAmountKey, setEditingAmountKey] = useState<string | null>(null)
  const [amountDraft, setAmountDraft] = useState('')
  const [markPaidOnSave, setMarkPaidOnSave] = useState(true)

  useEffect(() => {
    setEditingAmountKey(null)
    setAmountDraft('')
  }, [dateStr])

  useEffect(() => {
    if (!dateStr) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (editingAmountKey) {
        setEditingAmountKey(null)
      } else {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dateStr, editingAmountKey, onClose])

  const dateObj = dateStr ? parseDateStr(dateStr) : null
  const dayIncome = occurrences
    .filter((o) => o.entry.kind === 'income')
    .reduce((sum, o) => sum + getOccurrenceAmount(o), 0)
  const dayOutflows = occurrences
    .filter((o) => o.entry.kind !== 'income')
    .reduce((sum, o) => sum + getOccurrenceAmount(o), 0)
  const unpaidItems = occurrences.filter((o) => !o.isPaid)

  const summaryText =
    occurrences.length === 0
      ? 'Sin movimientos programados'
      : dayIncome > 0 && dayOutflows > 0
        ? `Ingresos +${formatMoney(dayIncome, currency)} · Egresos ${formatMoney(dayOutflows, currency)}`
        : dayIncome > 0
          ? `${occurrences.length} ${occurrences.length === 1 ? 'ingreso' : 'ingresos'} · +${formatMoney(dayIncome, currency)}`
          : `${occurrences.length} ${occurrences.length === 1 ? 'pago' : 'pagos'} · Total ${formatMoney(dayOutflows, currency)}`

  const openAmountEditor = (occ: OccurrenceItem) => {
    const key = `${occ.entry.id}-${occ.dateStr}`
    const currentAmount = getOccurrenceAmount(occ)
    setEditingAmountKey(key)
    setAmountDraft(String(Math.round(currentAmount * 100) / 100))
    setMarkPaidOnSave(occ.isPaid)
  }

  const handleSaveAmount = (occ: OccurrenceItem) => {
    if (!onSetOccurrenceAmount) return
    const parsed = Number.parseFloat(amountDraft.replace(/,/g, '.'))
    if (!Number.isFinite(parsed) || parsed <= 0) return
    onSetOccurrenceAmount(occ.entry.id, occ.dateStr, parsed, markPaidOnSave ? true : undefined)
    setEditingAmountKey(null)
  }

  const handleResetAmount = (occ: OccurrenceItem) => {
    if (!onSetOccurrenceAmount) return
    onSetOccurrenceAmount(occ.entry.id, occ.dateStr, null)
    setEditingAmountKey(null)
  }

  return (
    <AnimatePresence>
      {dateStr && dateObj && (
        <>
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.65 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 500) {
                onClose()
              }
            }}
            className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[480px] rounded-t-[30px] p-5 pb-safe shadow-2xl"
            style={{
              background: 'var(--bg-surface)',
              borderTop: '1px solid var(--border-strong)',
            }}
          >
            {/* Zona de arrastre para cerrar */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="touch-none cursor-grab active:cursor-grabbing -mx-5 -mt-5 px-5 pt-3 pb-3"
            >
              <div aria-hidden="true" className="w-10 h-1.5 rounded-full mx-auto mb-3 opacity-25 bg-current" />

              <div className="flex items-start justify-between">
                <div>
                  <h3 id={headingId} className="text-[20px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                    {dateObj.getDate()} de {MONTHS_ES[dateObj.getMonth()]}
                  </h3>
                  <p className="text-[13px] mt-0.5 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {summaryText}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar detalle del día"
                  className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

            {occurrences.length >= 2 && unpaidItems.length > 0 && onMarkAllPaid && (
              <div className="mb-3">
                <button
                  type="button"
                  onClick={() => onMarkAllPaid(dateStr, unpaidItems)}
                  className="w-full py-2 px-3 rounded-xl text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-all bg-emerald-500/12 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <CheckCheck className="w-4 h-4" />
                  Marcar {unpaidItems.length === occurrences.length ? 'todos' : `${unpaidItems.length} pendientes`} como completados
                </button>
              </div>
            )}

            {occurrences.length > 0 && (
              <div
                className="max-h-[48vh] overflow-y-auto mb-4 rounded-[20px] divide-y"
                style={{
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {occurrences.map((occ) => {
                  const rowKey = `${occ.entry.id}-${occ.dateStr}`
                  const isIncome = occ.entry.kind === 'income'
                  const effectiveAmount = getOccurrenceAmount(occ)
                  const hasCustomAmount =
                    Math.abs(effectiveAmount - occ.entry.amount) >= 0.005
                  const isBiweeklyDay31 = occ.entry.cycle === 'biweekly' && occ.dayOfMonth === 31
                  const extraDayEstimate =
                    Math.round(((occ.entry.amount * 16) / 15) * 100) / 100
                  const isEditingThis = editingAmountKey === rowKey

                  return (
                    <div
                      key={rowKey}
                      className="p-3 space-y-2.5"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        background: isEditingThis ? 'var(--bg-surface)' : undefined,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <EntryIcon
                          iconType={occ.entry.iconType}
                          iconKey={occ.entry.iconKey}
                          color={occ.entry.color}
                          size="md"
                        />
                        <div className="flex-1 min-w-0">
                          <div
                            className={`text-[15px] font-semibold truncate ${occ.isPaid ? 'line-through opacity-60' : ''}`}
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {occ.entry.title}
                          </div>
                          <div className="text-[12px] truncate" style={{ color: 'var(--text-secondary)' }}>
                            {isIncome ? 'Ingreso · ' : ''}
                            {isIncome && occ.entry.cycle === 'once'
                              ? 'Ingreso único'
                              : CYCLE_LABELS[occ.entry.cycle]}{' '}
                            · {occ.entry.category}
                            {isIncome && occ.entry.addToSavings ? ' · → Ahorro' : ''}
                          </div>
                          {hasCustomAmount && (
                            <div className="text-[10.5px] font-semibold mt-0.5 tabular-nums" style={{ color: 'var(--accent)' }}>
                              Ajustado · Base {formatMoney(occ.entry.amount, occ.entry.currency)}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => (isEditingThis ? setEditingAmountKey(null) : openAmountEditor(occ))}
                          disabled={!onSetOccurrenceAmount}
                          title="Ajustar monto real solo de este día"
                          aria-expanded={onSetOccurrenceAmount ? isEditingThis : undefined}
                          aria-label={`Ajustar monto real de ${occ.entry.title}`}
                          className="text-right shrink-0 mr-1 rounded-xl px-2 py-1 -mx-1 cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10 disabled:cursor-default disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                        >
                          <div
                            className={`text-[14.5px] font-bold tabular-nums ${isIncome ? 'text-emerald-400' : ''}`}
                            style={isIncome ? undefined : { color: 'var(--text-primary)' }}
                          >
                            {isIncome ? '+' : ''}
                            {formatMoney(effectiveAmount, occ.entry.currency)}
                          </div>
                          {onSetOccurrenceAmount && (
                            <div className="text-[10px] font-medium leading-tight" style={{ color: 'var(--text-muted)' }}>
                              {isEditingThis ? 'Cerrar' : isBiweeklyDay31 && !hasCustomAmount ? '+1 día?' : 'Ajustar'}
                            </div>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onTogglePaid(occ.entry.id, occ.dateStr)}
                          title={occ.isPaid ? 'Marcar pendiente' : isIncome ? 'Marcar recibido' : 'Marcar pagado'}
                          aria-pressed={occ.isPaid}
                          aria-label={
                            occ.isPaid
                              ? `Marcar ${occ.entry.title} como pendiente`
                              : isIncome
                                ? `Marcar ${occ.entry.title} como recibido`
                                : `Marcar ${occ.entry.title} como pagado`
                          }
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                            occ.isPaid
                              ? 'bg-emerald-500 text-zinc-950'
                              : 'border border-[var(--border-strong)] hover:border-emerald-400'
                          }`}
                        >
                          <Check className={`w-4 h-4 ${occ.isPaid ? '' : 'opacity-40'}`} strokeWidth={3} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose()
                            onEditEntry(occ.entry.id)
                          }}
                          title="Editar regla recurrente"
                          aria-label={`Editar regla recurrente de ${occ.entry.title}`}
                          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {isEditingThis && onSetOccurrenceAmount && (
                        <div
                          className="pt-2.5 border-t space-y-2.5"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                              Monto real del {dateObj.getDate()} de {MONTHS_ES[dateObj.getMonth()].toLowerCase()}
                            </span>
                            {isBiweeklyDay31 && (
                              <button
                                type="button"
                                onClick={() => setAmountDraft(String(extraDayEstimate))}
                                className="px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                                style={{
                                  background: 'var(--accent-soft)',
                                  color: 'var(--accent)',
                                }}
                              >
                                +1 día ≈ {formatMoney(extraDayEstimate, occ.entry.currency)}
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.01"
                              min="0.01"
                              value={amountDraft}
                              onChange={(e) => setAmountDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveAmount(occ)
                              }}
                              aria-label={`Monto real de ${occ.entry.title}`}
                              placeholder={String(occ.entry.amount)}
                              autoFocus
                              className="flex-1 min-w-0 rounded-xl px-3 py-2 text-[14px] font-bold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                              style={{
                                background: 'var(--bg-surface)',
                                color: 'var(--text-primary)',
                                border: '1px solid var(--border-strong)',
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveAmount(occ)}
                              className="px-3.5 py-2 rounded-xl text-[12.5px] font-bold text-zinc-950 cursor-pointer active:scale-95 transition-transform shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-surface)]"
                              style={{ background: 'var(--accent-solid)' }}
                            >
                              Guardar
                            </button>
                            {hasCustomAmount && (
                              <button
                                type="button"
                                onClick={() => handleResetAmount(occ)}
                                title="Restaurar monto base"
                                aria-label={`Restaurar monto base de ${occ.entry.title}`}
                                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                                style={{
                                  background: 'var(--bg-pill)',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            <span>Solo cambia este día; tus demás fechas mantienen {formatMoney(occ.entry.amount, occ.entry.currency)}.</span>
                            {!occ.isPaid && (
                              <label className="inline-flex items-center gap-1.5 shrink-0 cursor-pointer select-none font-medium" style={{ color: 'var(--text-secondary)' }}>
                                <input
                                  type="checkbox"
                                  checked={markPaidOnSave}
                                  onChange={(e) => setMarkPaidOnSave(e.target.checked)}
                                  className="accent-emerald-500 rounded"
                                />
                                {isIncome ? 'Recibido' : 'Pagado'}
                              </label>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onClose()
                onAddForDate(dateStr)
              }}
              className="w-full py-3.5 rounded-2xl font-semibold text-[14.5px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]"
              style={{ background: 'var(--accent-solid)' }}
            >
              <Plus className="w-4.5 h-4.5" strokeWidth={2.5} />
              Agregar movimiento para el {dateObj.getDate()} de {MONTHS_ES[dateObj.getMonth()].toLowerCase()}
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
