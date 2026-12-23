import type { EncryptedEnvelope, EncryptedEntryRow } from '../../types'
import { APP_CONFIG } from '../config/app.config'
import type { EncryptedEntryWrite, IVaultRepository } from './IVaultRepository'

/**
 * Implementación local de persistencia E2EE (localStorage con blobs AES-256-GCM opacos).
 */
export class LocalVaultRepository implements IVaultRepository {
  public readonly mode = 'local' as const

  public getStoredSession(): { envelope: EncryptedEnvelope; email: string } | null {
    try {
      const raw = localStorage.getItem(APP_CONFIG.storageKeys.localEnvelope)
      if (!raw) return null
      const envelope = JSON.parse(raw) as EncryptedEnvelope
      const email =
        localStorage.getItem(APP_CONFIG.storageKeys.localEmail) ||
        APP_CONFIG.storageKeys.localFallbackEmail
      return { envelope, email }
    } catch {
      return null
    }
  }

  public async fetchEnvelope(): Promise<EncryptedEnvelope | null> {
    return this.getStoredSession()?.envelope ?? null
  }

  public async saveEnvelope(
    _userId: string,
    email: string,
    envelope: EncryptedEnvelope
  ): Promise<void> {
    localStorage.setItem(APP_CONFIG.storageKeys.localEnvelope, JSON.stringify(envelope))
    localStorage.setItem(APP_CONFIG.storageKeys.localEmail, email)
  }

  public async fetchEntries(): Promise<EncryptedEntryRow[]> {
    try {
      const raw = localStorage.getItem(APP_CONFIG.storageKeys.localEntries)
      if (!raw) return []
      const parsed = JSON.parse(raw) as EncryptedEntryRow[]
      return parsed.filter((r) => !r.is_deleted)
    } catch {
      return []
    }
  }

  public async saveEntry(_userId: string, row: EncryptedEntryWrite): Promise<void> {
    const existing = await this.fetchEntries()
    const fullRow: EncryptedEntryRow = {
      id: row.id,
      ciphertext: row.ciphertext,
      iv: row.iv,
      schema_version: APP_CONFIG.crypto.schemaVersion,
      is_deleted: false,
      updated_at: row.updated_at,
    }
    const idx = existing.findIndex((r) => r.id === row.id)
    if (idx >= 0) existing[idx] = fullRow
    else existing.unshift(fullRow)
    localStorage.setItem(APP_CONFIG.storageKeys.localEntries, JSON.stringify(existing))
  }

  public async deleteEntry(_userId: string, entryId: string): Promise<void> {
    const filtered = (await this.fetchEntries()).filter((r) => r.id !== entryId)
    localStorage.setItem(APP_CONFIG.storageKeys.localEntries, JSON.stringify(filtered))
  }

  public clear(): void {
    localStorage.removeItem(APP_CONFIG.storageKeys.localEnvelope)
    localStorage.removeItem(APP_CONFIG.storageKeys.localEntries)
    localStorage.removeItem(APP_CONFIG.storageKeys.localEmail)
  }
}
