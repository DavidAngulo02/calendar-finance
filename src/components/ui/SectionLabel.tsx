import React from 'react'

interface SectionLabelProps {
  children: React.ReactNode
  right?: React.ReactNode
  className?: string
}

/**
 * Encabezado compacto en mayúsculas consistente con el diseño iOS Settings / Stats.
 */
export const SectionLabel: React.FC<SectionLabelProps> = ({ children, right, className = '' }) => {
  return (
    <div className={`flex items-center justify-between gap-2 px-1 ${className}`}>
      <span
        className="text-[10.5px] font-bold tracking-wider uppercase"
        style={{ color: 'var(--text-muted)' }}
      >
        {children}
      </span>
      {right}
    </div>
  )
}
