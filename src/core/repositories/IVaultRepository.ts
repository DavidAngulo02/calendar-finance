import type { EncryptedEnvelope, EncryptedEntryRow, VaultMode } from '../../types'

export interface EncryptedEntryWrite {
  id: string
  ciphertext: string
  iv: string
  updated_at: string
}

/**
 * Contrato unificado (Repository Pattern / Dependency Inversion) para persistencia E2EE.
 * Permite alternar entre Supabase multi-tenant y Bóveda Local sin tocar la lógica de negocio.
 */
export interface IVaultRepository {
  readonly mode: VaultMode
  fetchEnvelope(userId: string): Promise<EncryptedEnvelope | null>
  saveEnvelope(userId: string, email: string, envelope: EncryptedEnvelope): Promise<void>
  fetchEntries(userId: string): Promise<EncryptedEntryRow[]>
  saveEntry(userId: string, row: EncryptedEntryWrite): Promise<void>
  deleteEntry(userId: string, entryId: string): Promise<void>
  clear?(): void
}
