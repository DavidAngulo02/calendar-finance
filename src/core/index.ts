export { APP_CONFIG } from './config/app.config'
export { CryptoEngine, cryptoEngine } from './crypto/CryptoEngine'
export { SubscriptionModel } from './domain/SubscriptionModel'
export { RecurrenceEngine, recurrenceEngine, type CalendarCell } from './domain/RecurrenceEngine'
export {
  StatsService,
  statsService,
  type StatsSnapshot,
  type StatsComputeOptions,
} from './services/StatsService'
export { NotificationService, notificationService } from './services/NotificationService'
export { IcsExportService, icsExportService } from './services/IcsExportService'
export { CsvExportService, csvExportService } from './services/CsvExportService'
export {
  CsvImportService,
  csvImportService,
  type CsvImportCandidate,
  type CsvImportResult,
} from './services/CsvImportService'
export {
  CurrencyService,
  currencyService,
  DEFAULT_FX_RATES,
} from './services/CurrencyService'
export {
  BiometricAuthService,
  biometricAuthService,
  type QuickUnlockMethod,
} from './services/BiometricAuthService'
export {
  WidgetSnapshotService,
  widgetSnapshotService,
  type WidgetSnapshot,
} from './services/WidgetSnapshotService'
export {
  LIFESTYLE_PRESETS,
  SavingsPlannerService,
  savingsPlannerService,
  type MonthSavingsGoalStatus,
  type ProfilePreset,
  type SavingsPlanResult,
} from './services/SavingsPlannerService'
export {
  MoneyAdvisorService,
  moneyAdvisorService,
  type AllocationSlice,
  type MoneyAdviceResult,
  type MoneyStrategy,
  type MoneyStrategyId,
} from './services/MoneyAdvisorService'
export {
  QuickEntryParser,
  quickEntryParser,
  type ParsedQuickEntry,
} from './services/QuickEntryParser'
export {
  HybridAiService,
  hybridAiService,
  extractReceiptSummaryText,
  type BuiltInAiAvailability,
  type HybridCapabilities,
  type MonthlySummaryReport,
  type BalanceAdviceResponse,
} from './services/HybridAiService'
export {
  FcmPushService,
  fcmPushService,
  type PushStatusInfo,
} from './services/FcmPushService'
export { VaultService, vaultService } from './services/VaultService'
export type { IVaultRepository, EncryptedEntryWrite } from './repositories/IVaultRepository'
export { VaultRepositoryFactory } from './repositories/VaultRepositoryFactory'
