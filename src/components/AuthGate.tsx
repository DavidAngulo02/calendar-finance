import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import type { EncryptedEnvelope, VaultMode } from '../types'
import { APP_CONFIG, biometricAuthService, cryptoEngine, vaultService, type QuickUnlockMethod } from '../core'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { ChangelogSheet } from './ChangelogSheet'
import { ToggleSwitch } from './ui'

interface AuthGateProps {
  mode: 'needs_auth' | 'reset_password' | 'needs_vault_setup' | 'locked' | 'recovery_reveal'
  email?: string
  userId?: string
  vaultMode?: VaultMode
  envelope?: EncryptedEnvelope
  recoveryKey?: string
  quickUnlockMethod?: QuickUnlockMethod
  initialError?: string
  onAuthSuccess?: () => void
  onEnterDemo?: () => Promise<void>
  onPasswordResetSuccess?: () => void
  onSetupVault?: (passphrase: string, includeDemos: boolean, rememberDevice: boolean) => Promise<void>
  onUnlock?: (passphrase: string, rememberDevice: boolean) => Promise<void>
  onQuickUnlock?: () => Promise<void>
  onUnlockWithRecovery?: (
    recoveryKey: string,
    newPassphrase: string,
    rememberDevice: boolean
  ) => Promise<void>
  onConfirmRecoverySaved?: () => void
  onSignOut?: () => void
  onResetLocalVault?: () => void
}

