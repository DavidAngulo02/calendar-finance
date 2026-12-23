import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import type { IVaultRepository } from './IVaultRepository'
import { LocalVaultRepository } from './LocalVaultRepository'
import { SupabaseVaultRepository } from './SupabaseVaultRepository'

/**
 * Factory Pattern: entrega el repositorio E2EE adecuado según el entorno de despliegue.
 */
export class VaultRepositoryFactory {
  public static readonly local = new LocalVaultRepository()

  public static create(): IVaultRepository {
    if (isSupabaseConfigured && supabase) {
      return new SupabaseVaultRepository(supabase)
    }
    return this.local
  }
}
