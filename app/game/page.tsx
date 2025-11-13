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
import { GameBoard } from "@/components/game-board"
import { TOKEN_COLORS } from "@/components/player-token"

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

const serializePlayers = (players: any[]) =>
  JSON.stringify(
    (players || [])
      .map((player) => ({
        id: player?.player_ID ?? "",
        balance: player?.balance ?? 0,
        position: player?.position ?? 0,
        propertyCount: player?.properties?.length ?? 0,
      }))
      .sort((a, b) => a.id.localeCompare(b.id))
  )

const serializeSessionMeta = (session: any) =>
  JSON.stringify({
    sessionId: session?.session_ID ?? "",
    status: session?.status ?? "",
    publicPool: session?.public_pool ?? 0,
    host: session?.host_ID ?? "",
  })

export default function GamePage() {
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
  const [publicPool, setPublicPool] = useState<number>(0)
  const [gameEnded, setGameEnded] = useState(false)
  const [availableProperties, setAvailableProperties] = useState<Array<{ property_ID: string; property_name: string; cost: number; rent: number }>>([])
  const [showTestMode, setShowTestMode] = useState(true) // Enable test mode by default
  const playerCount = players.length
  const currentPlayer = playerCount > 0 ? players[turnIndex % playerCount] : null

  const playersSnapshotRef = useRef<string>("")
  const sessionSnapshotRef = useRef<string>("")
  const availablePropertiesRef = useRef<string>("")

  const applyAvailableProperties = useCallback((list: Array<{ property_ID: string; property_name: string; cost: number; rent: number }>) => {
    const normalized = (list || []).map((prop) => ({
      id: prop.property_ID,
      cost: prop.cost,
      rent: prop.rent,
    }))
    const serialized = JSON.stringify(normalized.sort((a, b) => a.id.localeCompare(b.id)))
    if (serialized !== availablePropertiesRef.current) {
      availablePropertiesRef.current = serialized
      setAvailableProperties(list || [])
    }
  }, [])

  const logEvent = useCallback((entry: string) => {
    setTurnHistory((prev) => [entry, ...prev].slice(0, 20))
  }, [])

  const applySessionData = useCallback(
    (payload: { session?: any; players?: any[] }) => {
      if (!payload) return

      const playersList = payload.players || []
      const serializedPlayers = serializePlayers(playersList)
      if (serializedPlayers !== playersSnapshotRef.current) {
        playersSnapshotRef.current = serializedPlayers
        setPlayers(playersList)
      }

      if (payload.session) {
        const serializedSession = serializeSessionMeta(payload.session)
        if (serializedSession !== sessionSnapshotRef.current) {
          sessionSnapshotRef.current = serializedSession
          setSession(payload.session)
          setPublicPool(payload.session?.public_pool ?? 0)
        }
      }
    },
    []
  )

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
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      if (!currentPlayer || !sessionId) return

      const roll = parseInt(diceInput, 10)
      if (Number.isNaN(roll) || roll < 2 || roll > 12) {
        logEvent("Invalid dice entry. Enter a value between 2 and 12.")
        return
      }

      const playerName = currentPlayer.username ?? `Player ${turnIndex + 1}`
      const currentIndex = turnIndex
      const currentPosition = currentPlayer.position ?? 0
      const newPosition = (currentPosition + roll) % 40

      setActiveResolution(null)
      setScannedPropertyId(null)
      setShowScanner(false)
      resetTimer()
      setLastRoll(roll)
      setDiceInput("")
      setTurnPhase("property")
      logEvent(`${playerName} rolled a ${roll}. Moving to tile ${newPosition + 1}. Resolve the tile.`)

      // Update position in database
      try {
        const res = await fetch("/api/turns/update-position", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, position: newPosition }),
        })
        if (!res.ok) {
          const data = await res.json()
          logEvent(`Failed to update position: ${data?.message || "Unknown error"}`)
        }
      } catch (err: any) {
        logEvent(`Error updating position: ${err?.message || "Unknown error"}`)
      }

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
    [currentPlayer, diceInput, logEvent, resetTimer, sessionId, setQueuedTurnIndex, startTimer, turnIndex]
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
    async (isCorrect: boolean) => {
      if (!currentPlayer || !sessionId || !activeResolution) return
      const actingIndex = turnIndex
      const playerName = currentPlayer.username ?? `Player ${actingIndex + 1}`

      resetTimer()
      setScannedPropertyId(null)

      try {
        if (activeResolution.status === "unowned") {
          // Unowned property - wrong answer or timeout means no purchase
          if (!isCorrect) {
            logEvent(`${playerName} missed the quiz for ${activeResolution.property.name}. Purchase opportunity skipped.`)
          } else {
            logEvent(`${playerName} cleared the quiz for ${activeResolution.property.name}. Ready to purchase!`)
          }
          // Process penalty (even if correct, to track in system)
          const res = await fetch("/api/turns/process-penalty", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId,
              propertyId: activeResolution.property.id,
              isCorrect,
              isTimeout: false,
            }),
          })
          const data = await res.json()
          if (res.ok && data.publicPool !== undefined) {
            setPublicPool(data.publicPool)
          }
        } else if (activeResolution.status === "pay_rent") {
          // Process rent payment with penalty if wrong
          const res = await fetch("/api/turns/process-penalty", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId,
              propertyId: activeResolution.property.id,
              isCorrect,
              isTimeout: false,
            }),
          })
          const data = await res.json()
          if (!res.ok) throw new Error(data?.message || "Failed to process penalty")

          if (data.isBankrupt) {
            logEvent(`🚨 ${playerName} is BANKRUPT! Game ending...`)
            setGameEnded(true)
            // Refresh players to get updated balances
            const sessionRes = await fetch(`/api/sessions/${sessionId}`)
            const sessionData = await sessionRes.json()
            if (sessionRes.ok) setPlayers(sessionData.players || [])
          } else {
            logEvent(data.message || `${playerName} ${isCorrect ? "paid rent" : "incurred penalty"}.`)
            if (data.publicPool !== undefined) {
              setPublicPool(data.publicPool)
            }
          }
        }
      } catch (err: any) {
        logEvent(`Error processing penalty: ${err?.message || "Unknown error"}`)
      }

      setActiveResolution(null)
      setTurnPhase("idle")
      setQueuedTurnIndex(actingIndex + 1)
    },
    [activeResolution, currentPlayer, logEvent, resetTimer, sessionId, turnIndex]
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
        applySessionData({ session: sessionData.session, players: sessionData.players || [] })
        setError("")
        
        // Fetch available properties for test mode
        try {
          const propsRes = await fetch(`/api/properties?session_id=${sessionId}`)
          const propsData = await propsRes.json()
          if (propsRes.ok && propsData.properties) {
            applyAvailableProperties(propsData.properties)
          }
        } catch (err) {
          console.error("Failed to fetch properties:", err)
        }
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [sessionId, applySessionData, applyAvailableProperties])

  // Realtime: players/ownership
  useEffect(() => {
    if (!sessionId || sessionId === "undefined") return
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(sessionId)
    if (!isUuid) return
    const supabase = getBrowserSupabase()
    let isMounted = true
    let debounceTimer: NodeJS.Timeout | null = null

    const channel = supabase
      .channel(`game-${sessionId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_game_sessions', filter: `session_ID=eq.${sessionId}` },
        async () => {
          if (!isMounted) return
          if (debounceTimer) clearTimeout(debounceTimer)
          debounceTimer = setTimeout(async () => {
            if (!isMounted) return
            try {
              const res = await fetch(`/api/sessions/${sessionId}`)
              const data = await res.json()
              if (res.ok && isMounted) {
                applySessionData({ session: data.session, players: data.players || [] })
                const bankruptPlayer = (data.players || []).find((p: any) => (p.balance ?? 0) < 0)
                if (bankruptPlayer && !gameEnded) {
                  setGameEnded(true)
                  logEvent(`🚨 ${bankruptPlayer.username || "A player"} is BANKRUPT! Game ending...`)
                }
              }
            } catch {}
          }, 250)
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'player_properties' },
        async () => {
          if (!isMounted) return
          if (debounceTimer) clearTimeout(debounceTimer)
          debounceTimer = setTimeout(async () => {
            if (!isMounted) return
            try {
              const res = await fetch(`/api/sessions/${sessionId}`)
              const data = await res.json()
              if (res.ok && isMounted) {
                applySessionData({ session: data.session, players: data.players || [] })
              }
            } catch {}
          }, 250)
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_sessions', filter: `session_ID=eq.${sessionId}` },
        async () => {
          if (!isMounted) return
          try {
            const res = await fetch(`/api/sessions/${sessionId}`)
            const data = await res.json()
            if (res.ok && isMounted) {
              applySessionData({ session: data.session, players: data.players || [] })
            }
          } catch {}
        }
      )
      .subscribe()
    return () => {
      isMounted = false
      if (debounceTimer) clearTimeout(debounceTimer)
      supabase.removeChannel(channel)
    }
  }, [sessionId, applySessionData, gameEnded, logEvent])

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
          onExpire: async () => {
            logEvent(`${actingPlayerName}'s quiz timer expired. Processing timeout penalty...`)
            // Process timeout as wrong answer
            if (data.status === "pay_rent" || data.status === "unowned") {
              try {
                const res = await fetch("/api/turns/process-penalty", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    sessionId,
                    propertyId: data.property.id,
                    isCorrect: false,
                    isTimeout: true,
                  }),
                })
                const penaltyData = await res.json()
                if (res.ok) {
                  if (penaltyData.isBankrupt) {
                    logEvent(`🚨 ${actingPlayerName} is BANKRUPT! Game ending...`)
                    setGameEnded(true)
                    const sessionRes = await fetch(`/api/sessions/${sessionId}`)
                    const sessionData = await sessionRes.json()
                    if (sessionRes.ok) setPlayers(sessionData.players || [])
                  } else {
                    logEvent(penaltyData.message || "Timeout penalty applied.")
                    if (penaltyData.publicPool !== undefined) {
                      setPublicPool(penaltyData.publicPool)
                    }
                  }
                }
              } catch (err: any) {
                logEvent(`Error processing timeout penalty: ${err?.message || "Unknown error"}`)
              }
            }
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

      {/* Room ID Header */}
      <div className="col-span-1 md:col-span-4 pixel-card" style={{ backgroundColor: "var(--day-input)" }}>
        <div className="flex items-center justify-between">
          <div>
            <p className="subtitle-pixel text-sm mb-1">Room ID</p>
            <p className="title-pixel text-2xl tracking-wide">{session?.session_code ?? "–"}</p>
          </div>
          <div className="text-right">
            <p className="subtitle-pixel text-sm mb-1">Public Pool</p>
            <p className="title-pixel text-2xl tracking-wide" style={{ color: "var(--day-accent-2)" }}>
              ${publicPool.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Combined CURRENT TURN & GAME DASHBOARD */}
      <div className="col-span-1 md:col-span-4 pixel-card">
        <h2 className="subtitle-pixel text-base mb-4">GAME DASHBOARD</h2>
        
        {currentPlayer && (
          <div className="mb-4 p-3 pixel-border border" style={{ backgroundColor: "var(--day-primary)", color: "white" }}>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide">
                  CURRENT TURN: {currentPlayer.username || `Player ${turnIndex + 1}`}
                </p>
                <p className="text-xs opacity-90 mt-1">
                  Phase: {PHASE_LABELS[turnPhase] ?? "Idle"}
                </p>
                {lastRoll !== null && turnPhase !== "dice" && (
                  <p className="text-xs opacity-75 mt-1">Last roll: {lastRoll}</p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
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
              const isCurrentPlayer = player.player_ID === currentPlayer?.player_ID
              const playerColor = TOKEN_COLORS[idx % TOKEN_COLORS.length]
              return (
                <div
                  key={player.player_ID}
                  className="pixel-border border p-4"
                  style={{
                    minHeight: "200px",
                    backgroundColor: isCurrentPlayer ? "var(--day-primary)" : "var(--day-card)",
                    color: isCurrentPlayer ? "white" : "var(--day-fg)",
                    borderWidth: isCurrentPlayer ? "4px" : "2px",
                    borderColor: isCurrentPlayer ? "var(--day-accent-2)" : "var(--day-border)",
                  }}
                >
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm uppercase tracking-wide">
                        Player {idx + 1}
                      </p>
                      <p className="text-xs opacity-90">{player.username || `Player ${idx + 1}`}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-flex h-5 w-5 rounded-full border-2"
                        style={{ backgroundColor: playerColor, borderColor: isCurrentPlayer ? "#FBBF24" : "#1F2937" }}
                        title="Token colour"
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <p className="text-xs opacity-75 mb-1">Balance:</p>
                    <p className="font-bold" style={{ color: isCurrentPlayer ? "var(--day-accent-2)" : "var(--day-accent-2)" }}>
                      ${player.balance?.toLocaleString?.() ?? player.balance}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs opacity-75 mb-2">Properties:</p>
                    <div className="min-h-16">
                      {renderPropertyIndicators(player.properties || [])}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Dice Input at Bottom */}
        {currentPlayer && turnPhase === "dice" && (
          <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--day-border)" }}>
            <form onSubmit={handleDiceSubmit} className="flex flex-col md:flex-row gap-2 md:items-center">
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
          </div>
        )}
        {currentPlayer && turnPhase !== "dice" && turnPhase !== "idle" && (
          <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--day-border)" }}>
            <div className="space-y-2">
              <p className="text-xs text-gray-600">
                Resolve the current phase before time runs out. (Temp control) Click when complete to pass the turn.
              </p>
              <button onClick={handleCompleteCurrentPhase} className="pixel-button text-xs w-full md:w-auto">
                Complete Current Phase
              </button>
            </div>
          </div>
        )}
        {!currentPlayer && (
          <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--day-border)" }}>
            <p className="text-sm text-gray-600">Waiting for players to join...</p>
          </div>
        )}
      </div>

      {/* Game Board */}
      <div className="col-span-1 md:col-span-4 pixel-card">
        <h2 className="subtitle-pixel text-base mb-3">GAME BOARD</h2>
        <GameBoard players={players} currentPlayerId={currentPlayer?.player_ID} />
      </div>

      {/* Game Rules */}
      <div className="col-span-1 md:col-span-4 pixel-card">
        <h2 className="subtitle-pixel text-base mb-3">GAME RULES</h2>
        <div className="pixel-border border p-3 text-xs space-y-2" style={{ backgroundColor: "var(--day-input)" }}>
          <ol className="list-decimal list-inside space-y-2 text-gray-600">
            <li>Roll the dice and enter the total within 60 seconds. Missing the timer skips your turn.</li>
            <li>Move your token to the tile and scan the QR code to verify the landing tile.</li>
            <li>
              Unowned property: answer the quiz correctly to unlock the purchase option. Wrong or timeout means no purchase.
            </li>
            <li>
              Opponent-owned property: pay rent. Wrong quiz answers or timeouts charge 1.5× rent and add the extra to the public pool.
            </li>
            <li>
              Your property: automatic check. Use the upgrade flow when prompted after scans.
            </li>
            <li>
              Bankrupt players end the game. Highest balance (plus property value) wins the final summary.
            </li>
          </ol>
          {error && <p style={{ color: "var(--day-error)" }}>Error: {error}</p>}
        </div>
      </div>

      {/* Game Ended Banner */}
      {gameEnded && (
        <div className="col-span-1 md:col-span-4 pixel-card" style={{ backgroundColor: "var(--day-error)", color: "white" }}>
          <h2 className="subtitle-pixel text-lg mb-2">🚨 GAME ENDED - BANKRUPTCY DETECTED</h2>
          <p className="text-sm">A player has gone bankrupt. Final scores will be calculated.</p>
        </div>
      )}

      {/* Test Mode Panel */}
      {showTestMode && !gameEnded && availableProperties.length > 0 && (
        <div className="col-span-1 md:col-span-4 pixel-card" style={{ backgroundColor: "var(--day-input)" }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="subtitle-pixel text-base">🧪 TEST MODE</h2>
            <button
              onClick={() => setShowTestMode(false)}
              className="pixel-button text-xs px-2 py-1"
            >
              Hide
            </button>
          </div>
          <p className="text-xs text-gray-600 mb-3">
            Simulate property scans to test the quiz system without physical QR codes. First roll dice, then click a property button.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {availableProperties.slice(0, 6).map((prop) => {
              const isOwned = players.some((p) => 
                p.properties?.some((pp: any) => pp.property_ID === prop.property_ID)
              )
              const owner = players.find((p) => 
                p.properties?.some((pp: any) => pp.property_ID === prop.property_ID)
              )
              return (
                <button
                  key={prop.property_ID}
                  onClick={() => {
                    if (turnPhase === "property" || turnPhase === "idle") {
                      // Simulate scanning this property
                      const fakeQR = `propertyId=${prop.property_ID}`
                      handleScan(fakeQR)
                    } else {
                      alert("Please roll dice first, then click a property during the 'Resolve Tile' phase")
                    }
                  }}
                  disabled={turnPhase !== "property" && turnPhase !== "idle"}
                  className="pixel-border border p-2 text-left text-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: isOwned ? "var(--day-warning)" : "var(--day-success)",
                    color: "white",
                  }}
                >
                  <div className="font-bold">{prop.property_name}</div>
                  <div className="text-xs opacity-90">
                    {isOwned ? `Owned by ${owner?.username || "Player"}` : "Unowned"}
                  </div>
                  <div className="text-xs opacity-75">Rent: ${prop.rent} | Cost: ${prop.cost}</div>
                </button>
              )
            })}
          </div>
          {availableProperties.length > 6 && (
            <p className="text-xs text-gray-500 mt-2">Showing first 6 properties. More available in database.</p>
          )}
        </div>
      )}

      {/* Show Test Mode Button if hidden */}
      {!showTestMode && !gameEnded && availableProperties.length > 0 && (
        <div className="col-span-1 md:col-span-4">
          <button
            onClick={() => setShowTestMode(true)}
            className="pixel-button w-full text-sm"
          >
            🧪 Show Test Mode
          </button>
        </div>
      )}

      {/* Action Buttons */}
      <div className="col-span-1 md:col-span-4 flex gap-2">
        <Link href="/" className="pixel-button flex-1 text-center font-bold">
          QUIT
        </Link>
        {!gameEnded && (
          <button className="pixel-button flex-1 font-bold" onClick={() => setShowScanner(true)}>
            SCAN QR
          </button>
        )}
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
