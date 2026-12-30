import React from 'react'
import { Bot, History } from 'lucide-react'
import { APP_CONFIG } from '../core'
import { CHANGELOG, type ReleaseNoteType } from '../data/changelog'
import { BottomSheet } from './ui'

interface ChangelogSheetProps {
  open: boolean
  onClose: () => void
}

const BADGE_CONFIG: Record<
  ReleaseNoteType,
  { label: string; bg: string; color: string }
> = {
  feat: {
    label: 'Nuevo',
    bg: 'rgba(16, 185, 129, 0.14)',
    color: '#34D399',
  },
  improve: {
    label: 'Mejora',
    bg: 'var(--accent-soft)',
    color: 'var(--accent)',
  },
  fix: {
    label: 'Fix',
    bg: 'rgba(245, 158, 11, 0.15)',
    color: '#FBBF24',
  },
}

function formatReleaseDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const year = Number(parts[0])
  const monthIdx = Number(parts[1]) - 1
  const day = Number(parts[2])
  const monthLabel = APP_CONFIG.monthsShortEs[monthIdx]
  if (!Number.isFinite(year) || !Number.isFinite(day) || !monthLabel) return isoDate
  return `${day} ${monthLabel} ${year}`
}

export const ChangelogSheet: React.FC<ChangelogSheetProps> = ({ open, onClose }) => {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      closeLabel="Cerrar notas de la versión"
      maxWidthClass="max-w-[440px]"
      title={
        <>
          <History className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <span className="truncate">Notas de la versión</span>
        </>
      }
      titleBadge={
        <span
          className="px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums shrink-0"
          style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
        >
          v{APP_CONFIG.version}
        </span>
      }
      subtitle="Historial de funciones, mejoras y correcciones publicadas."
    >
      <div className="p-4 sm:p-5 pb-safe space-y-3 overflow-y-auto overscroll-contain sheet-scroll">
        {CHANGELOG.map((release, idx) => {
          const isCurrent = idx === 0
          return (
            <article
              key={release.version}
              className="rounded-[20px] p-3.5 border space-y-2.5"
              style={{
                background: 'var(--bg-surface-elevated)',
                borderColor: isCurrent
                  ? 'color-mix(in srgb, var(--accent-solid) 38%, var(--border-subtle))'
                  : 'var(--border-subtle)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center flex-wrap gap-1.5">
                    <span
                      className="text-[13px] font-bold tabular-nums"
                      style={{ color: isCurrent ? 'var(--accent)' : 'var(--text-primary)' }}
                    >
                      v{release.version}
                    </span>
                    {isCurrent && (
                      <span
                        className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide"
                        style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        Actual
                      </span>
                    )}
                    {release.source === 'auto' && (
                      <span
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold"
                        style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
                        title="Mejora generada por la tarea automatizada diaria"
                      >
                        <Bot className="w-2.5 h-2.5" aria-hidden="true" />
                        Auto
                      </span>
                    )}
                  </div>
                  <h3
                    className="text-[13.5px] font-semibold leading-snug mt-0.5"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {release.title}
                  </h3>
                </div>
                <time
                  dateTime={release.date}
                  className="text-[11px] font-medium tabular-nums shrink-0 mt-0.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {formatReleaseDate(release.date)}
                </time>
              </div>

              <ul className="space-y-1.5 pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                {release.changes.map((item, itemIdx) => {
                  const badge = BADGE_CONFIG[item.type]
                  return (
                    <li key={itemIdx} className="flex items-start gap-2 text-[12px] leading-snug">
                      <span
                        className="inline-flex items-center justify-center min-w-[46px] px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 mt-0.5"
                        style={{ background: badge.bg, color: badge.color }}
                      >
                        {badge.label}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>{item.text}</span>
                    </li>
                  )
                })}
              </ul>
            </article>
          )
        })}

        <div className="pt-1 pb-1 text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Las mejoras de la tarea automatizada diaria se identifican con la etiqueta «Auto».
        </div>
      </div>
    </BottomSheet>
  )
}
