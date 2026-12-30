import http from 'node:http'
import { GoogleGenAI } from '@google/genai'

const PORT = Number(process.env.PORT) || 8080
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1'
const MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-helium'
const MAX_BODY_BYTES = 8 * 1024 * 1024 // 8 MiB máximo para fotos comprimidas

const DEFAULT_ORIGINS = [
  'https://calendar-finance-liart.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
]

const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .concat(DEFAULT_ORIGINS)
)

const RATE_WINDOW_MS = 60_000
const RATE_MAX_REQ = 30
const rateBuckets = new Map()

function isRateLimited(ip) {
  const now = Date.now()
  const entry = rateBuckets.get(ip)
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    rateBuckets.set(ip, { windowStart: now, count: 1 })
    return false
  }
  entry.count += 1
  return entry.count > RATE_MAX_REQ
}

function getCorsOrigin(reqOrigin) {
  if (!reqOrigin) return DEFAULT_ORIGINS[0]
  if (allowedOrigins.has(reqOrigin)) return reqOrigin
  if (/^https:\/\/[a-z0-9-]+\.cloud\.run$/.test(reqOrigin)) return reqOrigin
  return null
}

function sendJson(res, statusCode, body, corsOrigin) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  }
  if (corsOrigin) {
    headers['Access-Control-Allow-Origin'] = corsOrigin
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
  }
  res.writeHead(statusCode, headers)
  res.end(JSON.stringify(body))
}

async function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(new Error('INVALID_JSON'))
      }
    })
    req.on('error', reject)
  })
}

async function verifyOptionalSupabaseAuth(req) {
  const supabaseUrl = process.env.SUPABASE_URL?.trim()
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY?.trim()
  const requireAuth = process.env.REQUIRE_SUPABASE_AUTH === 'true'
  if (!supabaseUrl || !supabaseAnonKey) return true

  const authHeader = req.headers.authorization || ''
  if (!authHeader.startsWith('Bearer ')) return !requireAuth

  try {
    const resp = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: authHeader,
        apikey: supabaseAnonKey,
      },
    })
    return resp.ok
  } catch {
    return false
  }
}

let aiClient = null
function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) return null
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey })
  }
  return aiClient
}

const ENTRY_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Nombre corto del comercio o movimiento en español.' },
    amount: { type: ['number', 'null'], description: 'Monto total numérico positivo.' },
    currency: { type: 'string', enum: ['MXN', 'USD', 'EUR', 'COP', 'ARS', 'CLP', 'PEN', 'GBP'] },
    kind: { type: 'string', enum: ['subscription', 'expense', 'income'] },
    cycle: { type: 'string', enum: ['monthly', 'biweekly', 'fortnightly', 'yearly', 'weekly', 'quarterly', 'once'] },
    startDate: { type: 'string', description: 'Fecha YYYY-MM-DD.' },
    category: { type: 'string', description: 'Categoría en español de Calendar Finance.' },
    markAsPaid: { type: 'boolean', description: 'true si el ticket o texto indica que ya se pagó o recibió.' },
    addToSavings: { type: 'boolean', description: 'true solo si es ingreso directo al ahorro.' },
    notes: { type: 'string', description: 'Detalle opcional muy breve.' },
  },
  required: ['title', 'amount', 'kind', 'cycle', 'startDate', 'category'],
}

const SUMMARY_SCHEMA = {
  type: 'object',
  properties: {
    headline: { type: 'string', description: 'Titular breve del mes.' },
    bullets: { type: 'array', items: { type: 'string' }, description: '3 puntos claros y accionables.' },
    tip: { type: 'string', description: 'Un consejo práctico concreto.' },
  },
  required: ['headline', 'bullets', 'tip'],
}

