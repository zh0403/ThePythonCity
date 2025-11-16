"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { useSearchParams } from "next/navigation"
import { QRScanner } from "@/components/qr-scanner"
import { QuizApiModal } from "@/components/quiz-api-modal"
import { getBrowserSupabase } from "@/lib/supabase"
import { ActionTimer } from "@/components/action-timer"
import { useActionTimer, TimerPhase } from "@/lib/use-action-timer"
import { GameBoard } from "@/components/game-board"
import { TOKEN_COLORS } from "@/components/player-token"
import { PlayerView } from "@/components/player-view"
import { getCurrentPlayerId, shouldShowCentralView, shouldShowDisplayView } from "@/lib/device-role"
import { BOARD_TILES, TOTAL_TILES } from "@/lib/board-tiles"
import { validateUserAndLogoutIfInvalid } from "@/lib/auth-utils"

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
    turnIndex: session?.current_turn_index ?? 0,
    phase: session?.current_phase ?? "idle",
    phaseStateId: session?.phase_state_id ?? "",
    phaseDuration: session?.phase_duration ?? 0,
    phaseStartedAt: session?.phase_started_at ?? null,
    lastRoll: session?.last_roll ?? null,
    phasePayload: session?.phase_payload ? JSON.stringify(session.phase_payload) : null,
  })

