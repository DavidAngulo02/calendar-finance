import { APP_CONFIG } from '../config/app.config'
import { supabase } from '../../lib/supabase'

export interface PushStatusInfo {
  supported: boolean
  permission: NotificationPermission | 'unsupported'
  hasSubscription: boolean
  vapidConfigured: boolean
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

/**
 * Servicio Zero-Knowledge para suscripción a Web Push / Firebase Cloud Messaging (FCM).
 * El servidor solo almacena el endpoint de Push para despertar recordatorios sin datos sensibles.
 */
export class FcmPushService {
  public getVapidPublicKey(): string {
    return (import.meta.env.VITE_FIREBASE_VAPID_KEY ?? '').trim()
  }

  public isPushSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    )
  }

  public async getStatus(): Promise<PushStatusInfo> {
    const supported = this.isPushSupported()
    const permission =
      typeof window !== 'undefined' && 'Notification' in window
        ? Notification.permission
        : 'unsupported'
    const vapidConfigured = Boolean(this.getVapidPublicKey())
    let hasSubscription = false

    if (supported) {
      try {
        const reg = await navigator.serviceWorker.getRegistration()
        const sub = await reg?.pushManager.getSubscription()
        hasSubscription = Boolean(sub)
      } catch {
        hasSubscription = false
      }
    }

    return { supported, permission, hasSubscription, vapidConfigured }
  }

  public async subscribe(proxyUrl?: string): Promise<{
    ok: boolean
    syncedToServer: boolean
    message: string
  }> {
    if (!this.isPushSupported()) {
      return {
        ok: false,
        syncedToServer: false,
        message: 'Este navegador no soporta Push en segundo plano (en iPhone instala la PWA primero).',
      }
    }

    const perm =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission()
    if (perm !== 'granted') {
      return {
        ok: false,
        syncedToServer: false,
        message: 'Permiso de notificaciones denegado en el dispositivo.',
      }
    }

    const vapidKey = this.getVapidPublicKey()
    if (!vapidKey) {
      return {
        ok: true,
        syncedToServer: false,
        message: 'Alertas locales activas. Falta VITE_FIREBASE_VAPID_KEY para Push con app cerrada.',
      }
    }

    try {
      const reg = await navigator.serviceWorker.ready
      let sub = await reg.pushManager.getSubscription()
      if (!sub) {
        const keyBytes = urlBase64ToUint8Array(vapidKey)
        const buffer = keyBytes.buffer.slice(
          keyBytes.byteOffset,
          keyBytes.byteOffset + keyBytes.byteLength
        ) as ArrayBuffer
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: buffer,
        })
      }

      const serialized = sub.toJSON()
      localStorage.setItem(APP_CONFIG.storageKeys.fcmSubscription, JSON.stringify(serialized))

      const cleanProxy = proxyUrl?.trim().replace(/\/+$/, '')
      if (!cleanProxy) {
        return {
          ok: true,
          syncedToServer: false,
          message: 'Suscripción Push lista en el dispositivo; conecta Cloud Run para envíos programados.',
        }
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (supabase) {
        const { data } = await supabase.auth.getSession()
        if (data.session?.access_token) {
          headers.Authorization = `Bearer ${data.session.access_token}`
        }
      }

      const res = await fetch(`${cleanProxy}/api/push/register`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ subscription: serialized }),
      })

      return res.ok
        ? {
            ok: true,
            syncedToServer: true,
            message: 'Push en segundo plano (FCM/Web Push) activado y sincronizado.',
          }
        : {
            ok: true,
            syncedToServer: false,
            message: 'Push guardado en dispositivo, pero el proxy aún no responde.',
          }
    } catch {
      return {
        ok: false,
        syncedToServer: false,
        message: 'No se pudo completar la suscripción Push.',
      }
    }
  }

  public async unsubscribe(): Promise<void> {
    localStorage.removeItem(APP_CONFIG.storageKeys.fcmSubscription)
    if (!this.isPushSupported()) return
    try {
      const reg = await navigator.serviceWorker.getRegistration()
      const sub = await reg?.pushManager.getSubscription()
      await sub?.unsubscribe()
    } catch {
      // Ignore cleanup errors
    }
  }
}

export const fcmPushService = new FcmPushService()
