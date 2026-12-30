import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, CalendarDays, ChevronDown, ListChecks, ListFilter, Lock, Plus, Search, ShieldCheck, Wallet } from 'lucide-react'
import type { AppTab, CalendarFilter, EntryKind, OccurrenceItem, SortMode, SubscriptionEntry } from './types'
import { APP_CONFIG, SubscriptionModel, currencyService, recurrenceEngine, savingsPlannerService } from './core'
import { sumLifestyleBudget, toLocalDateStr } from './lib/format'
import { hapticSuccess, hapticTap } from './lib/haptics'
import { useVault } from './hooks/useVault'
import { AuthGate } from './components/AuthGate'
import { AnimatedCounter } from './components/AnimatedCounter'
import { SpiralCalendar } from './components/SpiralCalendar'
import { UpcomingList } from './components/UpcomingList'
import { DayDetailSheet } from './components/DayDetailSheet'
import { EntryModal } from './components/EntryModal'
import { UndoToast, type UndoToastState } from './components/UndoToast'
import { InfoTip } from './components/InfoTip'

const AllEntriesView = lazy(() =>
  import('./components/AllEntriesView').then((m) => ({ default: m.AllEntriesView }))
)
const StatsView = lazy(() =>
  import('./components/StatsView').then((m) => ({ default: m.StatsView }))
)
const VaultSettingsView = lazy(() =>
  import('./components/VaultSettingsView').then((m) => ({ default: m.VaultSettingsView }))
)
const MoneySplitterSheet = lazy(() =>
  import('./components/MoneySplitterSheet').then((m) => ({ default: m.MoneySplitterSheet }))
)

