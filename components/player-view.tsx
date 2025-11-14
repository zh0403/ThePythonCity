"use client"

import { useCallback, useState } from "react"
import { ActionTimer } from "@/components/action-timer"
import { QRScanner } from "@/components/qr-scanner"
import { QuizApiModal } from "@/components/quiz-api-modal"
import { TOKEN_COLORS } from "@/components/player-token"
import type { TimerPhase } from "@/lib/use-action-timer"

const PHASE_LABELS: Record<TimerPhase, string> = {
  idle: "Idle",
  dice: "Roll Dice",
  property: "Resolve Tile",
  quiz: "Answer Quiz",
  rent: "Pay Rent",
  upgrade: "Upgrade Property",
}

interface Player {
  player_ID: string
  username: string
  balance: number
  position: number
  properties: Array<{ property_ID: string; houses: number; hotels: number }>
}

interface PropertyResolution {
  status: "unowned" | "owned_by_self" | "pay_rent"
  property: { id: string; name: string; cost: number | null; rent: number | null }
  owner?: { player_ID: string; username: string; balance?: number | null }
  rentCharged?: number
}

interface PlayerViewProps {
  player: Player | null
  playerIndex: number
  sessionCode: string
  publicPool: number
  currentTurnIndex: number
  turnPhase: TimerPhase
  lastRoll: number | null
  timerState: {
    phase: TimerPhase
    timeLeft: number
    isRunning: boolean
  }
  isMyTurn: boolean
  onDiceSubmit: (roll: number) => void
  onScan: (text: string) => void
  onQuizAnswered: (isCorrect: boolean) => void
  scannedPropertyId: string | null
  diceInput: string
  setDiceInput: (value: string) => void
  loading: boolean
  activeResolution?: PropertyResolution | null
  onPurchase?: () => void
  onSkipPurchase?: () => void
  quizPassed?: boolean
  isPurchasing?: boolean
}

