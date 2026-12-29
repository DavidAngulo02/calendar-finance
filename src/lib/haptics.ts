/**
 * Micro-vibración háptica segura para navegadores/PWA que soportan navigator.vibrate.
 * Respeta prefers-reduced-motion y no lanza errores en iOS Safari / desktop.
 */
function canVibrate(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  if (typeof navigator.vibrate !== 'function') return false
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  } catch {
    // ignorar si matchMedia falla
  }
  return true
}

export function hapticTap(): void {
  if (!canVibrate()) return
  try {
    navigator.vibrate(10)
  } catch {
    // no-op
  }
}

export function hapticSuccess(): void {
  if (!canVibrate()) return
  try {
    navigator.vibrate([12, 32, 18])
  } catch {
    // no-op
  }
}

export function hapticWarning(): void {
  if (!canVibrate()) return
  try {
    navigator.vibrate([22, 40, 22])
  } catch {
    // no-op
  }
}
