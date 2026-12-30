export type EntryKind = 'subscription' | 'expense' | 'income'
export type BillingCycle = 'monthly' | 'biweekly' | 'fortnightly' | 'yearly' | 'weekly' | 'quarterly' | 'once'
export type IconType = 'brand' | 'emoji'
export type SortMode = 'date' | 'amount' | 'name'
export type ThemeMode = 'dark' | 'light'
export type AccentColor = 'emerald' | 'sky' | 'violet' | 'amber' | 'rose'
export type CalendarFilter = 'all' | 'income' | 'outflows'
export type CurrencyCode = 'MXN' | 'USD' | 'EUR' | 'COP' | 'ARS' | 'CLP' | 'PEN' | 'GBP'
export type AppTab = 'calendar' | 'list' | 'stats' | 'vault'

export interface SubscriptionEntry {
  id: string
  title: string
  amount: number
  currency: CurrencyCode
  kind: EntryKind
  iconType: IconType
  iconKey: string // brand id (e.g. 'spotify') OR emoji (e.g. '🏠')
  color: string // hex color for icon tile background
  cycle: BillingCycle
  startDate: string // YYYY-MM-DD (first/anchor due date)
  reminderDaysBefore: number // 0, 1, 2, 3, 7
  category: string
  notes: string
  paymentMethod?: string
  paidDates: string[] // array of YYYY-MM-DD occurrence dates marked as paid
  paymentHistory?: Record<string, number> // YYYY-MM-DD -> actual amount paid/received
  addToSavings?: boolean // solo para ingresos: suma directo al ahorro del mes
  active: boolean
  createdAt: string
  updatedAt: string
}

export type LifestyleProfile = 'balanced' | 'comfort' | 'saver' | 'custom'

export interface LifestyleBudget {
  profile: LifestyleProfile
  groceries: number // Despensa / súper mensual
  transport: number // Transporte / gasolina mensual
  social: number // Salidas sociales mensual
  treats: number // Antojos / gustos mensual
}

export interface SavingsGoal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  emoji: string
  color: string
  deadline?: string // YYYY-MM-DD opcional
}

export type AiEngineMode = 'local' | 'off' | 'hybrid' | 'local_only'
export type AiEngineSource = 'chrome-local' | 'local-ocr' | 'offline-rules'

export interface VaultSettings {
  currency: CurrencyCode
  theme: ThemeMode
  accentColor?: AccentColor
  weekStartsOn: 0 | 1 // 0 = Dom, 1 = Lun
  defaultReminderDays: number
  notificationsEnabled: boolean
  fcmPushEnabled?: boolean // suscripción push en segundo plano (Supabase Web Push)
  autoLockMinutes: number // 0 = nunca mientras esté abierta
  showPaidInHero: boolean
  monthlyBudget?: number // tope mensual de egresos (0/undefined = desactivado)
  monthlySavingsGoal?: number // meta de ganancia/ahorro mensual (0/undefined = desactivada)
  savingsStartDate?: string // YYYY-MM-DD fecha desde la que inicia el ahorro (ej. próxima quincena)
  lifestyleBudget?: LifestyleBudget // plan de estilo de vida y ahorro realista
  savingsGoals?: SavingsGoal[] // metas separadas (ej. Fondo de emergencia, Viaje)
  categoryBudgets?: Record<string, number> // topes mensuales por categoría (sobres)
  exchangeRates?: Partial<Record<CurrencyCode, number>> // unidades por 1 USD
  fxUpdatedAt?: string // ISO timestamp de última actualización de tipos de cambio
  fxAutoRefresh?: boolean // actualizar tipos de cambio públicos al abrir la app
  currentBalance?: number // saldo actual reportado para distribuir pagos y sobrante
  currentBalanceUpdatedAt?: string // ISO timestamp de última actualización del saldo
  displayName?: string
  aiMode?: AiEngineMode // 'local' (Chrome IA + OCR + offline) | 'off'
}

export interface EncryptedEnvelope {
  crypto_version: number
  kdf_salt: string
  kdf_iterations: number
  wrapped_dek: string
  wrapped_dek_iv: string
  recovery_salt: string
  recovery_wrapped_dek: string
  recovery_wrapped_dek_iv: string
  encrypted_settings?: string | null
  encrypted_settings_iv?: string | null
  updated_at?: string
}

export interface EncryptedEntryRow {
  id: string
  user_id?: string
  ciphertext: string
  iv: string
  schema_version: number
  is_deleted?: boolean
  created_at?: string
  updated_at: string
}

export interface OccurrenceItem {
  entry: SubscriptionEntry
  dateStr: string // YYYY-MM-DD
  date: Date
  dayOfMonth: number
  isPaid: boolean
  isPast: boolean
  isToday: boolean
}

export type VaultMode = 'supabase' | 'local' | 'demo'

export type VaultAuthState =
  | { status: 'booting' }
  | { status: 'needs_auth' } // Supabase configured, no session
  | { status: 'password_recovery'; email: string } // Arrived from Supabase reset-password email link
  | { status: 'needs_vault_setup'; email: string; mode: VaultMode } // First time creating E2EE vault
  | {
      status: 'locked'
      email: string
      userId?: string
      mode: VaultMode
      envelope: EncryptedEnvelope
      deviceRemembered?: boolean
      quickUnlockMethod?: 'none' | 'biometric' | 'pin'
    } // Has vault, needs passphrase or biometric/PIN on trusted device
  | {
      status: 'unlocked'
      email: string
      mode: VaultMode
      userId: string
      dek: CryptoKey
      envelope: EncryptedEnvelope
      recoveryKeyJustCreated?: string | null
      deviceRemembered?: boolean
    }
