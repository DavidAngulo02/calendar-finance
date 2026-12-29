import React, { useId } from 'react'
import { RotateCcw } from 'lucide-react'
import type { CurrencyCode } from '../../types'

interface MoneyInputProps {
  value: string
  onChange: (value: string) => void
  currency: CurrencyCode
  label?: string
  placeholder?: string
  onReset?: () => void
  resetLabel?: string
  accentWhenFilled?: boolean
  size?: 'md' | 'lg'
}

/**
 * Campo numérico monetario con prefijo $, insignia de moneda, tabular-nums y acción opcional de reinicio.
 */
export const MoneyInput: React.FC<MoneyInputProps> = ({
  value,
  onChange,
  currency,
  label,
  placeholder = '0.00',
  onReset,
  resetLabel = 'Reiniciar',
  accentWhenFilled = true,
  size = 'lg',
}) => {
  const inputId = useId()
  const hasValue = value.trim() !== '' && Number.parseFloat(value.replace(/,/g, '.')) > 0

  return (
    <div className="space-y-1.5">
      {(label || (onReset && value.trim() !== '')) && (
        <div className="flex items-center justify-between gap-2 px-0.5">
          {label && (
            <label
              htmlFor={inputId}
              className="block text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              {label}
            </label>
          )}
          {onReset && value.trim() !== '' && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer hover:underline shrink-0"
              style={{ color: 'var(--text-secondary)' }}
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              {resetLabel}
            </button>
          )}
        </div>
      )}

      <div
        className={`flex items-center gap-2 rounded-2xl px-3.5 border transition-colors ${
          size === 'lg' ? 'h-[52px]' : 'h-[46px]'
        }`}
        style={{
          background: 'var(--bg-surface-elevated)',
          borderColor: accentWhenFilled && hasValue ? 'var(--accent)' : 'var(--border-subtle)',
        }}
      >
        <span
          className={`${size === 'lg' ? 'text-[20px]' : 'text-[17px]'} font-bold select-none`}
          style={{ color: 'var(--text-muted)' }}
          aria-hidden="true"
        >
          $
        </span>
        <input
          id={inputId}
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full min-w-0 bg-transparent font-bold tabular-nums outline-none ${
            size === 'lg' ? 'text-[24px]' : 'text-[19px]'
          }`}
          style={{ color: 'var(--text-primary)' }}
        />
        <span
          className="text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0"
          style={{ background: 'var(--bg-pill)', color: 'var(--text-secondary)' }}
        >
          {currency}
        </span>
      </div>
    </div>
  )
}
