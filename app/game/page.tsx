"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { useSearchParams } from "next/navigation"
import { QRScanner } from "@/components/qr-scanner"
import { QuizApiModal } from "@/components/quiz-api-modal"
import { getBrowserSupabase } from "@/lib/supabase"
import { ActionTimer } from "@/components/action-timer"
import { useActionTimer, TimerPhase } from "@/lib/use-action-timer"

type PropertyResolution =
  | {
      status: "unowned"
      property: { id: string; name: string; cost: number | null; rent: number | null }
    }
  | {
      status: "owned_by_self"
      property: { id: string; name: string; cost: number | null; rent: number | null }
    }
  | {
      status: "pay_rent"
      property: { id: string; name: string; cost: number | null; rent: number | null }
      owner: { player_ID: string; username: string; balance?: number | null }
      rentCharged: number
      playerBalance?: number | null
    }

const PHASE_LABELS: Record<TimerPhase, string> = {
  idle: "Idle",
  dice: "Roll Dice",
  property: "Resolve Tile",
  quiz: "Answer Quiz",
  rent: "Pay Rent",
  upgrade: "Upgrade Property",
}

export default function GameBoard() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get("sessionId")
  const [session, setSession] = useState<any>(null)
  const [players, setPlayers] = useState<any[]>([])
  const [showScanner, setShowScanner] = useState(false)
  const [scannedPropertyId, setScannedPropertyId] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [turnIndex, setTurnIndex] = useState(0)
  const [turnPhase, setTurnPhase] = useState<TimerPhase>("idle")
  const [diceInput, setDiceInput] = useState("")
  const [lastRoll, setLastRoll] = useState<number | null>(null)
  const [turnHistory, setTurnHistory] = useState<string[]>([])
  const hasBootstrappedRef = useRef(false)
  const { state: timerState, start: startTimer, reset: resetTimer } = useActionTimer()
  const [queuedTurnIndex, setQueuedTurnIndex] = useState<number | null>(null)
  const [activeResolution, setActiveResolution] = useState<PropertyResolution | null>(null)
  const [isResolvingTile, setIsResolvingTile] = useState(false)
  const playerCount = players.length
  const currentPlayer = playerCount > 0 ? players[turnIndex % playerCount] : null

  const logEvent = useCallback((entry: string) => {
    setTurnHistory((prev) => [entry, ...prev].slice(0, 20))
  }, [])

  const startTurn = useCallback(
    (index: number) => {
      const count = players.length
      if (count === 0) {
        resetTimer()
        setTurnPhase("idle")
        return
      }

      const normalized = ((index % count) + count) % count
      const player = players[normalized]

    setActiveResolution(null)
    setScannedPropertyId(null)
    setShowScanner(false)
      resetTimer()
      setTurnIndex(normalized)
      setTurnPhase("dice")
      setDiceInput("")
      setLastRoll(null)
      logEvent(`It's ${player?.username ?? `Player ${normalized + 1}`}'s turn. Roll the dice.`)

      startTimer({
        phase: "dice",
        duration: 60,
        onExpire: () => {
          setTurnPhase("idle")
          logEvent(`${player?.username ?? `Player ${normalized + 1}`}'s dice timer expired. Turn skipped.`)
          setQueuedTurnIndex(normalized + 1)
        },
      })
    },
    [logEvent, players, resetTimer, startTimer]
  )

  useEffect(() => {
    if (!hasBootstrappedRef.current && playerCount > 0) {
      hasBootstrappedRef.current = true
      setQueuedTurnIndex(0)
    }
  }, [playerCount])

  useEffect(() => {
    if (queuedTurnIndex !== null && players.length > 0) {
      startTurn(queuedTurnIndex)
      setQueuedTurnIndex(null)
    }
  }, [queuedTurnIndex, players.length, startTurn])

  const handleDiceSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      if (!currentPlayer) return

      const roll = parseInt(diceInput, 10)
      if (Number.isNaN(roll) || roll < 2 || roll > 12) {
        logEvent("Invalid dice entry. Enter a value between 2 and 12.")
        return
      }

      const playerName = currentPlayer.username ?? `Player ${turnIndex + 1}`
      const currentIndex = turnIndex

      setActiveResolution(null)
      setScannedPropertyId(null)
      setShowScanner(false)
      resetTimer()
      setLastRoll(roll)
      setDiceInput("")
      setTurnPhase("property")
      logEvent(`${playerName} rolled a ${roll}. Resolve the tile.`)

      startTimer({
        phase: "property",
        duration: 60,
        onExpire: () => {
          logEvent(`${playerName}'s tile resolution timed out. Action skipped.`)
          setActiveResolution(null)
          setScannedPropertyId(null)
          setShowScanner(false)
          setTurnPhase("idle")
          setQueuedTurnIndex(currentIndex + 1)
        },
      })
    },
    [currentPlayer, diceInput, logEvent, resetTimer, setQueuedTurnIndex, startTimer, turnIndex]
  )

  const handleCompleteCurrentPhase = useCallback(() => {
    if (!currentPlayer) return
    const playerName = currentPlayer.username ?? `Player ${turnIndex + 1}`
    logEvent(`${playerName} completed the ${PHASE_LABELS[turnPhase] ?? "action"} phase.`)
    resetTimer()
    setActiveResolution(null)
    setScannedPropertyId(null)
    setShowScanner(false)
    setTurnPhase("idle")
    setQueuedTurnIndex(turnIndex + 1)
  }, [currentPlayer, logEvent, resetTimer, turnIndex, turnPhase])

  const handleQuizAnswered = useCallback(
    (isCorrect: boolean) => {
      if (!currentPlayer) return
      const actingIndex = turnIndex
      const playerName = currentPlayer.username ?? `Player ${actingIndex + 1}`

      if (activeResolution?.status === "unowned") {
        if (isCorrect) {
          logEvent(`${playerName} cleared the quiz for ${activeResolution.property.name}. Ready to purchase!`)
        } else {
          logEvent(`${playerName} missed the quiz for ${activeResolution.property.name}. Opportunity skipped.`)
        }
      } else if (activeResolution?.status === "pay_rent") {
        if (isCorrect) {
          logEvent(`${playerName} handled ${activeResolution.property.name}'s challenge successfully.`)
        } else {
          logEvent(`${playerName} failed the quiz for ${activeResolution.property.name}. Penalties will apply soon.`)
        }
      } else {
        logEvent(`${playerName} completed the quiz.`)
      }

      setScannedPropertyId(null)
      setActiveResolution(null)
      resetTimer()
      setTurnPhase("idle")
      setQueuedTurnIndex(actingIndex + 1)
    },
    [activeResolution, currentPlayer, logEvent, resetTimer, turnIndex]
  )

  useEffect(() => {
    if (!sessionId || sessionId === "undefined") {
      setError("No session ID provided")
      setLoading(false)
      return
    }
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(sessionId)
    if (!isUuid) {
      setError("Invalid session ID")
      setLoading(false)
      return
    }
    ;(async () => {
      try {
        setLoading(true)
        const sessionRes = await fetch(`/api/sessions/${sessionId}`)
        const sessionData = await sessionRes.json()
        if (!sessionRes.ok) throw new Error(sessionData?.message || "Failed to load session")
        setSession(sessionData.session)
        setPlayers(sessionData.players || [])
        setError("")
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [sessionId])

  // Realtime: players/ownership
  useEffect(() => {
    if (!sessionId || sessionId === "undefined") return
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(sessionId)
    if (!isUuid) return
    const supabase = getBrowserSupabase()
    const channel = supabase
      .channel(`game-${sessionId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_game_sessions', filter: `session_ID=eq.${sessionId}` },
        async () => {
          try {
            const res = await fetch(`/api/sessions/${sessionId}`)
            const data = await res.json()
            if (res.ok) setPlayers(data.players || [])
          } catch {}
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'player_properties' },
        async () => {
          try {
            const res = await fetch(`/api/sessions/${sessionId}`)
            const data = await res.json()
            if (res.ok) setPlayers(data.players || [])
          } catch {}
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [sessionId])

  const handleScan = useCallback(
    async (text: string) => {
      if (!sessionId) return
      if (turnPhase !== "property") {
        logEvent("Scan ignored because the turn is not in tile resolution phase.")
        return
      }
      if (isResolvingTile) return

      const uuidRe =
        /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}/
      let match = text.match(uuidRe)?.[0] || null
      if (!match) {
        try {
          const url = new URL(text)
          const maybe = url.searchParams.get("propertyId")
          if (maybe && uuidRe.test(maybe)) match = maybe
        } catch {}
      }
      if (!match) {
        alert("QR code not recognized for a property")
        return
      }

      const actingIndex = turnIndex
      const actingPlayerName = currentPlayer?.username ?? `Player ${actingIndex + 1}`

      setShowScanner(false)
      setIsResolvingTile(true)
      resetTimer()

      try {
        const res = await fetch("/api/turns/resolve-property", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ propertyId: match, sessionId }),
        })
        const data: PropertyResolution & {
          owner?: { player_ID: string; username: string; balance?: number | null }
          rentCharged?: number
        } = await res.json()
        if (!res.ok) {
          throw new Error((data as any)?.message || "Failed to resolve property")
        }

        setActiveResolution(data)

        if (data.status === "owned_by_self") {
          logEvent(`${actingPlayerName} already owns ${data.property.name}. Nothing changes.`)
          setTurnPhase("idle")
          setQueuedTurnIndex(actingIndex + 1)
          return
        }

        if (data.status === "unowned") {
          logEvent(
            `${actingPlayerName} discovered ${data.property.name}. Answer the quiz to unlock purchase rights ($${
              data.property.cost ?? 0
            }).`
          )
        } else if (data.status === "pay_rent") {
          const ownerName = data.owner?.username ?? "an opponent"
          logEvent(
            `${actingPlayerName} paid $${data.rentCharged ?? 0} rent to ${ownerName} for ${
              data.property.name
            }. Quiz time!`
          )
        }

        setScannedPropertyId(data.property.id)
        setTurnPhase("quiz")
        startTimer({
          phase: "quiz",
          duration: 60,
          onExpire: () => {
            logEvent(`${actingPlayerName}'s quiz timer expired. Action skipped.`)
            setScannedPropertyId(null)
            setActiveResolution(null)
            setTurnPhase("idle")
            setQueuedTurnIndex(actingIndex + 1)
          },
        })
      } catch (err: any) {
        logEvent(`Could not resolve tile: ${err?.message || "Unknown error"}`)
        setActiveResolution(null)
        setScannedPropertyId(null)
        setTurnPhase("property")
        resetTimer()
        startTimer({
          phase: "property",
          duration: 30,
          onExpire: () => {
            logEvent(`${actingPlayerName}'s tile resolution timed out. Action skipped.`)
            setTurnPhase("idle")
            setQueuedTurnIndex(actingIndex + 1)
          },
        })
      } finally {
        setIsResolvingTile(false)
      }
    },
    [currentPlayer, isResolvingTile, logEvent, resetTimer, sessionId, startTimer, turnIndex, turnPhase]
  )

  const renderPropertyIndicators = (playerProps: any[]) => {
    const houses = playerProps.reduce((sum, p) => sum + (p.houses || 0), 0)
    const hotels = playerProps.reduce((sum, p) => sum + (p.hotels || 0), 0)
    const indicators = []
    
    // Red circles for houses
    for (let i = 0; i < houses; i++) {
      indicators.push(
        <div key={`house-${i}`} className="w-3 h-3 rounded-full" style={{ backgroundColor: "#ef4444" }} />
      )
    }
    
    // Green circles for hotels
    for (let i = 0; i < hotels; i++) {
      indicators.push(
        <div key={`hotel-${i}`} className="w-3 h-3 rounded-full" style={{ backgroundColor: "#22c55e" }} />
      )
    }
    
    // Empty gray squares for remaining slots (up to 8 total)
    const total = houses + hotels
    const maxSlots = 8
    for (let i = total; i < maxSlots; i++) {
      indicators.push(
        <div
          key={`empty-${i}`}
          className="w-3 h-3 border-2"
          style={{ borderColor: "#d1d5db", backgroundColor: "transparent" }}
        />
      )
    }
    
    return indicators.length > 0 ? (
      <div className="flex flex-wrap gap-1">{indicators}</div>
    ) : (
      <p className="text-xs text-gray-500">No properties</p>
    )
  }

  return (
    <div className="pixel-grid max-w-6xl mx-auto" suppressHydrationWarning>
      {timerState.isRunning && (
        <div className="col-span-1 md:col-span-4">
          <ActionTimer phase={timerState.phase} timeLeft={timerState.timeLeft} isRunning={timerState.isRunning} />
        </div>
      )}

      <div className="col-span-1 md:col-span-4 pixel-card">
        <h2 className="subtitle-pixel text-base mb-2">CURRENT TURN</h2>
        {currentPlayer ? (
          <>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide">
                  {currentPlayer.username || `Player ${turnIndex + 1}`}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Phase: {PHASE_LABELS[turnPhase] ?? "Idle"}
                </p>
              </div>
              {lastRoll !== null && turnPhase !== "dice" && (
                <span className="text-xs text-gray-500">Last roll: {lastRoll}</span>
              )}
            </div>

            {turnPhase === "dice" ? (
              <form onSubmit={handleDiceSubmit} className="mt-3 flex flex-col md:flex-row gap-2 md:items-center">
                <input
                  type="number"
                  min={2}
                  max={12}
                  required
                  value={diceInput}
                  onChange={(event) => setDiceInput(event.target.value)}
                  className="pixel-border border px-3 py-2 w-full md:w-32 focus:outline-none focus:ring-2 focus:ring-[var(--day-primary)]"
                  placeholder="Enter roll (2-12)"
                />
                <button type="submit" className="pixel-button md:w-auto">
                  Submit Roll
                </button>
              </form>
            ) : turnPhase === "idle" ? (
              <p className="mt-3 text-xs text-gray-600">Preparing the next turn...</p>
            ) : (
              <div className="mt-3 space-y-2">
                <p className="text-xs text-gray-600">
                  Resolve the current phase before time runs out. (Temp control) Click when complete to pass the turn.
                </p>
                <button onClick={handleCompleteCurrentPhase} className="pixel-button text-xs w-full md:w-auto">
                  Complete Current Phase
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-gray-600">Waiting for players to join...</p>
        )}
      </div>

      {/* Room ID Header */}
      <div className="col-span-1 md:col-span-4 pixel-card" style={{ backgroundColor: "var(--day-input)" }}>
        <div className="flex items-center justify-between">
          <div>
            <p className="subtitle-pixel text-sm mb-1">Room ID</p>
            <p className="title-pixel text-2xl tracking-wide">{session?.session_code ?? "–"}</p>
          </div>
        </div>
      </div>

      {/* Player Panels - Horizontal Grid (max 4) */}
      <div className="col-span-1 md:col-span-4 pixel-card">
        <h2 className="subtitle-pixel text-base mb-4">GAME DASHBOARD</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading ? (
            <div className="col-span-full">
              <p className="text-xs">Loading players...</p>
            </div>
          ) : players.length === 0 ? (
            <div className="col-span-full">
              <p className="text-xs text-gray-500">No players currently connected.</p>
            </div>
          ) : (
            players.slice(0, 4).map((player, idx) => {
              return (
                <div key={player.player_ID} className="pixel-border border p-4" style={{ minHeight: "200px" }}>
                  <div className="mb-3">
                    <p className="font-bold text-sm uppercase tracking-wide">
                      Player {idx + 1}
                    </p>
                    <p className="text-xs text-gray-600">{player.username || `Player ${idx + 1}`}</p>
                  </div>
                  <div className="mb-3">
                    <p className="text-xs text-gray-600 mb-1">Balance:</p>
                    <p className="font-bold" style={{ color: "var(--day-accent-2)" }}>
                      ${player.balance?.toLocaleString?.() ?? player.balance}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 mb-2">Property:</p>
                    <div className="min-h-16">
                      {renderPropertyIndicators(player.properties || [])}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Turn Log & Guide */}
      <div className="col-span-1 md:col-span-4 pixel-card">
        <h2 className="subtitle-pixel text-base mb-3">TURN LOG & GUIDE</h2>
        <div className="pixel-border border p-3 text-xs" style={{ backgroundColor: "var(--day-input)" }}>
          <h3 className="subtitle-pixel text-xs uppercase text-gray-600">Turn Log</h3>
          <ul className="mt-2 space-y-1 max-h-36 overflow-y-auto text-gray-700">
            {turnHistory.length === 0 ? (
              <li>No actions logged yet.</li>
            ) : (
              turnHistory.map((entry, idx) => <li key={`${entry}-${idx}`}>{entry}</li>)
            )}
          </ul>
        </div>
        <div className="pixel-border border p-3 text-xs mt-3" style={{ backgroundColor: "var(--day-input)" }}>
          {error ? (
            <p style={{ color: "var(--day-error)" }}>Error: {error}</p>
          ) : (
            <ol className="list-decimal list-inside space-y-1 text-gray-600">
              <li>Roll the dice and enter the total within 60 seconds.</li>
              <li>Resolve the landed tile (QR scan, rent, upgrades) before the timer expires.</li>
              <li>Answer quizzes quickly—timeouts or wrong answers will auto-skip (penalties coming soon).</li>
            </ol>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="col-span-1 md:col-span-4 flex gap-2">
        <Link href="/" className="pixel-button flex-1 text-center font-bold">
          QUIT
        </Link>
        <button className="pixel-button flex-1 font-bold" onClick={() => setShowScanner(true)}>
          SCAN QR
        </button>
      </div>

      {/* QR Scanner */}
      {showScanner && (
        <QRScanner 
          onDecode={handleScan} 
          onClose={() => setShowScanner(false)} 
          roomId={session?.session_code}
        />
      )}

      {/* Quiz Modal */}
      {scannedPropertyId && (
        <QuizApiModal
          propertyId={scannedPropertyId}
          onClose={() => setScannedPropertyId(null)}
          onAnswered={handleQuizAnswered}
          roomId={session?.session_code}
        />
      )}
    </div>
  )
}
