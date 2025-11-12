"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export type TimerPhase =
  | "idle"
  | "dice"
  | "property"
  | "quiz"
  | "rent"
  | "upgrade"

export type TimerConfig = {
  phase: TimerPhase
  duration: number
  onExpire: () => void
}

type TimerState = {
  phase: TimerPhase
  timeLeft: number
  isRunning: boolean
}

/**
 * Shared timer hook for per-phase countdowns.
 * Usage:
 *   const { state, start, reset, stop } = useActionTimer();
 *   start({ phase: "dice", duration: 60, onExpire: () => {...} })
 */
export function useActionTimer() {
  const [state, setState] = useState<TimerState>({
    phase: "idle",
    timeLeft: 0,
    isRunning: false,
  })

  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const onExpireRef = useRef<() => void>(() => {})

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      clearTimer()
    }
  }, [clearTimer])

  const start = useCallback(
    (config: TimerConfig) => {
      clearTimer()
      onExpireRef.current = config.onExpire
      setState({
        phase: config.phase,
        timeLeft: config.duration,
        isRunning: true,
      })

      timerRef.current = setInterval(() => {
        setState((prev) => {
          if (!prev.isRunning) return prev
          const nextTime = prev.timeLeft - 1
          if (nextTime <= 0) {
            clearTimer()
            onExpireRef.current?.()
            return { phase: "idle", timeLeft: 0, isRunning: false }
          }
          return { ...prev, timeLeft: nextTime }
        })
      }, 1000)
    },
    [clearTimer]
  )

  const stop = useCallback(() => {
    clearTimer()
    setState((prev) => ({ ...prev, isRunning: false }))
  }, [clearTimer])

  const reset = useCallback(() => {
    clearTimer()
    setState({ phase: "idle", timeLeft: 0, isRunning: false })
  }, [clearTimer])

  return {
    state,
    start,
    stop,
    reset,
  }
}

