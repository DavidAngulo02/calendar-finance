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
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import type { EncryptedEnvelope, VaultMode } from '../types'
import { cryptoEngine, vaultService } from '../core'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

interface AuthGateProps {
  mode: 'needs_auth' | 'reset_password' | 'needs_vault_setup' | 'locked' | 'recovery_reveal'
  email?: string
  vaultMode?: VaultMode
  envelope?: EncryptedEnvelope
  recoveryKey?: string
  initialError?: string
  onAuthSuccess?: () => void
  onEnterDemo?: () => Promise<void>
  onPasswordResetSuccess?: () => void
  onSetupVault?: (passphrase: string, includeDemos: boolean, rememberDevice: boolean) => Promise<void>
  onUnlock?: (passphrase: string, rememberDevice: boolean) => Promise<void>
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
  vaultMode,
  recoveryKey,
  initialError,
  onAuthSuccess,
  onEnterDemo,
  onPasswordResetSuccess,
  onSetupVault,
  onUnlock,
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
  const [copied, setCopied] = useState(false)
  const [savedChecked, setSavedChecked] = useState(false)
  const [confirmResetLocal, setConfirmResetLocal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(initialError || '')
  const [info, setInfo] = useState('')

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

  return (
    <div className="min-h-dvh app-backdrop flex flex-col items-center justify-center px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="w-full max-w-[410px] rounded-[32px] p-6 sm:p-7 calendar-card-surface"
      >
        {/* Logo superior */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-[18px] bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/25 mb-3.5">
            {mode === 'recovery_reveal' ? (
              <KeyRound className="w-7 h-7 text-zinc-950" strokeWidth={2.2} />
            ) : (
              <ShieldCheck className="w-7 h-7 text-zinc-950" strokeWidth={2.2} />
            )}
          </div>
          <h1 className="text-[24px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Calendar Finance
          </h1>
          <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>
            Calendario de suscripciones con cifrado Zero-Knowledge
          </p>
          <span
            className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Lock className="w-3 h-3" />
            {isSupabaseConfigured
              ? 'AES-256-GCM · Multi-tenant Supabase'
              : 'AES-256-GCM · Modo Bóveda Local'}
          </span>
        </div>

        {/* 1. LOGIN / REGISTRO / RECUPERACIÓN SUPABASE */}
        {mode === 'needs_auth' && (
          <form onSubmit={handleSupabaseAuth} className="space-y-3.5">
            {authTab !== 'forgot' ? (
              <div className="grid grid-cols-2 p-1 rounded-2xl mb-1" style={{ background: 'var(--bg-pill)' }}>
                {(['login', 'signup'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setAuthTab(tab)
                      setError('')
                      setInfo('')
                    }}
                    className={`py-2 rounded-xl text-[13.5px] font-semibold cursor-pointer transition-all ${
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
                className="rounded-2xl p-3 text-[12.5px] leading-relaxed"
                style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
              >
                Ingresa tu correo y te enviaremos un enlace para restablecer tu{' '}
                <strong className="text-[var(--text-primary)]">contraseña de acceso</strong>.
                <br />
                <span className="text-[11.5px] opacity-80">
                  Por seguridad E2EE, al entrar seguirás necesitando tu frase maestra o tu llave
                  de recuperación para descifrar tus pagos.
                </span>
              </div>
            )}

            <input
              type="email"
              required
              autoComplete="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Correo electrónico"
              className="w-full px-4 py-3 rounded-2xl text-[14.5px] outline-none focus:ring-2 focus:ring-emerald-500/50"
              style={{
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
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
                  className="w-full px-4 pr-11 py-3 rounded-2xl text-[14.5px] outline-none focus:ring-2 focus:ring-emerald-500/50"
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-90 cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            )}

            {error && <p className="text-[12.5px] text-rose-400 font-medium">{error}</p>}
            {info && <p className="text-[12.5px] text-emerald-400 font-medium">{info}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl font-bold text-[15px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform bg-emerald-500 text-zinc-950 disabled:opacity-60"
            >
              {busy
                ? 'Enviando...'
                : authTab === 'forgot'
                  ? 'Enviar enlace de recuperación'
                  : authTab === 'login'
                    ? 'Continuar'
                    : 'Crear cuenta segura'}
              <ArrowRight className="w-4.5 h-4.5" />
            </button>

            {authTab === 'login' && (
              <div className="text-center pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('forgot')
                    setError('')
                    setInfo('')
                  }}
                  className="text-[12.5px] font-medium cursor-pointer hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            )}

            {authTab === 'forgot' && (
              <div className="text-center pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login')
                    setError('')
                    setInfo('')
                  }}
                  className="text-[12.5px] font-medium cursor-pointer hover:underline"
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
                  className="w-full py-2.5 px-4 rounded-2xl text-[13px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50"
                  style={{
                    background: 'var(--bg-pill)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                  {busy ? 'Cargando demo...' : 'Probar demo sin crear cuenta'}
                </button>
              </div>
            )}
          </form>
        )}

        {/* 1B. ESTABLECER NUEVA CONTRASEÑA TRAS ABRIR EL ENLACE DEL CORREO */}
        {mode === 'reset_password' && (
          <form onSubmit={handleResetPasswordSubmit} className="space-y-3.5">
            <div
              className="rounded-2xl p-3 text-[12.5px] leading-relaxed"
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
                className="w-full px-4 pr-11 py-3 rounded-2xl text-[14.5px] outline-none focus:ring-2 focus:ring-emerald-500/50"
                style={{
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-90 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
              </button>
            </div>

            <input
              type={showPass ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Confirma tu nueva contraseña"
              className="w-full px-4 py-3 rounded-2xl text-[14.5px] outline-none focus:ring-2 focus:ring-emerald-500/50"
              style={{
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />

            {error && <p className="text-[12.5px] text-rose-400 font-medium">{error}</p>}
            {info && <p className="text-[12.5px] text-emerald-400 font-medium">{info}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl font-bold text-[15px] cursor-pointer active:scale-[0.98] transition-transform bg-emerald-500 text-zinc-950 disabled:opacity-60"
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
          <form onSubmit={handleSetup} className="space-y-3.5">
            <div
              className="rounded-2xl p-3 text-[12.5px] leading-relaxed"
              style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
            >
              Crea una <strong className="text-[var(--text-primary)]">frase maestra</strong> para
              cifrar tu bóveda. Nunca sale de tu dispositivo: ni siquiera el servidor puede leer
              tus suscripciones ni montos.
            </div>

            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Frase maestra (mín. 8 caracteres)"
                className="w-full px-4 pr-11 py-3 rounded-2xl text-[14.5px] outline-none focus:ring-2 focus:ring-emerald-500/50"
                style={{
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-50 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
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
                <p className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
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
              className="w-full px-4 py-3 rounded-2xl text-[14.5px] outline-none focus:ring-2 focus:ring-emerald-500/50"
              style={{
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />

            <label
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl cursor-pointer text-[13px]"
              style={{ background: 'var(--bg-surface-elevated)', color: 'var(--text-secondary)' }}
            >
              <input
                type="checkbox"
                checked={includeDemos}
                onChange={(e) => setIncludeDemos(e.target.checked)}
                className="w-4 h-4 accent-emerald-500"
              />
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Cargar suscripciones y gastos de ejemplo</span>
            </label>

            <label
              className="flex items-start gap-2.5 px-3 py-2.5 rounded-2xl cursor-pointer text-[12.5px] leading-snug"
              style={{ background: 'var(--bg-surface-elevated)', color: 'var(--text-secondary)' }}
            >
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-emerald-500 shrink-0"
              />
              <span>
                Recordar este dispositivo
                <span className="block text-[11px] opacity-75">
                  No volverá a pedir la frase maestra en este navegador.
                </span>
              </span>
            </label>

            {error && <p className="text-[12.5px] text-rose-400 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl font-bold text-[15px] cursor-pointer active:scale-[0.98] transition-transform bg-emerald-500 text-zinc-950 disabled:opacity-60"
            >
              {busy ? 'Derivando llave (PBKDF2 600k)...' : 'Crear bóveda cifrada'}
            </button>

            {vaultMode === 'supabase' && onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full text-[12.5px] py-1 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                Cerrar sesión ({email})
              </button>
            )}
          </form>
        )}

        {/* 3. REVELAR RECOVERY KEY UNA SOLA VEZ */}
        {mode === 'recovery_reveal' && recoveryKey && (
          <div className="space-y-4">
            <div className="rounded-2xl p-3.5 bg-amber-500/12 border border-amber-500/25 flex items-start gap-2.5 text-[12.5px] text-amber-300 leading-relaxed">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Guarda esta llave ahora. Como es arquitectura <strong>Zero-Knowledge</strong>, es
                la única forma de recuperar tus datos si olvidas tu frase maestra.
              </span>
            </div>

            <div
              className="rounded-2xl p-4 text-center font-mono text-[15px] sm:text-[16px] font-bold tracking-wider break-all select-all"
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
                className="py-2.5 rounded-2xl text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copiada' : 'Copiar'}
              </button>
              <button
                type="button"
                onClick={downloadRecovery}
                className="py-2.5 rounded-2xl text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
              >
                <Download className="w-4 h-4" />
                Descargar .txt
              </button>
            </div>

            <label
              className="flex items-center gap-2.5 text-[12.5px] cursor-pointer px-1"
              style={{ color: 'var(--text-secondary)' }}
            >
              <input
                type="checkbox"
                checked={savedChecked}
                onChange={(e) => setSavedChecked(e.target.checked)}
                className="w-4 h-4 accent-emerald-500"
              />
              <span>Confirmo que ya guardé mi llave de recuperación en un lugar seguro.</span>
            </label>

            <button
              type="button"
              disabled={!savedChecked}
              onClick={onConfirmRecoverySaved}
              className="w-full py-3.5 rounded-2xl font-bold text-[15px] cursor-pointer active:scale-[0.98] transition-transform bg-emerald-500 text-zinc-950 disabled:opacity-40"
            >
              Entrar a mi calendario
            </button>
          </div>
        )}

        {/* 4. DESBLOQUEAR BÓVEDA */}
        {mode === 'locked' && (
          <form onSubmit={handleUnlockSubmit} className="space-y-3.5">
            {email && (
              <p className="text-center text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
                Bóveda de <span className="font-medium text-[var(--text-secondary)]">{email}</span>
              </p>
            )}

            {usingRecovery ? (
              <>
                <input
                  type="text"
                  required
                  value={recoveryInput}
                  onChange={(e) => setRecoveryInput(e.target.value)}
                  placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                  className="w-full px-3.5 py-3 rounded-2xl font-mono text-[13.5px] uppercase text-center outline-none focus:ring-2 focus:ring-emerald-500/50"
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                <input
                  type="password"
                  required
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Nueva frase maestra (mín. 8 chars)"
                  className="w-full px-4 py-3 rounded-2xl text-[14.5px] outline-none focus:ring-2 focus:ring-emerald-500/50"
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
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
                  className="w-full px-4 pr-11 py-3 rounded-2xl text-[14.5px] outline-none focus:ring-2 focus:ring-emerald-500/50"
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-50 cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            )}

            <label
              className="flex items-start gap-2.5 px-3 py-2.5 rounded-2xl cursor-pointer text-[12.5px] leading-snug"
              style={{ background: 'var(--bg-surface-elevated)', color: 'var(--text-secondary)' }}
            >
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-emerald-500 shrink-0"
              />
              <span>
                Recordar este dispositivo
                <span className="block text-[11px] opacity-75">
                  No volverá a pedir la frase maestra en este navegador.
                </span>
              </span>
            </label>

            {error && <p className="text-[12.5px] text-rose-400 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl font-bold text-[15px] cursor-pointer active:scale-[0.98] transition-transform bg-emerald-500 text-zinc-950 disabled:opacity-60"
            >
              {busy
                ? 'Descifrando...'
                : usingRecovery
                  ? 'Recuperar y cambiar frase'
                  : 'Desbloquear bóveda'}
            </button>

            <div className="flex items-center justify-between pt-1 text-[12px]">
              <button
                type="button"
                onClick={() => {
                  setUsingRecovery((v) => !v)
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
          </form>
        )}
      </motion.div>
    </div>
  )
}
