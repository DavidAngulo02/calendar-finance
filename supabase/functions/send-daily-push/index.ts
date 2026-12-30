// Supabase Edge Function (Deno): send-daily-push
// Envía un recordatorio Web Push genérico (Zero-Knowledge: sin montos ni nombres)
// a los dispositivos registrados en public.push_subscriptions.
//
// Variables requeridas en Supabase Secrets:
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY
//   VAPID_PUBLIC_KEY
//   VAPID_PRIVATE_KEY
//   VAPID_SUBJECT (ej. mailto:tu-correo@ejemplo.com)
//   CRON_SECRET (token secreto enviado en Authorization: Bearer <CRON_SECRET>)
//
// Despliegue:
//   npx supabase functions deploy send-daily-push --no-verify-jwt
// Programa diario (pg_cron + pg_net o GitHub Actions curl).

import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const ALLOWED_PUSH_HOSTS = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[^/]+\.push\.apple\.com)\//

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const cronSecret = Deno.env.get('CRON_SECRET')?.trim()
  const authHeader = req.headers.get('Authorization') || ''
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const vapidPublic = Deno.env.get('VAPID_PUBLIC_KEY')
  const vapidPrivate = Deno.env.get('VAPID_PRIVATE_KEY')
  const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:calendar-finance@example.com'

  if (!supabaseUrl || !serviceKey || !vapidPublic || !vapidPrivate) {
    return new Response(JSON.stringify({ error: 'Missing required secrets' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate)
  const admin = createClient(supabaseUrl, serviceKey)

  const { data: rows, error } = await admin
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth, reminder_hour, timezone')

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const now = new Date()
  let sent = 0
  let skipped = 0
  let cleaned = 0

  for (const row of rows ?? []) {
    if (!ALLOWED_PUSH_HOSTS.test(row.endpoint)) {
      skipped += 1
      continue
    }

    // Evaluar si ya coincide con la hora elegida en la zona horaria del dispositivo
    try {
      const localHour = Number(
        new Intl.DateTimeFormat('en-US', {
          hour: 'numeric',
          hour12: false,
          timeZone: row.timezone || 'America/Mexico_City',
        }).format(now)
      )
      if (Number.isFinite(localHour) && localHour !== row.reminder_hour) {
        skipped += 1
        continue
      }
    } catch {
      // Si la zona horaria es inválida, continúa
    }

    try {
      await webpush.sendNotification(
        {
          endpoint: row.endpoint,
          keys: { p256dh: row.p256dh, auth: row.auth },
        },
        JSON.stringify({
          title: 'Calendar Finance',
          body: 'Revisa tus pagos y recordatorios pendientes de hoy.',
          url: '/?tab=calendar',
        })
      )
      sent += 1
    } catch (err) {
      const statusCode = (err as { statusCode?: number })?.statusCode
      if (statusCode === 404 || statusCode === 410) {
        await admin.from('push_subscriptions').delete().eq('id', row.id)
        cleaned += 1
      }
    }
  }

  return new Response(JSON.stringify({ ok: true, sent, skipped, cleaned }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
})
