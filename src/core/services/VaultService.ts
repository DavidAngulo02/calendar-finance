import type {
  EncryptedEnvelope,
  EncryptedEntryRow,
  SubscriptionEntry,
  VaultMode,
  VaultSettings,
} from '../../types'
import { APP_CONFIG } from '../config/app.config'
import { CryptoEngine, cryptoEngine } from '../crypto/CryptoEngine'
import { SubscriptionModel } from '../domain/SubscriptionModel'
import type { IVaultRepository } from '../repositories/IVaultRepository'
import { VaultRepositoryFactory } from '../repositories/VaultRepositoryFactory'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'

export interface UnlockedVaultData {
  envelope: EncryptedEnvelope
  dek: CryptoKey
  settings: VaultSettings
  entries: SubscriptionEntry[]
  encryptedRows: EncryptedEntryRow[]
}

export interface BootResult {
  kind: 'needs_auth' | 'needs_vault_setup' | 'locked'
  mode: VaultMode
  email: string
  envelope?: EncryptedEnvelope
}

/**
 * Servicio centralizado de aplicación (Facade Pattern) que orquesta
 * CryptoEngine + IVaultRepository + SubscriptionModel.
 * Garantiza que ningún componente React toque criptografía ni persistencia directamente.
 */
export class VaultService {
  constructor(
    private readonly crypto: CryptoEngine = cryptoEngine,
    private readonly repository: IVaultRepository = VaultRepositoryFactory.create()
  ) {}

  public get mode(): VaultMode {
    return this.repository.mode
  }

  public isCryptoAvailable(): boolean {
    return this.crypto.isAvailable()
  }

  public async getCurrentUserId(): Promise<string> {
    if (this.mode === 'local') return APP_CONFIG.storageKeys.localUserId
    if (!supabase) throw new Error('Supabase no configurado')
    const { data } = await supabase.auth.getUser()
    if (!data.user) throw new Error('Sesión expirada')
    return data.user.id
  }

  public async bootstrap(): Promise<BootResult> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession()
      const user = data.session?.user
      if (!user) return { kind: 'needs_auth', mode: 'supabase', email: '' }

