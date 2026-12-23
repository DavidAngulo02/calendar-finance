import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Undo2, X } from 'lucide-react'

export interface UndoToastState {
  id: number
  message: string
  actionLabel?: string
  onUndo?: () => void
}

interface UndoToastProps {
  toast: UndoToastState | null
  onDismiss: () => void
}

/**
 * Barra discreta flotante sobre el menú inferior para deshacer acciones rápidas
 * (eliminar, pausar o marcar como pagado) sin confirmaciones modales invasivas.
 */
export const UndoToast: React.FC<UndoToastProps> = ({ toast, onDismiss }) => {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 z-50 flex justify-center px-4 pointer-events-none"
          style={{ bottom: 'calc(5.65rem + env(safe-area-inset-bottom))' }}
        >
          <div
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl pl-3.5 pr-1.5 py-2 shadow-2xl backdrop-blur-md max-w-[420px] w-full sm:w-auto"
            style={{
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <span
              className="text-[13px] font-medium truncate flex-1"
              style={{ color: 'var(--text-primary)' }}
            >
              {toast.message}
            </span>

            {toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  toast.onUndo?.()
                  onDismiss()
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1.5 text-[12.5px] font-bold text-emerald-400 cursor-pointer active:scale-95 transition-transform shrink-0"
              >
                <Undo2 className="w-3.5 h-3.5" />
                {toast.actionLabel ?? 'Deshacer'}
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Cerrar aviso"
              className="p-1.5 rounded-xl opacity-55 hover:opacity-100 cursor-pointer transition-opacity shrink-0"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
