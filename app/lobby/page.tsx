"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { getBrowserSupabase } from "@/lib/supabase"
import { useSearchParams } from "next/navigation"

export default function Lobby() {
  const [session, setSession] = useState<any>(null)
  const [players, setPlayers] = useState<any[]>([])
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [hostId, setHostId] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const searchParams = useSearchParams()

  useEffect(() => {
    // Get current user ID from JWT
    try {
      const token = localStorage.getItem("token")
      if (!token) return
      const payload = JSON.parse(atob(token.split(".")[1]))
      if (payload?.playerId) setCurrentUserId(payload.playerId)
    } catch {}
  }, [])

  useEffect(() => {
    // Get sessionId from URL or sessionStorage (client-side only)
    const urlSessionId = searchParams.get("sessionId")
    if (urlSessionId) {
      setSessionId(urlSessionId)
      if (typeof window !== "undefined") {
        sessionStorage.setItem("lastSessionId", urlSessionId)
      }
    } else if (typeof window !== "undefined") {
      const stored = sessionStorage.getItem("lastSessionId")
      if (stored) setSessionId(stored)
    }
  }, [searchParams])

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
        setHostId(sessionData.hostId || null)
        setError("")
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [sessionId])

  // Realtime: refresh when players join/leave
  useEffect(() => {
    if (!sessionId || sessionId === "undefined") return
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(sessionId)
    if (!isUuid) return
    const supabase = getBrowserSupabase()
    const channel = supabase
      .channel(`lobby-${sessionId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_game_sessions', filter: `session_ID=eq.${sessionId}` },
        async () => {
          try {
            const sessionRes = await fetch(`/api/sessions/${sessionId}`)
            const sessionData = await sessionRes.json()
            if (sessionRes.ok) {
              setPlayers(sessionData.players || [])
              setHostId(sessionData.hostId || null)
            }
          } catch {}
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'player_properties' },
        async () => {
          try {
            const sessionRes = await fetch(`/api/sessions/${sessionId}`)
            const sessionData = await sessionRes.json()
            if (sessionRes.ok) {
              setPlayers(sessionData.players || [])
            }
          } catch {}
        }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [sessionId])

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

  const isHost = currentUserId === hostId

  return (
    <div className="pixel-grid max-w-6xl mx-auto" suppressHydrationWarning>
      {/* Room ID Header */}
      <div className="col-span-1 md:col-span-4 pixel-card" style={{ backgroundColor: "var(--day-input)" }}>
        <div className="flex items-center justify-between">
          <div>
            <p className="subtitle-pixel text-sm mb-1">Room ID</p>
            <p className="title-pixel text-2xl tracking-wide">{session?.session_code ?? "–"}</p>
          </div>
        </div>
      </div>

      {/* Player Cards - Horizontal Grid (max 4) */}
      <div className="col-span-1 md:col-span-4 pixel-card">
        <h2 className="subtitle-pixel text-base mb-4">PLAYERS</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading ? (
            <div className="col-span-full">
              <p className="text-xs">Loading players...</p>
            </div>
          ) : players.length === 0 ? (
            <div className="col-span-full">
              <p className="text-xs text-gray-500">No players yet. Send the code to invite friends!</p>
            </div>
          ) : (
            players.slice(0, 4).map((player, idx) => {
              const isHostPlayer = player.player_ID === hostId
              return (
                <div key={player.player_ID} className="pixel-border border p-4" style={{ minHeight: "200px" }}>
                  <div className="mb-3">
                    <p className="font-bold text-sm uppercase tracking-wide mb-1">
                      Player {idx + 1}
                      {isHostPlayer && (
                        <span className="ml-2 px-2 py-0.5 text-xs pixel-border border" style={{ color: "var(--day-primary)" }}>
                          HOST
                        </span>
                      )}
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

      {/* Status Message */}
      <div className="col-span-1 md:col-span-4 pixel-card">
        <div className="pixel-border border p-3 text-sm" style={{ backgroundColor: "var(--day-input)" }}>
          {error && (
            <p style={{ color: "var(--day-error)" }} className="font-bold mb-2 uppercase">
              ERROR: {error}
            </p>
          )}
          {!error && loading && <p>Loading...</p>}
          {!error && !loading && (
            <p>
              {isHost
                ? "You are the host! Click START GAME when everyone is ready."
                : "Waiting the host to start..."}
            </p>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="col-span-1 md:col-span-4 flex gap-2">
        <Link href="/" className="pixel-button flex-1 text-center font-bold">
          QUIT
        </Link>
        {isHost && (
          <Link href={`/game?sessionId=${sessionId ?? ""}`} className="pixel-button flex-1 text-center font-bold">
            START GAME
          </Link>
        )}
      </div>
    </div>
  )
}