      const email = user.email || 'usuario'
      const envelope = await this.repository.fetchEnvelope(user.id)
      if (!envelope) return { kind: 'needs_vault_setup', mode: 'supabase', email }
      return { kind: 'locked', mode: 'supabase', email, envelope }
    }

    const local = VaultRepositoryFactory.local.getStoredSession()
    if (!local) {
      return {
        kind: 'needs_vault_setup',
        mode: 'local',
        email: APP_CONFIG.storageKeys.localFallbackEmail,
      }
    }
    return { kind: 'locked', mode: 'local', email: local.email, envelope: local.envelope }
  }

  public async setupVault(
    email: string,
    passphrase: string,
    initialSettings: VaultSettings,
    seedEntries: SubscriptionEntry[]
  ): Promise<UnlockedVaultData & { userId: string; recoveryKey: string }> {
    const userId = await this.getCurrentUserId()
    const { envelope, dek, recoveryKey } = await this.crypto.createEnvelope(passphrase)
    const encSettings = await this.crypto.encryptSettings(dek, initialSettings)
    const fullEnvelope: EncryptedEnvelope = {
      ...envelope,
      encrypted_settings: encSettings.ciphertext,
      encrypted_settings_iv: encSettings.iv,
    }
    await this.repository.saveEnvelope(userId, email, fullEnvelope)

    const encryptedRows: EncryptedEntryRow[] = []
    const normalizedEntries: SubscriptionEntry[] = []
    for (const raw of seedEntries) {
      const model = new SubscriptionModel(raw)
      const row = await this.saveEntry(userId, dek, model.toJSON())
      encryptedRows.push(row)
      normalizedEntries.push(model.toJSON())
    }

    return {
      userId,
      dek,
      envelope: fullEnvelope,
      settings: initialSettings,
      entries: normalizedEntries,
      encryptedRows,
      recoveryKey,
    }
  }

  public async unlockVault(
    envelope: EncryptedEnvelope,
    passphrase: string
  ): Promise<UnlockedVaultData & { userId: string }> {
    const userId = await this.getCurrentUserId()
    const dek = await this.crypto.unlockWithPassphrase(envelope, passphrase)
    const hydrated = await this.hydrate(userId, dek, envelope)
    return { userId, ...hydrated }
  }

  public async recoverVault(
    email: string,
    envelope: EncryptedEnvelope,
    recoveryKeyInput: string,
    newPassphrase: string
  ): Promise<UnlockedVaultData & { userId: string }> {
    const userId = await this.getCurrentUserId()
    const dek = await this.crypto.unlockWithRecoveryKey(envelope, recoveryKeyInput)
    const updatedEnv = await this.crypto.rewrapPassphrase(envelope, dek, newPassphrase)
    await this.repository.saveEnvelope(userId, email, updatedEnv)
    const hydrated = await this.hydrate(userId, dek, updatedEnv)
    return { userId, ...hydrated }
  }

  public async saveEntry(
    userId: string,
    dek: CryptoKey,
    entry: SubscriptionEntry
  ): Promise<EncryptedEntryRow> {
    const model = new SubscriptionModel(entry)
    const json = model.toJSON()
    const blob = await this.crypto.encryptEntry(dek, json)
    await this.repository.saveEntry(userId, {
      id: json.id,
      ciphertext: blob.ciphertext,
      iv: blob.iv,
      updated_at: json.updatedAt,
    })
    return {
      id: json.id,
      ciphertext: blob.ciphertext,
      iv: blob.iv,
      schema_version: APP_CONFIG.crypto.schemaVersion,
      updated_at: json.updatedAt,
    }
  }

  public async deleteEntry(userId: string, entryId: string): Promise<void> {
    await this.repository.deleteEntry(userId, entryId)
  }

  public async saveSettings(
    userId: string,
    email: string,
    envelope: EncryptedEnvelope,
    dek: CryptoKey,
    nextSettings: VaultSettings
  ): Promise<EncryptedEnvelope> {
    const enc = await this.crypto.encryptSettings(dek, nextSettings)
    const updatedEnvelope: EncryptedEnvelope = {
      ...envelope,
      encrypted_settings: enc.ciphertext,
      encrypted_settings_iv: enc.iv,
      updated_at: new Date().toISOString(),
    }
    await this.repository.saveEnvelope(userId, email, updatedEnvelope)
    return updatedEnvelope
  }

  public async changePassphrase(
    userId: string,
    email: string,
    envelope: EncryptedEnvelope,
    dek: CryptoKey,
    newPassphrase: string
  ): Promise<EncryptedEnvelope> {
    const updatedEnvelope = await this.crypto.rewrapPassphrase(envelope, dek, newPassphrase)
    await this.repository.saveEnvelope(userId, email, updatedEnvelope)
    return updatedEnvelope
  }

  public async regenerateRecovery(
    userId: string,
    email: string,
    envelope: EncryptedEnvelope,
    dek: CryptoKey
  ): Promise<{ envelope: EncryptedEnvelope; recoveryKey: string }> {
    const res = await this.crypto.regenerateRecoveryKey(envelope, dek)
    await this.repository.saveEnvelope(userId, email, res.envelope)
    return res
  }

  public buildBackupBlob(envelope: EncryptedEnvelope, encryptedRows: EncryptedEntryRow[]): Blob {
    const payload = {
      app: APP_CONFIG.appName,
      format: 'e2ee-backup-v1',
      exportedAt: new Date().toISOString(),
      envelope,
      entries: encryptedRows,
    }
    return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  }

  public async decryptBackupFile(dek: CryptoKey, file: File): Promise<SubscriptionEntry[]> {
    const parsed = JSON.parse(await file.text())
    if (!Array.isArray(parsed.entries)) {
      throw new Error('Formato de respaldo no reconocido.')
    }
    const entries: SubscriptionEntry[] = []
    for (const row of parsed.entries as EncryptedEntryRow[]) {
      try {
        const entry = await this.crypto.decryptEntry(dek, {
          ciphertext: row.ciphertext,
          iv: row.iv,
        })
        entries.push({ ...entry, updatedAt: new Date().toISOString() })
      } catch {
        // Ignorar registros cifrados con otra llave
      }
    }
    if (entries.length === 0) {
      throw new Error('Ningún registro coincidió con tu llave maestra actual.')
    }
    return entries
  }

  public isPasswordRecoveryUrl(): boolean {
    if (typeof window === 'undefined') return false
    const hash = window.location.hash || ''
    const search = window.location.search || ''
    return hash.includes('type=recovery') || search.includes('type=recovery')
  }

  public consumeAuthErrorFromUrl(): string | null {
    if (typeof window === 'undefined') return null
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const searchParams = new URLSearchParams(window.location.search)
    const errorCode = hashParams.get('error_code') || searchParams.get('error_code')
    const error = hashParams.get('error') || searchParams.get('error')
    const description =
      hashParams.get('error_description') || searchParams.get('error_description')

    if (!errorCode && !error && !description) return null

    window.history.replaceState(null, '', window.location.pathname)

    if (errorCode === 'otp_expired') {
      return 'El enlace de recuperación expiró o ya fue utilizado. Solicita uno nuevo.'
    }
    if (error === 'access_denied') {
      return 'El enlace de recuperación no es válido o expiró. Solicita uno nuevo.'
    }
    return description || 'No se pudo validar el enlace de recuperación. Solicita uno nuevo.'
  }

  public clearRecoveryUrl(): void {
    if (typeof window === 'undefined') return
    if (
      window.location.hash.includes('type=recovery') ||
      window.location.search.includes('type=recovery')
    ) {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }

  public subscribeToPasswordRecovery(onRecovery: (email: string) => void): () => void {
    if (!isSupabaseConfigured || !supabase) return () => {}
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        onRecovery(session?.user?.email || '')
      }
    })
    return () => data.subscription.unsubscribe()
  }

  public async requestPasswordReset(email: string): Promise<void> {
    if (!supabase) throw new Error('Supabase no está configurado.')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    })
    if (error) throw error
  }

  public async updateAccountPassword(newPassword: string): Promise<void> {
    if (!supabase) throw new Error('Supabase no está configurado.')
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw error
    this.clearRecoveryUrl()
  }

  public async signOut(): Promise<void> {
    this.clearRecoveryUrl()
    if (this.mode === 'supabase' && supabase) {
      await supabase.auth.signOut()
    }
  }

  public clearLocal(): void {
    VaultRepositoryFactory.local.clear()
  }

  private async hydrate(
    userId: string,
    dek: CryptoKey,
    envelope: EncryptedEnvelope
  ): Promise<UnlockedVaultData> {
    let settings: VaultSettings = { ...APP_CONFIG.defaultSettings }
    if (envelope.encrypted_settings && envelope.encrypted_settings_iv) {
      try {
        const dec = await this.crypto.decryptSettings(dek, {
          ciphertext: envelope.encrypted_settings,
          iv: envelope.encrypted_settings_iv,
        })
        settings = { ...APP_CONFIG.defaultSettings, ...dec }
      } catch {
        settings = { ...APP_CONFIG.defaultSettings }
      }
    }

    const encryptedRows = await this.repository.fetchEntries(userId)
    const entries: SubscriptionEntry[] = []
    for (const row of encryptedRows) {
      try {
        const entry = await this.crypto.decryptEntry(dek, {
          ciphertext: row.ciphertext,
          iv: row.iv,
        })
        entries.push(new SubscriptionModel(entry).toJSON())
      } catch {
        // Omitir blobs corruptos sin romper la bóveda
      }
    }

    return { envelope, dek, settings, entries, encryptedRows }
  }
}

export const vaultService = new VaultService()
