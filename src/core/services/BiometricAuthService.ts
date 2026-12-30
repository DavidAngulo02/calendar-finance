import { APP_CONFIG } from '../config/app.config'

export type QuickUnlockMethod = 'none' | 'biometric' | 'pin'

interface StoredQuickUnlockConfig {
  method: Exclude<QuickUnlockMethod, 'none'>
  credentialIdB64?: string // Solo para WebAuthn local
  pinHashB64?: string // Solo para PIN rápido (PBKDF2-SHA256)
  pinSaltB64?: string
  updatedAt: string
}

const PIN_KDF_ITERATIONS = 120_000

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i)
  }
  return out
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

async function derivePinHash(pin: string, salt: Uint8Array): Promise<string> {
  const enc = new TextEncoder()
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: toArrayBuffer(salt),
      iterations: PIN_KDF_ITERATIONS,
    },
    baseKey,
    256
  )
  return bytesToBase64(new Uint8Array(bits))
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

/**
 * Puerta local de desbloqueo rápido (Biometría WebAuthn de plataforma o PIN de 4–6 dígitos)
 * EXCLUSIVA para dispositivos ya recordados (IndexedDB DEK no exportable).
 * En un dispositivo nuevo siempre se exige la frase maestra E2EE.
 */
export class BiometricAuthService {
  private storageKey(userId: string): string {
    return `${APP_CONFIG.storageKeys.quickUnlockPrefix}${userId}`
  }

  public getConfiguredMethod(userId: string): QuickUnlockMethod {
    try {
      const raw = localStorage.getItem(this.storageKey(userId))
      if (!raw) return 'none'
      const parsed = JSON.parse(raw) as StoredQuickUnlockConfig
      if (parsed.method === 'biometric' && parsed.credentialIdB64) return 'biometric'
      if (parsed.method === 'pin' && parsed.pinHashB64 && parsed.pinSaltB64) return 'pin'
      return 'none'
    } catch {
      return 'none'
    }
  }

  public async isBiometricAvailable(): Promise<boolean> {
    if (
      typeof window === 'undefined' ||
      !window.isSecureContext ||
      typeof window.PublicKeyCredential === 'undefined' ||
      typeof navigator.credentials?.create !== 'function' ||
      typeof navigator.credentials?.get !== 'function'
    ) {
      return false
    }
    try {
      if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
        return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
      }
      return false
    } catch {
      return false
    }
  }

  public async enableBiometric(userId: string, email: string): Promise<void> {
    const available = await this.isBiometricAvailable()
    if (!available) {
      throw new Error('Tu dispositivo no reporta Face ID, Touch ID o huella disponible en este navegador.')
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32))
    const userBytes = new TextEncoder().encode(userId.slice(0, 64))

    // Nota: puerta local de verificación en dispositivo confiable usando la API nativa WebAuthn
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: toArrayBuffer(challenge),
        rp: {
          name: APP_CONFIG.appName,
        },
        user: {
          id: toArrayBuffer(userBytes),
          name: email || 'usuario',
          displayName: email || APP_CONFIG.appName,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 }, // ES256
          { type: 'public-key', alg: -257 }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60_000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null

    if (!credential) {
      throw new Error('Registro biométrico cancelado.')
    }

    const cfg: StoredQuickUnlockConfig = {
      method: 'biometric',
      credentialIdB64: bytesToBase64(new Uint8Array(credential.rawId)),
      updatedAt: new Date().toISOString(),
    }
    localStorage.setItem(this.storageKey(userId), JSON.stringify(cfg))
  }

  public async verifyBiometric(userId: string): Promise<boolean> {
    try {
      const raw = localStorage.getItem(this.storageKey(userId))
      if (!raw) return false
      const parsed = JSON.parse(raw) as StoredQuickUnlockConfig
      if (parsed.method !== 'biometric' || !parsed.credentialIdB64) return false

      const challenge = crypto.getRandomValues(new Uint8Array(32))
      const credId = base64ToBytes(parsed.credentialIdB64)

      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge: toArrayBuffer(challenge),
          allowCredentials: [
            {
              id: toArrayBuffer(credId),
              type: 'public-key',
              transports: ['internal'],
            },
          ],
          userVerification: 'required',
          timeout: 60_000,
        },
      })

      return Boolean(assertion)
    } catch {
      return false
    }
  }

  public async enablePin(userId: string, pin: string): Promise<void> {
    const clean = pin.trim()
    if (!/^\d{4,6}$/.test(clean)) {
      throw new Error('El PIN debe contener entre 4 y 6 dígitos.')
    }
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const hash = await derivePinHash(clean, salt)
    const cfg: StoredQuickUnlockConfig = {
      method: 'pin',
      pinHashB64: hash,
      pinSaltB64: bytesToBase64(salt),
      updatedAt: new Date().toISOString(),
    }
    localStorage.setItem(this.storageKey(userId), JSON.stringify(cfg))
  }

  public async verifyPin(userId: string, pin: string): Promise<boolean> {
    try {
      const raw = localStorage.getItem(this.storageKey(userId))
      if (!raw) return false
      const parsed = JSON.parse(raw) as StoredQuickUnlockConfig
      if (parsed.method !== 'pin' || !parsed.pinHashB64 || !parsed.pinSaltB64) return false
      const salt = base64ToBytes(parsed.pinSaltB64)
      const derived = await derivePinHash(pin.trim(), salt)
      return constantTimeEqual(derived, parsed.pinHashB64)
    } catch {
      return false
    }
  }

  public disable(userId: string): void {
    try {
      localStorage.removeItem(this.storageKey(userId))
    } catch {
      // Ignorar
    }
  }
}

export const biometricAuthService = new BiometricAuthService()
