"use client"

import { useMemo } from "react"
import {
  BOARD_TILES,
  BOARD_SIDE_LENGTHS,
  getColorGroupColor,
  type BoardTile,
} from "@/lib/board-tiles"
import { PlayerToken } from "./player-token"

interface Player {
  player_ID: string
  username: string
  position: number
}

interface GameBoardProps {
  players: Player[]
  currentPlayerId?: string
}

export function GameBoard({ players, currentPlayerId }: GameBoardProps) {
  // Group players by position for stacking tokens
  const playersByPosition = useMemo(() => {
    const grouped = new Map<number, Array<Player & { playerIndex: number }>>()
    players.forEach((player, index) => {
      const pos = player.position ?? 0
      if (!grouped.has(pos)) {
        grouped.set(pos, [])
      }
      grouped.get(pos)!.push({ ...player, playerIndex: index })
    })
    return grouped
  }, [players])

  const renderTile = (tile: BoardTile) => {
    const isCorner = tile.type === "corner"
    const isChance = tile.type === "chance"
    const isRailroad = tile.type === "railroad"
    const isUtility = tile.type === "utility"
    const isTax = tile.type === "tax"
    const playersOnTile = playersByPosition.get(tile.tileNumber) || []
    const colorBarColor = tile.colorGroup ? getColorGroupColor(tile.colorGroup) : undefined
    // Special tiles (chance, railroad, utility, tax) share the same grey color bar
    const specialColorBar =
      isChance || isRailroad || isUtility || isTax ? "#9ca3af" : undefined
    const hasColorBar = colorBarColor || specialColorBar

    // Determine background color: corners are purple, others are white
    const backgroundColor = isCorner ? "#6366f1" : "#ffffff"

    // Pixel art style tile - uniform size for all tiles
    return (
      <div
        key={tile.tileNumber}
        style={{
          width: "100%",
          height: "100%",
          aspectRatio: "1",
          position: "relative",
          border: "3px solid #1a1a1a",
          backgroundColor: backgroundColor,
          color: isCorner ? "#ffffff" : "#1a1a1a",
          padding: "2px",
          fontSize: "clamp(6px, 0.8vw, 7px)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          boxShadow: "4px 4px 0px rgba(0, 0, 0, 0.3), inset 2px 2px 0px rgba(255, 255, 255, 0.2)",
          imageRendering: "pixelated",
          fontFamily: "monospace",
          textTransform: "uppercase",
          letterSpacing: "0.5px",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {/* Color bar for properties or special tiles */}
        {hasColorBar && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "10px",
              backgroundColor: colorBarColor || specialColorBar,
              borderBottom: "2px solid #1a1a1a",
            }}
          />
        )}
        
        {/* Tile content */}
        <div style={{ 
          marginTop: hasColorBar ? "10px" : "0",
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          minHeight: 0,
          textAlign: "center",
        }}>
          <div style={{ fontWeight: "bold", fontSize: "clamp(5px, 0.7vw, 6px)", lineHeight: "1.1", marginBottom: "1px", overflow: "hidden", textOverflow: "ellipsis" }}>
            {tile.name}
          </div>
          {tile.concept && (
            <div style={{ fontSize: "clamp(4px, 0.6vw, 5px)", opacity: 0.8, lineHeight: "1.1", marginBottom: "1px", overflow: "hidden", textOverflow: "ellipsis" }}>
              {tile.concept}
            </div>
          )}
          {tile.type === "property" && tile.cost && (
            <div style={{ fontSize: "clamp(5px, 0.7vw, 6px)", fontWeight: "bold", color: "#059669", marginTop: "auto" }}>
              ${tile.cost}
            </div>
          )}
        </div>

        {/* Player tokens */}
        {playersOnTile.length > 0 && (
          <div
            style={{
              position: "absolute",
              bottom: "2px",
              right: "2px",
              display: "flex",
              gap: "1px",
              flexWrap: "wrap",
              maxWidth: "40px",
            }}
          >
            {playersOnTile.map((player, idx) => (
              <PlayerToken
                key={player.player_ID}
                playerIndex={player.playerIndex}
                playerName={player.username}
                position={player.position}
                isCurrentTurn={player.player_ID === currentPlayerId}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  const leftEnd = BOARD_SIDE_LENGTHS.left
  const topEnd = leftEnd + BOARD_SIDE_LENGTHS.top
  const rightEnd = topEnd + BOARD_SIDE_LENGTHS.right

  // Split tiles into 4 sides (clockwise from start at tile 0, bottom-left corner)
  // Clockwise order: Left column → Top row → Right column → Bottom row
  const side1 = [...BOARD_TILES.slice(0, leftEnd)].reverse()
  const side2 = BOARD_TILES.slice(leftEnd, topEnd)
  const side3 = BOARD_TILES.slice(topEnd, rightEnd)
  // Bottom row: Don't reverse here, we'll render in reverse order instead
  const side4 = BOARD_TILES.slice(rightEnd)

  return (
    <div
      className="game-board-container"
      style={{
        width: "100%",
        maxWidth: "min(85vw, 1000px)",
        margin: "0 auto",
        aspectRatio: "15 / 9",
        position: "relative",
        overflow: "visible",
        display: "block",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(15, 1fr)",
          gridTemplateRows: "repeat(9, 1fr)",
          gap: "2px",
          width: "100%",
          height: "100%",
          backgroundColor: "#e5e7eb",
          padding: "2px",
          border: "4px solid #1a1a1a",
          boxShadow: "inset 2px 2px 0px rgba(0, 0, 0, 0.2)",
          minWidth: 0,
          minHeight: 0,
          position: "relative",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {/* Center area - pixel art style */}
        <div
          style={{
            gridColumn: "2 / 15",
            gridRow: "2 / 9",
            backgroundColor: "#f3f4f6",
            border: "4px solid #1a1a1a",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            boxShadow: "inset 4px 4px 0px rgba(0, 0, 0, 0.2), inset -2px -2px 0px rgba(255, 255, 255, 0.3)",
            imageRendering: "pixelated",
          }}
        >
          <img 
            src="/logo.png" 
            alt="Python City Logo"
            style={{
              width: "min(180px, 35vw)",
              height: "min(180px, 35vw)",
              imageRendering: "pixelated",
              objectFit: "contain",
            }}
          />
          <div
            style={{
              textAlign: "center",
              color: "#6366f1",
              fontWeight: "bold",
              fontSize: "clamp(0.5rem, 1.2vw, 0.7rem)",
              fontFamily: "monospace",
              textShadow: "2px 2px 0px rgba(0, 0, 0, 0.3)",
              marginTop: "0.2rem",
              textTransform: "uppercase",
              letterSpacing: "1px",
            }}
          >
            Python City
          </div>
        </div>

        {/* Side 1: Left column (bottom to top) */}
        {side1.map((tile, idx) => {
          if (idx === 0) {
            // Top-left corner
            return (
              <div key={tile.tileNumber} style={{ gridColumn: "1", gridRow: "1" }}>
                {renderTile(tile)}
              </div>
            )
          }
          if (idx === side1.length - 1) {
            // Bottom-left corner
            return (
              <div key={tile.tileNumber} style={{ gridColumn: "1", gridRow: "9" }}>
                {renderTile(tile)}
              </div>
            )
          }

          const nonCornerCount = Math.max(1, side1.length - 2)
          const nonCornerIndex = idx - 1
          const ratio =
            nonCornerCount <= 1 ? 0 : nonCornerIndex / Math.max(1, nonCornerCount - 1)
          const row = Math.round(2 + ratio * (8 - 2))
          const finalRow = Math.max(2, Math.min(8, row))

          return (
            <div key={tile.tileNumber} style={{ gridColumn: "1", gridRow: `${finalRow}` }}>
              {renderTile(tile)}
            </div>
          )
        })}

        {/* Side 2: Top row (left to right) */}
        {side2.map((tile, idx) => {
          if (tile.type === "corner") {
            return (
              <div key={tile.tileNumber} style={{ gridColumn: "15", gridRow: "1" }}>
                {renderTile(tile)}
              </div>
            )
          }

          const nonCornerCount = Math.max(1, side2.length - 1)
          const ratio =
            nonCornerCount <= 1 ? 0 : idx / Math.max(1, nonCornerCount - 1)
          const col = Math.round(2 + ratio * (14 - 2))
          const finalCol = Math.max(2, Math.min(14, col))

          return (
            <div key={tile.tileNumber} style={{ gridColumn: `${finalCol}`, gridRow: "1" }}>
              {renderTile(tile)}
            </div>
          )
        })}

        {/* Side 3: Right column (top to bottom) */}
        {side3.map((tile, idx) => {
          if (tile.type === "corner") {
            return (
              <div key={tile.tileNumber} style={{ gridColumn: "15", gridRow: "9" }}>
                {renderTile(tile)}
              </div>
            )
          }

          const nonCornerCount = Math.max(1, side3.length - 1)
          const ratio =
            nonCornerCount <= 1 ? 0 : idx / Math.max(1, nonCornerCount - 1)
          const row = Math.round(2 + ratio * (8 - 2))
          const finalRow = Math.max(2, Math.min(8, row))

          return (
            <div key={tile.tileNumber} style={{ gridColumn: "15", gridRow: `${finalRow}` }}>
              {renderTile(tile)}
            </div>
          )
        })}

        {/* Side 4: Bottom row (right to left) */}
        {side4.slice().reverse().map((tile, idx) => {
          // Render in reverse order (right to left) by reversing the array before mapping
          if (tile.type === "corner") {
            // Corners are handled in their respective sides, skip here
            return null
          }
          const nonCornerCount = Math.max(1, side4.length - 1)
          const ratio = nonCornerCount === 0 ? 0 : idx / nonCornerCount
          const col = Math.round(14 - ratio * (14 - 2))
          // Ensure col is within bounds
          const finalCol = Math.max(2, Math.min(14, col))
          return (
            <div 
              key={tile.tileNumber} 
              style={{ 
                gridColumn: `${finalCol}`, 
                gridRow: "9"
              }}
            >
              {renderTile(tile)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
