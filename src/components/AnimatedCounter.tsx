import React, { useEffect, useState } from 'react'
import { useMotionValue, useSpring } from 'framer-motion'
import type { CurrencyCode } from '../types'
import { formatMoney } from '../lib/dates'

interface AnimatedCounterProps {
  value: number
  currency: CurrencyCode
  className?: string
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  currency,
  className = '',
}) => {
  const motionVal = useMotionValue(value)
  const springVal = useSpring(motionVal, {
    stiffness: 180,
    damping: 26,
    mass: 0.7,
  })
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    motionVal.set(value)
  }, [value, motionVal])

  useEffect(() => {
    const unsub = springVal.on('change', (latest) => {
      setDisplay(Math.abs(latest) < 0.005 ? 0 : latest)
    })
    return unsub
  }, [springVal])

  return (
    <span className={`tabular-nums tracking-tight ${className}`}>
      {formatMoney(display, currency)}
    </span>
  )
}
