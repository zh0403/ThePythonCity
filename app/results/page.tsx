"use client"

import Link from "next/link"
import { mockGameSessions } from "@/lib/mock-data"

/**
 * Results page - displays game end results
 * TODO: Replace mock data with real session data from API
 */
export default function Results() {
  const session = mockGameSessions[0]
  const sortedPlayers = [...session.players].sort((a, b) => b.money - a.money)
  const winner = sortedPlayers[0]

  return (
    <div className="pixel-grid max-w-4xl mx-auto">
      {/* Winner Announcement */}
      <div className="col-span-1 md:col-span-2 pixel-card" style={{ backgroundColor: "var(--day-accent-2)" }}>
        <h1 className="title-pixel text-2xl mb-2 text-center" style={{ color: "var(--day-fg)" }}>
          GAME OVER!
        </h1>
        <p className="text-center subtitle-pixel" style={{ color: "var(--day-fg)" }}>
          🏆 {winner.username} WINS! 🏆
        </p>
      </div>

      {/* Final Standings */}
      <div className="col-span-1 md:col-span-2 pixel-card">
        <h2 className="subtitle-pixel mb-3">FINAL STANDINGS</h2>
        <div className="space-y-2">
          {sortedPlayers.map((player, idx) => (
            <div
              key={player.id}
              className="pixel-border border p-2 flex justify-between items-center text-sm"
              style={{
                backgroundColor: idx === 0 ? "var(--day-accent-2)" : "transparent",
                fontWeight: idx === 0 ? "bold" : "normal",
              }}
            >
              <div>
                <p>
                  #{idx + 1} - {player.username}
                </p>
              </div>
              <div className="text-right">
                <p style={{ color: "var(--day-accent-2)", fontWeight: "bold" }}>${player.money.toLocaleString()}</p>
                <p className="text-xs">{player.properties.length} properties</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Session Summary */}
      <div className="col-span-1 md:col-span-2 pixel-card">
        <h2 className="subtitle-pixel mb-3">SESSION SUMMARY</h2>
        <div className="space-y-2 text-sm">
          <div className="pixel-border border p-2">
            <p className="subtitle-pixel text-xs mb-1">CODE</p>
            <p>{session.code}</p>
          </div>
          <div className="pixel-border border p-2">
            <p className="subtitle-pixel text-xs mb-1">PLAYERS</p>
            <p>{session.players.length}</p>
          </div>
          <div className="pixel-border border p-2">
            <p className="subtitle-pixel text-xs mb-1">DURATION</p>
            <p>~45 minutes</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="col-span-1 md:col-span-2 flex gap-2">
        <Link href="/" className="pixel-button flex-1 text-center font-bold">
          DASHBOARD
        </Link>
        <Link href="/lobby" className="pixel-button flex-1 text-center font-bold">
          PLAY AGAIN
        </Link>
      </div>
    </div>
  )
}
