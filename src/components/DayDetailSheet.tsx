import React from 'react'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { Check, CheckCheck, Pencil, Plus, X } from 'lucide-react'
import type { CurrencyCode, OccurrenceItem } from '../types'
import { CYCLE_LABELS, MONTHS_ES, formatMoney, getOccurrenceAmount, parseDateStr } from '../lib/dates'
import { EntryIcon } from './EntryIcon'

interface DayDetailSheetProps {
  dateStr: string | null
  occurrences: OccurrenceItem[]
  currency: CurrencyCode
  onClose: () => void
  onTogglePaid: (entryId: string, dateStr: string) => void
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
  onMarkAllPaid,
  onEditEntry,
  onAddForDate,
}) => {
  const dragControls = useDragControls()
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

  return (
    <AnimatePresence>
      {dateStr && dateObj && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]"
          />
          <motion.div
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
              <div className="w-10 h-1.5 rounded-full mx-auto mb-3 opacity-25 bg-current" />

              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-[20px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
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
                  className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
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
                  className="w-full py-2 px-3 rounded-xl text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-all bg-emerald-500/12 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20"
                >
                  <CheckCheck className="w-4 h-4" />
                  Marcar {unpaidItems.length === occurrences.length ? 'todos' : `${unpaidItems.length} pendientes`} como completados
                </button>
              </div>
            )}

            {occurrences.length > 0 && (
              <div className="space-y-2 max-h-[42vh] overflow-y-auto mb-4 pr-0.5">
                {occurrences.map((occ) => {
                  const isIncome = occ.entry.kind === 'income'
                  return (
                    <div
                      key={`${occ.entry.id}-${occ.dateStr}`}
                      className="flex items-center gap-3 rounded-2xl p-3"
                      style={{
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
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
                          {CYCLE_LABELS[occ.entry.cycle]} · {occ.entry.category}
                        </div>
                      </div>
                      <div className="text-right shrink-0 mr-1">
                        <div
                          className={`text-[14.5px] font-bold tabular-nums ${isIncome ? 'text-emerald-400' : ''}`}
                          style={isIncome ? undefined : { color: 'var(--text-primary)' }}
                        >
                          {isIncome ? '+' : ''}
                          {formatMoney(getOccurrenceAmount(occ), occ.entry.currency)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTogglePaid(occ.entry.id, occ.dateStr)}
                        title={occ.isPaid ? 'Marcar pendiente' : isIncome ? 'Marcar recibido' : 'Marcar pagado'}
                        aria-label={occ.isPaid ? 'Marcar pendiente' : isIncome ? 'Marcar recibido' : 'Marcar pagado'}
                        className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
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
                        title="Editar"
                        aria-label="Editar"
                        className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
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
              className="w-full py-3.5 rounded-2xl font-semibold text-[14.5px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform bg-emerald-500 text-zinc-950"
            >
              <Plus className="w-4.5 h-4.5" strokeWidth={2.5} />
              Agregar pago para el {dateObj.getDate()} de {MONTHS_ES[dateObj.getMonth()].toLowerCase()}
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
