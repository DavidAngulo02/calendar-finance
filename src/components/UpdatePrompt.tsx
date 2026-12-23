import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { RefreshCw, X } from 'lucide-react'

/**
 * Registers the Service Worker in production, checks for updates when the PWA
 * returns to the foreground, and shows a compact pill so the user controls
 * when to reload (avoiding interrupting forms or locking the E2EE vault).
 */
export const UpdatePrompt: React.FC = () => {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [updating, setUpdating] = useState(false)
  const refreshingRef = useRef(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return

    let registrationRef: ServiceWorkerRegistration | null = null
    let mounted = true

    const handleControllerChange = () => {
      if (refreshingRef.current) return
      refreshingRef.current = true
      window.location.reload()
    }

    const promptWaiting = (worker: ServiceWorker | null) => {
      if (!mounted || !worker) return
      setWaitingWorker(worker)
      setDismissed(false)
    }

    const checkForUpdates = () => {
      registrationRef?.update().catch(() => {})
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdates()
      }
    }

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('online', checkForUpdates)

    const register = () => {
      navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .then((registration) => {
          if (!mounted) return
          registrationRef = registration

          if (registration.waiting) {
            promptWaiting(registration.waiting)
          }

          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing
            if (!newWorker) return
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                promptWaiting(newWorker)
              }
            })
          })
        })
        .catch(() => {})
    }

    if (document.readyState === 'complete') {
      register()
    } else {
      window.addEventListener('load', register, { once: true })
    }

    return () => {
      mounted = false
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('online', checkForUpdates)
      window.removeEventListener('load', register)
    }
  }, [])

  const handleUpdate = () => {
    if (!waitingWorker || updating) return
    setUpdating(true)
    waitingWorker.postMessage({ type: 'SKIP_WAITING' })
  }

  return (
    <AnimatePresence>
      {waitingWorker && !dismissed && (
        <motion.div
          initial={{ opacity: 0, y: -12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 rounded-full pl-3 pr-1.5 py-1.5 shadow-xl backdrop-blur-md"
          style={{
            top: 'max(0.75rem, env(safe-area-inset-top))',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <span
            className="text-[12px] font-medium whitespace-nowrap"
            style={{ color: 'var(--text-primary)' }}
          >
            Nueva versión
          </span>

          <button
            type="button"
            onClick={handleUpdate}
            disabled={updating}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11.5px] font-bold text-zinc-950 cursor-pointer active:scale-95 transition-transform disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3 h-3 ${updating ? 'animate-spin' : ''}`} />
            {updating ? 'Actualizando' : 'Actualizar'}
          </button>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Cerrar aviso de actualización"
            className="p-1 rounded-full opacity-60 hover:opacity-100 cursor-pointer transition-opacity"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
