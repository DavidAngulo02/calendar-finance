-- ============================================================================
-- Calendar Finance — Esquema Zero-Knowledge (E2EE) para Supabase (Free Tier)
-- ============================================================================
-- Principio de diseño:
--   El servidor NUNCA ve nombres, montos, categorías, fechas de pago, notas
--   ni íconos en texto plano. Todo viaja cifrado con AES-256-GCM desde el
--   cliente (Web Crypto API) usando una DEK envuelta (wrapped_dek) derivada
--   de la frase maestra del usuario mediante PBKDF2-SHA256 (600,000 iter.).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Tabla de bóveda de llaves por usuario (envelope encryption)
-- ----------------------------------------------------------------------------
create table if not exists public.user_vaults (
  user_id uuid primary key references auth.users(id) on delete cascade,
  crypto_version smallint not null default 1,

  -- Salt y parámetros de KDF para la frase maestra
  kdf_salt text not null,
  kdf_iterations integer not null default 600000 check (kdf_iterations >= 100000),

  -- Data Encryption Key (256 bits) cifrada con KEK (derivada de frase maestra)
  wrapped_dek text not null,
  wrapped_dek_iv text not null,

  -- Envelope secundario para la Recovery Key de 24 caracteres
  recovery_salt text not null,
  recovery_wrapped_dek text not null,
  recovery_wrapped_dek_iv text not null,

  -- Preferencias NO sensibles opcionales (cifradas en blob separado)
  encrypted_settings text,
  encrypted_settings_iv text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_vaults enable row level security;

create policy "user_vaults_select_own"
  on public.user_vaults for select
  using ((select auth.uid()) = user_id);

create policy "user_vaults_insert_own"
  on public.user_vaults for insert
  with check ((select auth.uid()) = user_id);

create policy "user_vaults_update_own"
  on public.user_vaults for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "user_vaults_delete_own"
  on public.user_vaults for delete
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 2. Entradas cifradas (suscripciones + gastos generales)
--    Cada fila es un blob AES-256-GCM opaco con IV único por escritura.
-- ----------------------------------------------------------------------------
create table if not exists public.encrypted_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ciphertext text not null,
  iv text not null,
  schema_version smallint not null default 1,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_encrypted_entries_user_updated
  on public.encrypted_entries (user_id, updated_at desc);

alter table public.encrypted_entries enable row level security;

create policy "encrypted_entries_select_own"
  on public.encrypted_entries for select
  using ((select auth.uid()) = user_id);

create policy "encrypted_entries_insert_own"
  on public.encrypted_entries for insert
  with check ((select auth.uid()) = user_id);

create policy "encrypted_entries_update_own"
  on public.encrypted_entries for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "encrypted_entries_delete_own"
  on public.encrypted_entries for delete
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 3. Trigger automático para updated_at
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_vaults_updated_at on public.user_vaults;
create trigger trg_user_vaults_updated_at
  before update on public.user_vaults
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_encrypted_entries_updated_at on public.encrypted_entries;
create trigger trg_encrypted_entries_updated_at
  before update on public.encrypted_entries
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Suscripciones Web Push (Zero-Knowledge — sin montos ni nombres)
--    Solo guarda el endpoint Push y llaves criptográficas de transporte del
--    navegador para enviar pings genéricos de recordatorio desde Supabase.
-- ----------------------------------------------------------------------------
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  reminder_hour smallint not null default 9 check (reminder_hour between 0 and 23),
  timezone text not null default 'America/Mexico_City',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_push_subscriptions_user
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions_select_own"
  on public.push_subscriptions for select
  using ((select auth.uid()) = user_id);

create policy "push_subscriptions_insert_own"
  on public.push_subscriptions for insert
  with check ((select auth.uid()) = user_id);

create policy "push_subscriptions_update_own"
  on public.push_subscriptions for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "push_subscriptions_delete_own"
  on public.push_subscriptions for delete
  using ((select auth.uid()) = user_id);

drop trigger if exists trg_push_subscriptions_updated_at on public.push_subscriptions;
create trigger trg_push_subscriptions_updated_at
  before update on public.push_subscriptions
  for each row execute function public.handle_updated_at();

