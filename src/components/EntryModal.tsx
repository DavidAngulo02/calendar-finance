import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import {
  Bell,
  Camera,
  ChevronDown,
  Copy,
  Mic,
  MicOff,
  PiggyBank,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import type {
  BillingCycle,
  CurrencyCode,
  EntryKind,
  IconType,
  SubscriptionEntry,
  VaultSettings,
} from '../types'
import {
  BRAND_CATALOG,
  CATEGORIES,
  EMOJI_PRESETS,
  INCOME_CATEGORIES,
  INCOME_EMOJI_PRESETS,
  QUICK_EMOJIS,
  TILE_COLORS,
} from '../data/catalog'
import { hybridAiService, type ParsedQuickEntry } from '../core'
import { CURRENCY_CONFIG, CYCLE_LABELS, toDateStr } from '../lib/dates'
import { hapticSuccess, hapticTap } from '../lib/haptics'
import { EntryIcon } from './EntryIcon'
import { ToggleSwitch } from './ui'

interface EntryModalProps {
  open: boolean
  initialEntry: SubscriptionEntry | null
  defaultDateStr?: string | null
  defaultKind?: EntryKind
  defaultCurrency: CurrencyCode
  defaultReminderDays: number
  vaultSettings?: Partial<VaultSettings>
  autoFocusQuickAdd?: boolean
  onClose: () => void
  onSave: (entry: SubscriptionEntry) => void
  onDelete?: (entryId: string) => void
  onDuplicate?: (entry: SubscriptionEntry) => void
}

export const EntryModal: React.FC<EntryModalProps> = ({
  open,
  initialEntry,
  defaultDateStr,
  defaultKind = 'subscription',
  defaultCurrency,
  defaultReminderDays,
  vaultSettings,
  autoFocusQuickAdd = false,
  onClose,
  onSave,
  onDelete,
  onDuplicate,
}) => {
  const dragControls = useDragControls()
  const quickInputId = useId()
  const quickInputRef = useRef<HTMLInputElement>(null)
  const receiptInputRef = useRef<HTMLInputElement>(null)
  const stopVoiceRef = useRef<(() => void) | null>(null)
  const [kind, setKind] = useState<EntryKind>(defaultKind)
  const [iconType, setIconType] = useState<IconType>(defaultKind === 'subscription' ? 'brand' : 'emoji')
  const [iconKey, setIconKey] = useState<string>(defaultKind === 'income' ? '💼' : defaultKind === 'expense' ? '🏠' : 'spotify')
  const [color, setColor] = useState<string>(defaultKind === 'income' ? '#10B981' : defaultKind === 'expense' ? '#6366F1' : '#1DB954')
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency)
  const [cycle, setCycle] = useState<BillingCycle>('monthly')
  const [startDate, setStartDate] = useState(toDateStr(new Date()))
  const [reminderDaysBefore, setReminderDaysBefore] = useState(defaultReminderDays)
  const [category, setCategory] = useState<string>(defaultKind === 'income' ? 'Salario' : 'Streaming')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [notes, setNotes] = useState('')
  const [addToSavings, setAddToSavings] = useState(false)
  const [markAsPaid, setMarkAsPaid] = useState(false)
  const [active, setActive] = useState(true)
  const [iconQuery, setIconQuery] = useState('')
  const [customEmoji, setCustomEmoji] = useState('')
  const [moreOpen, setMoreOpen] = useState(false)
  const [error, setError] = useState('')
  const [quickText, setQuickText] = useState('')
  const [quickBusy, setQuickBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [quickStatus, setQuickStatus] = useState<{
    message: string
    tone: 'ok' | 'info' | 'warn'
    engine?: ParsedQuickEntry['engine']
  } | null>(null)

  const speechSupported = useMemo(() => hybridAiService.isSpeechInputSupported(), [])
  const showQuickAdd = !initialEntry && vaultSettings?.aiMode !== 'off'

  const effectiveSettings = useMemo<Partial<VaultSettings>>(
    () => ({ ...vaultSettings, currency: vaultSettings?.currency ?? defaultCurrency }),
    [vaultSettings, defaultCurrency]
  )

  useEffect(() => {
    if (!open) {
      stopVoiceRef.current?.()
      stopVoiceRef.current = null
      setListening(false)
      return
    }
    setError('')
    setIconQuery('')
    setCustomEmoji('')
    setMoreOpen(false)
    setQuickText('')
    setQuickBusy(false)
    setQuickStatus(null)

    if (initialEntry) {
      setKind(initialEntry.kind)
      setIconType(initialEntry.iconType)
      setIconKey(initialEntry.iconKey)
      setColor(initialEntry.color)
      setTitle(initialEntry.title)
      setAmount(String(initialEntry.amount))
      setCurrency(initialEntry.currency)
      setCycle(initialEntry.cycle)
      setStartDate(initialEntry.startDate)
      setReminderDaysBefore(initialEntry.reminderDaysBefore)
      setCategory(initialEntry.category)
      setPaymentMethod(initialEntry.paymentMethod ?? '')
      setNotes(initialEntry.notes)
      setAddToSavings(Boolean(initialEntry.addToSavings))
      setMarkAsPaid(
        initialEntry.cycle === 'once'
          ? initialEntry.paidDates.includes(initialEntry.startDate)
          : false
      )
      setActive(initialEntry.active)
    } else {
      setKind(defaultKind)
      if (defaultKind === 'income') {
        setIconType('emoji')
        setIconKey('💼')
        setColor('#10B981')
        setCategory('Salario')
      } else if (defaultKind === 'expense') {
        setIconType('emoji')
        setIconKey('🏠')
        setColor('#6366F1')
        setCategory('Hogar & Servicios')
      } else {
        setIconType('brand')
        setIconKey('spotify')
        setColor('#1DB954')
        setCategory('Streaming')
      }
      const nextDate = defaultDateStr || toDateStr(new Date())
      setTitle('')
      setAmount('')
      setCurrency(defaultCurrency)
      setCycle('monthly')
      setStartDate(nextDate)
      setReminderDaysBefore(defaultReminderDays)
      setPaymentMethod('')
      setNotes('')
      setAddToSavings(false)
      setMarkAsPaid(nextDate <= toDateStr(new Date()))
      setActive(true)
    }
    if (open && !initialEntry && autoFocusQuickAdd) {
      window.setTimeout(() => quickInputRef.current?.focus(), 180)
    }
  }, [open, initialEntry, defaultDateStr, defaultKind, defaultCurrency, defaultReminderDays, autoFocusQuickAdd])

  const applyParsedQuickEntry = (parsed: ParsedQuickEntry) => {
    setKind(parsed.kind)
    setIconType(parsed.iconType)
    setIconKey(parsed.iconKey)
    setColor(parsed.color)
    setTitle(parsed.title)
    if (parsed.amount !== null) setAmount(String(parsed.amount))
    if (parsed.currency) setCurrency(parsed.currency)
    setCycle(parsed.cycle)
    setStartDate(parsed.startDate)
    setCategory(parsed.category)
    setMarkAsPaid(parsed.markAsPaid)
    setAddToSavings(parsed.addToSavings)
    if (parsed.notes) setNotes(parsed.notes)
    setError('')

    const engineLabel =
      parsed.engine === 'chrome-local'
        ? 'Chrome IA local'
        : parsed.engine === 'local-ocr'
          ? 'OCR local'
          : 'Motor local'
    const amountPreview = parsed.amount !== null ? ` · $${parsed.amount}` : ''
    const paidTag = parsed.cycle === 'once' && parsed.markAsPaid ? ' · Ya pagado' : ''
    setQuickStatus({
      tone: 'ok',
      engine: parsed.engine,
      message: `${engineLabel}: ${parsed.title}${amountPreview} · ${CYCLE_LABELS[parsed.cycle]}${paidTag}`,
    })
  }

  const handleQuickParse = async (overrideText?: string) => {
    const raw = (overrideText ?? quickText).trim()
    if (!raw || quickBusy) return
    hapticTap()
    setQuickBusy(true)
    try {
      const parsed = await hybridAiService.parseQuickText(raw, effectiveSettings)
      applyParsedQuickEntry(parsed)
      hapticSuccess()
    } finally {
      setQuickBusy(false)
    }
  }

  const handleToggleVoice = () => {
    if (listening) {
      stopVoiceRef.current?.()
      stopVoiceRef.current = null
      setListening(false)
      return
    }
    hapticTap()
    setQuickStatus({ tone: 'info', message: 'Escuchando en español… dicta monto, nombre y frecuencia.' })
    setListening(true)
    let latestTranscript = ''
    const stop = hybridAiService.startVoiceCapture({
      onTranscript: (transcript, isFinal) => {
        latestTranscript = transcript
        setQuickText(transcript)
        if (isFinal && transcript.trim()) {
          handleQuickParse(transcript).catch(() => {})
        }
      },
      onError: (msg) => {
        setListening(false)
        setQuickStatus({ tone: 'warn', message: msg })
      },
      onEnd: () => {
        setListening(false)
        stopVoiceRef.current = null
        if (latestTranscript.trim()) {
          setQuickText(latestTranscript)
        }
      },
    })
    if (!stop) {
      setListening(false)
      setQuickStatus({ tone: 'warn', message: 'Tu navegador no soporta dictado por voz.' })
    } else {
      stopVoiceRef.current = stop
    }
  }

  const handleReceiptSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || quickBusy) return
    hapticTap()
    setQuickBusy(true)
    setQuickStatus({ tone: 'info', message: 'Preparando ticket en tu dispositivo…' })
    try {
      const result = await hybridAiService.parseReceiptImage(
        file,
        effectiveSettings,
        (statusText) => setQuickStatus({ tone: 'info', message: statusText })
      )
      if (result.entry) {
        applyParsedQuickEntry(result.entry)
        hapticSuccess()
      } else {
        setQuickStatus({
          tone: 'warn',
          message: result.message || 'No se pudo extraer el movimiento de la imagen.',
        })
      }
    } catch (err) {
      setQuickStatus({
        tone: 'warn',
        message: err instanceof Error ? err.message : 'Error leyendo la imagen.',
      })
    } finally {
      setQuickBusy(false)
    }
  }

  const isIncome = kind === 'income'
  const categoryOptions = useMemo(
    () => (isIncome ? [...INCOME_CATEGORIES] : [...CATEGORIES]),
    [isIncome]
  )

  const filteredBrands = useMemo(() => {
    const q = iconQuery.trim().toLowerCase()
    if (!q) return BRAND_CATALOG
    return BRAND_CATALOG.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.keywords.some((k) => k.includes(q))
    )
  }, [iconQuery])

  const filteredEmojis = useMemo(() => {
    const pool = isIncome ? INCOME_EMOJI_PRESETS : EMOJI_PRESETS
    const q = iconQuery.trim().toLowerCase()
    if (!q) return pool
    return pool.filter(
      (e) =>
        e.label.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.emoji.includes(q)
    )
  }, [iconQuery, isIncome])

  const moreSummary = useMemo(() => {
    const parts = [category]
    parts.push(reminderDaysBefore === 0 ? 'mismo día' : `${reminderDaysBefore}d antes`)
    if (paymentMethod.trim()) parts.push(paymentMethod.trim())
    if (notes.trim()) parts.push('con notas')
    if (initialEntry && !active) parts.push('pausada')
    return parts.join(' · ')
  }, [category, reminderDaysBefore, paymentMethod, notes, initialEntry, active])

  const selectBrand = (brandId: string) => {
    const brand = BRAND_CATALOG.find((b) => b.id === brandId)
    if (!brand) return
    setIconType('brand')
    setIconKey(brand.id)
    setColor(brand.color)
    setCategory(brand.category)
    setKind('subscription')
    if (!initialEntry) {
      setTitle(brand.name)
      if (!amount && brand.defaultAmount) setAmount(String(brand.defaultAmount))
      if (brand.defaultCycle) setCycle(brand.defaultCycle)
    }
  }

  const selectEmojiPreset = (
    emoji: string,
    presetColor: string,
    label?: string,
    cat?: string,
    defKind?: EntryKind
  ) => {
    setIconType('emoji')
    setIconKey(emoji)
    setColor(presetColor)
    if (cat) setCategory(cat)
    if (defKind) setKind(defKind)
    if (!initialEntry && label && !title.trim()) setTitle(label)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const cleanTitle = title.trim()
    const numAmount = Number(amount.replace(',', '.'))
    if (!cleanTitle) {
      setError('Escribe un nombre para el pago.')
      return
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Ingresa un monto válido mayor a 0.')
      return
    }

    const now = new Date().toISOString()
    const basePaidDates = initialEntry?.paidDates ?? []
    const nextPaidDates =
      cycle === 'once'
        ? markAsPaid
          ? Array.from(new Set([...basePaidDates, startDate]))
          : basePaidDates.filter((d) => d !== startDate)
        : basePaidDates

    const entry: SubscriptionEntry = {
      id: initialEntry?.id ?? crypto.randomUUID(),
      title: cleanTitle,
      amount: Math.round(numAmount * 100) / 100,
      currency,
      kind,
      iconType,
      iconKey,
      color,
      cycle,
      startDate,
      reminderDaysBefore,
      category,
      paymentMethod: paymentMethod.trim() || undefined,
      notes: notes.trim(),
      paidDates: nextPaidDates,
      paymentHistory: initialEntry?.paymentHistory ?? {},
      ...(kind === 'income' ? { addToSavings } : {}),
      active,
      createdAt: initialEntry?.createdAt ?? now,
      updatedAt: now,
    }
    onSave(entry)
    onClose()
  }

  const handleDuplicate = () => {
    if (!initialEntry || !onDuplicate) return
    onDuplicate(initialEntry)
    onClose()
  }

  const handleDelete = () => {
    if (!initialEntry || !onDelete) return
    onDelete(initialEntry.id)
    onClose()
  }

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={initialEntry ? 'Editar movimiento' : 'Nuevo movimiento'}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.65 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 550) {
                onClose()
              }
            }}
            className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[500px] max-h-[92dvh] flex flex-col rounded-t-[32px] overflow-hidden shadow-2xl"
            style={{
              background: 'var(--bg-surface)',
              borderTop: '1px solid var(--border-strong)',
            }}
          >
            {/* Header fijo (también zona de arrastre para cerrar) */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="touch-none cursor-grab active:cursor-grabbing px-5 pt-3 pb-3 border-b shrink-0"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="w-10 h-1.5 rounded-full mx-auto mb-3 opacity-25 bg-current" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <EntryIcon iconType={iconType} iconKey={iconKey} color={color} size="lg" />
                  <div>
                    <h2 className="text-[18px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                      {initialEntry
                        ? isIncome
                          ? 'Editar ingreso'
                          : 'Editar pago'
                        : isIncome
                          ? 'Nuevo ingreso'
                          : 'Nuevo pago'}
                    </h2>
                    <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                      Se cifrará con AES-256-GCM en tu dispositivo
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar formulario"
                  className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X className="w-4.5 h-4.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Formulario: cuerpo con scroll + footer fijo */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto overflow-x-hidden sheet-scroll px-5 py-4 space-y-4">
                {showQuickAdd && (
                  <div
                    className="rounded-2xl p-3 space-y-2 border"
                    style={{
                      background: 'var(--bg-surface-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={quickInputId}
                        className="inline-flex items-center gap-1.5 text-[11.5px] font-bold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                        <span>Registro rápido inteligente</span>
                      </label>
                      <span
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                        style={{ background: 'var(--bg-pill)', color: 'var(--text-muted)' }}
                      >
                        100% local · OCR
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0">
                      <input
                        ref={quickInputRef}
                        id={quickInputId}
                        name="quickAdd"
                        type="text"
                        value={quickText}
                        onChange={(e) => setQuickText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                            e.preventDefault()
                            handleQuickParse().catch(() => {})
                          }
                        }}
                        enterKeyHint="done"
                        placeholder="Ej. ayer gasté 380 en tienda pago único"
                        className="flex-1 min-w-0 h-[44px] px-3 rounded-xl text-[13.5px] outline-none"
                        style={{
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                      {speechSupported && (
                        <button
                          type="button"
                          onClick={handleToggleVoice}
                          aria-label={listening ? 'Detener dictado por voz' : 'Dictar movimiento por voz'}
                          aria-pressed={listening}
                          className={`w-[44px] h-[44px] rounded-xl shrink-0 flex items-center justify-center cursor-pointer transition-colors ${
                            listening ? 'bg-rose-500/20 text-rose-400' : ''
                          }`}
                          style={
                            listening
                              ? undefined
                              : { background: 'var(--bg-pill)', color: 'var(--text-primary)' }
                          }
                        >
                          {listening ? <MicOff className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={quickBusy}
                        onClick={() => receiptInputRef.current?.click()}
                        aria-label="Escanear ticket o captura de pago"
                        className="w-[44px] h-[44px] rounded-xl shrink-0 flex items-center justify-center cursor-pointer disabled:opacity-50"
                        style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
                      >
                        <Camera className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <input
                        ref={receiptInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleReceiptSelected}
                        className="sr-only"
                        tabIndex={-1}
                        aria-hidden="true"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] truncate" style={{ color: 'var(--text-muted)' }}>
                        Escribe, dicta o sube foto de ticket
                      </span>
                      <button
                        type="button"
                        disabled={!quickText.trim() || quickBusy}
                        onClick={() => handleQuickParse()}
                        className="px-3 py-1.5 rounded-xl text-[11.5px] font-bold cursor-pointer disabled:opacity-40 shrink-0 transition-opacity"
                        style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        {quickBusy ? 'Analizando…' : 'Autocompletar'}
                      </button>
                    </div>

                    {quickStatus && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`rounded-xl px-2.5 py-2 text-[11.5px] leading-snug ${
                          quickStatus.tone === 'warn'
                            ? 'bg-amber-500/12 text-amber-500'
                            : quickStatus.tone === 'ok'
                              ? 'bg-emerald-500/12 text-emerald-400'
                              : ''
                        }`}
                        style={
                          quickStatus.tone === 'info'
                            ? { background: 'var(--bg-pill)', color: 'var(--text-secondary)' }
                            : undefined
                        }
                      >
                        {quickStatus.message}
                      </div>
                    )}
                  </div>
                )}

                {/* Selector de tipo */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl" style={{ background: 'var(--bg-pill)' }}>
                  {(['subscription', 'expense', 'income'] as EntryKind[]).map((k) => {
                    const activeKind = kind === k
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          setKind(k)
                          if (k === 'subscription') {
                            setIconType('brand')
                            if (iconType !== 'brand') {
                              setIconKey('spotify')
                              setColor('#1DB954')
                            }
                            if ((INCOME_CATEGORIES as readonly string[]).includes(category)) {
                              setCategory('Streaming')
                            }
                          } else if (k === 'expense') {
                            setIconType('emoji')
                            if (iconType === 'brand' || kind === 'income') {
                              setIconKey('🏠')
                              setColor('#6366F1')
                            }
                            if ((INCOME_CATEGORIES as readonly string[]).includes(category)) {
                              setCategory('Hogar & Servicios')
                            }
                          } else {
                            setIconType('emoji')
                            setIconKey('💼')
                            setColor('#10B981')
                            if (!(INCOME_CATEGORIES as readonly string[]).includes(category)) {
                              setCategory('Salario')
                            }
                          }
                        }}
                        className={`py-2 px-1.5 rounded-xl text-[12.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          activeKind
                            ? k === 'income'
                              ? 'bg-emerald-500 text-zinc-950 shadow-sm'
                              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {k === 'subscription' ? 'Suscripción' : k === 'expense' ? 'Gasto' : 'Ingreso'}
                      </button>
                    )
                  })}
                </div>

                {/* Selector visual de Ícono o Emoji */}
                <div
                  className="rounded-2xl p-3 space-y-2.5"
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 min-w-0">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-45" />
                      <input
                        type="text"
                        value={iconQuery}
                        onChange={(e) => setIconQuery(e.target.value)}
                        placeholder={
                          iconType === 'brand'
                            ? 'Buscar Netflix, Spotify, ChatGPT...'
                            : isIncome
                              ? 'Buscar salario, freelance, bono...'
                              : 'Buscar renta, gym, luz, súper...'
                        }
                        className="w-full pl-8 pr-7 py-1.5 rounded-xl text-[13px] outline-none"
                        style={{
                          background: 'var(--bg-pill)',
                          color: 'var(--text-primary)',
                        }}
                      />
                      {iconQuery && (
                        <button
                          type="button"
                          onClick={() => setIconQuery('')}
                          aria-label="Limpiar búsqueda de ícono"
                          className="absolute right-2 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIconType(iconType === 'brand' ? 'emoji' : 'brand')}
                      className="px-2.5 py-1.5 rounded-xl text-[12px] font-semibold shrink-0 cursor-pointer"
                      style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
                    >
                      {iconType === 'brand' ? 'Ver emojis' : 'Ver marcas'}
                    </button>
                  </div>

                  {iconType === 'brand' ? (
                    <div className="grid grid-cols-6 sm:grid-cols-7 gap-2 max-h-[156px] overflow-y-auto py-0.5">
                      {filteredBrands.map((b) => {
                        const selected = iconType === 'brand' && iconKey === b.id
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => selectBrand(b.id)}
                            title={b.name}
                            className={`flex flex-col items-center gap-1 p-1 rounded-xl cursor-pointer transition-transform active:scale-90 ${
                              selected ? 'ring-2 ring-emerald-400 bg-emerald-500/10' : 'hover:bg-black/5 dark:hover:bg-white/5'
                            }`}
                          >
                            <EntryIcon iconType="brand" iconKey={b.id} color={b.color} size="md" showShadow={false} />
                            <span className="text-[9.5px] truncate w-full text-center" style={{ color: 'var(--text-secondary)' }}>
                              {b.id === 'appletv' ? 'TV+' : b.id === 'applemusic' ? 'Music' : b.name.split(' ')[0]}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-[126px] overflow-y-auto">
                        {filteredEmojis.map((ep) => {
                          const selected = iconKey === ep.emoji
                          return (
                            <button
                              key={ep.emoji + ep.label}
                              type="button"
                              onClick={() =>
                                selectEmojiPreset(ep.emoji, ep.color, ep.label, ep.category, ep.defaultKind)
                              }
                              title={ep.label}
                              className={`h-10 rounded-xl flex items-center justify-center text-[20px] cursor-pointer active:scale-90 transition-transform ${
                                selected ? 'ring-2 ring-emerald-400 bg-emerald-500/15' : 'hover:bg-black/5 dark:hover:bg-white/10'
                              }`}
                            >
                              {ep.emoji}
                            </button>
                          )
                        })}
                      </div>

                      {/* Fila rápida de emojis extra + input libre */}
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        <input
                          type="text"
                          value={customEmoji}
                          onChange={(e) => {
                            const val = e.target.value
                            setCustomEmoji(val)
                            const trimmed = [...val.trim()][0]
                            if (trimmed) {
                              setIconType('emoji')
                              setIconKey(trimmed)
                            }
                          }}
                          placeholder="😀"
                          maxLength={4}
                          className="w-11 h-8 rounded-lg text-center text-[17px] shrink-0 outline-none"
                          style={{ background: 'var(--bg-pill)', color: 'var(--text-primary)' }}
                        />
                        {QUICK_EMOJIS.slice(0, 16).map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => {
                              setIconType('emoji')
                              setIconKey(em)
                            }}
                            className="w-8 h-8 rounded-lg shrink-0 text-[16px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                          >
                            {em}
                          </button>
                        ))}
                      </div>

                      {/* Colores de fondo */}
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1.5 px-1">
                        {TILE_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setColor(hex)}
                            className={`w-6 h-6 aspect-square rounded-full shrink-0 cursor-pointer transition-transform ${
                              color === hex ? 'scale-110 outline-2 outline-white outline-offset-2' : ''
                            }`}
                            style={{ background: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Nombre y Monto */}
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Nombre
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={
                        isIncome
                          ? 'Ej. Salario, Freelance, Rendimientos...'
                          : 'Ej. Spotify Duo, Renta, Internet...'
                      }
                      className="w-full px-3.5 py-2.5 rounded-2xl text-[15px] font-medium outline-none focus:ring-2 focus:ring-emerald-500/50"
                      style={{
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2.5">
                    <div className="min-w-0">
                      <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                        {isIncome ? 'Monto a recibir' : 'Monto'}
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full min-w-0 max-w-full h-[44px] px-3.5 rounded-2xl text-[16px] font-bold tabular-nums outline-none focus:ring-2 focus:ring-emerald-500/50"
                        style={{
                          background: 'var(--bg-surface-elevated)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                        Moneda
                      </label>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                        className="w-full min-w-0 max-w-full h-[44px] px-2.5 rounded-2xl text-[14px] font-semibold outline-none"
                        style={{
                          background: 'var(--bg-surface-elevated)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {(Object.keys(CURRENCY_CONFIG) as CurrencyCode[]).map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Fecha y Ciclo */}
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2.5">
                  <div className="min-w-0">
                    <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                      {isIncome ? 'Fecha de cobro' : 'Fecha de pago'}
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="block w-full min-w-0 max-w-full h-[44px] appearance-none px-3 rounded-2xl text-[13.5px] font-medium outline-none"
                      style={{
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Frecuencia
                    </label>
                    <select
                      value={cycle}
                      onChange={(e) => {
                        const nextCycle = e.target.value as BillingCycle
                        setCycle(nextCycle)
                        if (nextCycle === 'once' && !initialEntry) {
                          setMarkAsPaid(startDate <= toDateStr(new Date()))
                        }
                      }}
                      className="block w-full min-w-0 max-w-full h-[44px] px-3 rounded-2xl text-[13.5px] font-medium outline-none"
                      style={{
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {(Object.keys(CYCLE_LABELS) as BillingCycle[]).map((c) => (
                        <option key={c} value={c}>
                          {isIncome && c === 'once' ? 'Ingreso único' : CYCLE_LABELS[c]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Toggle para gastos/ingresos únicos ya realizados */}
                {cycle === 'once' && (
                  <ToggleSwitch
                    checked={markAsPaid}
                    onChange={setMarkAsPaid}
                    bordered
                    compact
                    label={isIncome ? '¿Ya lo recibiste?' : '¿Ya lo pagaste?'}
                    description={
                      isIncome
                        ? 'Si ya te cayó, no aparecerá como pendiente.'
                        : 'Si ya hiciste este gasto (ayer u hoy), no aparecerá como vencido ni se descontará otra vez.'
                    }
                  />
                )}

                {/* Opciones rápidas para ingresos: único y ahorro directo */}
                {isIncome && (
                  <div
                    className="rounded-2xl p-3 space-y-2.5"
                    style={{
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        ¿Es ingreso único?
                      </span>
                      <div
                        className="inline-flex items-center p-0.5 rounded-xl gap-0.5"
                        style={{ background: 'var(--bg-pill)' }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (cycle === 'once') setCycle('biweekly')
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer transition-colors ${
                            cycle !== 'once'
                              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          Recurrente
                        </button>
                        <button
                          type="button"
                          onClick={() => setCycle('once')}
                          className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer transition-colors ${
                            cycle === 'once'
                              ? 'text-zinc-950 shadow-sm'
                              : 'text-[var(--text-secondary)]'
                          }`}
                          style={cycle === 'once' ? { background: 'var(--accent-solid)' } : undefined}
                        >
                          Único
                        </button>
                      </div>
                    </div>

                    <div className="pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                      <ToggleSwitch
                        checked={addToSavings}
                        onChange={setAddToSavings}
                        compact
                        icon={<PiggyBank className="w-4 h-4" />}
                        label="Sumar directo al ahorro"
                        description="Se aparta como extra para tu ahorro y no infla tu dinero para vivir."
                      />
                    </div>
                  </div>
                )}

                {/* Más opciones (colapsable) */}
                <div
                  className="rounded-2xl overflow-hidden"
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setMoreOpen((v) => !v)}
                    aria-expanded={moreOpen}
                    className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 opacity-65" style={{ color: 'var(--text-secondary)' }} />
                      <span className="text-[13px] font-semibold shrink-0" style={{ color: 'var(--text-primary)' }}>
                        Más opciones
                      </span>
                      {!moreOpen && (
                        <span className="text-[11.5px] truncate" style={{ color: 'var(--text-muted)' }}>
                          {moreSummary}
                        </span>
                      )}
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${moreOpen ? 'rotate-180' : ''}`}
                      style={{ color: 'var(--text-muted)' }}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {moreOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <div className="px-3.5 pb-3.5 pt-1 space-y-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                          {/* Categoría y Recordatorio */}
                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                                Categoría
                              </label>
                              <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl text-[13.5px] outline-none"
                                style={{
                                  background: 'var(--bg-surface)',
                                  border: '1px solid var(--border-subtle)',
                                  color: 'var(--text-primary)',
                                }}
                              >
                                {categoryOptions.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {cat}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[12px] font-medium mb-1 flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                                <Bell className="w-3 h-3" /> Recordatorio
                              </label>
                              <select
                                value={reminderDaysBefore}
                                onChange={(e) => setReminderDaysBefore(Number(e.target.value))}
                                className="w-full px-3 py-2 rounded-xl text-[13.5px] outline-none"
                                style={{
                                  background: 'var(--bg-surface)',
                                  border: '1px solid var(--border-subtle)',
                                  color: 'var(--text-primary)',
                                }}
                              >
                                <option value={0}>El mismo día</option>
                                <option value={1}>1 día antes</option>
                                <option value={2}>2 días antes</option>
                                <option value={3}>3 días antes</option>
                                <option value={7}>1 semana antes</option>
                              </select>
                            </div>
                          </div>

                          {/* Método de pago y Notas */}
                          <div className="grid grid-cols-1 gap-2.5">
                            <input
                              type="text"
                              value={paymentMethod}
                              onChange={(e) => setPaymentMethod(e.target.value)}
                              placeholder={
                                isIncome
                                  ? 'Cuenta destino (opcional, ej. Nómina, Transferencia)'
                                  : 'Método de pago (opcional, ej. Tarjeta ••4242)'
                              }
                              className="w-full px-3.5 py-2 rounded-xl text-[13.5px] outline-none"
                              style={{
                                background: 'var(--bg-surface)',
                                border: '1px solid var(--border-subtle)',
                                color: 'var(--text-primary)',
                              }}
                            />
                            <textarea
                              value={notes}
                              onChange={(e) => setNotes(e.target.value)}
                              rows={2}
                              placeholder="Notas privadas (cifradas E2EE)..."
                              className="w-full px-3.5 py-2 rounded-xl text-[13.5px] outline-none resize-none"
                              style={{
                                background: 'var(--bg-surface)',
                                border: '1px solid var(--border-subtle)',
                                color: 'var(--text-primary)',
                              }}
                            />
                          </div>

                          {/* Estado activo al editar */}
                          {initialEntry && (
                            <label
                              className="flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer"
                              style={{ background: 'var(--bg-surface)' }}
                            >
                              <span className="text-[13.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
                                {isIncome ? 'Ingreso activo' : 'Suscripción activa'}
                              </span>
                              <input
                                type="checkbox"
                                checked={active}
                                onChange={(e) => setActive(e.target.checked)}
                                className="w-4.5 h-4.5 accent-emerald-500 cursor-pointer"
                              />
                            </label>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {error && (
                  <p className="text-[13px] font-medium text-rose-400 px-1">{error}</p>
                )}
              </div>

              {/* Footer fijo */}
              <div
                className="shrink-0 px-5 pt-3 pb-safe border-t flex items-center gap-2"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {initialEntry && onDelete && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    aria-label="Eliminar pago"
                    title="Eliminar (puedes deshacer)"
                    className="w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center cursor-pointer transition-colors bg-rose-500/12 text-rose-400 hover:bg-rose-500/20 active:scale-95"
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </button>
                )}

                {initialEntry && onDuplicate && (
                  <button
                    type="button"
                    onClick={handleDuplicate}
                    aria-label="Duplicar pago"
                    title="Duplicar registro"
                    className="w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10 active:scale-95"
                    style={{
                      background: 'var(--bg-pill)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Copy className="w-4.5 h-4.5" />
                  </button>
                )}

                <button
                  type="submit"
                  className="flex-1 h-12 rounded-2xl font-bold text-[15px] cursor-pointer active:scale-[0.98] transition-transform bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/20"
                >
                  {initialEntry ? 'Guardar cambios' : 'Guardar cifrado'}
                </button>
              </div>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
