import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Cpu,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  Fingerprint,
  History,
  KeyRound,
  Lock,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Target,
  Upload,
  X,
} from 'lucide-react'
import type {
  AccentColor,
  AiEngineMode,
  CurrencyCode,
  EncryptedEnvelope,
  EncryptedEntryRow,
  SubscriptionEntry,
  VaultMode,
  VaultSettings,
} from '../types'
import {
  APP_CONFIG,
  biometricAuthService,
  cryptoEngine,
  csvExportService,
  currencyService,
  fcmPushService,
  hybridAiService,
  icsExportService,
  notificationService,
  widgetSnapshotService,
  type HybridCapabilities,
  type PushStatusInfo,
  type QuickUnlockMethod,
} from '../core'
import { csvImportService, type CsvImportResult } from '../core/services/CsvImportService'
import { CHANGELOG } from '../data/changelog'
import { parseDecimalInput, toLocalDateStr } from '../lib/format'
import { hapticSuccess, hapticTap } from '../lib/haptics'
import { ChangelogSheet } from './ChangelogSheet'
import { CsvImportSheet } from './CsvImportSheet'
import { BottomSheet, MoneyInput, ToggleSwitch } from './ui'

const ACCENT_OPTIONS: Array<{ id: AccentColor; label: string; hex: string }> = [
  { id: 'emerald', label: 'Esmeralda', hex: '#10B981' },
  { id: 'sky', label: 'Azul', hex: '#0EA5E9' },
  { id: 'violet', label: 'Violeta', hex: '#8B5CF6' },
  { id: 'amber', label: 'Ámbar', hex: '#F59E0B' },
  { id: 'rose', label: 'Rosa', hex: '#F43F5E' },
]

interface VaultSettingsViewProps {
  email: string
  userId?: string
  mode: VaultMode
  envelope: EncryptedEnvelope
  entries: SubscriptionEntry[]
  encryptedRows: EncryptedEntryRow[]
  settings: VaultSettings
  deviceRemembered?: boolean
  onToggleRememberDevice?: (remember: boolean) => Promise<void>
  onUpdateSettings: (partial: Partial<VaultSettings>) => void
  onBatchSaveEntries?: (entries: SubscriptionEntry[]) => Promise<void>
  onChangePassphrase: (newPassphrase: string) => Promise<void>
  onRegenerateRecovery: () => Promise<void>
  onExportBackup: () => void
  onImportBackup: (file: File) => Promise<number>
  onFreshStart?: (opts: {
    newBalance?: number
    resetSavingsStartToToday: boolean
    clearPastOnceEntries: boolean
  }) => Promise<void>
  onLockVault: () => void
  onSignOut: () => void
  hasUnseenChangelog?: boolean
  onSeenChangelog?: () => void
}

