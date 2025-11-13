"use client"

interface PlayerTokenProps {
  playerIndex: number
  playerName: string
  position: number
  isCurrentTurn: boolean
}

export const TOKEN_COLORS = [
  "#EF4444", // Red
  "#3B82F6", // Blue
  "#10B981", // Green
  "#F59E0B", // Amber
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#06B6D4", // Cyan
  "#F97316", // Orange
]

export function PlayerToken({ playerIndex, playerName, position, isCurrentTurn }: PlayerTokenProps) {
  const color = TOKEN_COLORS[playerIndex % TOKEN_COLORS.length]
  
  return (
    <div
      className="player-token"
      style={{
        backgroundColor: color,
        border: isCurrentTurn ? "3px solid #FBBF24" : "2px solid #1F2937",
        boxShadow: isCurrentTurn ? "0 0 8px rgba(251, 191, 36, 0.6)" : "2px 2px 4px rgba(0, 0, 0, 0.3)",
      }}
      title={playerName}
    />
  )
}