export default function GamePage() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get("sessionId")
  const viewParam = searchParams.get("view")
  const [session, setSession] = useState<any>(null)
  const [players, setPlayers] = useState<any[]>([])
  const [showScanner, setShowScanner] = useState(false)
  const [scannedPropertyId, setScannedPropertyId] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null)
  const [showCentralView, setShowCentralView] = useState<boolean | null>(null)
  const [turnIndex, setTurnIndex] = useState(0)
  const [turnPhase, setTurnPhase] = useState<TimerPhase>("idle")
  const [diceInput, setDiceInput] = useState("")
  const [lastRoll, setLastRoll] = useState<number | null>(null)
  const { state: timerState, start: startTimer, reset: resetTimer } = useActionTimer()
  const [activeResolution, setActiveResolution] = useState<PropertyResolution | null>(null)
  const [isResolvingTile, setIsResolvingTile] = useState(false)
  const [isPurchasing, setIsPurchasing] = useState(false)
  const [quizPassed, setQuizPassed] = useState(false)
  const [publicPool, setPublicPool] = useState<number>(0)
  const [gameEnded, setGameEnded] = useState(false)
  const playerCount = players.length
  const currentPlayer = playerCount > 0 ? players[turnIndex % playerCount] : null

  const playersSnapshotRef = useRef<string>("")
  const sessionSnapshotRef = useRef<string>("")
  const phaseStateIdRef = useRef<string | null>(null)
  const lastSyncedStateIdRef = useRef<string | null>(null)
  const handledTimeoutStateRef = useRef<string | null>(null)
  const timerStateRef = useRef(timerState)
  const isUpdatingStateRef = useRef(false)
  const shouldShowPlayerViewRef = useRef(false)

  const logEvent = useCallback((entry: string) => {
    // Log game events for debugging (can be removed in production)
    if (process.env.NODE_ENV === "development") {
      console.log(`[Game] ${entry}`)
    }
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
        // Skip session update if we're updating state ourselves (prevents flash)
        if (isUpdatingStateRef.current) {
          // Only update public_pool if it changed, don't update session state
          if (payload.session.public_pool !== undefined) {
            setPublicPool(payload.session.public_pool)
          }
          return
        }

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

  type UpdateTurnStateArgs = {
    turnIndex: number
    phase: TimerPhase
    duration: number
    lastRoll?: number | null
    payload?: any
    skipExpectation?: boolean
  }

  const updateSharedTurnState = useCallback(
    async ({ turnIndex: nextTurnIndex, phase, duration, lastRoll, payload, skipExpectation }: UpdateTurnStateArgs) => {
      if (!sessionId) return null

      const body: Record<string, any> = {
        sessionId,
        turnIndex: nextTurnIndex,
        phase,
        duration,
        lastRoll: typeof lastRoll === "number" ? lastRoll : null,
        payload: payload ?? null,
      }

      if (!skipExpectation && phaseStateIdRef.current) {
        body.expectedStateId = phaseStateIdRef.current
      }

      try {
        const res = await fetch("/api/turns/update-state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        })
        const data = await res.json().catch(() => ({}))

        if (!res.ok) {
          if (res.status === 409) {
            // State already advanced elsewhere; refresh session quietly
            const latest = await fetch(`/api/sessions/${sessionId}`)
            const latestData = await latest.json().catch(() => ({}))
            if (latest.ok) {
              applySessionData({ session: latestData.session, players: latestData.players || [] })
            }
            return null
          }
          throw new Error(data?.message || "Failed to update turn state")
        }

        if (data.session) {
          const newPhase = (data.session.current_phase ?? "idle") as TimerPhase
          const newStateId = data.session.phase_state_id ?? null
          
          // Mark that we're updating state ourselves
          isUpdatingStateRef.current = true
          
          // Update all turn state synchronously (React 18 auto-batches these)
          setTurnIndex(data.session.current_turn_index ?? turnIndex)
          setTurnPhase(newPhase)
          setLastRoll(typeof data.session.last_roll === "number" ? data.session.last_roll : null)
          
          phaseStateIdRef.current = newStateId
          lastSyncedStateIdRef.current = newStateId
          
          // Update session state - applySessionData will skip updating session state
          // if isUpdatingStateRef is true, preventing the flash
          applySessionData({ session: data.session })
          
          // Clear flag after state updates have been applied
          setTimeout(() => {
            isUpdatingStateRef.current = false
          }, 50)
        }

        return data.session ?? null
      } catch (err: any) {
        if (process.env.NODE_ENV === "development") {
          console.error("Failed to update shared turn state", err)
        }
        setError(err?.message || "Failed to update shared turn state")
        return null
      }
    },
    [sessionId, turnIndex, applySessionData]
  )

  const goToNextPlayer = useCallback(
    async ({ reason }: { reason?: string } = {}) => {
      if (!sessionId || players.length === 0) return

      const nextIndex = players.length === 0 ? 0 : (turnIndex + 1) % players.length
      const nextPlayer = players[nextIndex]

      if (reason) {
        logEvent(reason)
      }

      resetTimer()
      setActiveResolution(null)
      setScannedPropertyId(null)
      setShowScanner(false)
      setQuizPassed(false)
      setIsPurchasing(false)

      await updateSharedTurnState({
        turnIndex: nextIndex,
        phase: "dice",
        duration: 60,
        lastRoll: null,
        payload: {
          kind: "dice",
          playerId: nextPlayer?.player_ID ?? null,
          playerName: nextPlayer?.username ?? `Player ${nextIndex + 1}`,
        },
      })
    },
    [logEvent, players, resetTimer, sessionId, turnIndex, updateSharedTurnState]
  )

  const handlePhaseTimeout = useCallback(
    async (stateId: string | null, phase: TimerPhase, actingIndex: number, payload: any) => {
      if (!sessionId || !stateId) return
      if (phaseStateIdRef.current && phaseStateIdRef.current !== stateId) return
      if (handledTimeoutStateRef.current === stateId) return

      handledTimeoutStateRef.current = stateId

      const actingPlayer = players[actingIndex % (players.length || 1)]
      const playerName = actingPlayer?.username ?? `Player ${actingIndex + 1}`

      if (phase === "dice") {
        await goToNextPlayer({ reason: `${playerName}'s dice timer expired. Turn skipped.` })
        return
      }

      if (phase === "property") {
        await goToNextPlayer({ reason: `${playerName}'s tile resolution timed out. Turn skipped.` })
        return
      }

      if (phase === "quiz") {
        const resolution = payload?.resolution as PropertyResolution | undefined
        const propertyId = resolution?.property?.id
        if (propertyId) {
          try {
            const res = await fetch("/api/turns/process-penalty", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sessionId,
                propertyId,
                isCorrect: false,
                isTimeout: true,
              }),
            })
            const data = await res.json().catch(() => ({}))
            if (res.ok) {
              if (data.publicPool !== undefined) setPublicPool(data.publicPool)
              if (data.isBankrupt) {
                setGameEnded(true)
                logEvent(`🚨 ${playerName} is BANKRUPT! Game ending...`)
              }
            } else {
              if (process.env.NODE_ENV === "development") {
                console.error("Failed to process timeout penalty", data)
              }
            }
          } catch (err) {
            if (process.env.NODE_ENV === "development") {
              console.error("Quiz timeout penalty failed", err)
            }
          }
        }

        await goToNextPlayer({ reason: `${playerName}'s quiz timer expired. Penalty applied.` })
        return
      }
    },
    [goToNextPlayer, logEvent, players, sessionId]
  )

  const syncTurnStateFromSession = useCallback(
    (sessionRow: any) => {
      if (!sessionRow) return

      // Skip sync if we're updating state ourselves (prevents flash)
      if (isUpdatingStateRef.current) {
        return
      }

      const serverPhase = (sessionRow.current_phase ?? "idle") as TimerPhase
      const serverTurnIndex = sessionRow.current_turn_index ?? 0
      const serverLastRoll = sessionRow.last_roll ?? null
      const serverPayload = sessionRow.phase_payload ?? null
      const stateId = sessionRow.phase_state_id ?? null

      // Early return if state hasn't changed (prevents unnecessary updates and flash)
      if (lastSyncedStateIdRef.current === stateId && stateId) {
        // State already synced, but check if phase/turn changed
        if (turnPhase !== serverPhase || turnIndex !== serverTurnIndex) {
          // Phase or turn changed, need to update
          setTurnPhase(serverPhase)
          setTurnIndex(serverTurnIndex)
          setLastRoll(typeof serverLastRoll === "number" ? serverLastRoll : null)
        }
        return
      }

      // Update state only if it actually changed
      if (turnIndex !== serverTurnIndex) {
        setTurnIndex(serverTurnIndex)
      }
      if (turnPhase !== serverPhase) {
        setTurnPhase(serverPhase)
      }
      if (lastRoll !== (typeof serverLastRoll === "number" ? serverLastRoll : null)) {
        setLastRoll(typeof serverLastRoll === "number" ? serverLastRoll : null)
      }
      phaseStateIdRef.current = stateId

      if (serverPayload?.kind === "quiz" && serverPayload?.resolution) {
        setActiveResolution(serverPayload.resolution as PropertyResolution)
        const quizPropertyId = serverPayload.resolution?.property?.id
        if (quizPropertyId) {
          setScannedPropertyId(quizPropertyId)
        }
      } else {
        setActiveResolution(null)
        if (serverPhase !== "quiz") {
          setScannedPropertyId(null)
        }
      }

      if (!stateId) {
        resetTimer()
        return
      }

      lastSyncedStateIdRef.current = stateId
      handledTimeoutStateRef.current = null
      
      // Only reset timer if phase actually changed
      if (turnPhase !== serverPhase) {
        resetTimer()
      }
      
      setShowScanner(false)
      if (serverPhase !== "quiz") {
        setScannedPropertyId(null)
      }

      const duration = sessionRow.phase_duration ?? 0
      const startedAtIso = sessionRow.phase_started_at ?? null

      if (!startedAtIso || duration <= 0 || serverPhase === "idle") {
        return
      }

      const startedAt = new Date(startedAtIso).getTime()
      const elapsed = Math.max(Math.floor((Date.now() - startedAt) / 1000), 0)
      const timeLeft = Math.max(duration - elapsed, 0)

      if (timeLeft <= 0) {
        handlePhaseTimeout(stateId, serverPhase, serverTurnIndex, serverPayload)
      } else {
        // Only start timer if we don't already have one running for this phase
        const currentTimer = timerStateRef.current
        if (currentTimer.phase !== serverPhase || !currentTimer.isRunning) {
          startTimer({
            phase: serverPhase,
            duration: timeLeft,
            onExpire: () => handlePhaseTimeout(stateId, serverPhase, serverTurnIndex, serverPayload),
          })
        }
      }
    },
    [handlePhaseTimeout, resetTimer, startTimer]
  )

  // Update timer state ref
  useEffect(() => {
    timerStateRef.current = timerState
  }, [timerState])

  useEffect(() => {
    if (session) {
      syncTurnStateFromSession(session)
    }
  }, [session, syncTurnStateFromSession])

  // Detect device role and determine view (only once, or when viewParam changes)
  const viewDeterminedRef = useRef(false)
  const sessionIdForViewRef = useRef<string | null>(null)

  // Validate user exists in database on mount (only for player mode, not display mode)
  useEffect(() => {
    const isDisplayMode = shouldShowDisplayView(viewParam)
    if (!isDisplayMode) {
      validateUserAndLogoutIfInvalid()
    }
  }, [viewParam])

  useEffect(() => {
    // Track session ID to only determine view once per session
    if (session?.session_ID) {
      if (sessionIdForViewRef.current === null) {
        sessionIdForViewRef.current = session.session_ID
      } else if (sessionIdForViewRef.current !== session.session_ID) {
        // New session, reset view determination
        viewDeterminedRef.current = false
        sessionIdForViewRef.current = session.session_ID
        setShowCentralView(null) // Reset view for new session
      }
    }
    
    // Only determine view once, or if viewParam changes (manual override)
    if (viewDeterminedRef.current && !viewParam) return
    
    const playerId = getCurrentPlayerId()
    setCurrentPlayerId(playerId)
    
    // Display mode: Show display view if ?view=display (doesn't require login)
    if (shouldShowDisplayView(viewParam)) {
      setShowCentralView(true)
      if (!viewParam) {
        viewDeterminedRef.current = true
      }
      return
    }
    
    // Player mode: Requires login
    if (session && playerId) {
      const hostId = session.host_ID ?? null
      const shouldShowCentral = shouldShowCentralView(playerId, hostId, viewParam)
      
      // Only update if view hasn't been determined yet, or if viewParam changed
      setShowCentralView((prev) => {
        // If view is already set (not null) and viewParam hasn't changed, NEVER change it
        if (prev !== null && !viewParam) {
          return prev
        }
        // Only set if it's null (initial) or viewParam changed
        return shouldShowCentral
      })
      
      if (!viewParam) {
        viewDeterminedRef.current = true
      }
      
      // Offline mode: if only one player, show simplified central view
      if (players.length === 1 && shouldShowCentral) {
        // Already showing central view, which is fine for offline
      }
    }
  }, [session?.session_ID, session?.host_ID, viewParam, players.length]) // Only depend on IDs, not entire session object

  const handleDiceRoll = useCallback(
    async (roll: number) => {
      if (!currentPlayer || !sessionId) return
      if (Number.isNaN(roll) || roll < 2 || roll > 12) {
        logEvent("Invalid dice entry. Enter a value between 2 and 12.")
        return
      }

      const playerName = currentPlayer.username ?? `Player ${turnIndex + 1}`
      const currentPosition = currentPlayer.position ?? 0
      const newPosition = (currentPosition + roll) % TOTAL_TILES

      setActiveResolution(null)
      setScannedPropertyId(null)
      setShowScanner(false)
      resetTimer()
      setLastRoll(roll)
      setDiceInput("")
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

      await updateSharedTurnState({
        turnIndex,
        phase: "property",
        duration: 60,
        lastRoll: roll,
        payload: {
          kind: "property",
          tilePosition: newPosition,
          playerId: currentPlayer.player_ID,
          playerName,
        },
      })
      
      // Note: Turn will advance automatically after:
      // 1. Player scans QR and resolves tile (chance/tax auto-advance, property/utility/railroad require quiz/purchase)
      // 2. Property phase timeout (handled by handlePhaseTimeout)
    },
    [currentPlayer, logEvent, resetTimer, sessionId, turnIndex, updateSharedTurnState]
  )

  const handleDiceSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const roll = parseInt(diceInput, 10)
      await handleDiceRoll(roll)
    },
    [diceInput, handleDiceRoll]
  )

  const handleCompleteCurrentPhase = useCallback(async () => {
    if (!currentPlayer) return
    const playerName = currentPlayer.username ?? `Player ${turnIndex + 1}`
    resetTimer()
    setActiveResolution(null)
    setScannedPropertyId(null)
    setShowScanner(false)
    await goToNextPlayer({ reason: `${playerName} completed the ${PHASE_LABELS[turnPhase] ?? "action"} phase.` })
  }, [currentPlayer, goToNextPlayer, resetTimer, turnIndex, turnPhase])

  const handleQuizAnswered = useCallback(
     async (isCorrect: boolean) => {
       if (!currentPlayer || !sessionId || !activeResolution) return
       const actingIndex = turnIndex
       const playerName = currentPlayer.username ?? `Player ${actingIndex + 1}`
 
       resetTimer()
       setScannedPropertyId(null)
 
       try {
         if (activeResolution.status === "unowned") {
           // Unowned property: quiz determines if player can purchase
           if (!isCorrect) {
             // Wrong answer: skip purchase, add penalty to public pool (if any)
             const res = await fetch("/api/turns/process-penalty", {
               method: "POST",
               headers: { "Content-Type": "application/json" },
               body: JSON.stringify({
                 sessionId,
                 propertyId: activeResolution.property.id,
                 isCorrect: false,
                 isTimeout: false,
               }),
             })
             const data = await res.json()
             if (res.ok && data.publicPool !== undefined) {
               setPublicPool(data.publicPool)
             }
             
             logEvent(`❌ ${playerName} answered incorrectly. Purchase of ${activeResolution.property.name} skipped.`)
             setActiveResolution(null)
             await goToNextPlayer({ reason: `${playerName} missed the quiz. Purchase skipped.` })
           } else {
             // Correct answer: allow purchase (keep resolution active, show purchase option)
             logEvent(`✅ ${playerName} answered correctly! You can now purchase ${activeResolution.property.name} for $${activeResolution.property.cost ?? 0}.`)
             
             // Set flag to show purchase UI
             setQuizPassed(true)
             
             // Update phase to allow purchase (keep in property resolution phase)
             await updateSharedTurnState({
               turnIndex,
               phase: "property",
               duration: 60, // Give time to decide on purchase
               lastRoll,
               payload: {
                 kind: "purchase",
                 resolution: activeResolution,
                 quizPassed: true,
               },
             })
             // Don't clear activeResolution - keep it so purchase UI can show
             // Don't go to next player yet - wait for purchase decision
           }
         } else if (activeResolution.status === "pay_rent") {
           // Owned property: process rent payment based on quiz result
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
             const sessionRes = await fetch(`/api/sessions/${sessionId}`)
             const sessionData = await sessionRes.json()
             if (sessionRes.ok) applySessionData({ session: sessionData.session, players: sessionData.players || [] })
             setActiveResolution(null)
             return // Don't advance turn if game ended
           } else {
             const rentMessage = isCorrect 
               ? `✅ ${playerName} answered correctly. Paid $${activeResolution.rentCharged ?? 0} rent.`
               : `❌ ${playerName} answered incorrectly. Paid $${data.finalRent ?? activeResolution.rentCharged ?? 0} rent (1.5x penalty).`
             logEvent(rentMessage)
             if (data.publicPool !== undefined) {
               setPublicPool(data.publicPool)
             }
             
             // Refresh session data to show updated balances
             try {
               const sessionRes = await fetch(`/api/sessions/${sessionId}`)
               const sessionData = await sessionRes.json()
               if (sessionRes.ok) {
                 applySessionData({ session: sessionData.session, players: sessionData.players || [] })
               }
             } catch (refreshErr) {
               if (process.env.NODE_ENV === "development") {
                 console.warn("Failed to refresh session after rent payment", refreshErr)
               }
             }
           }
           
           setActiveResolution(null)
           await goToNextPlayer({ reason: `${playerName} ${isCorrect ? "paid rent" : "incurred penalty"}.` })
         }
       } catch (err: any) {
         logEvent(`Error processing quiz result: ${err?.message || "Unknown error"}`)
         setActiveResolution(null)
         await goToNextPlayer({ reason: `Error processing quiz result.` })
       }
     },
    [activeResolution, applySessionData, currentPlayer, goToNextPlayer, logEvent, resetTimer, sessionId, turnIndex, updateSharedTurnState, lastRoll]
  )

  const handlePurchaseProperty = useCallback(
    async () => {
      if (!currentPlayer || !sessionId || !activeResolution || activeResolution.status !== "unowned") return
      if (isPurchasing) return // Prevent multiple purchases
      
      setIsPurchasing(true)
      const property = activeResolution.property
      const cost = property.cost ?? 0
      const playerName = currentPlayer.username ?? `Player ${turnIndex + 1}`
      
      try {
        const res = await fetch(`/api/properties/${property.id}/purchase`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session_ID: sessionId,
            price: cost,
          }),
        })
        
        const data = await res.json()
        if (!res.ok) {
          throw new Error(data?.message || "Failed to purchase property")
        }
        
        logEvent(`🏠 ${playerName} purchased ${property.name} for $${cost}!`)
        
        // Small delay to ensure database update propagates
        await new Promise(resolve => setTimeout(resolve, 200))
        
        // Refresh session data to get updated balance and properties
        const sessionRes = await fetch(`/api/sessions/${sessionId}`)
        const sessionData = await sessionRes.json()
        if (sessionRes.ok) {
          applySessionData({ session: sessionData.session, players: sessionData.players || [] })
        }
        
        setActiveResolution(null)
        setQuizPassed(false)
        setIsPurchasing(false)
        await goToNextPlayer({ reason: `${playerName} purchased ${property.name}.` })
      } catch (err: any) {
        logEvent(`❌ Purchase failed: ${err?.message || "Unknown error"}`)
        alert(err?.message || "Failed to purchase property. Check your balance.")
        setIsPurchasing(false)
      }
    },
    [activeResolution, applySessionData, currentPlayer, goToNextPlayer, isPurchasing, logEvent, sessionId, turnIndex]
  )

  const handleSkipPurchase = useCallback(
    async () => {
      if (!currentPlayer || !activeResolution) return
      const playerName = currentPlayer.username ?? `Player ${turnIndex + 1}`
      logEvent(`${playerName} chose not to purchase ${activeResolution.property.name}.`)
      setActiveResolution(null)
      setQuizPassed(false)
      setIsPurchasing(false)
      await goToNextPlayer({ reason: `${playerName} skipped purchase.` })
    },
    [activeResolution, currentPlayer, goToNextPlayer, logEvent, turnIndex]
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
        
        // Keep loading state a bit longer to allow realtime to sync
        // Especially important when game has just started
        if (sessionData.session?.status === "active" && (!sessionData.players || sessionData.players.length === 0)) {
          // Wait a bit more for realtime to catch up
          setTimeout(() => setLoading(false), 500)
        } else {
          setLoading(false)
        }
      } catch (err: any) {
        setError(err.message)
        setLoading(false)
      }
    })()
  }, [sessionId, applySessionData])
  
  // Display mode: Allow viewing without login
  // Player mode: Requires login (handled in view determination)

  // Realtime: players/ownership
  useEffect(() => {
    if (!sessionId || sessionId === "undefined") return
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(sessionId)
    if (!isUuid) return
    const supabase = getBrowserSupabase()
    let isMounted = true
    let debounceTimer: NodeJS.Timeout | null = null
    let lastUpdateTime = 0

    const fetchAndUpdate = async () => {
      if (!isMounted) return
      const now = Date.now()
      // Prevent too frequent updates (max once per 100ms)
      if (now - lastUpdateTime < 100) {
        if (debounceTimer) clearTimeout(debounceTimer)
        debounceTimer = setTimeout(fetchAndUpdate, 150)
        return
      }
      lastUpdateTime = now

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
      } catch (err) {
        if (process.env.NODE_ENV === "development") {
          console.error("Realtime update failed:", err)
        }
      }
    }

    const channel = supabase
      .channel(`game-${sessionId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_game_sessions', filter: `session_ID=eq.${sessionId}` },
        fetchAndUpdate
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'player_properties' },
        fetchAndUpdate
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_sessions', filter: `session_ID=eq.${sessionId}` },
        fetchAndUpdate
      )
      .subscribe((status) => {
        if (process.env.NODE_ENV === "development") {
          if (status === "SUBSCRIBED") {
            logEvent("✅ Realtime subscription active")
          } else if (status === "CHANNEL_ERROR") {
            logEvent("❌ Realtime subscription error - using polling fallback")
          }
        }
      })

    // Initial fetch after subscription is established
    setTimeout(fetchAndUpdate, 100)

    // Polling fallback in case realtime doesn't work (every 3 seconds)
    const pollInterval = setInterval(() => {
      if (isMounted) {
        fetchAndUpdate()
      }
    }, 3000)

    return () => {
      isMounted = false
      if (debounceTimer) clearTimeout(debounceTimer)
      clearInterval(pollInterval)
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
 
      // Parse QR code - supports multiple formats:
      // 1. "tile:1" format (new stable format)
      // 2. Just a number "1" (simplified format)
      // 3. UUID format (legacy, for backward compatibility)
      let tileNumber: number | null = null
      let propertyId: string | null = null

      // Try to extract tile number from "tile:1" or just "1"
      const tileMatch = text.match(/tile:(\d+)/i) || text.match(/^(\d+)$/)
      if (tileMatch) {
        tileNumber = parseInt(tileMatch[1], 10)
        if (isNaN(tileNumber) || tileNumber < 0 || tileNumber >= TOTAL_TILES) {
          alert("Invalid tile number in QR code")
          return
        }
      } else {
        // Fallback: try UUID format (legacy support)
        const uuidRe =
          /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}/
        propertyId = text.match(uuidRe)?.[0] || null
        if (!propertyId) {
          try {
            const url = new URL(text)
            const maybe = url.searchParams.get("propertyId")
            if (maybe && uuidRe.test(maybe)) propertyId = maybe
          } catch {}
        }
      }

      if (!tileNumber && !propertyId) {
        alert("QR code not recognized. Expected format: 'tile:1' or just '1'")
        return
      }

      const actingIndex = turnIndex
      const actingPlayerName = currentPlayer?.username ?? `Player ${actingIndex + 1}`

      const tileDefinition = tileNumber !== null ? BOARD_TILES.find((tile) => tile.tileNumber === tileNumber) : null

      setShowScanner(false)
      setIsResolvingTile(true)
      setQuizPassed(false) // Reset quiz flag when scanning new tile
      resetTimer()

      if (tileDefinition?.type === "chance" && tileNumber !== null) {
        try {
          const res = await fetch("/api/tiles/chance/draw", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId, tileNumber }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) {
            throw new Error(data?.message || "Failed to resolve chance tile")
          }

          if (typeof data.publicPool === "number") {
            setPublicPool(data.publicPool)
          }

          logEvent(
            data?.event?.title
              ? `[Chance] ${data.event.title}: ${data.event.description}`
              : `[Chance] ${data?.message || "Chance card resolved."}`
          )

          // Refresh session data to reflect new balances/positions
          try {
            const latest = await fetch(`/api/sessions/${sessionId}`)
            const latestData = await latest.json().catch(() => ({}))
            if (latest.ok) {
              applySessionData({ session: latestData.session, players: latestData.players || [] })
            }
          } catch (refreshErr) {
            if (process.env.NODE_ENV === "development") {
              console.warn("Failed to refresh session after chance card", refreshErr)
            }
          }

          await goToNextPlayer({
            reason: `${actingPlayerName} resolved a chance card${
              data?.event?.title ? ` (${data.event.title})` : ""
            }.`,
          })
        } catch (err: any) {
          const message = err?.message || "Failed to resolve chance tile"
          logEvent(`Chance tile error: ${message}`)
          setError(message)
        } finally {
          setIsResolvingTile(false)
        }
        return
      }

      // Handle tax tiles - auto-deduct money
      if (tileDefinition?.type === "tax" && tileNumber !== null) {
        logEvent(`${actingPlayerName} landed on a Tax tile (${tileDefinition.name}). Processing tax...`)
        try {
          const taxRes = await fetch("/api/tiles/tax/process", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId, tileNumber }),
          })
          const taxData = await taxRes.json()
          if (!taxRes.ok) {
            throw new Error(taxData?.message || "Failed to process tax")
          }
          
          if (taxData.isBankrupt) {
            logEvent(`🚨 ${actingPlayerName} is BANKRUPT after paying tax!`)
            setGameEnded(true)
          } else {
            logEvent(`Tax processed: ${taxData.message} New balance: $${taxData.newBalance}`)
          }
          
          if (taxData.publicPool !== undefined) {
            setPublicPool(taxData.publicPool)
          }
          
          // Refresh session data
          if (taxData.session && taxData.players) {
            await applySessionData({ session: taxData.session, players: taxData.players })
          } else {
            const latest = await fetch(`/api/sessions/${sessionId}`)
            const latestData = await latest.json().catch(() => ({}))
            if (latest.ok) {
              applySessionData({ session: latestData.session, players: latestData.players || [] })
            }
          }
          
          await goToNextPlayer({ reason: `${actingPlayerName} paid tax on ${tileDefinition.name}.` })
        } catch (err: any) {
          logEvent(`Error processing tax: ${err?.message || "Unknown error"}`)
          alert(`Error processing tax: ${err?.message || "Unknown error"}`)
          await goToNextPlayer({ reason: `${actingPlayerName} encountered an error on a Tax tile.` })
        } finally {
          setIsResolvingTile(false)
        }
        return
      }

      // Handle non-interactive tiles (corners)
      if (
        tileDefinition &&
        tileDefinition.type !== "property" &&
        tileDefinition.type !== "railroad" &&
        tileDefinition.type !== "utility" &&
        tileDefinition.type !== "tax" &&
        tileDefinition.type !== "chance"
      ) {
        logEvent(`Tile "${tileDefinition.name}" is not interactive. Turn will advance automatically.`)
        await goToNextPlayer({ reason: `${actingPlayerName} landed on a passive tile.` })
        setIsResolvingTile(false)
        return
      }

      try {
        const res = await fetch("/api/turns/resolve-property", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(tileNumber !== null ? { tileNumber } : { propertyId }),
            sessionId,
          }),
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
           setActiveResolution(null)
           await goToNextPlayer({ reason: `${actingPlayerName} already owns ${data.property.name}. Nothing changes.` })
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
 
         await updateSharedTurnState({
           turnIndex,
           phase: "quiz",
           duration: 60,
           lastRoll,
           payload: {
             kind: "quiz",
             resolution: data,
           },
         })
       } catch (err: any) {
         logEvent(`Could not resolve tile: ${err?.message || "Unknown error"}`)
         setActiveResolution(null)
       } finally {
         setIsResolvingTile(false)
       }
     },
    [
      applySessionData,
      currentPlayer,
      goToNextPlayer,
      isResolvingTile,
      logEvent,
      resetTimer,
      sessionId,
      turnIndex,
      turnPhase,
      updateSharedTurnState,
      lastRoll,
    ]
  )

  const renderPropertyIndicators = (playerProps: any[]) => {
    if (!playerProps || playerProps.length === 0) {
      return <p className="text-xs text-gray-500">No properties</p>
    }

    const indicators: ReactNode[] = []
    
    // Show each property as a square frame with dots inside for houses/hotels
    playerProps.forEach((prop, idx) => {
      const houses = prop.houses || 0
      const hotels = prop.hotels || 0
      
      // Create dots array: hotels first (green), then houses (red)
    const dots = []
      for (let i = 0; i < hotels; i++) {
        dots.push(
          <div 
            key={`hotel-${i}`} 
              style={{
              width: "8px", 
              height: "8px", 
              borderRadius: "50%", 
              backgroundColor: "#22c55e" 
            }} 
            title="Hotel"
          />
        )
      }
      for (let i = 0; i < houses; i++) {
        dots.push(
          <div
            key={`house-${i}`} 
            style={{ 
              width: "8px", 
              height: "8px", 
              borderRadius: "50%", 
              backgroundColor: "#ef4444" 
            }} 
            title="House"
          />
        )
      }
      
      // Property square frame with light blue background and dots inside
      indicators.push(
        <div 
          key={`prop-${idx}`}
          className="flex items-center justify-center flex-wrap gap-1 p-1"
          style={{ 
            width: "56px",
            height: "56px",
            border: "3px solid #3b82f6",
            backgroundColor: "#dbeafe", // Light blue background for all properties
            borderRadius: "6px",
            minWidth: "56px",
            minHeight: "56px"
          }}
          title={`Property ${idx + 1}${hotels > 0 ? ` - ${hotels} hotel(s)` : houses > 0 ? ` - ${houses} house(s)` : " - No upgrades"}`}
        >
          {dots.length > 0 ? dots : <div style={{ width: "4px", height: "4px", backgroundColor: "#3b82f6", opacity: 0.3, borderRadius: "50%" }} />}
            </div>
      )
    })
    
    return (
      <div className="flex flex-wrap gap-2">
        {indicators}
        </div>
    )
  }

  // Determine which player this device belongs to
  const myPlayer = currentPlayerId 
    ? players.find((p) => p.player_ID === currentPlayerId)
    : null
  const myPlayerIndex = myPlayer 
    ? players.findIndex((p) => p.player_ID === currentPlayerId)
    : -1
  const isMyTurn = myPlayer?.player_ID === currentPlayer?.player_ID

  // Track if we should show player view (once determined, keep it even if player temporarily unavailable)
  if (showCentralView === false && currentPlayerId) {
    shouldShowPlayerViewRef.current = true
  } else if (showCentralView === true) {
    shouldShowPlayerViewRef.current = false
  }

  // Show player view if not central view and we've determined it should be player view
  // Allow rendering even if myPlayer is temporarily null (during updates)
  if (showCentralView === false || (shouldShowPlayerViewRef.current && currentPlayerId)) {
              return (
      <PlayerView
        player={myPlayer}
        playerIndex={myPlayerIndex >= 0 ? myPlayerIndex : 0}
        sessionCode={session?.session_code ?? ""}
        publicPool={publicPool}
        currentTurnIndex={turnIndex}
        turnPhase={turnPhase}
        lastRoll={lastRoll}
        timerState={timerState}
        isMyTurn={isMyTurn}
        onDiceSubmit={handleDiceRoll}
        onScan={handleScan}
        onQuizAnswered={handleQuizAnswered}
        scannedPropertyId={scannedPropertyId}
        diceInput={diceInput}
        setDiceInput={setDiceInput}
        loading={loading}
        activeResolution={activeResolution}
        onPurchase={handlePurchaseProperty}
        onSkipPurchase={handleSkipPurchase}
        quizPassed={quizPassed}
        isPurchasing={isPurchasing}
      />
    )
  }

  // Display view (virtual board + alternate actions) or Central view (host) or offline mode
  const isDisplayMode = shouldShowDisplayView(viewParam)
  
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
            <div className="flex items-center gap-2 mb-1">
              <p className="subtitle-pixel text-sm">Room ID</p>
              {isDisplayMode && (
                <span className="px-2 py-1 text-xs font-bold pixel-border border" style={{ backgroundColor: "var(--day-primary)", color: "white" }}>
                  DISPLAY MODE
                </span>
              )}
            </div>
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

      {/* Alternate Actions for Display Device */}
      {isDisplayMode && (
        <div className="col-span-1 md:col-span-4 pixel-card" style={{ backgroundColor: "var(--day-warning)", color: "white" }}>
          <h2 className="subtitle-pixel text-base mb-3">⚙️ ALTERNATE ACTIONS</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {currentPlayer && (
              <button 
                onClick={handleCompleteCurrentPhase} 
                className="pixel-button text-sm font-bold"
                style={{ backgroundColor: "white", color: "var(--day-warning)" }}
              >
                Complete Current Phase
              </button>
            )}
            <button 
              onClick={() => {
                if (sessionId) {
                  window.location.reload()
                }
              }}
              className="pixel-button text-sm font-bold"
              style={{ backgroundColor: "white", color: "var(--day-warning)" }}
            >
              Refresh Game State
            </button>
          </div>
          <p className="text-xs mt-3 opacity-90">
            Display device can perform alternate actions to manage the game. Host and players use their phones to play.
          </p>
        </div>
      )}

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
              <p className="text-xs text-gray-500">
                {session?.status === "active" 
                  ? "Loading players... Please wait a moment." 
                  : "No players currently connected."}
              </p>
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
                        className="inline-flex"
                        style={{
                          height: "26px",
                          width: "26px",
                          borderRadius: "9999px",
                          backgroundColor: playerColor,
                          border: `${isCurrentPlayer ? 3 : 2}px solid ${isCurrentPlayer ? "#FBBF24" : "rgba(17,24,39,0.75)"}`,
                          boxShadow: `0 0 0 3px ${playerColor}33, 0 6px 12px ${playerColor}40`,
                        }}
                        title="Token colour"
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <p className="text-xs opacity-75 mb-1">Balance:</p>
                    <p className="font-bold" style={{ color: "var(--day-accent-2)" }}>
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
            <div className="mb-3 p-3 pixel-border border" style={{ backgroundColor: "var(--day-input)" }}>
              <p className="text-sm font-bold mb-1">🎲 Roll Your Physical Dice</p>
              <p className="text-xs text-gray-600">
                Roll your physical dice on the table, then enter the total below.
              </p>
            </div>
            <form onSubmit={handleDiceSubmit} className="flex flex-col md:flex-row gap-2 md:items-center">
              <input
                type="number"
                min={2}
                max={12}
                required
                value={diceInput}
                onChange={(event) => setDiceInput(event.target.value)}
                className="pixel-border border px-3 py-2 w-full md:w-32 focus:outline-none focus:ring-2 focus:ring-[var(--day-primary)]"
                placeholder="Enter dice total (2-12)"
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
              {turnPhase === "property" && !activeResolution && (
                <div className="mb-3 p-3 pixel-border border" style={{ backgroundColor: "var(--day-input)" }}>
                  <p className="text-sm font-bold mb-1">📍 Move Your Token & Scan</p>
                  <p className="text-xs text-gray-600">
                    Move your physical token to the tile on your board, then click "SCAN QR" below to scan the tile's QR code.
                  </p>
                </div>
              )}
              {turnPhase === "property" && activeResolution?.status === "unowned" && quizPassed && !isPurchasing && (
                <div className="mb-3 p-3 pixel-border border" style={{ backgroundColor: "var(--day-success)", color: "white" }}>
                  <p className="text-sm font-bold mb-2">✅ Quiz Passed!</p>
                  <p className="text-xs mb-3 opacity-90">
                    {currentPlayer?.username || `Player ${turnIndex + 1}`} can now purchase <strong>{activeResolution.property.name}</strong> for ${activeResolution.property.cost?.toLocaleString() ?? 0}
                  </p>
                  <div className="flex flex-col md:flex-row gap-2">
                    <button
                      onClick={handlePurchaseProperty}
                      className="pixel-button flex-1 font-bold"
                      style={{ backgroundColor: "white", color: "var(--day-success)" }}
                    >
                      PURCHASE (${activeResolution.property.cost?.toLocaleString() ?? 0})
                    </button>
                    <button
                      onClick={handleSkipPurchase}
                      className="pixel-button flex-1"
                      style={{ backgroundColor: "transparent", color: "white", borderColor: "white" }}
                    >
                      SKIP PURCHASE
                    </button>
                  </div>
                </div>
              )}
              {turnPhase === "quiz" && (
                <div className="mb-3 p-3 pixel-border border" style={{ backgroundColor: "var(--day-input)" }}>
                  <p className="text-sm font-bold mb-1">📚 Answer the Quiz</p>
                  <p className="text-xs text-gray-600">
                    Answer the Python question to complete this action.
                  </p>
                </div>
          )}
              {!isDisplayMode && (
                <>
                  <p className="text-xs text-gray-500">
                    Complete the current action before time runs out.
                  </p>
                  <button onClick={handleCompleteCurrentPhase} className="pixel-button text-xs w-full md:w-auto">
                    Complete Current Phase
                  </button>
                </>
              )}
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
        <div className="flex items-center justify-between mb-3">
          <h2 className="subtitle-pixel text-base">VIRTUAL BOARD (Reference)</h2>
          <p className="text-xs text-gray-500">Shows game state • You play on physical board</p>
        </div>
        <GameBoard players={players} currentPlayerId={currentPlayer?.player_ID} />
      </div>

      {/* Game Rules */}
      <div className="col-span-1 md:col-span-4 pixel-card">
        <h2 className="subtitle-pixel text-base mb-3">GAME RULES</h2>
        <div className="pixel-border border p-3 text-xs space-y-2" style={{ backgroundColor: "var(--day-input)" }}>
          <div className="mb-3 p-2 pixel-border border" style={{ backgroundColor: "var(--day-card)" }}>
            <p className="text-xs font-bold mb-1">🎮 Hybrid Physical + Virtual Game</p>
            <p className="text-xs text-gray-600">
              You play on a <strong>physical board</strong> with dice, tokens, and QR codes. The device records state and shows the virtual board.
            </p>
          </div>
          <ol className="list-decimal list-inside space-y-2 text-gray-600">
            <li><strong>Roll physical dice</strong> and enter the total within 60 seconds. Missing the timer skips your turn.</li>
            <li><strong>Move your physical token</strong> to the tile, then <strong>scan the tile's QR code</strong> to verify.</li>
            <li>
              <strong>Unowned property:</strong> Answer the quiz correctly to unlock purchase. Wrong or timeout = no purchase.
            </li>
            <li>
              <strong>Opponent-owned property:</strong> Pay rent. Wrong quiz answers or timeouts charge 1.5× rent (extra goes to public pool).
            </li>
            <li>
              <strong>Your property:</strong> Automatic check. Upgrade flow available when prompted.
            </li>
            <li>
              <strong>Bankruptcy:</strong> Negative balance ends the game. Highest balance (plus property value) wins.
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

      {/* Quiz Modal - Only show on current player's device, not central view */}
      {scannedPropertyId && showCentralView !== true && isMyTurn && (
        <QuizApiModal
          propertyId={scannedPropertyId}
          onClose={() => setScannedPropertyId(null)}
          onAnswered={handleQuizAnswered}
          roomId={session?.session_code}
        />
      )}

      {/* Quiz Status on Central View */}
      {turnPhase === "quiz" && showCentralView === true && currentPlayer && (
        <div className="col-span-1 md:col-span-4 pixel-card" style={{ backgroundColor: "var(--day-primary)", color: "white" }}>
          <p className="text-sm font-bold">
            {currentPlayer.username || `Player ${turnIndex + 1}`} is answering the quiz on their device...
          </p>
        </div>
      )}
    </div>
  )
}