export const VaultSettingsView: React.FC<VaultSettingsViewProps> = ({
  email,
  userId,
  mode,
  envelope,
  entries,
  encryptedRows,
  settings,
  deviceRemembered = false,
  onToggleRememberDevice,
  onUpdateSettings,
  onBatchSaveEntries,
  onChangePassphrase,
  onRegenerateRecovery,
  onExportBackup,
  onImportBackup,
  onFreshStart,
  onLockVault,
  onSignOut,
  hasUnseenChangelog = false,
  onSeenChangelog,
}) => {
  const [fingerprint, setFingerprint] = useState('...')
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [freshOpen, setFreshOpen] = useState(false)
  const [freshBalance, setFreshBalance] = useState('')
  const [resetSavingsToday, setResetSavingsToday] = useState(true)
  const [clearPastOnce, setClearPastOnce] = useState(false)
  const [freshBusy, setFreshBusy] = useState(false)
  const [newPassOpen, setNewPassOpen] = useState(false)
  const [techDetailsOpen, setTechDetailsOpen] = useState(false)
  const [aiAdvancedOpen, setAiAdvancedOpen] = useState(false)
  const [fxOpen, setFxOpen] = useState(false)
  const [fxBusy, setFxBusy] = useState(false)
  const [newPass, setNewPass] = useState('')
  const [deviceBusy, setDeviceBusy] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [notifStatus, setNotifStatus] = useState<string>(notificationService.getPermission())
  const [pushStatus, setPushStatus] = useState<PushStatusInfo | null>(null)
  const [aiCaps, setAiCaps] = useState<HybridCapabilities | null>(null)
  const [modelDownloadPct, setModelDownloadPct] = useState<number | null>(null)
  const [quickMethod, setQuickMethod] = useState<QuickUnlockMethod>('none')
  const [biometricAvailable, setBiometricAvailable] = useState(false)
  const [pinSetupOpen, setPinSetupOpen] = useState(false)
  const [pinDraft, setPinDraft] = useState('')
  const [csvResult, setCsvResult] = useState<CsvImportResult | null>(null)
  const [csvSheetOpen, setCsvSheetOpen] = useState(false)
  const [changelogOpen, setChangelogOpen] = useState(false)

  const openChangelog = () => {
    hapticTap()
    setChangelogOpen(true)
    try {
      window.localStorage.setItem(APP_CONFIG.storageKeys.lastSeenVersion, APP_CONFIG.version)
    } catch {
      // Ignore storage errors (e.g. private browsing)
    }
    onSeenChangelog?.()
  }

  useEffect(() => {
    cryptoEngine.getVaultFingerprint(envelope).then(setFingerprint)
  }, [envelope])

  useEffect(() => {
    hybridAiService.getCapabilities(settings).then(setAiCaps).catch(() => {})
    fcmPushService.getStatus().then(setPushStatus).catch(() => {})
    biometricAuthService.isBiometricAvailable().then(setBiometricAvailable).catch(() => {})
  }, [settings.aiMode])

  useEffect(() => {
    if (userId) {
      setQuickMethod(biometricAuthService.getConfiguredMethod(userId))
    }
  }, [userId, deviceRemembered])

  const flash = (msg: string) => {
    setStatusMsg(msg)
    setTimeout(() => setStatusMsg(''), 3200)
  }

  const handleEnableNotif = async () => {
    const perm = await notificationService.requestPermission()
    setNotifStatus(perm)
    if (perm === 'granted') {
      onUpdateSettings({ notificationsEnabled: true })
      await notificationService.send(
        'Recordatorios activos en Calendar Finance',
        'Tus alertas se evalúan localmente en tu dispositivo (Zero-Knowledge).'
      )
      flash('Notificaciones locales activadas.')
    } else {
      flash('Permiso de notificaciones denegado en el navegador.')
    }
  }

  const handlePassSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPass.length < 8) {
      flash('La frase maestra debe tener al menos 8 caracteres.')
      return
    }
    try {
      await onChangePassphrase(newPass)
      setNewPass('')
      setNewPassOpen(false)
      flash('Frase maestra actualizada sin exponer datos.')
    } catch (err) {
      flash(err instanceof Error ? err.message : 'No se pudo cambiar la frase maestra.')
    }
  }

  const handleToggleDevice = async () => {
    if (!onToggleRememberDevice || deviceBusy) return
    setDeviceBusy(true)
    try {
      await onToggleRememberDevice(!deviceRemembered)
      flash(
        !deviceRemembered
          ? 'Dispositivo guardado: ya no te pedirá la frase maestra aquí.'
          : 'Dispositivo olvidado: pedirá tu frase maestra la próxima vez.'
      )
    } catch (err) {
      flash(err instanceof Error ? err.message : 'No se pudo actualizar el dispositivo.')
    } finally {
      setDeviceBusy(false)
    }
  }

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const count = await onImportBackup(file)
      flash(`Se importaron y cifraron ${count} registros.`)
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Respaldo inválido.')
    }
    e.target.value = ''
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {statusMsg && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl px-4 py-2.5 text-[13px] font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          {statusMsg}
        </motion.div>
      )}

      {/* SEGURIDAD */}
      <section>
        <div className="text-[10.5px] font-bold tracking-wider px-1 mb-1.5" style={{ color: 'var(--text-muted)' }}>
          SEGURIDAD
        </div>
        <div
          className="rounded-[22px] overflow-hidden divide-y"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          {/* Estado */}
          <div className="flex items-center justify-between gap-3 px-4 py-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                  Bóveda privada
                </h3>
                <p className="text-[11.5px] truncate" style={{ color: 'var(--text-secondary)' }}>
                  {mode === 'supabase'
                    ? email
                    : mode === 'demo'
                      ? 'Modo demo en memoria (datos ficticios)'
                      : 'Cifrado local en este dispositivo'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={openChangelog}
                aria-label={`Ver notas de la versión ${APP_CONFIG.version}${hasUnseenChangelog ? ' (nueva)' : ''}`}
                className="relative inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums cursor-pointer hover:opacity-85 active:scale-95 transition-all"
                style={{
                  background: hasUnseenChangelog ? 'rgba(16, 185, 129, 0.16)' : 'var(--bg-pill)',
                  color: hasUnseenChangelog ? '#34D399' : 'var(--text-secondary)',
                }}
              >
                {hasUnseenChangelog && (
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                )}
                v{APP_CONFIG.version}
              </button>
              <span
                className="px-2.5 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wider shrink-0"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                E2EE
              </span>
            </div>
          </div>

          {/* Switch Recordar dispositivo */}
          {onToggleRememberDevice && (
            <button
              type="button"
              onClick={handleToggleDevice}
              disabled={deviceBusy}
              role="switch"
              aria-checked={deviceRemembered}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left cursor-pointer disabled:opacity-50"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="min-w-0">
                <div className="text-[13.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Recordar este dispositivo
                </div>
                <p className="text-[11.5px] leading-snug mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {deviceRemembered
                    ? 'Entra sin repetir tu frase maestra aquí.'
                    : 'Pedirá tu frase maestra cada vez que abras la app.'}
                </p>
              </div>
              <span
                className={`w-11 h-6 rounded-full p-0.5 shrink-0 transition-colors flex items-center ${
                  deviceRemembered ? 'justify-end' : 'bg-black/20 dark:bg-white/15 justify-start'
                }`}
                style={deviceRemembered ? { background: 'var(--accent-solid)' } : undefined}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
              </span>
            </button>
          )}

          {/* Desbloqueo rápido local (Face ID / Huella o PIN) en dispositivos recordados */}
          {deviceRemembered && userId && mode !== 'demo' && (
            <div className="px-4 py-3 space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Fingerprint className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                      Desbloqueo rápido local
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {quickMethod === 'biometric'
                        ? 'Face ID / Huella activo al abrir'
                        : quickMethod === 'pin'
                          ? 'PIN rápido activo al abrir'
                          : 'Opcional: protege tu bóveda en este equipo'}
                    </div>
                  </div>
                </div>
                {quickMethod !== 'none' && (
                  <button
                    type="button"
                    onClick={() => {
                      biometricAuthService.disable(userId)
                      setQuickMethod('none')
                      flash('Desbloqueo rápido desactivado.')
                    }}
                    className="text-[11px] font-semibold text-rose-400 cursor-pointer shrink-0"
                  >
                    Quitar
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!biometricAvailable}
                  onClick={async () => {
                    hapticTap()
                    try {
                      await biometricAuthService.enableBiometric(userId, email)
                      setQuickMethod('biometric')
                      setPinSetupOpen(false)
                      hapticSuccess()
                      flash('Biometría activada en este dispositivo.')
                    } catch (err) {
                      flash(err instanceof Error ? err.message : 'No se pudo activar la biometría.')
                    }
                  }}
                  className="py-2 px-3 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                  style={{
                    background: quickMethod === 'biometric' ? 'var(--accent-soft)' : 'var(--bg-pill)',
                    color: quickMethod === 'biometric' ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  <Fingerprint className="w-3.5 h-3.5" aria-hidden="true" />
                  {biometricAvailable ? 'Face ID / Huella' : 'No disponible'}
                </button>
                <button
                  type="button"
                  onClick={() => setPinSetupOpen((v) => !v)}
                  className="py-2 px-3 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{
                    background: quickMethod === 'pin' ? 'var(--accent-soft)' : 'var(--bg-pill)',
                    color: quickMethod === 'pin' ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  {quickMethod === 'pin' ? 'Cambiar PIN' : 'Configurar PIN'}
                </button>
              </div>

              {pinSetupOpen && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    try {
                      await biometricAuthService.enablePin(userId, pinDraft)
                      setQuickMethod('pin')
                      setPinDraft('')
                      setPinSetupOpen(false)
                      hapticSuccess()
                      flash('PIN rápido guardado en este dispositivo.')
                    } catch (err) {
                      flash(err instanceof Error ? err.message : 'PIN inválido (usa 4 a 6 dígitos).')
                    }
                  }}
                  className="flex items-center gap-2 pt-0.5"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinDraft}
                    onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="PIN de 4–6 dígitos"
                    className="flex-1 min-w-0 h-[40px] px-3 rounded-xl text-[13px] tracking-widest outline-none"
                    style={{
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <button
                    type="submit"
                    className="px-3.5 h-[40px] rounded-xl text-[12px] font-bold text-zinc-950 cursor-pointer shrink-0"
                    style={{ background: 'var(--accent-solid)' }}
                  >
                    Guardar
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Acciones rápidas */}
          <div className="px-4 py-3 space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setInspectorOpen(true)}
                className="py-2.5 px-3 rounded-xl text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
              >
                <Eye className="w-3.5 h-3.5" />
                Inspector E2EE
              </button>
              <button
                type="button"
                onClick={() => setNewPassOpen((v) => !v)}
                className="py-2.5 px-3 rounded-xl text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
              >
                <KeyRound className="w-3.5 h-3.5" />
                Cambiar frase
              </button>
            </div>

            <AnimatePresence>
              {newPassOpen && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handlePassSubmit}
                  className="overflow-hidden pt-0.5 space-y-2"
                >
                  <input
                    type="password"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="Nueva frase maestra (mín. 8 chars)"
                    className="w-full px-3.5 py-2.5 rounded-xl text-[13.5px] outline-none"
                    style={{
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl text-[13px] font-bold text-zinc-950 cursor-pointer"
                    style={{ background: 'var(--accent-solid)' }}
                  >
                    Actualizar frase maestra
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Detalles técnicos plegables */}
          <div style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setTechDetailsOpen((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 text-[13px] font-medium cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
              aria-expanded={techDetailsOpen}
            >
              <span>Detalles técnicos</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  techDetailsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            <AnimatePresence initial={false}>
              {techDetailsOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden"
                >
                  <div
                    className="mx-4 mb-3.5 grid grid-cols-2 gap-2.5 rounded-2xl p-3 text-[12px]"
                    style={{ background: 'var(--bg-surface-elevated)' }}
                  >
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Cifrado</div>
                      <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        AES-256-GCM
                      </div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Derivación KDF</div>
                      <div className="font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                        PBKDF2 · {Math.round(envelope.kdf_iterations / 1000)}k
                      </div>
                    </div>
                    <div className="col-span-2 pt-1.5 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div style={{ color: 'var(--text-muted)' }}>Huella criptográfica (SHA-256)</div>
                      <div className="font-mono text-[11px] font-semibold mt-0.5 break-all" style={{ color: 'var(--accent)' }}>
                        {fingerprint}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Regenerar llave uniforme */}
          <button
            type="button"
            onClick={async () => {
              try {
                await onRegenerateRecovery()
                flash('Nueva llave de recuperación generada.')
              } catch (err) {
                flash(
                  err instanceof Error
                    ? err.message
                    : 'No se pudo regenerar la llave de recuperación.'
                )
              }
            }}
            className="w-full flex items-center justify-between px-4 py-3 text-[13.5px] font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          >
            <span>Regenerar llave de recuperación</span>
            <ChevronRight className="w-4 h-4 opacity-45 shrink-0" />
          </button>
        </div>
      </section>

      {/* APARIENCIA */}
      <section>
        <div className="text-[10.5px] font-bold tracking-wider px-1 mb-1.5" style={{ color: 'var(--text-muted)' }}>
          APARIENCIA
        </div>
        <div
          className="rounded-[22px] overflow-hidden divide-y"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between px-4 py-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-2.5 text-[13.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
              {settings.theme === 'dark' ? (
                <Moon className="w-4 h-4 text-indigo-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
              Tema
            </div>
            <div className="grid grid-cols-2 p-0.5 rounded-xl" style={{ background: 'var(--bg-pill)' }}>
              {(['dark', 'light'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: t })}
                  className={`px-3 py-1 rounded-[10px] text-[12px] font-semibold cursor-pointer ${
                    settings.theme === t
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {t === 'dark' ? 'Oscuro' : 'Claro'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 px-4 py-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-2.5 text-[13.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
              <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              Color de acento
            </div>
            <div className="flex items-center gap-2">
              {ACCENT_OPTIONS.map((opt) => {
                const active = (settings.accentColor ?? 'emerald') === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ accentColor: opt.id })
                      flash(`Color cambiado a ${opt.label}.`)
                    }}
                    title={opt.label}
                    aria-label={`Color ${opt.label}`}
                    aria-pressed={active}
                    className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                      active ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[var(--bg-surface)]' : 'opacity-75 hover:opacity-100'
                    }`}
                    style={{ background: opt.hex }}
                  />
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between px-4 py-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <span className="text-[13.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
              Moneda principal
            </span>
            <select
              value={settings.currency}
              onChange={(e) => onUpdateSettings({ currency: e.target.value as CurrencyCode })}
              className="px-3 py-1.5 rounded-xl text-[13px] font-semibold outline-none"
              style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
            >
              {(Object.keys(APP_CONFIG.currencies) as CurrencyCode[]).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setFxOpen((v) => !v)}
              aria-expanded={fxOpen}
              className="w-full flex items-center justify-between px-4 py-3 text-[13px] font-medium cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Tipos de cambio (multimoneda)</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${fxOpen ? 'rotate-180' : ''}`}
              />
            </button>
            <AnimatePresence initial={false}>
              {fxOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 space-y-2.5 text-[11.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <span style={{ color: 'var(--text-muted)' }}>
                        Base 1 USD ·{' '}
                        {settings.fxUpdatedAt
                          ? `Act. ${new Date(settings.fxUpdatedAt).toLocaleDateString('es-MX')}`
                          : 'Offline por defecto'}
                      </span>
                      <button
                        type="button"
                        disabled={fxBusy}
                        onClick={async () => {
                          hapticTap()
                          setFxBusy(true)
                          try {
                            const { rates, updatedAt } = await currencyService.fetchPublicRates()
                            onUpdateSettings({ exchangeRates: rates, fxUpdatedAt: updatedAt })
                            hapticSuccess()
                            flash('Tipos de cambio actualizados.')
                          } catch {
                            flash('Sin conexión a tasas públicas; se usan tus valores actuales.')
                          } finally {
                            setFxBusy(false)
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer disabled:opacity-50"
                        style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        <RefreshCw className={`w-3 h-3 ${fxBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                        {fxBusy ? 'Actualizando…' : 'Actualizar'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {(['MXN', 'EUR', 'COP', 'ARS', 'CLP', 'PEN', 'GBP'] as CurrencyCode[]).map((code) => {
                        const resolved = currencyService.resolveRates(settings.exchangeRates)
                        return (
                          <div
                            key={code}
                            className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl"
                            style={{ background: 'var(--bg-surface-elevated)' }}
                          >
                            <span className="font-bold text-[11.5px]" style={{ color: 'var(--text-primary)' }}>
                              {code}
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.01"
                              min="0.01"
                              aria-label={`Tasa ${code} por 1 USD`}
                              value={resolved[code]}
                              onChange={(e) => {
                                const val = Number.parseFloat(e.target.value)
                                if (Number.isFinite(val) && val > 0) {
                                  onUpdateSettings({
                                    exchangeRates: {
                                      ...currencyService.resolveRates(settings.exchangeRates),
                                      [code]: val,
                                    },
                                  })
                                }
                              }}
                              className="w-20 text-right bg-transparent outline-none tabular-nums text-[12px] font-semibold"
                              style={{ color: 'var(--text-primary)' }}
                            />
                          </div>
                        )
                      })}
                    </div>

                    <ToggleSwitch
                      checked={Boolean(settings.fxAutoRefresh)}
                      onChange={(checked) => onUpdateSettings({ fxAutoRefresh: checked })}
                      compact
                      label="Auto-actualizar al abrir"
                      description="Consulta tasas públicas anónimas cada 12 horas."
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-between px-4 py-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <span className="text-[13.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
              La semana inicia en
            </span>
            <div className="grid grid-cols-2 p-0.5 rounded-xl" style={{ background: 'var(--bg-pill)' }}>
              {([1, 0] as const).map((wd) => (
                <button
                  key={wd}
                  type="button"
                  onClick={() => onUpdateSettings({ weekStartsOn: wd })}
                  className={`px-3 py-1 rounded-[10px] text-[12px] font-semibold cursor-pointer ${
                    settings.weekStartsOn === wd
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {wd === 1 ? 'Lunes' : 'Domingo'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* METAS */}
      <section>
        <div className="text-[10.5px] font-bold tracking-wider px-1 mb-1.5" style={{ color: 'var(--text-muted)' }}>
          METAS
        </div>
        <div
          className="rounded-[22px] p-4 space-y-3"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <h3 className="text-[14.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
                Presupuesto y ahorro
              </h3>
            </div>
            <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
              0 = desactivado
            </span>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2.5">
            <div className="min-w-0">
              <label className="block text-[11.5px] font-medium mb-1 truncate" style={{ color: 'var(--text-secondary)' }}>
                Tope egresos ({settings.currency})
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="50"
                value={settings.monthlyBudget && settings.monthlyBudget > 0 ? settings.monthlyBudget : ''}
                onChange={(e) => {
                  const raw = Number(e.target.value)
                  onUpdateSettings({ monthlyBudget: Number.isFinite(raw) && raw > 0 ? raw : 0 })
                }}
                placeholder="Ej. 10000"
                className="w-full min-w-0 max-w-full h-[42px] px-3 rounded-xl text-[13.5px] font-semibold tabular-nums outline-none"
                style={{
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="min-w-0">
              <label className="block text-[11.5px] font-medium mb-1 truncate" style={{ color: 'var(--text-secondary)' }}>
                Meta ahorro ({settings.currency})
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="50"
                value={settings.monthlySavingsGoal && settings.monthlySavingsGoal > 0 ? settings.monthlySavingsGoal : ''}
                onChange={(e) => {
                  const raw = Number(e.target.value)
                  onUpdateSettings({ monthlySavingsGoal: Number.isFinite(raw) && raw > 0 ? raw : 0 })
                }}
                placeholder="Ej. 4000"
                className="w-full min-w-0 max-w-full h-[42px] px-3 rounded-xl text-[13.5px] font-semibold tabular-nums outline-none"
                style={{
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>

          <div className="pt-1">
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="text-[11.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                ¿Desde cuándo inicia tu ahorro?
              </label>
              {settings.savingsStartDate && (
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ savingsStartDate: undefined })}
                  className="text-[10.5px] font-semibold cursor-pointer hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  Quitar fecha
                </button>
              )}
            </div>
            <input
              type="date"
              value={settings.savingsStartDate ?? ''}
              onChange={(e) =>
                onUpdateSettings({ savingsStartDate: e.target.value || undefined })
              }
              className="block w-full min-w-0 max-w-full h-[42px] appearance-none px-3 rounded-xl text-[13px] font-semibold outline-none"
              style={{
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            <p className="text-[10.5px] mt-1 leading-snug" style={{ color: 'var(--text-muted)' }}>
              Si inicias a mitad o fin de mes (ej. día 31), solo contará esa quincena para tu meta.
            </p>
          </div>
        </div>
      </section>

      {/* IA LOCAL Y PRIVACIDAD */}
      <section>
        <div className="text-[10.5px] font-bold tracking-wider px-1 mb-1.5" style={{ color: 'var(--text-muted)' }}>
          IA LOCAL Y PRIVACIDAD
        </div>
        <div
          className="rounded-[22px] overflow-hidden divide-y"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="p-4 space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[14.5px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                    Motor local + OCR
                  </h3>
                  <p className="text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                    Todo corre en tu navegador (texto, voz, tickets con OCR). Cero datos en nube.
                  </p>
                </div>
              </div>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
              >
                {aiCaps?.chromePromptApi === 'available'
                  ? 'Chrome IA lista'
                  : aiCaps?.chromePromptApi === 'downloadable'
                    ? 'Modelo disponible'
                    : '100% local'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl" style={{ background: 'var(--bg-pill)' }}>
              {(
                [
                  { id: 'local', label: 'Activo (local + OCR)' },
                  { id: 'off', label: 'Desactivada' },
                ] as const satisfies Array<{ id: AiEngineMode; label: string }>
              ).map((opt) => {
                const currentMode = settings.aiMode === 'off' ? 'off' : 'local'
                const active = currentMode === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      hapticTap()
                      onUpdateSettings({ aiMode: opt.id })
                    }}
                    className={`py-2 px-2 rounded-xl text-[12px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>

            {aiCaps?.chromePromptApi === 'downloadable' && settings.aiMode !== 'off' && (
              <button
                type="button"
                disabled={modelDownloadPct !== null}
                onClick={async () => {
                  hapticTap()
                  setModelDownloadPct(0)
                  try {
                    const next = await hybridAiService.warmUpLocalModel((pct) => setModelDownloadPct(pct))
                    setAiCaps((prev) => (prev ? { ...prev, chromePromptApi: next } : prev))
                    flash(
                      next === 'available'
                        ? 'Modelo local de Chrome listo sin conexión.'
                        : 'Estado del modelo actualizado.'
                    )
                  } catch {
                    flash('No se pudo descargar el modelo local de Chrome.')
                  } finally {
                    setModelDownloadPct(null)
                  }
                }}
                className="w-full py-2.5 px-3 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                {modelDownloadPct !== null
                  ? `Descargando modelo Chrome (${modelDownloadPct}%)…`
                  : 'Preparar Chrome IA local (0 bytes en nube)'}
              </button>
            )}
          </div>

          <div style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setAiAdvancedOpen((v) => !v)}
              aria-expanded={aiAdvancedOpen}
              className="w-full flex items-center justify-between px-4 py-3 text-[12.5px] font-medium cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Capacidades del navegador</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${aiAdvancedOpen ? 'rotate-180' : ''}`}
              />
            </button>
            <AnimatePresence initial={false}>
              {aiAdvancedOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 text-[11.5px]">
                    <div
                      className="rounded-2xl p-3 grid grid-cols-2 gap-2"
                      style={{ background: 'var(--bg-surface-elevated)' }}
                    >
                      <div>
                        <div style={{ color: 'var(--text-muted)' }}>Chrome Prompt API</div>
                        <div className="font-semibold capitalize" style={{ color: 'var(--text-primary)' }}>
                          {aiCaps?.chromePromptApi ?? 'verificando'}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: 'var(--text-muted)' }}>Summarizer API</div>
                        <div className="font-semibold capitalize" style={{ color: 'var(--text-primary)' }}>
                          {aiCaps?.chromeSummarizerApi ?? 'verificando'}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: 'var(--text-muted)' }}>Dictado por voz</div>
                        <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {aiCaps?.speechInput ? 'Disponible' : 'No soportado'}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: 'var(--text-muted)' }}>OCR local (tickets)</div>
                        <div
                          className="font-semibold"
                          style={{ color: aiCaps?.localOcrReady ? 'var(--accent)' : 'var(--text-secondary)' }}
                        >
                          {aiCaps?.localOcrReady ? 'Listo (WASM)' : 'No soportado'}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* RECORDATORIOS, WIDGETS Y RESPALDOS */}
      <section>
        <div className="text-[10.5px] font-bold tracking-wider px-1 mb-1.5" style={{ color: 'var(--text-muted)' }}>
          RECORDATORIOS, WIDGETS Y RESPALDOS
        </div>
        <div
          className="rounded-[22px] p-4 space-y-2.5"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >

        <button
          type="button"
          onClick={handleEnableNotif}
          className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl cursor-pointer text-[13.5px] font-medium"
          style={{ background: 'var(--bg-surface-elevated)', color: 'var(--text-primary)' }}
        >
          <span className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-emerald-400" />
            Notificaciones locales
          </span>
          <span className="text-[12px] font-semibold" style={{ color: notifStatus === 'granted' ? 'var(--accent)' : 'var(--text-muted)' }}>
            {notifStatus === 'granted'
              ? 'Activas (probar)'
              : notifStatus === 'unsupported'
                ? 'No soportado'
                : 'Activar'}
          </span>
        </button>

        <button
          type="button"
          onClick={async () => {
            hapticTap()
            const res = await fcmPushService.subscribe(9)
            onUpdateSettings({ fcmPushEnabled: res.ok && res.syncedToServer })
            setPushStatus(await fcmPushService.getStatus())
            flash(res.message)
          }}
          className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl cursor-pointer text-[13.5px] font-medium"
          style={{ background: 'var(--bg-surface-elevated)', color: 'var(--text-primary)' }}
        >
          <span className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-indigo-400" />
            Push en segundo plano (Supabase)
          </span>
          <span
            className="text-[12px] font-semibold shrink-0"
            style={{
              color: pushStatus?.hasSubscription ? 'var(--accent)' : 'var(--text-muted)',
            }}
          >
            {!pushStatus?.supported
              ? 'Requiere PWA'
              : pushStatus.hasSubscription
                ? 'Suscrito'
                : pushStatus.vapidConfigured
                  ? 'Activar'
                  : 'Listo (falta VAPID)'}
          </span>
        </button>

        <button
          type="button"
          onClick={async () => {
            const snap = widgetSnapshotService.build(entries, settings)
            try {
              await navigator.clipboard.writeText(JSON.stringify(snap, null, 2))
              hapticSuccess()
              flash('JSON de widget copiado (listo para Scriptable iOS / KWGT Android).')
            } catch {
              flash('No se pudo copiar el JSON al portapapeles.')
            }
          }}
          className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl cursor-pointer text-[13.5px] font-medium"
          style={{ background: 'var(--bg-surface-elevated)', color: 'var(--text-primary)' }}
        >
          <span className="flex items-center gap-2.5">
            <Copy className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Copiar JSON de widget (iOS / Android)
          </span>
          <ChevronRight className="w-4 h-4 opacity-45 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => {
            icsExportService.download(entries)
            flash('Archivo .ics generado localmente con alarmas.')
          }}
          className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl cursor-pointer text-[13.5px] font-medium"
          style={{ background: 'var(--bg-surface-elevated)', color: 'var(--text-primary)' }}
        >
          <span className="flex items-center gap-2.5">
            <CalendarPlus className="w-4 h-4 text-sky-400" />
            Exportar a Apple / Google Calendar (.ics)
          </span>
          <Download className="w-4 h-4 opacity-50" />
        </button>

        <button
          type="button"
          onClick={() => {
            csvExportService.download(entries)
            flash('Archivo .csv generado localmente para Excel / Sheets.')
          }}
          className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl cursor-pointer text-[13.5px] font-medium"
          style={{ background: 'var(--bg-surface-elevated)', color: 'var(--text-primary)' }}
        >
          <span className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            Exportar resumen a Excel / Sheets (.csv)
          </span>
          <Download className="w-4 h-4 opacity-50" />
        </button>

        <label
          className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl cursor-pointer text-[13.5px] font-medium"
          style={{ background: 'var(--bg-surface-elevated)', color: 'var(--text-primary)' }}
        >
          <span className="flex items-center gap-2.5">
            <Upload className="w-4 h-4 text-sky-400" aria-hidden="true" />
            Importar estado de cuenta (.csv)
          </span>
          <span className="text-[11.5px] font-semibold" style={{ color: 'var(--accent)' }}>
            Elegir
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              try {
                const text = await file.text()
                const parsed = csvImportService.parse(text, entries, settings.currency)
                if (parsed.candidates.length === 0) {
                  flash('No se encontraron movimientos válidos en el CSV.')
                  return
                }
                setCsvResult(parsed)
                setCsvSheetOpen(true)
              } catch (err) {
                flash(err instanceof Error ? err.message : 'No se pudo leer el archivo CSV.')
              }
            }}
          />
        </label>

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => {
              onExportBackup()
              flash('Respaldo cifrado descargado.')
            }}
            className="py-2.5 rounded-2xl text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
          >
            <Download className="w-3.5 h-3.5" />
            Respaldo E2EE
          </button>
          <label
            className="py-2.5 rounded-2xl text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
          >
            <Upload className="w-3.5 h-3.5" />
            Importar JSON
            <input type="file" accept="application/json" onChange={handleFileImport} className="hidden" />
          </label>
        </div>
        </div>
      </section>

      {/* Guía PWA iPhone / Android + Supabase */}
      <div className="rounded-[26px] p-5 calendar-card-surface space-y-2.5 text-[12.5px] leading-relaxed">
        <div className="flex items-center gap-2 font-bold text-[14px]" style={{ color: 'var(--text-primary)' }}>
          <Smartphone className="w-4 h-4 text-emerald-400" />
          Instalar en iPhone o Android
        </div>
        <p style={{ color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>iPhone (Safari):</strong> toca{' '}
          <em>Compartir</em> → <em>Agregar a pantalla de inicio</em>.
          <br />
          <strong style={{ color: 'var(--text-primary)' }}>Android (Chrome):</strong> menú{' '}
          <em>⋮</em> → <em>Instalar aplicación</em>.
        </p>
        {mode === 'local' && (
          <div className="pt-2 border-t flex items-start gap-2" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
            <Database className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
            <span>
              Actualmente estás en modo bóveda local cifrada. Cuando despliegues en Vercel,
              agrega <code className="text-[11px]">VITE_SUPABASE_URL</code> y{' '}
              <code className="text-[11px]">VITE_SUPABASE_ANON_KEY</code> para activar cuentas
              multi-tenant en la nube.
            </span>
          </div>
        )}
      </div>

      {/* Reinicio limpio (sin borrar pagos recurrentes) */}
      {onFreshStart && (
        <section>
          <div className="text-[10.5px] font-bold tracking-wider px-1 mb-1.5" style={{ color: 'var(--text-muted)' }}>
            REINICIO LIMPIO
          </div>
          <button
            type="button"
            onClick={() => {
              setFreshBalance(settings.currentBalance && settings.currentBalance > 0 ? String(settings.currentBalance) : '')
              setResetSavingsToday(true)
              setClearPastOnce(false)
              setFreshOpen(true)
            }}
            className="w-full rounded-[22px] p-4 calendar-card-surface flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
                style={{ background: 'rgba(245, 158, 11, 0.14)', color: '#F59E0B' }}
              >
                <RotateCcw className="w-4.5 h-4.5" />
              </span>
              <div className="min-w-0">
                <div className="text-[14px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                  Reiniciar saldo y proyecciones
                </div>
                <p className="text-[11.5px] leading-snug mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Coloca cuánto tienes hoy y empieza desde cero sin borrar tus pagos.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          </button>
        </section>
      )}

      {/* Novedades / Notas de la versión */}
      <section>
        <div className="text-[10.5px] font-bold tracking-wider px-1 mb-1.5" style={{ color: 'var(--text-muted)' }}>
          NOVEDADES
        </div>
        <button
          type="button"
          onClick={openChangelog}
          className="w-full min-h-[44px] rounded-[22px] p-4 calendar-card-surface flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <History className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-1.5">
                <span className="text-[14px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                  Notas de la versión
                </span>
                <span
                  className="px-1.5 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums shrink-0"
                  style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
                >
                  v{APP_CONFIG.version}
                </span>
                {hasUnseenChangelog && (
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-emerald-500/15 text-emerald-400 shrink-0">
                    Nueva
                  </span>
                )}
              </div>
              <p className="text-[11.5px] leading-snug mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                {CHANGELOG[0].title}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
        </button>
      </section>

      {/* Bloquear / Cerrar sesión */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={onLockVault}
          className="py-3.5 rounded-2xl text-[13.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <Lock className="w-4 h-4" />
          Bloquear bóveda
        </button>
        <button
          type="button"
          onClick={onSignOut}
          className="py-3.5 rounded-2xl text-[13.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer bg-rose-500/12 text-rose-400 hover:bg-rose-500/20"
        >
          <LogOut className="w-4 h-4" />
          {mode === 'supabase' ? 'Cerrar sesión' : mode === 'demo' ? 'Salir de demo' : 'Bloquear y salir'}
        </button>
      </div>

      {/* Pie de autoría */}
      <div className="text-center pt-1 pb-2 text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
        <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
          {APP_CONFIG.appName}
        </span>{' '}
        ·{' '}
        <button
          type="button"
          onClick={openChangelog}
          className="underline tabular-nums cursor-pointer hover:text-emerald-400 transition-colors"
          aria-label={`Ver notas de la versión ${APP_CONFIG.version}`}
        >
          v{APP_CONFIG.version}
        </button>{' '}
        · Hecho por{' '}
        <a
          href={APP_CONFIG.githubUrl}
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-emerald-400 transition-colors"
        >
          {APP_CONFIG.author}
        </a>
      </div>

      {/* Modal Inspector E2EE */}
      <AnimatePresence>
        {inspectorOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setInspectorOpen(false)}
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-50 mx-auto max-w-[460px] max-h-[82dvh] flex flex-col rounded-[28px] overflow-hidden shadow-2xl"
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
              }}
            >
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <h3 className="text-[16px] font-bold" style={{ color: 'var(--text-primary)' }}>
                    Inspector Zero-Knowledge
                  </h3>
                  <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                    Esto es exactamente lo que ve el servidor en Supabase
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectorOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 overflow-y-auto space-y-2.5 text-[11px] font-mono">
                <div className="rounded-2xl p-3 bg-emerald-500/8 border border-emerald-500/20 text-emerald-300">
                  <div className="font-sans font-bold text-[11.5px] mb-1">user_vaults (envelope cifrado)</div>
                  <div className="break-all opacity-90">
                    salt: {envelope.kdf_salt.slice(0, 28)}…
                    <br />
                    wrapped_dek: {envelope.wrapped_dek.slice(0, 36)}…
                    <br />
                    iv: {envelope.wrapped_dek_iv}
                  </div>
                </div>
                {encryptedRows.slice(0, 4).map((row) => (
                  <div
                    key={row.id}
                    className="rounded-2xl p-3"
                    style={{
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <div className="text-[10.5px] font-sans font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                      encrypted_entries.id = {row.id.slice(0, 8)}…
                    </div>
                    <div className="break-all">
                      iv: <span className="text-sky-400">{row.iv}</span>
                      <br />
                      ciphertext:{' '}
                      <span className="text-amber-300/90">{row.ciphertext.slice(0, 96)}…</span>
                    </div>
                  </div>
                ))}
                {encryptedRows.length === 0 && (
                  <p className="text-center py-6 font-sans text-[13px]" style={{ color: 'var(--text-muted)' }}>
                    Agrega un pago para inspeccionar su blob cifrado.
                  </p>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Modal Reiniciar saldo y proyecciones */}
      {(() => {
        const todayStr = toLocalDateStr()
        const pastOnceCount = entries.filter(
          (e) => e.cycle === 'once' && e.startDate < todayStr
        ).length
        const validFreshBalance = parseDecimalInput(freshBalance) ?? undefined

        return (
          <BottomSheet
            open={Boolean(freshOpen && onFreshStart)}
            onClose={() => !freshBusy && setFreshOpen(false)}
            disableDismiss={freshBusy}
            maxWidthClass="max-w-[430px]"
            title={
              <>
                <RotateCcw className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                <span>Reiniciar y empezar de hoy</span>
              </>
            }
            subtitle="Tus suscripciones, pagos fijos e ingresos recurrentes se conservan intactos."
          >
            <div className="p-4 sm:p-5 pb-safe space-y-4 overflow-y-auto sheet-scroll">
              <MoneyInput
                label="¿Cuánto dinero tienes hoy? (opcional)"
                size="md"
                value={freshBalance}
                onChange={setFreshBalance}
                currency={settings.currency}
                accentWhenFilled={false}
              />

              <div
                className="rounded-2xl overflow-hidden divide-y border"
                style={{ background: 'var(--bg-surface-elevated)', borderColor: 'var(--border-subtle)' }}
              >
                <ToggleSwitch
                  checked={resetSavingsToday}
                  onChange={setResetSavingsToday}
                  label="Iniciar ahorro desde hoy"
                  description="Evita que días anteriores sin registros afecten tu meta del mes."
                />

                {pastOnceCount > 0 && (
                  <div style={{ borderColor: 'var(--border-subtle)' }}>
                    <ToggleSwitch
                      checked={clearPastOnce}
                      onChange={setClearPastOnce}
                      label={`Limpiar ${pastOnceCount} ${pastOnceCount === 1 ? 'gasto único pasado' : 'gastos únicos pasados'}`}
                      description="No borra suscripciones, pagos fijos ni ingresos recurrentes."
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setFreshOpen(false)}
                  disabled={freshBusy}
                  className="h-[44px] rounded-2xl text-[13px] font-semibold cursor-pointer"
                  style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={freshBusy || !onFreshStart}
                  onClick={async () => {
                    if (!onFreshStart) return
                    setFreshBusy(true)
                    try {
                      await onFreshStart({
                        newBalance: freshBalance.trim() === '' ? undefined : validFreshBalance,
                        resetSavingsStartToToday: resetSavingsToday,
                        clearPastOnceEntries: clearPastOnce,
                      })
                      hapticSuccess()
                      setFreshOpen(false)
                      flash('Reinicio aplicado. Tus pagos recurrentes siguen intactos.')
                    } finally {
                      setFreshBusy(false)
                    }
                  }}
                  className="h-[44px] rounded-2xl text-[13px] font-bold cursor-pointer text-zinc-950 active:scale-[0.98] transition-transform disabled:opacity-60"
                  style={{ background: 'var(--accent-solid)' }}
                >
                  {freshBusy ? 'Aplicando...' : 'Aplicar reinicio'}
                </button>
              </div>
            </div>
          </BottomSheet>
        )
      })()}

      <CsvImportSheet
        open={csvSheetOpen}
        result={csvResult}
        onClose={() => setCsvSheetOpen(false)}
        onConfirmImport={async (selected) => {
          const newEntries = selected.map((c) => csvImportService.toSubscriptionEntry(c))
          if (onBatchSaveEntries) {
            await onBatchSaveEntries(newEntries)
          }
          flash(
            `${newEntries.length} ${newEntries.length === 1 ? 'movimiento importado' : 'movimientos importados'} y cifrados.`
          )
        }}
      />

      <ChangelogSheet
        open={changelogOpen}
        onClose={() => setChangelogOpen(false)}
      />
    </motion.div>
  )
}
