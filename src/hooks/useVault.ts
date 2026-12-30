import { useCallback, useEffect, useState } from 'react'
import type {
  EncryptedEntryRow,
  SubscriptionEntry,
  VaultAuthState,
  VaultSettings,
} from '../types'
import {
  APP_CONFIG,
  SubscriptionModel,
  biometricAuthService,
  cryptoEngine,
  currencyService,
  notificationService,
  recurrenceEngine,
  vaultService,
} from '../core'
import { buildDemoEntries } from '../data/catalog'

export type SyncIndicator = 'idle' | 'encrypting' | 'synced'

/**
 * Controlador React centralizado que conecta la UI con VaultService (POO / Facade).
 */
export function useVault() {
  const [vault, setVault] = useState<VaultAuthState>({ status: 'booting' })
  const [entries, setEntries] = useState<SubscriptionEntry[]>([])
  const [encryptedRows, setEncryptedRows] = useState<EncryptedEntryRow[]>([])
  const [settings, setSettings] = useState<VaultSettings>({ ...APP_CONFIG.defaultSettings })
  const [syncIndicator, setSyncIndicator] = useState<SyncIndicator>('idle')
  const [authError, setAuthError] = useState('')

  // Sincronizar tema oscuro/claro, color de acento y meta theme-color (iPhone Dynamic Island / Android bar)
  useEffect(() => {
    const isDark = settings.theme === 'dark'
    document.documentElement.classList.toggle('dark', isDark)
    document.documentElement.dataset.accent = settings.accentColor ?? 'emerald'
    const meta = document.getElementById('meta-theme-color')
    if (meta) meta.setAttribute('content', isDark ? '#08090C' : '#F4F5F7')
  }, [settings.theme, settings.accentColor])

  const pulseSync = useCallback(() => {
    setSyncIndicator('synced')
    setTimeout(() => setSyncIndicator('idle'), 1600)
  }, [])

  const bootstrap = useCallback(async () => {
    if (!vaultService.isCryptoAvailable()) {
      setAuthError('Web Crypto API requiere HTTPS o localhost para el cifrado E2EE.')
      setVault({ status: 'needs_auth' })
      return
    }
    const urlError = vaultService.consumeAuthErrorFromUrl()
    if (urlError) {
      setAuthError(urlError)
      setVault({ status: 'needs_auth' })
      return
    }
    if (vaultService.isPasswordRecoveryUrl()) {
      setAuthError('')
      setVault({ status: 'password_recovery', email: '' })
      return
    }
    setAuthError('')
    const result = await vaultService.bootstrap()
    if (result.kind === 'needs_auth') {
      setVault({ status: 'needs_auth' })
    } else if (result.kind === 'needs_vault_setup') {
      setVault({ status: 'needs_vault_setup', email: result.email, mode: result.mode })
    } else if (result.kind === 'unlocked') {
      setSettings(result.settings)
      setEntries(result.entries)
      setEncryptedRows(result.encryptedRows)
      if (result.settings.notificationsEnabled) {
        notificationService.evaluateDueEntries(result.entries).catch(() => {})
      }
      setVault({
        status: 'unlocked',
        email: result.email,
        mode: result.mode,
        userId: result.userId,
        dek: result.dek,
        envelope: result.envelope,
        recoveryKeyJustCreated: null,
        deviceRemembered: result.deviceRemembered,
      })
    } else {
      setVault({
        status: 'locked',
        email: result.email,
        userId: result.userId,
        mode: result.mode,
        envelope: result.envelope,
        deviceRemembered: result.deviceRemembered,
        quickUnlockMethod: result.quickUnlockMethod,
      })
    }
  }, [])

  useEffect(() => {
    const unsubscribe = vaultService.subscribeToPasswordRecovery((email) => {
      setAuthError('')
      setVault({ status: 'password_recovery', email })
    })
    bootstrap()
    return unsubscribe
  }, [bootstrap])

  const setupVault = useCallback(
    async (passphrase: string, includeDemos: boolean, rememberDevice = true) => {
      if (vault.status !== 'needs_vault_setup') return
      const seed = includeDemos ? buildDemoEntries(settings.currency) : []
      const res = await vaultService.setupVault(
        vault.email,
        passphrase,
        settings,
        seed,
        rememberDevice
      )
      setEntries(res.entries)
      setEncryptedRows(res.encryptedRows)
      setVault({
        status: 'unlocked',
        email: vault.email,
        mode: vault.mode,
        userId: res.userId,
        dek: res.dek,
        envelope: res.envelope,
        recoveryKeyJustCreated: res.recoveryKey,
        deviceRemembered: res.deviceRemembered,
      })
    },
    [vault, settings]
  )

  const unlockVault = useCallback(
    async (passphrase: string, rememberDevice = true) => {
      if (vault.status !== 'locked') return
      const res = await vaultService.unlockVault(vault.envelope, passphrase, rememberDevice)
      setSettings(res.settings)
      setEntries(res.entries)
      setEncryptedRows(res.encryptedRows)
      if (res.settings.notificationsEnabled) {
        notificationService.evaluateDueEntries(res.entries).catch(() => {})
      }
      setVault({
        status: 'unlocked',
        email: vault.email,
        mode: vault.mode,
        userId: res.userId,
        dek: res.dek,
        envelope: res.envelope,
        recoveryKeyJustCreated: null,
        deviceRemembered: res.deviceRemembered,
      })
    },
    [vault]
  )

  const recoverVault = useCallback(
    async (recoveryInput: string, newPassphrase: string, rememberDevice = true) => {
      if (vault.status !== 'locked') return
      const res = await vaultService.recoverVault(
        vault.email,
        vault.envelope,
        recoveryInput,
        newPassphrase,
        rememberDevice
      )
      setSettings(res.settings)
      setEntries(res.entries)
      setEncryptedRows(res.encryptedRows)
      setVault({
        status: 'unlocked',
        email: vault.email,
        mode: vault.mode,
        userId: res.userId,
        dek: res.dek,
        envelope: res.envelope,
        recoveryKeyJustCreated: null,
        deviceRemembered: res.deviceRemembered,
      })
    },
    [vault]
  )

  const enterDemoMode = useCallback(async () => {
    const demoSettings: VaultSettings = { ...APP_CONFIG.defaultSettings }
    const { envelope, dek } = await cryptoEngine.createEnvelope(
      'calendar-finance-demo',
      APP_CONFIG.crypto.minKdfIterations
    )
    const demoEntries = buildDemoEntries(demoSettings.currency)
    const rows: EncryptedEntryRow[] = []
    for (const entry of demoEntries) {
      const normalized = new SubscriptionModel(entry).toJSON()
      const blob = await cryptoEngine.encryptEntry(dek, normalized)
      rows.push({
        id: normalized.id,
        ciphertext: blob.ciphertext,
        iv: blob.iv,
        schema_version: APP_CONFIG.crypto.schemaVersion,
        updated_at: normalized.updatedAt,
      })
    }
    setAuthError('')
    setSettings(demoSettings)
    setEntries(demoEntries)
    setEncryptedRows(rows)
    setVault({
      status: 'unlocked',
      email: 'demo@calendar-finance.app',
      mode: 'demo',
      userId: 'demo-user',
      dek,
      envelope,
      recoveryKeyJustCreated: null,
      deviceRemembered: false,
    })
  }, [])

  const saveEntry = useCallback(
    async (entry: SubscriptionEntry) => {
      if (vault.status !== 'unlocked') return
      setSyncIndicator('encrypting')
      const normalized = new SubscriptionModel(entry).toJSON()
      let row: EncryptedEntryRow
      if (vault.mode === 'demo') {
        const blob = await cryptoEngine.encryptEntry(vault.dek, normalized)
        row = {
          id: normalized.id,
          ciphertext: blob.ciphertext,
          iv: blob.iv,
          schema_version: APP_CONFIG.crypto.schemaVersion,
          updated_at: normalized.updatedAt,
        }
      } else {
        row = await vaultService.saveEntry(vault.userId, vault.dek, normalized)
      }

      setEntries((prev) => {
        const idx = prev.findIndex((e) => e.id === normalized.id)
        if (idx >= 0) {
          const next = [...prev]
          next[idx] = normalized
          return next
        }
        return [normalized, ...prev]
      })
      setEncryptedRows((prev) => {
        const idx = prev.findIndex((r) => r.id === row.id)
        if (idx >= 0) {
          const next = [...prev]
          next[idx] = row
          return next
        }
        return [row, ...prev]
      })
      pulseSync()
    },
    [vault, pulseSync]
  )

  const deleteEntry = useCallback(
    async (entryId: string) => {
      if (vault.status !== 'unlocked') return
      setSyncIndicator('encrypting')
      if (vault.mode !== 'demo') {
        await vaultService.deleteEntry(vault.userId, entryId)
      }
      setEntries((prev) => prev.filter((e) => e.id !== entryId))
      setEncryptedRows((prev) => prev.filter((r) => r.id !== entryId))
      pulseSync()
    },
    [vault, pulseSync]
  )

  const togglePaid = useCallback(
    async (entryId: string, dateStr: string) => {
      const target = entries.find((e) => e.id === entryId)
      if (!target) return
      const updated = new SubscriptionModel(target).togglePaid(dateStr).toJSON()
      await saveEntry(updated)
    },
    [entries, saveEntry]
  )

  const setOccurrenceAmount = useCallback(
    async (entryId: string, dateStr: string, amount: number | null, markPaid?: boolean) => {
      const target = entries.find((e) => e.id === entryId)
      if (!target) return
      const updated = new SubscriptionModel(target)
        .setOccurrenceAmount(dateStr, amount, markPaid)
        .toJSON()
      await saveEntry(updated)
    },
    [entries, saveEntry]
  )

  const toggleActive = useCallback(
    async (entryId: string) => {
      const target = entries.find((e) => e.id === entryId)
      if (!target) return
      const updated = new SubscriptionModel(target).toggleActive().toJSON()
      await saveEntry(updated)
    },
    [entries, saveEntry]
  )

  const updateSettings = useCallback(
    async (partial: Partial<VaultSettings>) => {
      const next = { ...settings, ...partial }
      setSettings(next)
      if (vault.status === 'unlocked' && vault.mode !== 'demo') {
        const updatedEnvelope = await vaultService.saveSettings(
          vault.userId,
          vault.email,
          vault.envelope,
          vault.dek,
          next
        )
        setVault({ ...vault, envelope: updatedEnvelope })
      }
    },
    [settings, vault]
  )

  const changePassphrase = useCallback(
    async (newPassphrase: string) => {
      if (vault.status !== 'unlocked') return
      if (vault.mode === 'demo') return
      const updatedEnvelope = await vaultService.changePassphrase(
        vault.userId,
        vault.email,
        vault.envelope,
        vault.dek,
        newPassphrase
      )
      setVault({ ...vault, envelope: updatedEnvelope })
    },
    [vault]
  )

  const regenerateRecovery = useCallback(async () => {
    if (vault.status !== 'unlocked' || vault.mode === 'demo') return
    const res = await vaultService.regenerateRecovery(
      vault.userId,
      vault.email,
      vault.envelope,
      vault.dek
    )
    setVault({ ...vault, envelope: res.envelope, recoveryKeyJustCreated: res.recoveryKey })
  }, [vault])

  const dismissRecoveryKey = useCallback(() => {
    if (vault.status !== 'unlocked') return
    setVault({ ...vault, recoveryKeyJustCreated: null })
  }, [vault])

  const exportBackup = useCallback(() => {
    if (vault.status !== 'unlocked') return
    const blob = vaultService.buildBackupBlob(vault.envelope, encryptedRows)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `calendar-finance-backup-e2ee-${recurrenceEngine.toDateStr(new Date())}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [vault, encryptedRows])

  const importBackup = useCallback(
    async (file: File): Promise<number> => {
      if (vault.status !== 'unlocked') throw new Error('Bóveda bloqueada.')
      const decrypted = await vaultService.decryptBackupFile(vault.dek, file)
      for (const entry of decrypted) {
        await saveEntry(entry)
      }
      return decrypted.length
    },
    [vault, saveEntry]
  )

  const setDeviceRemembered = useCallback(
    async (remember: boolean) => {
      if (vault.status !== 'unlocked' || vault.mode === 'demo') return
      if (remember) {
        await vaultService.rememberDevice(vault.userId, vault.dek, vault.envelope)
        setVault({ ...vault, deviceRemembered: true })
      } else {
        await vaultService.forgetDevice(vault.userId)
        setVault({ ...vault, deviceRemembered: false })
      }
    },
    [vault]
  )

  const unlockWithTrustedDevice = useCallback(async () => {
    if (vault.status !== 'locked' || !vault.userId) {
      throw new Error('Usa tu frase maestra para desbloquear este dispositivo.')
    }
    const res = await vaultService.unlockTrustedDevice(vault.userId, vault.envelope)
    setSettings(res.settings)
    setEntries(res.entries)
    setEncryptedRows(res.encryptedRows)
    if (res.settings.notificationsEnabled) {
      notificationService.evaluateDueEntries(res.entries).catch(() => {})
    }
    setVault({
      status: 'unlocked',
      email: vault.email,
      mode: vault.mode,
      userId: res.userId,
      dek: res.dek,
      envelope: res.envelope,
      recoveryKeyJustCreated: null,
      deviceRemembered: res.deviceRemembered,
    })
  }, [vault])

  const lockVault = useCallback(() => {
    if (vault.status !== 'unlocked') return
    const lockedUserId = vault.userId
    const quickMethod =
      vault.mode === 'demo' ? 'none' : biometricAuthService.getConfiguredMethod(lockedUserId)
    setEntries([])
    setEncryptedRows([])
    if (vault.mode === 'demo') {
      setVault({ status: 'needs_auth' })
      return
    }
    setVault({
      status: 'locked',
      email: vault.email,
      userId: lockedUserId,
      mode: vault.mode,
      envelope: vault.envelope,
      deviceRemembered: vault.deviceRemembered,
      quickUnlockMethod: vault.deviceRemembered ? quickMethod : 'none',
    })
  }, [vault])

  // Actualización silenciosa opcional de tipos de cambio públicos (sin datos del usuario)
  useEffect(() => {
    if (vault.status !== 'unlocked' || !settings.fxAutoRefresh) return
    const last = settings.fxUpdatedAt ? Date.parse(settings.fxUpdatedAt) : 0
    const twelveHoursMs = 12 * 60 * 60 * 1000
    if (last && Date.now() - last < twelveHoursMs) return
    currencyService
      .fetchPublicRates()
      .then(({ rates, updatedAt }) => {
        updateSettings({ exchangeRates: rates, fxUpdatedAt: updatedAt })
      })
      .catch(() => {
        // Mantiene tasas cacheadas/manuales offline
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vault.status, settings.fxAutoRefresh])

  const signOut = useCallback(async () => {
    setEntries([])
    setEncryptedRows([])
    setAuthError('')
    if (vault.status === 'unlocked' && vault.mode === 'demo') {
      setVault({ status: 'needs_auth' })
      return
    }
    if (
      vault.status === 'password_recovery' ||
      ((vault.status === 'unlocked' || vault.status === 'locked') && vault.mode === 'supabase')
    ) {
      await vaultService.signOut()
      setVault({ status: 'needs_auth' })
    } else {
      lockVault()
    }
  }, [vault, lockVault])

  const resetLocalVault = useCallback(() => {
    vaultService.clearLocal()
    setEntries([])
    setEncryptedRows([])
    setVault({
      status: 'needs_vault_setup',
      email: APP_CONFIG.storageKeys.localFallbackEmail,
      mode: 'local',
    })
  }, [])

  return {
    vault,
    entries,
    encryptedRows,
    settings,
    syncIndicator,
    authError,
    bootstrap,
    setupVault,
    enterDemoMode,
    unlockVault,
    unlockWithTrustedDevice,
    recoverVault,
    saveEntry,
    deleteEntry,
    togglePaid,
    setOccurrenceAmount,
    toggleActive,
    updateSettings,
    changePassphrase,
    regenerateRecovery,
    setDeviceRemembered,
    dismissRecoveryKey,
    exportBackup,
    importBackup,
    lockVault,
    signOut,
    resetLocalVault,
  }
}
