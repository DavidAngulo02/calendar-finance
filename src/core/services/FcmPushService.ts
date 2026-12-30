import { APP_CONFIG } from '../config/app.config'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'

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
 * Servicio Zero-Knowledge para suscripción a Web Push usando Supabase directamente (sin Google Cloud).
 * La tabla public.push_subscriptions solo almacena el endpoint Push y llaves de transporte del navegador.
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

  public async subscribe(reminderHour = 9): Promise<{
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
        message: 'Alertas locales activas. Agrega VITE_FIREBASE_VAPID_KEY en Vercel para Push en Supabase.',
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

      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: true,
          syncedToServer: false,
          message: 'Suscripción Push lista en el dispositivo; conecta Supabase para envíos diarios.',
        }
      }

      const { data: userData } = await supabase.auth.getUser()
      const endpoint = serialized.endpoint
      const p256dh = serialized.keys?.p256dh
      const auth = serialized.keys?.auth
      if (!userData.user || !endpoint || !p256dh || !auth) {
        return {
          ok: true,
          syncedToServer: false,
          message: 'Suscripción guardada en el dispositivo; inicia sesión en Supabase para sincronizarla.',
        }
      }

      const timezone =
        Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Mexico_City'

      const { error } = await supabase.from('push_subscriptions').upsert(
        {
          user_id: userData.user.id,
          endpoint,
          p256dh,
          auth,
          reminder_hour: Math.max(0, Math.min(23, Math.round(reminderHour))),
          timezone,
        },
        { onConflict: 'endpoint' }
      )

      if (error) {
        return {
          ok: true,
          syncedToServer: false,
          message: 'Push listo localmente. Ejecuta la tabla push_subscriptions en Supabase para activarlo.',
        }
      }

      return {
        ok: true,
        syncedToServer: true,
        message: 'Push en segundo plano guardado en Supabase (100% Zero-Knowledge).',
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
    let endpoint: string | undefined
    try {
      const raw = localStorage.getItem(APP_CONFIG.storageKeys.fcmSubscription)
      if (raw) endpoint = (JSON.parse(raw) as { endpoint?: string }).endpoint
    } catch {
      // Ignorar
    }
    localStorage.removeItem(APP_CONFIG.storageKeys.fcmSubscription)

    if (endpoint && isSupabaseConfigured && supabase) {
      try {
        await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint)
      } catch {
        // Ignorar errores de limpieza remota
      }
    }

    if (!this.isPushSupported()) return
    try {
      const reg = await navigator.serviceWorker.getRegistration()
      const sub = await reg?.pushManager.getSubscription()
      await sub?.unsubscribe()
    } catch {
      // Ignorar
    }
  }
}

export const fcmPushService = new FcmPushService()