export function PlayerView({
  player,
  playerIndex,
  sessionCode,
  publicPool,
  currentTurnIndex,
  turnPhase,
  lastRoll,
  timerState,
  isMyTurn,
  onDiceSubmit,
  onScan,
  onQuizAnswered,
  scannedPropertyId,
  diceInput,
  setDiceInput,
  loading,
  activeResolution,
  onPurchase,
  onSkipPurchase,
  quizPassed = false,
  isPurchasing = false,
}: PlayerViewProps) {
  const [showScanner, setShowScanner] = useState(false)

  const handleDiceSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      const roll = parseInt(diceInput, 10)
      if (!Number.isNaN(roll) && roll >= 2 && roll <= 12) {
        onDiceSubmit(roll)
      }
    },
    [diceInput, onDiceSubmit]
  )

  const renderPropertyIndicators = (playerProps: any[]) => {
    if (!playerProps || playerProps.length === 0) {
      return <p className="text-xs text-gray-500">No properties</p>
    }

    const indicators = []
    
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
              backgroundColor: "#22c55e",
              flexShrink: 0,
              display: "block"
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
              backgroundColor: "#ef4444",
              flexShrink: 0,
              display: "block"
            }} 
            title="House"
          />
        )
      }
      
      // Property square frame with light blue background and dots inside
      indicators.push(
        <div 
          key={`prop-${idx}`}
          style={{ 
            width: "56px",
            height: "56px",
            border: "3px solid #3b82f6",
            backgroundColor: "#dbeafe", // Light blue background for all properties
            borderRadius: "6px",
            minWidth: "56px",
            minHeight: "56px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: "4px",
            padding: "4px",
            boxSizing: "border-box"
          }}
          title={`Property ${idx + 1}${hotels > 0 ? ` - ${hotels} hotel(s)` : houses > 0 ? ` - ${houses} house(s)` : " - No upgrades"}`}
        >
          {dots.length > 0 ? dots : <div style={{ width: "4px", height: "4px", backgroundColor: "#3b82f6", opacity: 0.3, borderRadius: "50%", flexShrink: 0, display: "block" }} />}
        </div>
      )
    })
    
    return (
      <div className="flex flex-wrap gap-2">
        {indicators}
      </div>
    )
  }

  if (loading || !player) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="pixel-card w-full max-w-md">
          <p className="text-center">Loading your game state...</p>
        </div>
      </div>
    )
  }

  const playerColor = TOKEN_COLORS[playerIndex % TOKEN_COLORS.length]

  return (
    <div className="min-h-screen p-4 max-w-md mx-auto pb-8">
      {/* Header */}
      <div className="pixel-card mb-4" style={{ backgroundColor: "var(--day-input)" }}>
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-xs text-gray-600">Room</p>
            <p className="text-lg font-bold">{sessionCode}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-600">Public Pool</p>
            <p className="text-lg font-bold" style={{ color: "var(--day-accent-2)" }}>
              ${publicPool.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Timer (only when it's my turn) */}
      {isMyTurn && timerState.isRunning && (
        <div className="pixel-card mb-4">
          <ActionTimer phase={timerState.phase} timeLeft={timerState.timeLeft} isRunning={timerState.isRunning} />
        </div>
      )}

      {/* Current Turn Indicator */}
      {isMyTurn && (
        <div className="pixel-card mb-4" style={{ backgroundColor: "var(--day-primary)", color: "white" }}>
          <p className="text-sm font-bold mb-1">YOUR TURN</p>
          <p className="text-xs opacity-90">Phase: {PHASE_LABELS[turnPhase] ?? "Idle"}</p>
          {lastRoll !== null && turnPhase !== "dice" && (
            <p className="text-xs opacity-75 mt-1">Last roll: {lastRoll}</p>
          )}
        </div>
      )}

      {/* Player Card */}
      <div className="pixel-card mb-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-sm font-bold uppercase">You</p>
            <p className="text-xs text-gray-600">{player.username}</p>
          </div>
          <span
            className="inline-flex"
            style={{
              height: "32px",
              width: "32px",
              borderRadius: "9999px",
              backgroundColor: playerColor,
              border: `3px solid ${isMyTurn ? "#FBBF24" : "rgba(17,24,39,0.75)"}`,
              boxShadow: `0 0 0 3px ${playerColor}33, 0 6px 12px ${playerColor}40`,
            }}
            title="Your token color"
          />
        </div>

        <div className="mb-3">
          <p className="text-xs text-gray-600 mb-1">Balance</p>
          <p className="text-xl font-bold" style={{ color: "var(--day-accent-2)" }}>
            ${player.balance?.toLocaleString?.() ?? player.balance}
          </p>
        </div>

        <div>
          <p className="text-xs text-gray-600 mb-2">Properties</p>
          <div className="min-h-12">{renderPropertyIndicators(player.properties || [])}</div>
        </div>
      </div>

      {/* Dice Input (only when it's my turn and dice phase) */}
      {isMyTurn && turnPhase === "dice" && (
        <div className="pixel-card mb-4">
          <div className="mb-3 p-3 pixel-border border" style={{ backgroundColor: "var(--day-input)" }}>
            <p className="text-sm font-bold mb-1">🎲 Roll Your Physical Dice</p>
            <p className="text-xs text-gray-600">Roll your physical dice, then enter the total below.</p>
          </div>
          <form onSubmit={handleDiceSubmit} className="flex flex-col gap-2">
            <input
              type="number"
              min={2}
              max={12}
              required
              value={diceInput}
              onChange={(e) => setDiceInput(e.target.value)}
              className="pixel-border border px-3 py-2 w-full focus:outline-none focus:ring-2 focus:ring-[var(--day-primary)]"
              placeholder="Enter dice total (2-12)"
            />
            <button type="submit" className="pixel-button w-full">
              Submit Roll
            </button>
          </form>
        </div>
      )}

      {/* Property Phase Instructions */}
      {isMyTurn && turnPhase === "property" && !activeResolution && (
        <div className="pixel-card mb-4">
          <div className="p-3 pixel-border border" style={{ backgroundColor: "var(--day-input)" }}>
            <p className="text-sm font-bold mb-1">📍 Move Your Token & Scan</p>
            <p className="text-xs text-gray-600 mb-3">
              Move your physical token to the tile, then scan the tile's QR code below.
            </p>
            <button
              onClick={() => setShowScanner(true)}
              className="pixel-button w-full font-bold"
            >
              SCAN QR CODE
            </button>
          </div>
        </div>
      )}

      {/* Quiz Phase Indicator */}
      {isMyTurn && turnPhase === "quiz" && (
        <div className="pixel-card mb-4">
          <div className="p-3 pixel-border border" style={{ backgroundColor: "var(--day-input)" }}>
            <p className="text-sm font-bold mb-1">📚 Answer the Quiz</p>
            <p className="text-xs text-gray-600">Answer the Python question to complete this action.</p>
          </div>
        </div>
      )}

      {/* Purchase Option (after correct quiz on unowned property) */}
      {isMyTurn && 
       turnPhase === "property" && 
       activeResolution?.status === "unowned" && 
       quizPassed &&
       !isPurchasing &&
       onPurchase && 
       onSkipPurchase && (
        <div className="pixel-card mb-4">
          <div className="p-3 pixel-border border" style={{ backgroundColor: "var(--day-success)", color: "white" }}>
            <p className="text-sm font-bold mb-2">✅ Quiz Passed!</p>
            <p className="text-xs mb-3 opacity-90">
              You can now purchase <strong>{activeResolution.property.name}</strong> for ${activeResolution.property.cost?.toLocaleString() ?? 0}
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={onPurchase}
                disabled={isPurchasing}
                className="pixel-button w-full font-bold"
                style={{ 
                  backgroundColor: isPurchasing ? "#ccc" : "white", 
                  color: isPurchasing ? "#666" : "var(--day-success)",
                  cursor: isPurchasing ? "not-allowed" : "pointer"
                }}
              >
                {isPurchasing ? "PURCHASING..." : `PURCHASE ($${activeResolution.property.cost?.toLocaleString() ?? 0})`}
              </button>
              <button
                onClick={onSkipPurchase}
                className="pixel-button w-full"
                style={{ backgroundColor: "transparent", color: "white", borderColor: "white" }}
              >
                SKIP PURCHASE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Waiting State */}
      {!isMyTurn && (
        <div className="pixel-card mb-4">
          <div className="p-3 text-center">
            <p className="text-sm text-gray-600">Waiting for your turn...</p>
            <p className="text-xs text-gray-500 mt-1">Watch the central screen for game progress</p>
          </div>
        </div>
      )}

      {/* QR Scanner */}
      {showScanner && (
        <QRScanner
          onDecode={onScan}
          onClose={() => setShowScanner(false)}
          roomId={sessionCode}
        />
      )}

      {/* Quiz Modal (only shows on current player's device) */}
      {scannedPropertyId && isMyTurn && (
        <QuizApiModal
          propertyId={scannedPropertyId}
          onClose={() => {}}
          onAnswered={onQuizAnswered}
          roomId={sessionCode}
        />
      )}
    </div>
  )
}

