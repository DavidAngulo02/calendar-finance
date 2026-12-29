import React, { useMemo, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import type { OccurrenceItem } from '../types'
import {
  MONTHS_ES,
  WEEKDAYS_SHORT_ES_MON,
  WEEKDAYS_SHORT_ES_SUN,
  buildCalendarGrid,
} from '../lib/dates'
import { EntryIcon } from './EntryIcon'

interface SpiralCalendarProps {
  year: number
  monthIndex: number
  direction: number
  weekStartsOn: 0 | 1
  occurrences: OccurrenceItem[]
  selectedDateStr: string | null
  onSelectDate: (dateStr: string) => void
  onPrevMonth: () => void
  onNextMonth: () => void
  onGoToday: () => void
  isCurrentMonth: boolean
}

const RINGS_COUNT = 9

export const SpiralCalendar: React.FC<SpiralCalendarProps> = ({
  year,
  monthIndex,
  direction,
  weekStartsOn,
  occurrences,
  selectedDateStr,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onGoToday,
  isCurrentMonth,
}) => {
  const touchStartX = useRef<number | null>(null)
  const touchStartY = useRef<number | null>(null)

  const weekdays = weekStartsOn === 1 ? WEEKDAYS_SHORT_ES_MON : WEEKDAYS_SHORT_ES_SUN
  const grid = useMemo(
    () => buildCalendarGrid(year, monthIndex, weekStartsOn),
    [year, monthIndex, weekStartsOn]
  )

  const occurrencesByDate = useMemo(() => {
    const map = new Map<string, OccurrenceItem[]>()
    for (const occ of occurrences) {
      const list = map.get(occ.dateStr) ?? []
      list.push(occ)
      map.set(occ.dateStr, list)
    }
    return map
  }, [occurrences])

  const monthKey = `${year}-${monthIndex}`

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    const dy = e.changedTouches[0].clientY - touchStartY.current
    touchStartX.current = null
    touchStartY.current = null
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) onNextMonth()
      else onPrevMonth()
    }
  }

  // Variantes 3D flip sobre los arillos del espiral (como el video de referencia)
  const sheetVariants = {
    enter: (dir: number) =>
      dir >= 0
        ? {
            opacity: 0.92,
            rotateX: -12,
            y: 8,
            scale: 0.985,
            zIndex: 1,
          }
        : {
            opacity: 0.85,
            rotateX: -78,
            y: -12,
            scale: 0.99,
            zIndex: 3,
          },
    center: {
      opacity: 1,
      rotateX: 0,
      y: 0,
      scale: 1,
      zIndex: 2,
      transition: {
        type: 'spring' as const,
        stiffness: 240,
        damping: 26,
        mass: 0.85,
      },
    },
    exit: (dir: number) =>
      dir >= 0
        ? {
            opacity: 0,
            rotateX: 92,
            y: -26,
            scale: 0.96,
            zIndex: 4,
            transition: {
              duration: 0.42,
              ease: [0.36, 0.0, 0.25, 1] as const,
            },
          }
        : {
            opacity: 0,
            rotateX: -14,
            y: 10,
            scale: 0.97,
            zIndex: 1,
            transition: {
              duration: 0.28,
              ease: 'easeOut' as const,
            },
          },
  }

  return (
    <div
      role="region"
      aria-label={`Calendario de ${MONTHS_ES[monthIndex]} de ${year}`}
      className="relative select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {`${MONTHS_ES[monthIndex]} de ${year}`}
      </span>

      {/* Arillos metálicos superiores estilo libreta física */}
      <div
        aria-hidden="true"
        className="absolute -top-3 left-0 right-0 z-20 flex items-start justify-between px-6 pointer-events-none"
      >
        {Array.from({ length: RINGS_COUNT }).map((_, i) => (
          <div key={i} className="flex flex-col items-center">
            <div className="spiral-ring" />
          </div>
        ))}
      </div>

      {/* Base apilada sutil detrás del calendario (efecto hojas de papel) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-2 -bottom-1.5 h-6 rounded-b-[26px] opacity-65 dark:opacity-50 pointer-events-none"
        style={{
          background: 'var(--bg-surface-elevated)',
          border: '1px solid var(--border-subtle)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-4 -bottom-2.5 h-5 rounded-b-[24px] opacity-35 pointer-events-none"
        style={{
          background: 'var(--bg-surface-elevated)',
          border: '1px solid var(--border-subtle)',
        }}
      />

      {/* Tarjeta principal con perspectiva 3D */}
      <div className="calendar-perspective relative rounded-[28px] overflow-hidden calendar-card-surface pt-4 pb-3 px-3 sm:px-4">
        {/* Perforaciones de los arillos */}
        <div
          aria-hidden="true"
          className="flex items-center justify-between px-3 mb-2 pointer-events-none"
        >
          {Array.from({ length: RINGS_COUNT }).map((_, i) => (
            <div key={i} className="punch-hole" />
          ))}
        </div>

        {/* Cabecera del mes */}
        <div className="flex items-center justify-between px-1.5 pt-1 pb-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
              <motion.h2
                key={`title-${monthKey}`}
                custom={direction}
                initial={{ opacity: 0, y: direction >= 0 ? 10 : -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: direction >= 0 ? -10 : 10 }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
                className="text-[22px] sm:text-[24px] font-bold tracking-tight leading-none"
                style={{ color: 'var(--text-primary)' }}
              >
                {MONTHS_ES[monthIndex]}
              </motion.h2>
            </AnimatePresence>
            <span
              className="text-[20px] sm:text-[22px] font-normal tabular-nums leading-none"
              style={{ color: 'var(--text-muted)' }}
            >
              {year}
            </span>
            {!isCurrentMonth && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={onGoToday}
                aria-label="Volver al mes actual"
                className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-card)]"
                style={{
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                Hoy
              </motion.button>
            )}
          </div>

          <div className="flex items-center gap-1">
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={onPrevMonth}
              aria-label="Mes anterior"
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ChevronLeft className="w-[18px] h-[18px]" strokeWidth={2.4} />
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={onNextMonth}
              aria-label="Mes siguiente"
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ChevronRight className="w-[18px] h-[18px]" strokeWidth={2.4} />
            </motion.button>
          </div>
        </div>

        {/* Días de la semana */}
        <div
          aria-hidden="true"
          className="grid grid-cols-7 pb-2 mb-1 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {weekdays.map((wd) => (
            <div
              key={wd}
              className="text-center text-[11px] sm:text-[12px] font-medium tracking-wide"
              style={{ color: 'var(--text-muted)' }}
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Hoja del calendario con animación flip 3D */}
        <div className="relative overflow-hidden min-h-[268px] sm:min-h-[292px]">
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={monthKey}
              custom={direction}
              variants={sheetVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="calendar-sheet grid grid-cols-7 gap-y-1.5 gap-x-1 pt-1"
              style={{
                background: 'var(--bg-card)',
              }}
            >
              {grid.map((cell, idx) => {
                const items = cell.isCurrentMonth
                  ? (occurrencesByDate.get(cell.dateStr) ?? [])
                  : []
                const hasItems = items.length > 0
                const isSelected = selectedDateStr === cell.dateStr && cell.isCurrentMonth
                const allPaid = hasItems && items.every((i) => i.isPaid)
                const paidCount = hasItems ? items.filter((i) => i.isPaid).length : 0
                const primary = items[0]
                const extraCount = items.length - 1
                // Sutil inclinación editorial para imitar los íconos pegados del video
                const tilt = ((cell.day * 7) % 9) - 4

                const dayLabel = cell.isCurrentMonth
                  ? (() => {
                      const base = `${cell.day} de ${MONTHS_ES[monthIndex].toLowerCase()} de ${year}${
                        cell.isToday ? ', hoy' : ''
                      }`
                      if (!hasItems) return `${base}, sin movimientos`
                      const names = items.map((i) => i.entry.title).join(', ')
                      const status = allPaid
                        ? 'todo completado'
                        : paidCount > 0
                          ? `${paidCount} de ${items.length} completados`
                          : 'pendiente'
                      return `${base}, ${items.length} ${
                        items.length === 1 ? 'movimiento' : 'movimientos'
                      }: ${names} (${status})`
                    })()
                  : undefined

                return (
                  <motion.button
                    key={cell.dateStr}
                    type="button"
                    whileTap={cell.isCurrentMonth ? { scale: 0.9 } : undefined}
                    onClick={() => cell.isCurrentMonth && onSelectDate(cell.dateStr)}
                    disabled={!cell.isCurrentMonth}
                    aria-hidden={!cell.isCurrentMonth ? true : undefined}
                    aria-label={dayLabel}
                    aria-current={cell.isCurrentMonth && cell.isToday ? 'date' : undefined}
                    aria-pressed={cell.isCurrentMonth ? isSelected : undefined}
                    className={`relative h-[46px] sm:h-[50px] rounded-[13px] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-card)] ${
                      cell.isCurrentMonth ? 'cursor-pointer' : 'cursor-default opacity-25'
                    } ${
                      isSelected
                        ? 'ring-2 ring-emerald-400/80 bg-emerald-500/10'
                        : cell.isToday && !hasItems
                          ? 'bg-emerald-500/15 ring-1 ring-emerald-400/50'
                          : cell.isCurrentMonth && !hasItems
                            ? 'hover:bg-black/5 dark:hover:bg-white/[0.06]'
                            : ''
                    }`}
                  >
                    {hasItems && primary ? (
                      <motion.div
                        aria-hidden="true"
                        initial={{ scale: 0.55, opacity: 0, rotate: tilt * 2 }}
                        animate={{ scale: 1, opacity: 1, rotate: allPaid ? 0 : tilt * 0.45 }}
                        transition={{
                          type: 'spring',
                          stiffness: 380,
                          damping: 22,
                          delay: Math.min(idx * 0.008, 0.16),
                        }}
                        className={`relative flex items-center justify-center ${
                          allPaid ? 'opacity-65' : ''
                        }`}
                      >
                        {/* Segundo ícono asomándose detrás si hay 2+ pagos */}
                        {extraCount > 0 && (
                          <div className="absolute -right-1.5 -top-1 opacity-85 scale-75 -rotate-6 z-0">
                            <EntryIcon
                              iconType={items[1].entry.iconType}
                              iconKey={items[1].entry.iconKey}
                              color={items[1].entry.color}
                              size="sm"
                              showShadow={false}
                            />
                          </div>
                        )}

                        <EntryIcon
                          iconType={primary.entry.iconType}
                          iconKey={primary.entry.iconKey}
                          color={primary.entry.color}
                          size="md"
                          className={`relative z-10 ${
                            cell.isToday
                              ? 'ring-2 ring-white dark:ring-emerald-300'
                              : primary.entry.kind === 'income'
                                ? 'ring-2 ring-emerald-400/75'
                                : ''
                          }`}
                        />

                        {/* Número del día en micro-badge crisp */}
                        <span
                          className="absolute -top-1.5 -left-1.5 z-20 min-w-[16px] h-[16px] px-1 rounded-full text-[9.5px] font-bold leading-none flex items-center justify-center tabular-nums shadow-sm"
                          style={{
                            background: cell.isToday ? 'var(--accent)' : 'var(--bg-surface)',
                            color: cell.isToday ? '#041E14' : 'var(--text-primary)',
                            border: '1px solid var(--border-strong)',
                          }}
                        >
                          {cell.day}
                        </span>

                        {/* Check si todo lo de ese día ya se pagó */}
                        {allPaid ? (
                          <span
                            className="absolute -bottom-1 -right-1 z-20 w-[15px] h-[15px] rounded-full flex items-center justify-center bg-emerald-500 text-zinc-950 shadow-sm"
                          >
                            <Check className="w-[9.5px] h-[9.5px]" strokeWidth={3.5} />
                          </span>
                        ) : extraCount > 0 ? (
                          <span
                            className="absolute -bottom-1.5 -right-1.5 z-20 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold leading-none flex items-center justify-center tabular-nums bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow"
                          >
                            +{extraCount}
                          </span>
                        ) : null}
                      </motion.div>
                    ) : (
                      <span
                        aria-hidden="true"
                        className={`text-[14px] sm:text-[15px] tabular-nums leading-none ${
                          cell.isToday ? 'font-bold' : 'font-medium'
                        }`}
                        style={{
                          color: cell.isToday ? 'var(--accent)' : 'var(--text-primary)',
                        }}
                      >
                        {cell.day}
                      </span>
                    )}
                  </motion.button>
                )
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
