# Calendar Finance — AI Proxy (Cloud Run)

Micro-proxy sin retención (`store: false`) para mantener la llave de Gemini (`GEMINI_API_KEY`) fuera del navegador.

## Endpoints

- `GET /health` — Estado del proxy y modelo activo (`gemini-helium`).
- `POST /api/ai/parse-entry` — Extrae movimientos desde texto natural o foto de ticket (`base64`) usando Structured Output.
- `POST /api/ai/summarize` — Resume totales agregados anónimos del mes (`StatsView`).
- `POST /api/ai/advise` — Consejo breve con montos anónimos (`MoneySplitterSheet`).
- `POST /api/push/register` — Valida el endpoint de suscripción Web Push / FCM.

## Variables de entorno requeridas al desplegar

- `GEMINI_API_KEY` (Secret Manager recomendado en proyectos estándar GCP).
- `ALLOWED_ORIGINS` (opcional; por defecto incluye `https://calendar-finance-liart.vercel.app` y `localhost`).
- `SUPABASE_URL` / `SUPABASE_ANON_KEY` (opcionales para validar Bearer JWT).