export function App() {
  const {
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
  } = useVault()

  const [tab, setTab] = useState<AppTab>('calendar')
  const now = useMemo(() => new Date(), [])
  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())
  const [flipDirection, setFlipDirection] = useState(1)
  const [sortMode, setSortMode] = useState<SortMode>('date')
  const [hidePaid, setHidePaid] = useState(false)
  const [calendarFilter, setCalendarFilter] = useState<CalendarFilter>('all')
  const [savingsCardExpanded, setSavingsCardExpanded] = useState(true)
  const [hasUnseenVersion, setHasUnseenVersion] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(APP_CONFIG.storageKeys.lastSeenVersion) !== APP_CONFIG.version
    } catch {
      return false
    }
  })
  const [toast, setToast] = useState<UndoToastState | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const toastSeqRef = useRef(0)
  const shortcutHandledRef = useRef(false)

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
      toastTimerRef.current = null
    }
    setToast(null)
  }, [])

  const showToast = useCallback(
    (message: string, onUndo?: () => void, actionLabel = 'Deshacer') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current)
      }
      toastSeqRef.current += 1
      setToast({ id: toastSeqRef.current, message, onUndo, actionLabel })
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null)
        toastTimerRef.current = null
      }, 4800)
    },
    []
  )

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const handleTogglePaid = useCallback(
    async (entryId: string, dateStr: string) => {
      const target = entries.find((e) => e.id === entryId)
      if (!target) return
      const wasPaid = target.paidDates.includes(dateStr)
      const isIncome = target.kind === 'income'
      if (wasPaid) hapticTap()
      else hapticSuccess()
      await togglePaid(entryId, dateStr)
      showToast(
        wasPaid
          ? `Pendiente: ${target.title}`
          : `${isIncome ? 'Recibido' : 'Pagado'}: ${target.title}`,
        () => {
          saveEntry(target).catch(() => {})
        }
      )
    },
    [entries, togglePaid, saveEntry, showToast]
  )

  const handleSetOccurrenceAmount = useCallback(
    async (entryId: string, dateStr: string, amount: number | null, markPaid?: boolean) => {
      const target = entries.find((e) => e.id === entryId)
      if (!target) return
      await setOccurrenceAmount(entryId, dateStr, amount, markPaid)
      const message =
        amount === null
          ? `Monto restaurado: ${target.title}`
          : `Monto real guardado: ${recurrenceEngine.formatMoney(amount, target.currency)}`
      showToast(message, () => {
        saveEntry(target).catch(() => {})
      })
    },
    [entries, setOccurrenceAmount, saveEntry, showToast]
  )

  const handleMarkAllPaid = useCallback(
    async (dateStr: string, unpaidItems: OccurrenceItem[]) => {
      const snapshots = unpaidItems.map((o) => o.entry)
      for (const item of snapshots) {
        const updated = new SubscriptionModel(item).togglePaid(dateStr).toJSON()
        await saveEntry(updated)
      }
      showToast(
        `Marcaste ${snapshots.length} ${snapshots.length === 1 ? 'pago' : 'pagos'} como pagados`,
        () => {
          Promise.all(snapshots.map((snap) => saveEntry(snap))).catch(() => {})
        }
      )
    },
    [saveEntry, showToast]
  )

  const [splitterOpen, setSplitterOpen] = useState(false)

  const handleSaveBalance = useCallback(
    (balance: number | undefined) => {
      updateSettings({
        currentBalance: balance,
        currentBalanceUpdatedAt: balance !== undefined ? new Date().toISOString() : undefined,
      })
    },
    [updateSettings]
  )

  const handleMarkSplitterPaid = useCallback(
    async (items: OccurrenceItem[], totalAmount: number) => {
      const prevBalance = settings.currentBalance
      const prevUpdatedAt = settings.currentBalanceUpdatedAt
      const entrySnapshots = new Map<string, SubscriptionEntry>()
      for (const item of items) {
        if (!entrySnapshots.has(item.entry.id)) {
          entrySnapshots.set(item.entry.id, item.entry)
        }
      }
      // Agrupamos por entry.id por si un mismo gasto quincenal tiene 2 fechas marcadas
      const byEntry = new Map<string, { entry: SubscriptionEntry; dates: string[] }>()
      for (const item of items) {
        const existing = byEntry.get(item.entry.id)
        if (existing) {
          existing.dates.push(item.dateStr)
        } else {
          byEntry.set(item.entry.id, { entry: item.entry, dates: [item.dateStr] })
        }
      }
      for (const { entry, dates } of byEntry.values()) {
        let updated = entry
        for (const d of dates) {
          if (!updated.paidDates.includes(d)) {
            updated = new SubscriptionModel(updated).togglePaid(d).toJSON()
          }
        }
        await saveEntry(updated)
      }
      showToast(
        `Pagaste ${items.length} (${recurrenceEngine.formatMoney(totalAmount, settings.currency)}) y se descontó de tu saldo`,
        () => {
          Promise.all(
            Array.from(entrySnapshots.values()).map((snap) => saveEntry(snap))
          ).catch(() => {})
          updateSettings({
            currentBalance: prevBalance,
            currentBalanceUpdatedAt: prevUpdatedAt,
          })
        }
      )
    },
    [settings.currentBalance, settings.currentBalanceUpdatedAt, settings.currency, saveEntry, updateSettings, showToast]
  )

  const handleFreshStart = useCallback(
    async (opts: {
      newBalance?: number
      resetSavingsStartToToday: boolean
      clearPastOnceEntries: boolean
    }) => {
      const prevBalance = settings.currentBalance
      const prevUpdatedAt = settings.currentBalanceUpdatedAt
      const prevSavingsStart = settings.savingsStartDate
      const todayStr = toLocalDateStr()

      const removedEntries = opts.clearPastOnceEntries
        ? entries.filter((e) => e.cycle === 'once' && e.startDate < todayStr)
        : []

      updateSettings({
        currentBalance: opts.newBalance,
        currentBalanceUpdatedAt: opts.newBalance !== undefined ? new Date().toISOString() : undefined,
        ...(opts.resetSavingsStartToToday ? { savingsStartDate: todayStr } : {}),
      })

      for (const entry of removedEntries) {
        await deleteEntry(entry.id)
      }

      showToast(
        removedEntries.length > 0
          ? `Reinicio listo (${removedEntries.length} únicos limpios). Pagos fijos intactos.`
          : 'Reinicio listo. Tus pagos recurrentes siguen intactos.',
        () => {
          updateSettings({
            currentBalance: prevBalance,
            currentBalanceUpdatedAt: prevUpdatedAt,
            savingsStartDate: prevSavingsStart,
          })
          if (removedEntries.length > 0) {
            Promise.all(removedEntries.map((snap) => saveEntry(snap))).catch(() => {})
          }
        }
      )
    },
    [
      settings.currentBalance,
      settings.currentBalanceUpdatedAt,
      settings.savingsStartDate,
      entries,
      updateSettings,
      deleteEntry,
      saveEntry,
      showToast,
    ]
  )

  const handleToggleActive = useCallback(
    async (entryId: string) => {
      const target = entries.find((e) => e.id === entryId)
      if (!target) return
      const wasActive = target.active
      await toggleActive(entryId)
      showToast(
        wasActive ? `Pausaste ${target.title}` : `Reanudaste ${target.title}`,
        () => {
          toggleActive(entryId).catch(() => {})
        }
      )
    },
    [entries, toggleActive, showToast]
  )

  const handleDeleteEntry = useCallback(
    async (entryId: string) => {
      const target = entries.find((e) => e.id === entryId)
      if (!target) return
      await deleteEntry(entryId)
      showToast(`Eliminaste ${target.title}`, () => {
        saveEntry(target).catch(() => {})
      })
    },
    [entries, deleteEntry, saveEntry, showToast]
  )

  const handleDuplicateEntry = useCallback(
    async (entry: SubscriptionEntry) => {
      const nowIso = new Date().toISOString()
      const duplicate: SubscriptionEntry = {
        ...entry,
        id: crypto.randomUUID(),
        title: `${entry.title} (copia)`,
        paidDates: [],
        paymentHistory: {},
        createdAt: nowIso,
        updatedAt: nowIso,
      }
      await saveEntry(duplicate)
      showToast(`Duplicaste ${entry.title}`, () => {
        deleteEntry(duplicate.id).catch(() => {})
      })
    },
    [saveEntry, deleteEntry, showToast]
  )

  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null)
  const [entryModalOpen, setEntryModalOpen] = useState(false)
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null)
  const [newEntryDefaultDate, setNewEntryDefaultDate] = useState<string | null>(null)
  const [newEntryDefaultKind, setNewEntryDefaultKind] = useState<EntryKind>('subscription')
  const [autoFocusQuickAdd, setAutoFocusQuickAdd] = useState(false)

  useEffect(() => {
    if (vault.status !== 'unlocked' || shortcutHandledRef.current) return
    shortcutHandledRef.current = true
    const params = new URLSearchParams(window.location.search)
    const tabParam = params.get('tab')
    const actionParam = params.get('action')
    let handled = false
    if (tabParam === 'stats' || tabParam === 'list' || tabParam === 'vault' || tabParam === 'calendar') {
      setTab(tabParam)
      handled = true
    }
    if (actionParam === 'quick-add') {
      setTab('calendar')
      setEditingEntryId(null)
      setNewEntryDefaultDate(null)
      setNewEntryDefaultKind('expense')
      setAutoFocusQuickAdd(true)
      setEntryModalOpen(true)
      handled = true
    } else if (actionParam === 'new-income') {
      setTab('calendar')
      setEditingEntryId(null)
      setNewEntryDefaultDate(null)
      setNewEntryDefaultKind('income')
      setAutoFocusQuickAdd(false)
      setEntryModalOpen(true)
      handled = true
    } else if (actionParam === 'new-expense') {
      setTab('calendar')
      setEditingEntryId(null)
      setNewEntryDefaultDate(null)
      setNewEntryDefaultKind('expense')
      setAutoFocusQuickAdd(false)
      setEntryModalOpen(true)
      handled = true
    }
    if (handled) {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [vault.status])

  const isCurrentMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth()

  const goPrevMonth = () => {
    setFlipDirection(-1)
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const goNextMonth = () => {
    setFlipDirection(1)
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const goToday = () => {
    const isFuture =
      viewYear > now.getFullYear() ||
      (viewYear === now.getFullYear() && viewMonth > now.getMonth())
    setFlipDirection(isFuture ? -1 : 1)
    setViewYear(now.getFullYear())
    setViewMonth(now.getMonth())
  }

  const monthOccurrences = useMemo(
    () => recurrenceEngine.getMonthOccurrences(entries, viewYear, viewMonth),
    [entries, viewYear, viewMonth]
  )

  const pendingMonthOutflows = useMemo(
    () =>
      monthOccurrences
        .filter((o) => o.entry.kind !== 'income' && !o.isPaid)
        .sort((a, b) => a.dateStr.localeCompare(b.dateStr)),
    [monthOccurrences]
  )

  const fxAmount = useCallback(
    (occ: OccurrenceItem) =>
      currencyService.convert(
        recurrenceEngine.getOccurrenceAmount(occ),
        occ.entry.currency,
        settings.currency,
        settings.exchangeRates
      ),
    [settings.currency, settings.exchangeRates]
  )

  const monthIncomeTotal = useMemo(
    () =>
      monthOccurrences
        .filter((o) => o.entry.kind === 'income')
        .reduce((s, o) => s + fxAmount(o), 0),
    [monthOccurrences, fxAmount]
  )

  const monthTotal = useMemo(
    () =>
      monthOccurrences
        .filter((o) => o.entry.kind !== 'income')
        .reduce((s, o) => s + fxAmount(o), 0),
    [monthOccurrences, fxAmount]
  )

  const monthRemaining = useMemo(
    () =>
      monthOccurrences
        .filter((o) => o.entry.kind !== 'income' && !o.isPaid)
        .reduce((s, o) => s + fxAmount(o), 0),
    [monthOccurrences, fxAmount]
  )

  const monthBalance = monthIncomeTotal - monthTotal

  const monthExtraSavings = useMemo(
    () =>
      monthOccurrences
        .filter((o) => o.entry.kind === 'income' && o.entry.addToSavings)
        .reduce((s, o) => s + recurrenceEngine.getOccurrenceAmount(o), 0),
    [monthOccurrences]
  )

  const filteredMonthOccurrences = useMemo(() => {
    if (calendarFilter === 'income') return monthOccurrences.filter((o) => o.entry.kind === 'income')
    if (calendarFilter === 'outflows') return monthOccurrences.filter((o) => o.entry.kind !== 'income')
    return monthOccurrences
  }, [monthOccurrences, calendarFilter])

  const selectedDayOccurrences = useMemo(
    () => (selectedDateStr ? filteredMonthOccurrences.filter((o) => o.dateStr === selectedDateStr) : []),
    [filteredMonthOccurrences, selectedDateStr]
  )

  const editingEntry = useMemo(
    () => (editingEntryId ? entries.find((e) => e.id === editingEntryId) ?? null : null),
    [editingEntryId, entries]
  )

  const openAddModal = (dateStr?: string, kind: EntryKind = 'subscription') => {
    setEditingEntryId(null)
    setNewEntryDefaultDate(dateStr ?? null)
    setNewEntryDefaultKind(kind)
    setEntryModalOpen(true)
  }

  const openEditModal = (entryId: string) => {
    setEditingEntryId(entryId)
    setNewEntryDefaultDate(null)
    setEntryModalOpen(true)
  }

  // Estados previos al desbloqueo
  if (vault.status === 'booting') {
    return (
      <div className="min-h-dvh app-backdrop flex items-center justify-center">
        <motion.div
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 1.4 }}
          className="flex flex-col items-center gap-3"
        >
          <ShieldCheck className="w-10 h-10 text-emerald-400" />
          <span className="text-[13px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            Iniciando bóveda cifrada...
          </span>
        </motion.div>
      </div>
    )
  }

  if (vault.status === 'needs_auth') {
    return (
      <AuthGate
        mode="needs_auth"
        initialError={authError}
        onAuthSuccess={bootstrap}
        onEnterDemo={enterDemoMode}
      />
    )
  }

  if (vault.status === 'password_recovery') {
    return (
      <AuthGate
        mode="reset_password"
        email={vault.email}
        onPasswordResetSuccess={bootstrap}
        onSignOut={signOut}
      />
    )
  }

  if (vault.status === 'needs_vault_setup') {
    return (
      <AuthGate
        mode="needs_vault_setup"
        email={vault.email}
        vaultMode={vault.mode}
        onSetupVault={setupVault}
        onSignOut={signOut}
      />
    )
  }

  if (vault.status === 'locked') {
    return (
      <AuthGate
        mode="locked"
        email={vault.email}
        userId={vault.userId}
        vaultMode={vault.mode}
        envelope={vault.envelope}
        quickUnlockMethod={vault.quickUnlockMethod}
        onUnlock={unlockVault}
        onQuickUnlock={unlockWithTrustedDevice}
        onUnlockWithRecovery={recoverVault}
        onSignOut={vault.mode === 'supabase' ? signOut : undefined}
        onResetLocalVault={vault.mode === 'local' ? resetLocalVault : undefined}
      />
    )
  }

  if (vault.recoveryKeyJustCreated) {
    return (
      <AuthGate
        mode="recovery_reveal"
        email={vault.email}
        recoveryKey={vault.recoveryKeyJustCreated}
        onConfirmRecoverySaved={dismissRecoveryKey}
      />
    )
  }

  const hasMonthIncome = monthIncomeTotal > 0
  const heroAmount = hasMonthIncome ? monthBalance : isCurrentMonth ? monthRemaining : monthTotal
  const heroSubtitle = hasMonthIncome
    ? isCurrentMonth && monthRemaining > 0
      ? `Balance del mes · Pendiente ${recurrenceEngine.formatMoney(monthRemaining, settings.currency)}`
      : `Balance ${isCurrentMonth ? 'del mes' : `de ${APP_CONFIG.monthsEs[viewMonth]}`}`
    : isCurrentMonth
      ? monthTotal === 0
        ? 'Sin movimientos este mes'
        : `Pendiente este mes · Total ${recurrenceEngine.formatMoney(monthTotal, settings.currency)}`
      : `Programado en ${APP_CONFIG.monthsEs[viewMonth]}`

  return (
    <div className="min-h-dvh app-backdrop">
      <div className="mx-auto max-w-[460px] min-h-dvh flex flex-col px-4 pt-safe pb-nav-safe">
        <header className="flex items-center justify-between pt-2 pb-4">
          {tab === 'calendar' ? (
            <button
              type="button"
              onClick={() => {
                setHidePaid((v) => {
                  const next = !v
                  showToast(next ? 'Mostrando solo pendientes' : 'Mostrando todos los movimientos')
                  return next
                })
              }}
              aria-pressed={hidePaid}
              aria-label={hidePaid ? 'Mostrar todos los movimientos' : 'Ocultar completados'}
              title={hidePaid ? 'Mostrando solo pendientes (toca para ver todos)' : 'Ocultar completados'}
              className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                hidePaid
                  ? 'text-zinc-950 shadow-sm'
                  : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              style={
                hidePaid
                  ? { background: 'var(--accent-solid)' }
                  : { background: 'var(--bg-pill)', color: 'var(--text-secondary)' }
              }
            >
              <ListFilter className="w-[17px] h-[17px]" strokeWidth={2.2} />
            </button>
          ) : tab === 'list' ? (
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center"
              title="Cifrado Zero-Knowledge activo"
              aria-label="Cifrado Zero-Knowledge activo"
              style={{ background: 'var(--bg-pill)', color: 'var(--accent)' }}
            >
              <ShieldCheck className="w-[17px] h-[17px]" strokeWidth={2.2} />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setTab('list')}
              aria-label="Buscar movimientos"
              title="Buscar movimientos"
              className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
              style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
            >
              <Search className="w-[16px] h-[16px]" strokeWidth={2.2} />
            </button>
          )}

          <div className="flex flex-col items-center">
            <h1 className="text-[16.5px] font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {tab === 'calendar'
                ? 'Balance'
                : tab === 'list'
                  ? 'Movimientos'
                  : tab === 'stats'
                    ? 'Estadísticas'
                    : 'Bóveda E2EE'}
            </h1>
            {vault.mode === 'demo' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDateStr(null)
                  signOut()
                }}
                className="mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer hover:opacity-85 transition-opacity"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                Modo demo · Salir
              </button>
            )}
            <AnimatePresence>
              {syncIndicator !== 'idle' && (
                <motion.span
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-[10.5px] font-semibold leading-none mt-0.5 text-emerald-400"
                >
                  {syncIndicator === 'encrypting' ? 'Cifrando AES-256…' : 'Guardado cifrado'}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedDateStr(null)
              lockVault()
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            title="Bloquear bóveda"
            style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
          >
            <Lock className="w-[16px] h-[16px]" strokeWidth={2.2} />
          </button>
        </header>

        <main className="flex-1">
          {tab === 'calendar' && (
            <motion.div key="tab-calendar" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="pt-1 pb-4 space-y-4">
                {/* Hero minimalista sin números duplicados */}
                <div className="text-center">
                  <div
                    className="text-[13px] font-medium inline-flex items-center justify-center gap-1"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <span>
                      {hasMonthIncome
                        ? isCurrentMonth
                          ? 'Balance del mes'
                          : `Balance de ${APP_CONFIG.monthsEs[viewMonth]}`
                        : heroSubtitle}
                    </span>
                    <InfoTip
                      title={hasMonthIncome ? 'Balance del mes' : 'Total del mes'}
                      description={
                        hasMonthIncome
                          ? 'Es lo que te queda después de tus suscripciones y gastos fijos registrados en el calendario.'
                          : 'Suma de todas tus suscripciones y gastos programados para este mes.'
                      }
                      formula={hasMonthIncome ? 'Ingresos − Egresos fijos' : undefined}
                    />
                  </div>

                  <div
                    className={`mt-1 text-[44px] sm:text-[48px] font-bold leading-none tracking-[-0.03em] tabular-nums ${
                      hasMonthIncome
                        ? monthBalance >= 0
                          ? 'text-emerald-300'
                          : 'text-rose-400'
                        : ''
                    }`}
                    style={hasMonthIncome ? undefined : { color: 'var(--text-primary)' }}
                  >
                    {hasMonthIncome && monthBalance > 0 ? '+' : ''}
                    <AnimatedCounter value={heroAmount} currency={settings.currency} />
                  </div>

                  {hasMonthIncome && (
                    <div
                      className="mt-2.5 flex items-center justify-center gap-2.5 text-[13px] font-medium tabular-nums"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <span>
                        <span className="text-emerald-400 mr-0.5">↑</span>
                        {recurrenceEngine.formatMoney(monthIncomeTotal, settings.currency)}
                      </span>
                      <span className="opacity-35">·</span>
                      <span>
                        <span className="opacity-65 mr-0.5">↓</span>
                        {recurrenceEngine.formatMoney(monthTotal, settings.currency)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Presupuesto opcional (barra delgada) */}
                {(settings.monthlyBudget ?? 0) > 0 && (() => {
                  const budget = settings.monthlyBudget ?? 0
                  const pct = Math.min(100, Math.max(0, (monthTotal / budget) * 100))
                  const rawPct = Math.round((monthTotal / budget) * 100)
                  const barColor = rawPct > 100 ? '#F43F5E' : rawPct >= 80 ? '#F59E0B' : 'var(--accent-solid)'
                  return (
                    <div
                      className="rounded-2xl px-3.5 py-2.5"
                      style={{
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between text-[11.5px] font-semibold tabular-nums mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                        <span className="inline-flex items-center gap-1">
                          Presupuesto mensual
                          <InfoTip
                            title="Presupuesto mensual"
                            description="Es el límite máximo de egresos fijos que configuraste en Bóveda. Cambia a ámbar al llegar al 80% y a rojo si supera el 100%."
                          />
                        </span>
                        <span className={rawPct > 100 ? 'text-rose-400' : rawPct >= 80 ? 'text-amber-500' : ''}>
                          {rawPct}% · {recurrenceEngine.formatMoney(budget, settings.currency)}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-pill)' }}>
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, background: barColor }}
                        />
                      </div>
                    </div>
                  )
                })()}

                {/* Tarjeta V1b plegable de Ahorro (Apartado / Para vivir) */}
                {((settings.monthlySavingsGoal ?? 0) > 0 || monthExtraSavings > 0) && hasMonthIncome && (() => {
                  const baseGoal = settings.monthlySavingsGoal ?? 0
                  const goalInfo = savingsPlannerService.computeMonthSavingsGoal(
                    baseGoal,
                    settings.savingsStartDate,
                    viewYear,
                    viewMonth,
                    monthOccurrences
                  )
                  const lifestyleTotal = sumLifestyleBudget(settings.lifestyleBudget)
                  const monthNameLower = APP_CONFIG.monthsEs[viewMonth].toLowerCase()

                  if (baseGoal <= 0 && monthExtraSavings > 0) {
                    const availableToLive = monthBalance - monthExtraSavings
                    return (
                      <div
                        className="rounded-[20px] p-3.5"
                        style={{
                          background: 'var(--bg-surface-elevated)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="grid grid-cols-2 divide-x" style={{ borderColor: 'var(--border-subtle)' }}>
                          <div className="pr-3">
                            <div className="text-[11.5px] font-medium inline-flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                              Apartado
                              <InfoTip
                                title="Directo al ahorro"
                                description="Suma de ingresos marcados como «Sumar directo al ahorro» para que no inflen tu dinero para vivir."
                              />
                            </div>
                            <div className="text-[15.5px] font-bold tabular-nums text-emerald-400 mt-0.5">
                              +{recurrenceEngine.formatMoney(monthExtraSavings, settings.currency)}
                            </div>
                          </div>
                          <div className="pl-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
                            <div className="text-[11.5px] font-medium inline-flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                              Para vivir
                              <InfoTip
                                title="Para vivir"
                                description="Dinero libre para tus gastos diarios después de fijos y lo apartado al ahorro."
                                formula="Balance − Apartado"
                              />
                            </div>
                            <div className="text-[15.5px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                              {recurrenceEngine.formatMoney(availableToLive, settings.currency)}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  }

                  if (goalInfo.status === 'not_started') {
                    return (
                      <div
                        className="rounded-[20px] px-4 py-3 text-center space-y-1"
                        style={{
                          background: 'var(--bg-surface-elevated)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="text-[12.5px] font-medium inline-flex items-center justify-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                          <span>
                            Ahorro inicia el{' '}
                            <strong style={{ color: 'var(--text-primary)' }}>{goalInfo.startDateLabel}</strong>
                          </span>
                          <InfoTip
                            title="Inicio del ahorro"
                            description="No te exigimos ahorrar este mes porque elegiste empezar después. Puedes cambiar la fecha en Stats o Bóveda."
                          />
                        </div>
                        <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          Meta mensual: {recurrenceEngine.formatMoney(baseGoal, settings.currency)}
                        </div>
                        {monthExtraSavings > 0 && (
                          <div className="text-[11.5px] font-semibold text-emerald-400 tabular-nums pt-0.5">
                            Extra directo al ahorro: +{recurrenceEngine.formatMoney(monthExtraSavings, settings.currency)}
                          </div>
                        )}
                      </div>
                    )
                  }

                  const effectiveGoal = goalInfo.effectiveGoal
                  const totalReserved = effectiveGoal + monthExtraSavings
                  const realSavings = lifestyleTotal > 0 ? monthBalance - lifestyleTotal : monthBalance
                  const pct = effectiveGoal > 0 ? Math.min(100, Math.max(0, (realSavings / effectiveGoal) * 100)) : 0
                  const rawPct = effectiveGoal > 0 ? Math.max(0, Math.round((realSavings / effectiveGoal) * 100)) : 0
                  const availableToLive = monthBalance - totalReserved
                  const isPartial = goalInfo.status === 'partial'

                  return (
                    <div
                      className="rounded-[20px] p-3.5"
                      style={{
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setSavingsCardExpanded((v) => !v)}
                        className="w-full text-left cursor-pointer"
                        aria-expanded={savingsCardExpanded}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="text-[14px] font-semibold inline-flex items-center gap-1 min-w-0" style={{ color: 'var(--text-primary)' }}>
                            <span className="truncate">Ahorro de {monthNameLower}</span>
                            <InfoTip
                              title="Meta de ahorro"
                              description="Porcentaje estimado que alcanzas este mes descontando tus gastos fijos y tu plan de estilo de vida. Si inicias a mitad de mes, se prorratea solo con las quincenas desde tu fecha de inicio."
                              formula={lifestyleTotal > 0 ? '(Balance − Estilo de vida) ÷ Meta' : 'Balance ÷ Meta'}
                            />
                          </span>
                          <span
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[12px] font-bold tabular-nums shrink-0"
                            style={{
                              background: 'var(--accent-soft)',
                              color: 'var(--accent)',
                            }}
                          >
                            {rawPct}%
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                savingsCardExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </span>
                        </div>

                        <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-pill)' }}>
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              background: realSavings >= effectiveGoal ? '#10B981' : 'var(--accent-solid)',
                            }}
                          />
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {savingsCardExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2, ease: 'easeOut' }}
                            className="overflow-hidden"
                          >
                            <div
                              className="mt-3 pt-3 border-t grid grid-cols-2"
                              style={{ borderColor: 'var(--border-subtle)' }}
                            >
                              <div className="pr-3 border-r" style={{ borderColor: 'var(--border-subtle)' }}>
                                <div className="text-[11.5px] font-medium inline-flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                                  Apartado
                                  <InfoTip
                                    title="Apartado"
                                    description="Total que separas este mes para ahorrar: tu meta mensual (o proporcional) más cualquier ingreso marcado como «Sumar directo al ahorro»."
                                    formula="Meta del mes + Ingresos extra al ahorro"
                                  />
                                </div>
                                <div className="text-[16px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                                  {recurrenceEngine.formatMoney(totalReserved, settings.currency)}
                                </div>
                                {monthExtraSavings > 0 && (
                                  <div className="text-[10.5px] font-semibold text-emerald-400 tabular-nums mt-0.5">
                                    Incluye +{recurrenceEngine.formatMoney(monthExtraSavings, settings.currency)}
                                  </div>
                                )}
                              </div>

                              <div className="pl-3.5">
                                <div className="text-[11.5px] font-medium inline-flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                                  Para vivir
                                  <InfoTip
                                    title="Para vivir"
                                    description="Dinero libre para tus gastos del día a día (despensa, transporte, salidas y antojos) sin tocar tus fijos ni tu ahorro."
                                    formula="Balance − Apartado"
                                  />
                                </div>
                                <div
                                  className={`text-[16px] font-bold tabular-nums mt-0.5 ${
                                    availableToLive < 0 ? 'text-rose-400' : ''
                                  }`}
                                  style={availableToLive >= 0 ? { color: 'var(--text-primary)' } : undefined}
                                >
                                  {recurrenceEngine.formatMoney(availableToLive, settings.currency)}
                                </div>
                              </div>
                            </div>

                            {isPartial && (
                              <p className="text-[11.5px] mt-2.5" style={{ color: 'var(--text-muted)' }}>
                                Inicia el {goalInfo.startDateLabel}
                                {goalInfo.totalCount > 0
                                  ? ` · ${goalInfo.includedCount} de ${goalInfo.totalCount} quincenas`
                                  : ''}
                              </p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )
                })()}

                {/* Acceso rápido a Distribuir mi saldo */}
                <button
                  type="button"
                  onClick={() => setSplitterOpen(true)}
                  className="w-full rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer active:scale-[0.99] transition-transform border"
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                    >
                      <Wallet className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                        {settings.currentBalance && settings.currentBalance > 0
                          ? `Saldo: ${recurrenceEngine.formatMoney(settings.currentBalance, settings.currency)}`
                          : '¿Cuánto tienes hoy?'}
                      </div>
                      <div className="text-[10.5px] truncate" style={{ color: 'var(--text-muted)' }}>
                        {pendingMonthOutflows.length > 0
                          ? `Aparta tus ${pendingMonthOutflows.length} pagos pendientes y mira qué hacer con lo libre`
                          : 'Distribuye tu saldo entre ahorro y gastos'}
                      </div>
                    </div>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-full text-[10.5px] font-bold shrink-0"
                    style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    Calcular
                  </span>
                </button>
              </div>

              {/* Filtro rápido de calendario (ancho completo estilo V1b) */}
              <div className="mb-3.5">
                <div
                  className="grid grid-cols-3 gap-1 p-1 rounded-full"
                  style={{ background: 'var(--bg-pill)', border: '1px solid var(--border-subtle)' }}
                  role="tablist"
                  aria-label="Filtrar movimientos del calendario"
                >
                  {(
                    [
                      { id: 'all', label: 'Todo' },
                      { id: 'income', label: 'Ingresos' },
                      { id: 'outflows', label: 'Egresos' },
                    ] as const
                  ).map((opt) => {
                    const active = calendarFilter === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCalendarFilter(opt.id)}
                        className="py-1.5 rounded-full text-[12.5px] font-semibold cursor-pointer transition-colors"
                        style={
                          active
                            ? { background: 'var(--bg-surface)', color: 'var(--text-primary)' }
                            : { color: 'var(--text-secondary)' }
                        }
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <SpiralCalendar
                year={viewYear}
                monthIndex={viewMonth}
                direction={flipDirection}
                weekStartsOn={settings.weekStartsOn}
                occurrences={filteredMonthOccurrences}
                selectedDateStr={selectedDateStr}
                onSelectDate={setSelectedDateStr}
                onPrevMonth={goPrevMonth}
                onNextMonth={goNextMonth}
                onGoToday={goToday}
                isCurrentMonth={isCurrentMonth}
              />

              <UpcomingList
                title={
                  calendarFilter === 'income'
                    ? isCurrentMonth
                      ? 'Próximos ingresos'
                      : `Ingresos de ${APP_CONFIG.monthsEs[viewMonth]}`
                    : calendarFilter === 'outflows'
                      ? isCurrentMonth
                        ? 'Próximos egresos'
                        : `Egresos de ${APP_CONFIG.monthsEs[viewMonth]}`
                      : isCurrentMonth
                        ? 'Próximos'
                        : `Pagos de ${APP_CONFIG.monthsEs[viewMonth]}`
                }
                occurrences={filteredMonthOccurrences}
                sortMode={sortMode}
                hidePaid={hidePaid}
                onSortChange={setSortMode}
                onTogglePaid={handleTogglePaid}
                onDeleteEntry={handleDeleteEntry}
                onEditEntry={openEditModal}
                onSelectDate={setSelectedDateStr}
                onAddNew={() => openAddModal(undefined, calendarFilter === 'income' ? 'income' : 'subscription')}
                fallbackCurrency={settings.currency}
              />
            </motion.div>
          )}

          {tab === 'list' && (
            <Suspense fallback={<div className="rounded-[22px] p-8 text-center text-[13px] calendar-card-surface" style={{ color: 'var(--text-muted)' }}>Cargando movimientos...</div>}>
              <AllEntriesView
                entries={entries}
                onEditEntry={openEditModal}
                onToggleActive={handleToggleActive}
                onDeleteEntry={handleDeleteEntry}
                onAddNew={() => openAddModal()}
              />
            </Suspense>
          )}

          {tab === 'stats' && (
            <Suspense fallback={<div className="rounded-[22px] p-8 text-center text-[13px] calendar-card-surface" style={{ color: 'var(--text-muted)' }}>Cargando estadísticas...</div>}>
              <StatsView
                entries={entries}
                currency={settings.currency}
                monthlyBudget={settings.monthlyBudget ?? 0}
                monthlySavingsGoal={settings.monthlySavingsGoal ?? 0}
                savingsStartDate={settings.savingsStartDate}
                lifestyleBudget={settings.lifestyleBudget}
                vaultSettings={settings}
                onSaveLifestyleBudget={(lifestyleBudget) => updateSettings({ lifestyleBudget })}
                onSaveSavingsStartDate={(savingsStartDate) => updateSettings({ savingsStartDate })}
                onApplySavingsGoal={(monthlySavingsGoal) => {
                  updateSettings({ monthlySavingsGoal })
                  showToast(`Meta mensual actualizada: ${recurrenceEngine.formatMoney(monthlySavingsGoal, settings.currency)}`)
                }}
                onSaveSavingsGoals={(savingsGoals) => updateSettings({ savingsGoals })}
                onSaveCategoryBudgets={(categoryBudgets) => updateSettings({ categoryBudgets })}
                onEditEntry={openEditModal}
                onAddIncome={() => openAddModal(undefined, 'income')}
                savedBalance={settings.currentBalance}
                onOpenSplitter={() => setSplitterOpen(true)}
              />
            </Suspense>
          )}

          {tab === 'vault' && (
            <Suspense fallback={<div className="rounded-[22px] p-8 text-center text-[13px] calendar-card-surface" style={{ color: 'var(--text-muted)' }}>Cargando bóveda...</div>}>
              <VaultSettingsView
                email={vault.email}
                userId={vault.userId}
                mode={vault.mode}
                envelope={vault.envelope}
                entries={entries}
                encryptedRows={encryptedRows}
                settings={settings}
                deviceRemembered={Boolean(vault.deviceRemembered)}
                onToggleRememberDevice={setDeviceRemembered}
                onUpdateSettings={updateSettings}
                onBatchSaveEntries={async (newEntries) => {
                  for (const entry of newEntries) {
                    await saveEntry(entry)
                  }
                }}
                onChangePassphrase={changePassphrase}
                onRegenerateRecovery={regenerateRecovery}
                onExportBackup={exportBackup}
                onImportBackup={importBackup}
                onFreshStart={handleFreshStart}
                onLockVault={() => {
                  setSelectedDateStr(null)
                  lockVault()
                }}
                onSignOut={signOut}
                hasUnseenChangelog={hasUnseenVersion}
                onSeenChangelog={() => setHasUnseenVersion(false)}
              />
            </Suspense>
          )}
        </main>
      </div>

      {/* Difuminado inferior para que la lista no corte bruscamente detrás del dock */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 h-28 z-30 pointer-events-none"
        style={{
          background: 'linear-gradient(to top, var(--bg-app) 35%, transparent 100%)',
        }}
      />

      <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-safe pointer-events-none">
        <div className="mx-auto max-w-[430px] glass-panel rounded-[26px] px-2 py-2 flex items-center justify-around shadow-2xl pointer-events-auto">
          <NavButton
            active={tab === 'calendar'}
            icon={<CalendarDays className="w-5 h-5" />}
            label="Calendario"
            onClick={() => setTab('calendar')}
          />
          <NavButton
            active={tab === 'list'}
            icon={<ListChecks className="w-5 h-5" />}
            label="Movs"
            onClick={() => setTab('list')}
          />
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => openAddModal()}
            aria-label="Agregar ingreso, suscripción o gasto"
            className="w-12 h-12 rounded-[18px] text-zinc-950 flex items-center justify-center shadow-lg cursor-pointer -mt-4 border-[3px] border-[var(--bg-app)]"
            style={{
              background: 'linear-gradient(135deg, var(--accent), var(--accent-solid))',
              boxShadow: '0 8px 20px -4px color-mix(in srgb, var(--accent-solid) 45%, transparent)',
            }}
          >
            <Plus className="w-6 h-6" strokeWidth={2.8} />
          </motion.button>
          <NavButton
            active={tab === 'stats'}
            icon={<BarChart3 className="w-5 h-5" />}
            label="Stats"
            onClick={() => setTab('stats')}
          />
          <NavButton
            active={tab === 'vault'}
            icon={<ShieldCheck className="w-5 h-5" />}
            label="Bóveda"
            badge={hasUnseenVersion}
            ariaLabel={hasUnseenVersion ? 'Bóveda, hay nuevas notas de versión' : undefined}
            onClick={() => setTab('vault')}
          />
        </div>
      </nav>

      <DayDetailSheet
        dateStr={selectedDateStr}
        occurrences={selectedDayOccurrences}
        currency={settings.currency}
        onClose={() => setSelectedDateStr(null)}
        onTogglePaid={handleTogglePaid}
        onSetOccurrenceAmount={handleSetOccurrenceAmount}
        onMarkAllPaid={handleMarkAllPaid}
        onEditEntry={openEditModal}
        onAddForDate={openAddModal}
      />

      <EntryModal
        open={entryModalOpen}
        initialEntry={editingEntry}
        defaultDateStr={newEntryDefaultDate}
        defaultKind={newEntryDefaultKind}
        defaultCurrency={settings.currency}
        defaultReminderDays={settings.defaultReminderDays}
        vaultSettings={settings}
        autoFocusQuickAdd={autoFocusQuickAdd}
        onClose={() => {
          setEntryModalOpen(false)
          setAutoFocusQuickAdd(false)
        }}
        onSave={saveEntry}
        onDelete={handleDeleteEntry}
        onDuplicate={handleDuplicateEntry}
      />

      <Suspense fallback={null}>
        <MoneySplitterSheet
          open={splitterOpen}
          onClose={() => setSplitterOpen(false)}
          monthLabel={APP_CONFIG.monthsEs[viewMonth]}
          pendingOutflows={pendingMonthOutflows}
          currency={settings.currency}
          savedBalance={settings.currentBalance}
          lifestyleBudget={settings.lifestyleBudget}
          monthlySavingsGoal={settings.monthlySavingsGoal ?? 0}
          vaultSettings={settings}
          onSaveBalance={handleSaveBalance}
          onMarkSelectedPaid={handleMarkSplitterPaid}
          onMarkAlreadyPaid={(occ) => handleTogglePaid(occ.entry.id, occ.dateStr)}
          onApplySavingsGoal={(monthlySavingsGoal) => {
            updateSettings({ monthlySavingsGoal })
            showToast(
              `Meta de ahorro actualizada: ${recurrenceEngine.formatMoney(monthlySavingsGoal, settings.currency)}`
            )
          }}
        />
      </Suspense>

      <UndoToast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}

function NavButton({
  active,
  icon,
  label,
  badge = false,
  ariaLabel,
  onClick,
}: {
  active: boolean
  icon: React.ReactNode
  label: string
  badge?: boolean
  ariaLabel?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="relative flex flex-col items-center justify-center gap-0.5 w-14 py-1 rounded-2xl cursor-pointer transition-colors"
      style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}
    >
      <span className="relative inline-flex">
        {icon}
        {badge && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[var(--bg-surface)]"
          />
        )}
      </span>
      <span className="text-[10px] font-semibold tracking-tight">{label}</span>
    </button>
  )
}

export default App
