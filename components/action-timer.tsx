"use client"

import { TimerPhase } from "@/lib/use-action-timer"

const PHASE_LABELS: Record<TimerPhase, string> = {
  idle: "Waiting",
  dice: "Roll Dice",
  property: "Resolve Tile",
  quiz: "Answer Quiz",
  rent: "Pay Rent",
  upgrade: "Upgrade Property",
}

export function ActionTimer({
  phase,
  timeLeft,
  isRunning,
}: {
  phase: TimerPhase
  timeLeft: number
  isRunning: boolean
}) {
  if (!isRunning || phase === "idle") return null

  const label = PHASE_LABELS[phase] ?? "Action"
  const seconds = Math.max(timeLeft, 0)

  return (
    <div className="pixel-card border border-[var(--day-border)] bg-white/90 shadow-md mb-4">
      <div className="flex items-center justify-between">
        <p className="subtitle-pixel text-sm uppercase tracking-wide text-gray-700">{label}</p>
        <span
          className="title-pixel text-lg px-3 py-1 rounded"
          style={{
            backgroundColor: seconds <= 10 ? "var(--day-error)" : "var(--day-primary)",
            color: "#fff",
          }}
        >
          {seconds}s
        </span>
      </div>
      <p className="text-xs text-gray-500 mt-2">
        Complete this step before time runs out. The system will auto-skip when the timer expires.
      </p>
    </div>
  )
}