export const AuthGate: React.FC<AuthGateProps> = ({
  mode,
  email,
  userId,
  vaultMode,
  recoveryKey,
  quickUnlockMethod = 'none',
  initialError,
  onAuthSuccess,
  onEnterDemo,
  onPasswordResetSuccess,
  onSetupVault,
  onUnlock,
  onQuickUnlock,
  onUnlockWithRecovery,
  onConfirmRecoverySaved,
  onSignOut,
  onResetLocalVault,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'signup' | 'forgot'>('login')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [confirmPassphrase, setConfirmPassphrase] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [includeDemos, setIncludeDemos] = useState(true)
  const [rememberDevice, setRememberDevice] = useState(true)
  const [usingRecovery, setUsingRecovery] = useState(false)
  const [recoveryInput, setRecoveryInput] = useState('')
  const [pinInput, setPinInput] = useState('')
  const [preferPassphrase, setPreferPassphrase] = useState(false)
  const [copied, setCopied] = useState(false)
  const [savedChecked, setSavedChecked] = useState(false)
  const [confirmResetLocal, setConfirmResetLocal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(initialError || '')
  const [info, setInfo] = useState('')
  const [changelogOpen, setChangelogOpen] = useState(false)

  React.useEffect(() => {
    if (initialError) {
      setError(initialError)
    }
  }, [initialError])

  const strength = cryptoEngine.evaluatePassphraseStrength(passphrase)

  const handleSupabaseAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setError('')
    setInfo('')
    setBusy(true)
    try {
      if (authTab === 'forgot') {
        await vaultService.requestPasswordReset(loginEmail)
        setInfo(
          'Te enviamos un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada y correo no deseado.'
        )
        return
      }
      if (authTab === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: loginEmail.trim(),
          password: loginPassword,
        })
        if (err) throw err
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: loginEmail.trim(),
          password: loginPassword,
          options: {
            emailRedirectTo: window.location.origin,
          },
        })
        if (err) throw err
        if (!data.session) {
          setInfo('Te enviamos un correo de confirmación. Ábrelo para activar tu cuenta.')
          return
        }
      }
      onAuthSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de autenticación.')
    } finally {
      setBusy(false)
    }
  }

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (newPassword.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (newPassword !== confirmNewPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setBusy(true)
    try {
      await vaultService.updateAccountPassword(newPassword)
      setInfo('Contraseña actualizada correctamente.')
      setTimeout(() => onPasswordResetSuccess?.(), 600)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la contraseña.')
    } finally {
      setBusy(false)
    }
  }

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (passphrase.length < 8) {
      setError('Usa al menos 8 caracteres para tu frase maestra.')
      return
    }
    if (passphrase !== confirmPassphrase) {
      setError('Las frases maestras no coinciden.')
      return
    }
    setBusy(true)
    try {
      await onSetupVault?.(passphrase, includeDemos, rememberDevice)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la bóveda.')
    } finally {
      setBusy(false)
    }
  }

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (usingRecovery) {
        if (passphrase.length < 8) {
          throw new Error('Define una nueva frase maestra de al menos 8 caracteres.')
        }
        await onUnlockWithRecovery?.(recoveryInput, passphrase, rememberDevice)
      } else {
        await onUnlock?.(passphrase, rememberDevice)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al descifrar la bóveda.')
    } finally {
      setBusy(false)
    }
  }

  const copyRecovery = async () => {
    if (!recoveryKey) return
    await navigator.clipboard.writeText(recoveryKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadRecovery = () => {
    if (!recoveryKey) return
    const text = [
      'Calendar Finance — Llave de Recuperación Zero-Knowledge (E2EE)',
      '===============================================================',
      `Cuenta: ${email ?? 'Bóveda Local'}`,
      `Fecha: ${new Date().toLocaleString('es-MX')}`,
      '',
      `LLAVE: ${recoveryKey}`,
      '',
      'Guarda este archivo en un lugar seguro fuera de línea.',
      'El servidor NO conoce tu frase maestra ni esta llave.',
    ].join('\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'calendar-finance-recovery-key.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  const inputClass =
    'w-full h-[44px] px-3.5 rounded-2xl text-[14px] outline-none transition-colors'
  const inputStyle = {
    background: 'var(--bg-surface-elevated)',
    border: '1px solid var(--border-subtle)',
    color: 'var(--text-primary)',
  }

  return (
    <div className="min-h-dvh app-backdrop flex flex-col items-center justify-center px-5 py-8">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
        className="w-full max-w-[400px] rounded-[28px] p-5 sm:p-6 calendar-card-surface"
      >
        {/* Logo superior limpio */}
        <div className="flex flex-col items-center text-center mb-5">
          <div
            className="w-13 h-13 rounded-[18px] flex items-center justify-center mb-3"
            style={{
              background: 'var(--accent-soft)',
              color: 'var(--accent)',
              border: '1px solid color-mix(in srgb, var(--accent) 26%, transparent)',
            }}
          >
            {mode === 'recovery_reveal' ? (
              <KeyRound className="w-6 h-6" strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-6 h-6" strokeWidth={2.2} aria-hidden="true" />
            )}
          </div>
          <h1 className="text-[22px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Calendar Finance
          </h1>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Tus pagos y ahorros, cifrados de punta a punta
          </p>
          <span
            className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Lock className="w-3 h-3" aria-hidden="true" />
            {isSupabaseConfigured ? 'AES-256-GCM · Privado' : 'AES-256-GCM · Bóveda local'}
          </span>
        </div>

        {/* 1. LOGIN / REGISTRO / RECUPERACIÓN SUPABASE */}
        {mode === 'needs_auth' && (
          <form onSubmit={handleSupabaseAuth} className="space-y-3">
            {authTab !== 'forgot' ? (
              <div className="grid grid-cols-2 p-1 rounded-2xl" style={{ background: 'var(--bg-pill)' }}>
                {(['login', 'signup'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setAuthTab(tab)
                      setError('')
                      setInfo('')
                    }}
                    className={`h-[38px] rounded-xl text-[13px] font-semibold cursor-pointer transition-all ${
                      authTab === tab
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {tab === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
                  </button>
                ))}
              </div>
            ) : (
              <div
                className="rounded-2xl p-3 text-[12px] leading-relaxed"
                style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
              >
                Ingresa tu correo para restablecer tu{' '}
                <strong className="text-[var(--text-primary)]">contraseña de acceso</strong>. Seguirás
                necesitando tu frase maestra para descifrar tus pagos.
              </div>
            )}

            <input
              type="email"
              required
              autoComplete="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Correo electrónico"
              className={inputClass}
              style={inputStyle}
            />

            {authTab !== 'forgot' && (
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Contraseña de acceso"
                  className={`${inputClass} pr-11`}
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full opacity-60 hover:opacity-100 cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            )}

            {error && <p className="text-[12px] text-rose-400 font-medium px-0.5">{error}</p>}
            {info && <p className="text-[12px] text-emerald-400 font-medium px-0.5">{info}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-[46px] rounded-2xl font-bold text-[14.5px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform text-zinc-950 disabled:opacity-60"
              style={{ background: 'var(--accent-solid)' }}
            >
              {busy
                ? 'Enviando...'
                : authTab === 'forgot'
                  ? 'Enviar enlace de recuperación'
                  : authTab === 'login'
                    ? 'Continuar'
                    : 'Crear cuenta'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            {authTab === 'login' && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('forgot')
                    setError('')
                    setInfo('')
                  }}
                  className="text-[12px] font-medium cursor-pointer hover:underline py-1"
                  style={{ color: 'var(--accent)' }}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            )}

            {authTab === 'forgot' && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login')
                    setError('')
                    setInfo('')
                  }}
                  className="text-[12px] font-medium cursor-pointer hover:underline py-1"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Volver a iniciar sesión
                </button>
              </div>
            )}

            {authTab !== 'forgot' && onEnterDemo && (
              <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setError('')
                    setBusy(true)
                    try {
                      await onEnterDemo()
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'No se pudo iniciar la demo.')
                    } finally {
                      setBusy(false)
                    }
                  }}
                  className="w-full h-[42px] px-4 rounded-2xl text-[12.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors hover:opacity-90 disabled:opacity-50"
                  style={{
                    background: 'var(--bg-pill)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  {busy ? 'Cargando demo...' : 'Probar demo sin crear cuenta'}
                </button>
              </div>
            )}
          </form>
        )}

        {/* 1B. ESTABLECER NUEVA CONTRASEÑA TRAS ABRIR EL ENLACE DEL CORREO */}
        {mode === 'reset_password' && (
          <form onSubmit={handleResetPasswordSubmit} className="space-y-3">
            <div
              className="rounded-2xl p-3 text-[12px] leading-relaxed"
              style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
            >
              Define una nueva <strong className="text-[var(--text-primary)]">contraseña de acceso</strong>
              {email ? ` para ${email}` : ''}. Tu bóveda E2EE permanece intacta.
            </div>

            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nueva contraseña (mín. 6 caracteres)"
                className={`${inputClass} pr-11`}
                style={inputStyle}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full opacity-60 hover:opacity-100 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>

            <input
              type={showPass ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Confirma tu nueva contraseña"
              className={inputClass}
              style={inputStyle}
            />

            {error && <p className="text-[12px] text-rose-400 font-medium px-0.5">{error}</p>}
            {info && <p className="text-[12px] text-emerald-400 font-medium px-0.5">{info}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-[46px] rounded-2xl font-bold text-[14.5px] cursor-pointer active:scale-[0.98] transition-transform text-zinc-950 disabled:opacity-60"
              style={{ background: 'var(--accent-solid)' }}
            >
              {busy ? 'Guardando...' : 'Guardar nueva contraseña'}
            </button>

            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full text-[12px] py-1 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                Cancelar y volver al inicio
              </button>
            )}
          </form>
        )}

        {/* 2. CREAR FRASE MAESTRA E2EE */}
        {mode === 'needs_vault_setup' && (
          <form onSubmit={handleSetup} className="space-y-3">
            <div
              className="rounded-2xl p-3 text-[12px] leading-relaxed"
              style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
            >
              Crea tu <strong className="text-[var(--text-primary)]">frase maestra</strong>. Nunca sale
              de tu dispositivo: solo tú puedes descifrar tus pagos.
            </div>

            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Frase maestra (mín. 8 caracteres)"
                className={`${inputClass} pr-11`}
                style={inputStyle}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Ocultar frase' : 'Mostrar frase'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full opacity-60 hover:opacity-100 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>

            {/* Medidor de fortaleza */}
            {passphrase && (
              <div className="space-y-1">
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((lvl) => (
                    <div
                      key={lvl}
                      className="h-1.5 rounded-full transition-colors"
                      style={{
                        background:
                          strength.score >= lvl
                            ? strength.score <= 1
                              ? '#F43F5E'
                              : strength.score === 2
                                ? '#F59E0B'
                                : '#10B981'
                            : 'var(--bg-pill)',
                      }}
                    />
                  ))}
                </div>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Fortaleza: <strong style={{ color: 'var(--text-secondary)' }}>{strength.label}</strong>
                </p>
              </div>
            )}

            <input
              type={showPass ? 'text' : 'password'}
              required
              value={confirmPassphrase}
              onChange={(e) => setConfirmPassphrase(e.target.value)}
              placeholder="Confirma tu frase maestra"
              className={inputClass}
              style={inputStyle}
            />

            <div
              className="rounded-2xl overflow-hidden divide-y border"
              style={{ background: 'var(--bg-surface-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <ToggleSwitch
                checked={includeDemos}
                onChange={setIncludeDemos}
                compact
                label="Cargar ejemplos iniciales"
                description="Para explorar el calendario al instante."
              />
              <div style={{ borderColor: 'var(--border-subtle)' }}>
                <ToggleSwitch
                  checked={rememberDevice}
                  onChange={setRememberDevice}
                  compact
                  label="Recordar este dispositivo"
                  description="No volverá a pedir la frase aquí."
                />
              </div>
            </div>

            {error && <p className="text-[12px] text-rose-400 font-medium px-0.5">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-[46px] rounded-2xl font-bold text-[14.5px] cursor-pointer active:scale-[0.98] transition-transform text-zinc-950 disabled:opacity-60"
              style={{ background: 'var(--accent-solid)' }}
            >
              {busy ? 'Creando bóveda...' : 'Crear bóveda cifrada'}
            </button>

            {vaultMode === 'supabase' && onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full text-[12px] py-1 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                Cerrar sesión ({email})
              </button>
            )}
          </form>
        )}

        {/* 3. REVELAR RECOVERY KEY UNA SOLA VEZ */}
        {mode === 'recovery_reveal' && recoveryKey && (
          <div className="space-y-3.5">
            <div className="rounded-2xl p-3 bg-amber-500/12 border border-amber-500/25 flex items-start gap-2.5 text-[12px] text-amber-300 leading-relaxed">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Guarda esta llave ahora. En arquitectura <strong>Zero-Knowledge</strong>, es tu único
                respaldo si olvidas la frase maestra.
              </span>
            </div>

            <div
              className="rounded-2xl p-3.5 text-center font-mono text-[14.5px] sm:text-[15.5px] font-bold tracking-wider break-all select-all"
              style={{
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-strong)',
                color: 'var(--accent)',
              }}
            >
              {recoveryKey}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={copyRecovery}
                className="h-[42px] rounded-2xl text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                {copied ? 'Copiada' : 'Copiar'}
              </button>
              <button
                type="button"
                onClick={downloadRecovery}
                className="h-[42px] rounded-2xl text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Descargar .txt
              </button>
            </div>

            <ToggleSwitch
              checked={savedChecked}
              onChange={setSavedChecked}
              bordered
              compact
              label="Ya guardé mi llave de recuperación"
            />

            <button
              type="button"
              disabled={!savedChecked}
              onClick={onConfirmRecoverySaved}
              className="w-full h-[46px] rounded-2xl font-bold text-[14.5px] cursor-pointer active:scale-[0.98] transition-transform text-zinc-950 disabled:opacity-40"
              style={{ background: 'var(--accent-solid)' }}
            >
              Entrar a mi calendario
            </button>
          </div>
        )}

        {/* 4. DESBLOQUEAR BÓVEDA */}
        {mode === 'locked' && (
          <div className="space-y-3">
            {email && (
              <p className="text-center text-[12px]" style={{ color: 'var(--text-muted)' }}>
                Bóveda de <span className="font-medium text-[var(--text-secondary)]">{email}</span>
              </p>
            )}

            {quickUnlockMethod === 'biometric' && !preferPassphrase && !usingRecovery && userId && onQuickUnlock ? (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setError('')
                    setBusy(true)
                    try {
                      const ok = await biometricAuthService.verifyBiometric(userId)
                      if (!ok) {
                        setError('Verificación biométrica cancelada o no reconocida.')
                        return
                      }
                      await onQuickUnlock()
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'No se pudo desbloquear.')
                    } finally {
                      setBusy(false)
                    }
                  }}
                  className="w-full h-[52px] rounded-2xl font-bold text-[14.5px] flex items-center justify-center gap-2 cursor-pointer text-zinc-950 active:scale-[0.98] transition-transform disabled:opacity-60"
                  style={{ background: 'var(--accent-solid)' }}
                >
                  <Fingerprint className="w-5 h-5" aria-hidden="true" />
                  {busy ? 'Verificando…' : 'Desbloquear con Face ID / Huella'}
                </button>
                {error && <p className="text-[12px] text-rose-400 font-medium text-center">{error}</p>}
                <button
                  type="button"
                  onClick={() => {
                    setPreferPassphrase(true)
                    setError('')
                  }}
                  className="w-full text-[12px] font-medium cursor-pointer hover:underline py-1"
                  style={{ color: 'var(--accent)' }}
                >
                  Usar frase maestra en su lugar
                </button>
              </div>
            ) : quickUnlockMethod === 'pin' && !preferPassphrase && !usingRecovery && userId && onQuickUnlock ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  setError('')
                  setBusy(true)
                  try {
                    const ok = await biometricAuthService.verifyPin(userId, pinInput)
                    if (!ok) {
                      setError('PIN incorrecto. Intenta de nuevo.')
                      return
                    }
                    await onQuickUnlock()
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'No se pudo desbloquear.')
                  } finally {
                    setBusy(false)
                  }
                }}
                className="space-y-3"
              >
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Ingresa tu PIN (4–6 dígitos)"
                  className={`${inputClass} text-center tracking-[0.45em] font-bold`}
                  style={inputStyle}
                />
                {error && <p className="text-[12px] text-rose-400 font-medium text-center">{error}</p>}
                <button
                  type="submit"
                  disabled={busy || pinInput.length < 4}
                  className="w-full h-[46px] rounded-2xl font-bold text-[14.5px] cursor-pointer text-zinc-950 disabled:opacity-50"
                  style={{ background: 'var(--accent-solid)' }}
                >
                  {busy ? 'Desbloqueando…' : 'Desbloquear con PIN'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreferPassphrase(true)
                    setError('')
                  }}
                  className="w-full text-[12px] font-medium cursor-pointer hover:underline py-1"
                  style={{ color: 'var(--accent)' }}
                >
                  Usar frase maestra en su lugar
                </button>
              </form>
            ) : (
              <form onSubmit={handleUnlockSubmit} className="space-y-3">
                {usingRecovery ? (
                  <>
                    <input
                      type="text"
                      required
                      value={recoveryInput}
                      onChange={(e) => setRecoveryInput(e.target.value)}
                      placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                      className={`${inputClass} font-mono text-[13px] uppercase text-center`}
                      style={inputStyle}
                    />
                    <input
                      type="password"
                      required
                      value={passphrase}
                      onChange={(e) => setPassphrase(e.target.value)}
                      placeholder="Nueva frase maestra (mín. 8 chars)"
                      className={inputClass}
                      style={inputStyle}
                    />
                  </>
                ) : (
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      autoFocus
                      value={passphrase}
                      onChange={(e) => setPassphrase(e.target.value)}
                      placeholder="Frase maestra para descifrar"
                      className={`${inputClass} pr-11`}
                      style={inputStyle}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? 'Ocultar frase' : 'Mostrar frase'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full opacity-60 hover:opacity-100 cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                    </button>
                  </div>
                )}

                <ToggleSwitch
                  checked={rememberDevice}
                  onChange={setRememberDevice}
                  bordered
                  compact
                  label="Recordar este dispositivo"
                  description="No volverá a pedir tu frase en este navegador."
                />

                {error && <p className="text-[12px] text-rose-400 font-medium px-0.5">{error}</p>}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-[46px] rounded-2xl font-bold text-[14.5px] cursor-pointer active:scale-[0.98] transition-transform text-zinc-950 disabled:opacity-60"
                  style={{ background: 'var(--accent-solid)' }}
                >
                  {busy
                    ? 'Descifrando...'
                    : usingRecovery
                      ? 'Recuperar y cambiar frase'
                      : 'Desbloquear bóveda'}
                </button>
              </form>
            )}

            <div className="flex items-center justify-between pt-1 text-[12px]">
              <button
                type="button"
                onClick={() => {
                  setUsingRecovery((v) => !v)
                  setPreferPassphrase(true)
                  setError('')
                }}
                className="cursor-pointer hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                {usingRecovery ? 'Usar frase maestra' : '¿Olvidaste la frase? Usar llave'}
              </button>

              {vaultMode === 'supabase' && onSignOut ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="cursor-pointer hover:underline"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Cambiar cuenta
                </button>
              ) : (
                onResetLocalVault && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirmResetLocal) {
                        setConfirmResetLocal(true)
                        return
                      }
                      setConfirmResetLocal(false)
                      onResetLocalVault()
                    }}
                    className={`cursor-pointer hover:underline ${
                      confirmResetLocal ? 'text-rose-400 font-bold' : 'text-rose-400/80'
                    }`}
                  >
                    {confirmResetLocal ? '¿Seguro? Toca para borrar' : 'Reiniciar local'}
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </motion.div>

      <button
        type="button"
        onClick={() => setChangelogOpen(true)}
        className="mt-4 inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-full text-[11.5px] font-medium tabular-nums cursor-pointer hover:opacity-100 opacity-75 transition-opacity"
        style={{ color: 'var(--text-muted)' }}
      >
        <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
          v{APP_CONFIG.version}
        </span>
        <span aria-hidden="true">·</span>
        <span className="underline underline-offset-2">Notas de la versión</span>
      </button>

      <ChangelogSheet
        open={changelogOpen}
        onClose={() => setChangelogOpen(false)}
      />
    </div>
  )
}
