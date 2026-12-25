import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { HelpCircle, X } from 'lucide-react'

interface InfoTipProps {
  title: string
  description: string
  formula?: string
  label?: string
  className?: string
}

/**
 * Botón discreto de ayuda (?) optimizado para móvil (tap-to-open).
 * Muestra un popover limpio centrado con explicación corta en español.
 */
export const InfoTip: React.FC<InfoTipProps> = ({
  title,
  description,
  formula,
  label,
  className = '',
}) => {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
        aria-label={label ?? `¿Qué es ${title}?`}
        title={`¿Qué es ${title}?`}
        className={`inline-flex items-center justify-center rounded-full p-0.5 cursor-pointer transition-opacity opacity-55 hover:opacity-100 active:scale-90 align-middle ${className}`}
        style={{ color: 'var(--text-secondary)' }}
      >
        <HelpCircle className="w-3.5 h-3.5" strokeWidth={2.2} />
      </button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center px-5">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={(e) => {
                e.stopPropagation()
                setOpen(false)
              }}
              className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={title}
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[320px] rounded-[24px] p-4 shadow-2xl space-y-2.5 text-left"
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <HelpCircle className="w-3.5 h-3.5" strokeWidth={2.4} />
                  </span>
                  <h4
                    className="text-[14.5px] font-bold leading-tight truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {title}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar ayuda"
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p
                className="text-[13px] leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {description}
              </p>

              {formula && (
                <div
                  className="rounded-xl px-3 py-2 text-[11.5px] font-mono font-semibold"
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--accent)',
                  }}
                >
                  {formula}
                </div>
              )}

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full py-2 rounded-xl text-[12.5px] font-bold cursor-pointer active:scale-[0.98] transition-transform text-zinc-950"
                style={{ background: 'var(--accent-solid)' }}
              >
                Entendido
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
