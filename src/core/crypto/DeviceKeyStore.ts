export interface TrustedDeviceRecord {
  userId: string
  dek: CryptoKey
  vaultFingerprint: string
  savedAt: string
}

const DB_NAME = 'calendar_finance_trusted_device_v1'
const DB_VERSION = 1
const STORE_NAME = 'device_keys'

/**
 * Almacena en IndexedDB una copia NO exportable (extractable: false) de la DEK
 * vinculada a un userId y a la huella (SHA-256) de la bóveda.
 *
 * - Si el usuario abre en otro dispositivo/navegador o reinstala la PWA, no existe.
 * - Si cambia la frase maestra en otro dispositivo, cambia la huella y se invalida.
 * - El servidor (Supabase) nunca ve esta llave ni pierde la propiedad Zero-Knowledge.
 */
export class DeviceKeyStore {
  public isSupported(): boolean {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined'
  }

  public async save(record: TrustedDeviceRecord): Promise<void> {
    if (!this.isSupported()) return
    try {
      const db = await this.openDb()
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite')
        const store = tx.objectStore(STORE_NAME)
        const req = store.put(record)
        req.onsuccess = () => resolve()
        req.onerror = () => reject(req.error)
        tx.oncomplete = () => db.close()
        tx.onerror = () => {
          db.close()
          reject(tx.error)
        }
      })
    } catch {
      // Silencioso: si el navegador bloquea IndexedDB (modo privado estricto),
      // la app simplemente pedirá la frase maestra al iniciar.
    }
  }

  public async get(userId: string): Promise<TrustedDeviceRecord | null> {
    if (!this.isSupported()) return null
    try {
      const db = await this.openDb()
      return await new Promise<TrustedDeviceRecord | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly')
        const store = tx.objectStore(STORE_NAME)
        const req = store.get(userId)
        req.onsuccess = () => resolve((req.result as TrustedDeviceRecord | undefined) ?? null)
        req.onerror = () => reject(req.error)
        tx.oncomplete = () => db.close()
        tx.onerror = () => {
          db.close()
          reject(tx.error)
        }
      })
    } catch {
      return null
    }
  }

  public async remove(userId: string): Promise<void> {
    if (!this.isSupported()) return
    try {
      const db = await this.openDb()
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite')
        const store = tx.objectStore(STORE_NAME)
        const req = store.delete(userId)
        req.onsuccess = () => resolve()
        req.onerror = () => reject(req.error)
        tx.oncomplete = () => db.close()
        tx.onerror = () => {
          db.close()
          reject(tx.error)
        }
      })
    } catch {
      // Silencioso
    }
  }

  private openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'userId' })
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }
}

export const deviceKeyStore = new DeviceKeyStore()