const server = http.createServer(async (req, res) => {
  const corsOrigin = getCorsOrigin(req.headers.origin)
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)

  if (req.method === 'OPTIONS') {
    if (!corsOrigin) {
      res.writeHead(403)
      res.end()
      return
    }
    sendJson(res, 204, {}, corsOrigin)
    return
  }

  if (req.method === 'GET' && url.pathname === '/health') {
    sendJson(
      res,
      200,
      {
        ok: true,
        service: 'calendar-finance-ai-proxy',
        model: MODEL,
        hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      },
      corsOrigin
    )
    return
  }

  if (req.method !== 'POST') {
    sendJson(res, 404, { error: 'Not found' }, corsOrigin)
    return
  }

  const clientIp =
    String(req.headers['x-forwarded-for'] || '')
      .split(',')[0]
      .trim() ||
    req.socket.remoteAddress ||
    'unknown'
  if (isRateLimited(clientIp)) {
    sendJson(res, 429, { error: 'Demasiadas solicitudes. Intenta en un minuto.' }, corsOrigin)
    return
  }

  const authed = await verifyOptionalSupabaseAuth(req)
  if (!authed) {
    sendJson(res, 401, { error: 'Sesión no autorizada.' }, corsOrigin)
    return
  }

  let body
  try {
    body = await readJsonBody(req)
  } catch (err) {
    const code = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400
    sendJson(res, code, { error: 'Solicitud inválida o archivo demasiado pesado.' }, corsOrigin)
    return
  }

  if (url.pathname === '/api/push/register') {
    const endpoint = body?.subscription?.endpoint
    const isAllowedPushHost =
      typeof endpoint === 'string' &&
      /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[^/]+\.push\.apple\.com)\//.test(
        endpoint
      )
    if (!isAllowedPushHost) {
      sendJson(res, 400, { error: 'Endpoint de Push inválido.' }, corsOrigin)
      return
    }
    sendJson(res, 200, { ok: true }, corsOrigin)
    return
  }

  const ai = getAiClient()
  if (!ai) {
    sendJson(
      res,
      503,
      { error: 'GEMINI_API_KEY no configurada en el micro-proxy Cloud Run.' },
      corsOrigin
    )
    return
  }

  try {
    if (url.pathname === '/api/ai/parse-entry') {
      const today = typeof body.today === 'string' ? body.today : new Date().toISOString().slice(0, 10)
      const defaultCurrency = typeof body.defaultCurrency === 'string' ? body.defaultCurrency : 'MXN'
      const text = typeof body.text === 'string' ? body.text.trim() : ''
      const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : ''
      const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'image/jpeg'

      if (!text && !imageBase64) {
        sendJson(res, 400, { error: 'Envía texto o imagen para analizar.' }, corsOrigin)
        return
      }

      const instruction =
        `Eres extractor financiero para México (Calendar Finance). Hoy es ${today}, moneda por defecto ${defaultCurrency}. ` +
        `Categorías egreso válidas: Streaming, Música, IA & Productividad, Nube & Dev, Gaming, Hogar & Servicios, Comida & Súper, Transporte, Salud & Gym, Finanzas, Educación, Compras, Mascotas, Viajes, Otros. ` +
        `Categorías ingreso válidas: Salario, Freelance, Negocio, Inversiones, Renta cobrada, Bono, Reembolso, Otros ingresos. ` +
        `En tickets/recibos usa cycle='once' y markAsPaid=true salvo que indique por pagar.`

      const input = imageBase64
        ? [
            { type: 'text', text: text ? `${instruction}\nNota del usuario: ${text}` : instruction },
            { type: 'image', data: imageBase64, mime_type: mimeType },
          ]
        : `${instruction}\nTexto a extraer: "${text}"`

      const interaction = await ai.interactions.create({
        model: MODEL,
        input,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ENTRY_SCHEMA,
        },
      })

      const entry = JSON.parse(interaction.output_text || '{}')
      sendJson(res, 200, { entry }, corsOrigin)
      return
    }

    if (url.pathname === '/api/ai/summarize') {
      const metrics = body?.metrics
      if (!metrics || typeof metrics !== 'object') {
        sendJson(res, 400, { error: 'Métricas requeridas.' }, corsOrigin)
        return
      }

      const interaction = await ai.interactions.create({
        model: MODEL,
        input:
          `Analiza únicamente estos totales agregados anónimos en español de México (conciso, práctico, sin juzgar ni inventar montos): ` +
          JSON.stringify(metrics),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: SUMMARY_SCHEMA,
        },
      })

      const parsed = JSON.parse(interaction.output_text || '{}')
      sendJson(res, 200, parsed, corsOrigin)
      return
    }

    if (url.pathname === '/api/ai/advise') {
      const { currency = 'MXN', totalBalance = 0, reservedTotal = 0, remaining = 0, pendingCount = 0, monthlySavingsGoal = 0 } =
        body || {}
      const interaction = await ai.interactions.create({
        model: MODEL,
        input:
          `En máximo 2 oraciones claras y prácticas en español de México, aconseja cómo distribuir el dinero libre con estos números anónimos: ` +
          `saldo=${totalBalance} ${currency}, apartado para ${pendingCount} pagos=${reservedTotal}, sobrante=${remaining}, meta mensual de ahorro=${monthlySavingsGoal}. No inventes datos.`,
        store: false,
      })

      sendJson(res, 200, { advice: (interaction.output_text || '').trim() }, corsOrigin)
      return
    }

    sendJson(res, 404, { error: 'Ruta no encontrada' }, corsOrigin)
  } catch (err) {
    console.error('AI proxy error:', err instanceof Error ? err.message : 'unknown')
    sendJson(res, 502, { error: 'Error al consultar Gemini API.' }, corsOrigin)
  }
})

server.listen(PORT, HOST, () => {
  console.log(`Calendar Finance AI proxy listening on http://${HOST}:${PORT}`)
})
