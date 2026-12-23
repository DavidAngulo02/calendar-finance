import type { SupabaseClient } from '@supabase/supabase-js'
import type { EncryptedEnvelope, EncryptedEntryRow } from '../../types'
import { APP_CONFIG } from '../config/app.config'
import type { EncryptedEntryWrite, IVaultRepository } from './IVaultRepository'

/**
 * Implementación multi-tenant E2EE sobre Supabase (RLS auth.uid() = user_id).
 * Solo almacena envelopes y ciphertexts opacos.
 */
export class SupabaseVaultRepository implements IVaultRepository {
  public readonly mode = 'supabase' as const

  constructor(private readonly client: SupabaseClient) {}

  public async fetchEnvelope(userId: string): Promise<EncryptedEnvelope | null> {
    const { data, error } = await this.client
      .from('user_vaults')
      .select(
        'crypto_version, kdf_salt, kdf_iterations, wrapped_dek, wrapped_dek_iv, recovery_salt, recovery_wrapped_dek, recovery_wrapped_dek_iv, encrypted_settings, encrypted_settings_iv, updated_at'
      )
      .eq('user_id', userId)
      .maybeSingle()

    if (error) throw error
    return data ? (data as EncryptedEnvelope) : null
  }

  public async saveEnvelope(
    userId: string,
    _email: string,
    envelope: EncryptedEnvelope
  ): Promise<void> {
    const { error } = await this.client.from('user_vaults').upsert(
      {
        user_id: userId,
        crypto_version: envelope.crypto_version,
        kdf_salt: envelope.kdf_salt,
        kdf_iterations: envelope.kdf_iterations,
        wrapped_dek: envelope.wrapped_dek,
        wrapped_dek_iv: envelope.wrapped_dek_iv,
        recovery_salt: envelope.recovery_salt,
        recovery_wrapped_dek: envelope.recovery_wrapped_dek,
        recovery_wrapped_dek_iv: envelope.recovery_wrapped_dek_iv,
        encrypted_settings: envelope.encrypted_settings ?? null,
        encrypted_settings_iv: envelope.encrypted_settings_iv ?? null,
      },
      { onConflict: 'user_id' }
    )
    if (error) throw error
  }

  public async fetchEntries(userId: string): Promise<EncryptedEntryRow[]> {
    const { data, error } = await this.client
      .from('encrypted_entries')
      .select('id, ciphertext, iv, schema_version, is_deleted, updated_at')
      .eq('user_id', userId)
      .eq('is_deleted', false)
      .order('updated_at', { ascending: false })

    if (error) throw error
    return (data ?? []) as EncryptedEntryRow[]
  }

  public async saveEntry(userId: string, row: EncryptedEntryWrite): Promise<void> {
    const { error } = await this.client.from('encrypted_entries').upsert(
      {
        id: row.id,
        user_id: userId,
        ciphertext: row.ciphertext,
        iv: row.iv,
        schema_version: APP_CONFIG.crypto.schemaVersion,
        is_deleted: false,
      },
      { onConflict: 'id' }
    )
    if (error) throw error
  }

  public async deleteEntry(userId: string, entryId: string): Promise<void> {
    const { error } = await this.client
      .from('encrypted_entries')
      .delete()
      .eq('id', entryId)
      .eq('user_id', userId)
    if (error) throw error
  }
}
