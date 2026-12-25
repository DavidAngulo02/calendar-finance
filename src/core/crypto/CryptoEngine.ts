import type { EncryptedEnvelope, SubscriptionEntry, VaultSettings } from '../../types'
import { APP_CONFIG } from '../config/app.config'

export interface EncryptedBlob {
  ciphertext: string
  iv: string
}

export interface PassphraseStrength {
  score: 0 | 1 | 2 | 3 | 4
  label: string
}

/**
 * Motor criptográfico Zero-Knowledge (E2EE) orientado a objetos.
 * Encapsula toda operación Web Crypto API (PBKDF2-SHA256 + AES-256-GCM + Envelope Encryption).
 */
export class CryptoEngine {
  private readonly encoder = new TextEncoder()
  private readonly decoder = new TextDecoder()

  public isAvailable(): boolean {
    return typeof window !== 'undefined' && Boolean(window.crypto?.subtle)
  }

  public generateRecoveryKey(): string {
    const bytes = this.randomBytes(APP_CONFIG.crypto.recoveryKeyLength)
    const alphabet = APP_CONFIG.crypto.recoveryAlphabet
    let raw = ''
    for (let i = 0; i < bytes.length; i++) {
      raw += alphabet[bytes[i] % alphabet.length]
    }
    return raw.match(/.{1,4}/g)!.join('-')
  }

  public normalizeRecoveryKey(input: string): string {
    return input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  }

  public evaluatePassphraseStrength(passphrase: string): PassphraseStrength {
    if (!passphrase) return { score: 0, label: 'Sin definir' }
    let score = 0
    if (passphrase.length >= 8) score++
    if (passphrase.length >= 12) score++
    if (/[A-Z]/.test(passphrase) && /[a-z]/.test(passphrase)) score++
    if (/\d/.test(passphrase) || /[^A-Za-z0-9]/.test(passphrase)) score++
    const labels = ['Muy débil', 'Débil', 'Aceptable', 'Fuerte', 'Muy fuerte']
    return { score: score as 0 | 1 | 2 | 3 | 4, label: labels[score] }
  }

  public async createEnvelope(
    masterPassphrase: string,
    iterations: number = APP_CONFIG.crypto.kdfIterations
  ): Promise<{ envelope: EncryptedEnvelope; dek: CryptoKey; recoveryKey: string }> {
    const dek = await this.generateDek()
    const kdfSalt = this.randomBytes(APP_CONFIG.crypto.saltBytes)
    const recoverySalt = this.randomBytes(APP_CONFIG.crypto.saltBytes)
    const recoveryKey = this.generateRecoveryKey()

    const kek = await this.deriveKek(masterPassphrase, kdfSalt, iterations)
    const recoveryKek = await this.deriveKek(
      this.normalizeRecoveryKey(recoveryKey),
      recoverySalt,
      iterations
    )

    const wrappedMain = await this.wrapDek(dek, kek)
    const wrappedRecovery = await this.wrapDek(dek, recoveryKek)

    const envelope: EncryptedEnvelope = {
      crypto_version: APP_CONFIG.crypto.version,
      kdf_salt: this.bytesToBase64(kdfSalt),
      kdf_iterations: iterations,
      wrapped_dek: wrappedMain.ciphertext,
      wrapped_dek_iv: wrappedMain.iv,
      recovery_salt: this.bytesToBase64(recoverySalt),
      recovery_wrapped_dek: wrappedRecovery.ciphertext,
      recovery_wrapped_dek_iv: wrappedRecovery.iv,
      updated_at: new Date().toISOString(),
    }

    return { envelope, dek, recoveryKey }
  }

  public async unlockWithPassphrase(
    envelope: EncryptedEnvelope,
    masterPassphrase: string
  ): Promise<CryptoKey> {
    const salt = this.base64ToBytes(envelope.kdf_salt)
    const kek = await this.deriveKek(masterPassphrase, salt, envelope.kdf_iterations)
    try {
      return await this.unwrapDek(envelope.wrapped_dek, envelope.wrapped_dek_iv, kek)
    } catch {
      throw new Error('Frase maestra incorrecta. La bóveda no pudo descifrarse.')
    }
  }

  public async unlockWithRecoveryKey(
    envelope: EncryptedEnvelope,
    recoveryKeyInput: string
  ): Promise<CryptoKey> {
    const normalized = this.normalizeRecoveryKey(recoveryKeyInput)
    if (normalized.length < 20) {
      throw new Error('La llave de recuperación debe tener 24 caracteres.')
    }
    const salt = this.base64ToBytes(envelope.recovery_salt)
    const recoveryKek = await this.deriveKek(normalized, salt, envelope.kdf_iterations)
    try {
      return await this.unwrapDek(
        envelope.recovery_wrapped_dek,
        envelope.recovery_wrapped_dek_iv,
        recoveryKek
      )
    } catch {
      throw new Error('Llave de recuperación inválida. Verifica los caracteres.')
    }
  }

  public async rewrapPassphrase(
    envelope: EncryptedEnvelope,
    dek: CryptoKey,
    newPassphrase: string
  ): Promise<EncryptedEnvelope> {
    const newSalt = this.randomBytes(APP_CONFIG.crypto.saltBytes)
    const newKek = await this.deriveKek(
      newPassphrase,
      newSalt,
      APP_CONFIG.crypto.kdfIterations
    )
    const wrappedMain = await this.wrapDek(dek, newKek)

    return {
      ...envelope,
      kdf_salt: this.bytesToBase64(newSalt),
      kdf_iterations: APP_CONFIG.crypto.kdfIterations,
      wrapped_dek: wrappedMain.ciphertext,
      wrapped_dek_iv: wrappedMain.iv,
      updated_at: new Date().toISOString(),
    }
  }

