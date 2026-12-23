import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, CalendarDays, ListChecks, Lock, Plus, ShieldCheck } from 'lucide-react'
import type { AppTab, SortMode } from './types'
import { APP_CONFIG, recurrenceEngine } from './core'
import { useVault } from './hooks/useVault'
import { AuthGate } from './components/AuthGate'
import { AnimatedCounter } from './components/AnimatedCounter'
import { SpiralCalendar } from './components/SpiralCalendar'
import { UpcomingList } from './components/UpcomingList'
import { DayDetailSheet } from './components/DayDetailSheet'
import { EntryModal } from './components/EntryModal'
import { AllEntriesView } from './components/AllEntriesView'
import { StatsView } from './components/StatsView'
import { VaultSettingsView } from './components/VaultSettingsView'

export function App() {
  const {
    vault,
    entries,
    encryptedRows,
    settings,
    syncIndicator,
    bootstrap,
    setupVault,
    unlockVault,
    recoverVault,
    saveEntry,
    deleteEntry,
    togglePaid,
    toggleActive,
    updateSettings,
    changePassphrase,
    regenerateRecovery,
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

  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null)
  const [entryModalOpen, setEntryModalOpen] = useState(false)
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null)
  const [newEntryDefaultDate, setNewEntryDefaultDate] = useState<string | null>(null)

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

  const monthTotal = useMemo(
    () => monthOccurrences.reduce((s, o) => s + o.entry.amount, 0),
    [monthOccurrences]
  )

  const monthRemaining = useMemo(
    () => monthOccurrences.filter((o) => !o.isPaid).reduce((s, o) => s + o.entry.amount, 0),
    [monthOccurrences]
  )

  const selectedDayOccurrences = useMemo(
    () => (selectedDateStr ? monthOccurrences.filter((o) => o.dateStr === selectedDateStr) : []),
    [monthOccurrences, selectedDateStr]
  )

  const editingEntry = useMemo(
    () => (editingEntryId ? entries.find((e) => e.id === editingEntryId) ?? null : null),
    [editingEntryId, entries]
  )

  const openAddModal = (dateStr?: string) => {
    setEditingEntryId(null)
    setNewEntryDefaultDate(dateStr ?? null)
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
    return <AuthGate mode="needs_auth" onAuthSuccess={bootstrap} />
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
        vaultMode={vault.mode}
        envelope={vault.envelope}
        onUnlock={unlockVault}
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

  const heroAmount = isCurrentMonth ? monthRemaining : monthTotal
  const heroSubtitle = isCurrentMonth
    ? monthTotal === 0
      ? 'Sin pagos este mes'
      : `Pendiente este mes · Total ${recurrenceEngine.formatMoney(monthTotal, settings.currency)}`
    : `Programado en ${APP_CONFIG.monthsEs[viewMonth]}`

  return (
    <div className="min-h-dvh app-backdrop">
      <div className="mx-auto max-w-[460px] min-h-dvh flex flex-col px-4 pt-safe pb-nav-safe">
        <header className="flex items-center justify-between pt-2 pb-4">
          <button
            type="button"
            onClick={() => setTab('vault')}
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            title="Cifrado Zero-Knowledge activo"
            style={{ background: 'var(--bg-pill)', color: 'var(--accent)' }}
          >
            <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={2.2} />
          </button>

          <div className="flex flex-col items-center">
            <h1 className="text-[16.5px] font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {tab === 'calendar'
                ? 'Suscripciones'
                : tab === 'list'
                  ? 'Pagos y gastos'
                  : tab === 'stats'
                    ? 'Estadísticas'
                    : 'Bóveda E2EE'}
            </h1>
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
              <div className="text-center pt-1 pb-7">
                <div
                  className="text-[44px] sm:text-[48px] font-bold leading-none tracking-[-0.03em]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <AnimatedCounter value={heroAmount} currency={settings.currency} />
                </div>
                <p className="text-[13.5px] font-medium mt-2 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  {heroSubtitle}
                </p>
              </div>

              <SpiralCalendar
                year={viewYear}
                monthIndex={viewMonth}
                direction={flipDirection}
                weekStartsOn={settings.weekStartsOn}
                occurrences={monthOccurrences}
                selectedDateStr={selectedDateStr}
                onSelectDate={setSelectedDateStr}
                onPrevMonth={goPrevMonth}
                onNextMonth={goNextMonth}
                onGoToday={goToday}
                isCurrentMonth={isCurrentMonth}
              />

              <UpcomingList
                title={isCurrentMonth ? 'Próximos' : `Pagos de ${APP_CONFIG.monthsEs[viewMonth]}`}
                occurrences={monthOccurrences}
                sortMode={sortMode}
                onSortChange={setSortMode}
                onTogglePaid={togglePaid}
                onEditEntry={openEditModal}
                onAddNew={() => openAddModal()}
                fallbackCurrency={settings.currency}
              />
            </motion.div>
          )}

          {tab === 'list' && (
            <AllEntriesView
              entries={entries}
              onEditEntry={openEditModal}
              onToggleActive={toggleActive}
              onAddNew={() => openAddModal()}
            />
          )}

          {tab === 'stats' && (
            <StatsView entries={entries} currency={settings.currency} onEditEntry={openEditModal} />
          )}

          {tab === 'vault' && (
            <VaultSettingsView
              email={vault.email}
              mode={vault.mode}
              envelope={vault.envelope}
              entries={entries}
              encryptedRows={encryptedRows}
              settings={settings}
              onUpdateSettings={updateSettings}
              onChangePassphrase={changePassphrase}
              onRegenerateRecovery={regenerateRecovery}
              onExportBackup={exportBackup}
              onImportBackup={importBackup}
              onLockVault={() => {
                setSelectedDateStr(null)
                lockVault()
              }}
              onSignOut={signOut}
            />
          )}
        </main>
      </div>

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
            label="Pagos"
            onClick={() => setTab('list')}
          />
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => openAddModal()}
            aria-label="Agregar suscripción o gasto"
            className="w-12 h-12 rounded-[18px] bg-gradient-to-br from-emerald-400 to-emerald-600 text-zinc-950 flex items-center justify-center shadow-lg shadow-emerald-500/30 cursor-pointer -mt-4 border-[3px] border-[var(--bg-app)]"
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
            onClick={() => setTab('vault')}
          />
        </div>
      </nav>

      <DayDetailSheet
        dateStr={selectedDateStr}
        occurrences={selectedDayOccurrences}
        currency={settings.currency}
        onClose={() => setSelectedDateStr(null)}
        onTogglePaid={togglePaid}
        onEditEntry={openEditModal}
        onAddForDate={openAddModal}
      />

      <EntryModal
        open={entryModalOpen}
        initialEntry={editingEntry}
        defaultDateStr={newEntryDefaultDate}
        defaultCurrency={settings.currency}
        defaultReminderDays={settings.defaultReminderDays}
        onClose={() => setEntryModalOpen(false)}
        onSave={saveEntry}
        onDelete={deleteEntry}
      />
    </div>
  )
}

function NavButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean
  icon: React.ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex flex-col items-center justify-center gap-0.5 w-14 py-1 rounded-2xl cursor-pointer transition-colors"
      style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}
    >
      {icon}
      <span className="text-[10px] font-semibold tracking-tight">{label}</span>
    </button>
  )
}

export default App
