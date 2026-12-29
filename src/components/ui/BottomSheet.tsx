import React, { useEffect, useId } from 'react'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { X } from 'lucide-react'

interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title?: React.ReactNode
  subtitle?: React.ReactNode
  titleBadge?: React.ReactNode
  closeLabel?: string
  maxWidthClass?: string
  disableDismiss?: boolean
  headerBottom?: React.ReactNode
  children: React.ReactNode
}

/**
 * Bottom sheet / modal reutilizable con drag-to-dismiss desde el encabezado,
 * cierre con tecla Esc, contención de scroll (.sheet-scroll) y tokens del tema.
 */
export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  titleBadge,
  closeLabel = 'Cerrar',
  maxWidthClass = 'max-w-[460px]',
  disableDismiss = false,
  headerBottom,
  children,
}) => {
  const dragControls = useDragControls()
  const titleId = useId()

  useEffect(() => {
    if (!open || disableDismiss) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, disableDismiss, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              if (!disableDismiss) onClose()
            }}
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ y: '100%', opacity: 0.92 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.92 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            drag={disableDismiss ? false : 'y'}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (!disableDismiss && (info.offset.y > 90 || info.velocity.y > 500)) {
                onClose()
              }
            }}
            className={`relative w-full ${maxWidthClass} max-h-[90vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] overflow-hidden border-t sm:border shadow-2xl`}
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            {/* Barra de arrastre y encabezado */}
            <div
              onPointerDown={(e) => {
                if (!disableDismiss) dragControls.start(e)
              }}
              className={`shrink-0 ${disableDismiss ? '' : 'touch-none cursor-grab active:cursor-grabbing'}`}
            >
              <div className="flex justify-center pt-2.5 pb-1">
                <div className="w-9 h-1 rounded-full bg-black/15 dark:bg-white/20" />
              </div>

              {title !== undefined && (
                <div
                  className="px-4 pt-1.5 pb-3 border-b space-y-2.5"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h2
                        id={titleId}
                        className="text-[16px] font-bold flex items-center gap-1.5 min-w-0"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {title}
                        {titleBadge}
                      </h2>
                      {subtitle && (
                        <p className="text-[11.5px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                          {subtitle}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!disableDismiss) onClose()
                      }}
                      disabled={disableDismiss}
                      aria-label={closeLabel}
                      className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer hover:opacity-85 disabled:opacity-40"
                      style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                  {headerBottom}
                </div>
              )}
            </div>

            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
