import React from 'react'

interface ToggleSwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  label: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  disabled?: boolean
  bordered?: boolean
  compact?: boolean
}

/**
 * Switch accesible estilo iOS (mínimo 44px de área táctil) con tokens --accent-solid.
 */
export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  icon,
  disabled = false,
  bordered = false,
  compact = false,
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`w-full flex items-center justify-between gap-3 text-left cursor-pointer disabled:opacity-50 transition-opacity ${
        compact ? 'px-3 py-2.5 min-h-[44px]' : 'px-3.5 py-3 min-h-[48px]'
      } ${bordered ? 'rounded-2xl border' : ''}`}
      style={
        bordered
          ? {
              background: 'var(--bg-surface-elevated)',
              borderColor: 'var(--border-subtle)',
            }
          : undefined
      }
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        {icon && (
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-colors"
            style={
              checked
                ? { background: 'var(--accent-soft)', color: 'var(--accent)' }
                : { background: 'var(--bg-pill)', color: 'var(--text-muted)' }
            }
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <div className="text-[13px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
            {label}
          </div>
          {description && (
            <div className="text-[11px] leading-snug mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {description}
            </div>
          )}
        </div>
      </div>

      <span
        aria-hidden="true"
        className={`w-11 h-6 rounded-full p-0.5 flex items-center shrink-0 transition-colors ${
          checked ? 'justify-end' : 'justify-start'
        }`}
        style={{
          background: checked ? 'var(--accent-solid)' : 'var(--bg-pill)',
        }}
      >
        <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
      </span>
    </button>
  )
}