  public async regenerateRecoveryKey(
    envelope: EncryptedEnvelope,
    dek: CryptoKey
  ): Promise<{ envelope: EncryptedEnvelope; recoveryKey: string }> {
    const recoverySalt = this.randomBytes(APP_CONFIG.crypto.saltBytes)
    const recoveryKey = this.generateRecoveryKey()
    const recoveryKek = await this.deriveKek(
      this.normalizeRecoveryKey(recoveryKey),
      recoverySalt,
      envelope.kdf_iterations
    )
    const wrappedRecovery = await this.wrapDek(dek, recoveryKek)

    return {
      envelope: {
        ...envelope,
        recovery_salt: this.bytesToBase64(recoverySalt),
        recovery_wrapped_dek: wrappedRecovery.ciphertext,
        recovery_wrapped_dek_iv: wrappedRecovery.iv,
        updated_at: new Date().toISOString(),
      },
      recoveryKey,
    }
  }

  public async encryptJson<T>(dek: CryptoKey, payload: T): Promise<EncryptedBlob> {
    const iv = this.randomBytes(APP_CONFIG.crypto.ivBytes)
    const plaintext = this.encoder.encode(JSON.stringify(payload))
    const ciphertext = new Uint8Array(
      await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, dek, plaintext)
    )
    return {
      ciphertext: this.bytesToBase64(ciphertext),
      iv: this.bytesToBase64(iv),
    }
  }

  public async decryptJson<T>(dek: CryptoKey, blob: EncryptedBlob): Promise<T> {
    const ciphertext = this.base64ToBytes(blob.ciphertext)
    const iv = this.base64ToBytes(blob.iv)
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, dek, ciphertext)
    return JSON.parse(this.decoder.decode(plaintext)) as T
  }

  public encryptEntry(dek: CryptoKey, entry: SubscriptionEntry): Promise<EncryptedBlob> {
    return this.encryptJson(dek, entry)
  }

  public decryptEntry(dek: CryptoKey, blob: EncryptedBlob): Promise<SubscriptionEntry> {
    return this.decryptJson<SubscriptionEntry>(dek, blob)
  }

  public encryptSettings(dek: CryptoKey, settings: VaultSettings): Promise<EncryptedBlob> {
    return this.encryptJson(dek, settings)
  }

  public decryptSettings(dek: CryptoKey, blob: EncryptedBlob): Promise<VaultSettings> {
    return this.decryptJson<VaultSettings>(dek, blob)
  }

  public async getVaultFingerprint(envelope: EncryptedEnvelope): Promise<string> {
    const digest = await crypto.subtle.digest(
      'SHA-256',
      this.encoder.encode(`${envelope.kdf_salt}:${envelope.wrapped_dek}`)
    )
    return Array.from(new Uint8Array(digest).slice(0, 8))
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join(':')
  }

  /**
   * Convierte la DEK en una CryptoKey NO exportable (extractable: false)
   * apta para guardarse en IndexedDB como dispositivo de confianza.
   */
  public async toNonExtractableKey(dek: CryptoKey): Promise<CryptoKey> {
    if (!dek.extractable) return dek
    const rawBuffer = await crypto.subtle.exportKey('raw', dek)
    const nonExtractable = await crypto.subtle.importKey(
      'raw',
      rawBuffer,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    )
    new Uint8Array(rawBuffer).fill(0)
    return nonExtractable
  }

  private randomBytes(length: number): Uint8Array<ArrayBuffer> {
    const buffer = new ArrayBuffer(length)
    const bytes = new Uint8Array(buffer)
    crypto.getRandomValues(bytes)
    return bytes
  }

  private bytesToBase64(bytes: Uint8Array): string {
    let binary = ''
    const chunkSize = 0x8000
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
    }
    return btoa(binary)
  }

  private base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
    const binary = atob(b64)
    const buffer = new ArrayBuffer(binary.length)
    const bytes = new Uint8Array(buffer)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return bytes
  }

  private async generateDek(): Promise<CryptoKey> {
    return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
  }

  private async deriveKek(
    secret: string,
    salt: Uint8Array<ArrayBuffer>,
    iterations: number
  ): Promise<CryptoKey> {
    const baseKey = await crypto.subtle.importKey(
      'raw',
      this.encoder.encode(secret),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    )
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    )
  }

  private async wrapDek(dek: CryptoKey, kek: CryptoKey): Promise<EncryptedBlob> {
    const rawDek = new Uint8Array(await crypto.subtle.exportKey('raw', dek))
    const iv = this.randomBytes(APP_CONFIG.crypto.ivBytes)
    const ciphertext = new Uint8Array(
      await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kek, rawDek)
    )
    rawDek.fill(0)
    return {
      ciphertext: this.bytesToBase64(ciphertext),
      iv: this.bytesToBase64(iv),
    }
  }

  private async unwrapDek(wrappedB64: string, ivB64: string, kek: CryptoKey): Promise<CryptoKey> {
    const wrapped = this.base64ToBytes(wrappedB64)
    const iv = this.base64ToBytes(ivB64)
    const rawDekBuffer = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, kek, wrapped)
    const dek = await crypto.subtle.importKey(
      'raw',
      rawDekBuffer,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    )
    new Uint8Array(rawDekBuffer).fill(0)
    return dek
  }
}

export const cryptoEngine = new CryptoEngine()
