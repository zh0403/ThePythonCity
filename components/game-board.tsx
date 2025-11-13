"use client"

import { useMemo } from "react"
import { BOARD_TILES, getColorGroupColor, type BoardTile } from "@/lib/board-tiles"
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

  const renderTile = (tile: BoardTile, side: number, indexInSide: number) => {
    const isCorner = tile.type === "corner"
    const playersOnTile = playersByPosition.get(tile.tileNumber) || []
    const colorBarColor = tile.colorGroup ? getColorGroupColor(tile.colorGroup) : undefined

    return (
      <div
        key={tile.tileNumber}
        className={`board-tile ${isCorner ? "board-corner" : ""} ${tile.type === "property" ? "board-property" : ""}`}
        style={{
          position: "relative",
          border: "2px solid var(--day-border)",
          backgroundColor: isCorner ? "var(--day-primary)" : "var(--day-card)",
          color: isCorner ? "white" : "var(--day-fg)",
          padding: isCorner ? "0.5rem" : "0.25rem",
          fontSize: isCorner ? "0.7rem" : "0.6rem",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          minHeight: isCorner ? "100px" : "60px",
          boxShadow: "2px 2px 0px rgba(0, 0, 0, 0.2)",
        }}
      >
        {colorBarColor && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "8px",
              backgroundColor: colorBarColor,
            }}
          />
        )}
        <div style={{ fontWeight: "bold", marginTop: colorBarColor ? "8px" : "0" }}>
          {tile.name}
        </div>
        {tile.concept && (
          <div style={{ fontSize: "0.5rem", opacity: 0.8, marginTop: "0.25rem" }}>
            {tile.concept}
          </div>
        )}
        {tile.type === "property" && tile.cost && (
          <div style={{ fontSize: "0.5rem", marginTop: "0.25rem" }}>
            ${tile.cost}
          </div>
        )}
        {playersOnTile.length > 0 && (
          <div
            style={{
              position: "absolute",
              bottom: "4px",
              right: "4px",
              display: "flex",
              gap: "2px",
              flexWrap: "wrap",
              maxWidth: "60px",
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

  // Split tiles into 4 sides
  const side1 = BOARD_TILES.slice(0, 10) // Bottom: 0-9 (left to right)
  const side2 = BOARD_TILES.slice(10, 20) // Left: 10-19 (bottom to top, reversed)
  const side3 = BOARD_TILES.slice(20, 30) // Top: 20-29 (right to left, reversed)
  const side4 = BOARD_TILES.slice(30, 40) // Right: 30-39 (top to bottom)

  return (
    <div
      className="game-board-container"
      style={{
        width: "100%",
        maxWidth: "900px",
        margin: "0 auto",
        aspectRatio: "1 / 1",
        position: "relative",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "auto repeat(9, 1fr) auto",
          gridTemplateRows: "auto repeat(9, 1fr) auto",
          gap: "2px",
          width: "100%",
          height: "100%",
        }}
      >
        {/* Center area */}
        <div
          style={{
            gridColumn: "2 / 11",
            gridRow: "2 / 11",
            backgroundColor: "var(--day-input)",
            border: "4px solid var(--day-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "inset 2px 2px 4px rgba(0, 0, 0, 0.1)",
          }}
        >
          <div
            style={{
              textAlign: "center",
              color: "var(--day-primary)",
              fontWeight: "bold",
              fontSize: "1.5rem",
            }}
          >
            🐍
            <div style={{ fontSize: "0.8rem", marginTop: "0.5rem" }}>Python City</div>
          </div>
        </div>

        {/* Side 1: Bottom row (tiles 0-9, left to right) */}
        {side1.map((tile, idx) => (
          <div key={tile.tileNumber} style={{ gridColumn: idx === 0 ? "1" : idx === 9 ? "11" : `${idx + 1}`, gridRow: "11" }}>
            {renderTile(tile, 1, idx)}
          </div>
        ))}

        {/* Side 2: Left column (tiles 10-19, bottom to top) */}
        {side2.map((tile, idx) => (
          <div key={tile.tileNumber} style={{ gridColumn: "1", gridRow: idx === 0 ? "10" : idx === 9 ? "1" : `${10 - idx}` }}>
            {renderTile(tile, 2, idx)}
          </div>
        ))}

        {/* Side 3: Top row (tiles 20-29, right to left) */}
        {side3.map((tile, idx) => (
          <div key={tile.tileNumber} style={{ gridColumn: idx === 0 ? "1" : idx === 9 ? "11" : `${11 - idx}`, gridRow: "1" }}>
            {renderTile(tile, 3, idx)}
          </div>
        ))}

        {/* Side 4: Right column (tiles 30-39, top to bottom) */}
        {side4.map((tile, idx) => (
          <div key={tile.tileNumber} style={{ gridColumn: "11", gridRow: idx === 0 ? "1" : idx === 9 ? "11" : `${idx + 1}` }}>
            {renderTile(tile, 4, idx)}
          </div>
        ))}
      </div>
    </div>
  )
}

