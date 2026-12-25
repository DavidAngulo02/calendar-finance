import React, { useRef, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'framer-motion'

export interface SwipeActionConfig {
  label: string
  icon: React.ReactNode
  bgClass: string
  textClass?: string
  onTrigger: () => void
}

interface SwipeRowProps {
  children: React.ReactNode
  rightAction?: SwipeActionConfig // Shown when swiping right (positive X)
  leftAction?: SwipeActionConfig // Shown when swiping left (negative X)
  grouped?: boolean // Flat styling for use inside a grouped rounded card
  className?: string
  style?: React.CSSProperties
}

const LEFT_REVEAL_WIDTH = 86
const RIGHT_TRIGGER_THRESHOLD = 68
const LEFT_DEEP_TRIGGER_THRESHOLD = -148
const LEFT_REVEAL_THRESHOLD = -40

/**
 * Contenedor con gestos de deslizamiento horizontal optimizado para móvil (iOS/Android).
 * Bloquea el eje en onTouchMove para no interferir con el scroll vertical,
 * y usa MotionValues para mantener 60 fps sin re-renderizar durante el arrastre.
 */
export const SwipeRow: React.FC<SwipeRowProps> = ({
  children,
  rightAction,
  leftAction,
  grouped = false,
  className = '',
  style,
}) => {
  const x = useMotionValue(0)
  const [revealedLeft, setRevealedLeft] = useState(false)
  const [interacting, setInteracting] = useState(false)

  const touchRef = useRef<{
    startX: number
    startY: number
    baseOffset: number
    axis: 'x' | 'y' | null
    currentOffset: number
  } | null>(null)

  const rightOpacity = useTransform(x, [0, 24, 72], [0, 0.85, 1])
  const rightScale = useTransform(x, [0, 40, 80], [0.75, 0.92, 1.05])
  const leftOpacity = useTransform(x, [-80, -24, 0], [1, 0.85, 0])
  const leftScale = useTransform(x, [-150, -76, -24], [1.12, 1, 0.78])

  const settleTo = (target: number) => {
    setRevealedLeft(target < 0)
    animate(x, target, { type: 'spring', stiffness: 420, damping: 34 })
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return
    const touch = e.touches[0]
    const current = x.get()
    touchRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      baseOffset: current,
      axis: null,
      currentOffset: current,
    }
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    const state = touchRef.current
    if (!state || e.touches.length !== 1) return
    const touch = e.touches[0]
    const dx = touch.clientX - state.startX
    const dy = touch.clientY - state.startY

    if (state.axis === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      if (Math.abs(dy) > Math.abs(dx)) {
        state.axis = 'y'
        return
      }
      state.axis = 'x'
      setInteracting(true)
    }

    if (state.axis !== 'x') return

    let next = state.baseOffset + dx
    if (next > 0) {
      next = rightAction ? (next > 96 ? 96 + (next - 96) * 0.25 : next) : next * 0.15
    } else if (next < 0) {
      next = leftAction
        ? next < -170
          ? -170 + (next + 170) * 0.25
          : next
        : next * 0.15
    }

    state.currentOffset = next
    x.set(next)
  }

  const handleTouchEnd = () => {
    const state = touchRef.current
    touchRef.current = null
    if (!state || state.axis !== 'x') {
      setInteracting(false)
      return
    }

    const finalX = state.currentOffset
    setInteracting(false)

    if (rightAction && finalX >= RIGHT_TRIGGER_THRESHOLD) {
      settleTo(0)
      rightAction.onTrigger()
      return
    }

    if (leftAction && finalX <= LEFT_DEEP_TRIGGER_THRESHOLD) {
      settleTo(0)
      leftAction.onTrigger()
      return
    }

    if (leftAction && finalX <= LEFT_REVEAL_THRESHOLD) {
      settleTo(-LEFT_REVEAL_WIDTH)
      return
    }

    settleTo(0)
  }

  const handleLeftActionClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    settleTo(0)
    leftAction?.onTrigger()
  }

  const handleContentClickCapture = (e: React.MouseEvent) => {
    if (revealedLeft) {
      e.preventDefault()
      e.stopPropagation()
      settleTo(0)
    }
  }

  return (
    <div
      className={`relative overflow-hidden ${grouped ? '' : 'rounded-[20px]'} ${interacting ? 'touch-none' : 'touch-pan-y'}`}
      style={style}
    >
      {/* Acción izquierda (se ve al deslizar hacia la derecha) */}
      {rightAction && (
        <motion.div
          style={{ opacity: rightOpacity }}
          className={`absolute inset-y-0 left-0 w-[180px] flex items-center pl-4 ${rightAction.bgClass} ${rightAction.textClass ?? 'text-zinc-950'}`}
          aria-hidden="true"
        >
          <motion.div style={{ scale: rightScale }} className="flex items-center gap-1.5 font-bold text-[12.5px]">
            {rightAction.icon}
            <span>{rightAction.label}</span>
          </motion.div>
        </motion.div>
      )}

      {/* Acción derecha (se ve al deslizar hacia la izquierda) */}
      {leftAction && (
        <motion.button
          type="button"
          onClick={handleLeftActionClick}
          style={{ opacity: leftOpacity, width: LEFT_REVEAL_WIDTH + 90 }}
          tabIndex={revealedLeft ? 0 : -1}
          aria-label={leftAction.label}
          className={`absolute inset-y-0 right-0 flex items-center justify-end pr-4 pl-6 cursor-pointer ${leftAction.bgClass} ${leftAction.textClass ?? 'text-white'}`}
        >
          <motion.div style={{ scale: leftScale }} className="flex flex-col items-center gap-0.5 font-bold text-[11px]">
            {leftAction.icon}
            <span>{leftAction.label}</span>
          </motion.div>
        </motion.button>
      )}

      {/* Contenido deslizable */}
      <motion.div
        style={
          grouped
            ? { x, background: 'var(--bg-surface)' }
            : { x, background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }
        }
        className={`relative z-10 ${grouped ? '' : 'rounded-[20px]'} ${className}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onClickCapture={handleContentClickCapture}
      >
        {children}
      </motion.div>
    </div>
  )
}
