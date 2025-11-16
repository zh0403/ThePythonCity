"use client"

import Link from "next/link"
import { useEffect, useState, useRef, useCallback } from "react"
import { getBrowserSupabase } from "@/lib/supabase"
import { useRouter, useSearchParams } from "next/navigation"
import { RoomQRCode } from "@/components/room-qr-code"
import { validateUserAndLogoutIfInvalid } from "@/lib/auth-utils"

const serializePlayers = (list: any[]) =>
  JSON.stringify(
    (list || [])
      .map((player) => ({
        id: player?.player_ID ?? "",
        balance: player?.balance ?? 0,
        position: player?.position ?? 0,
        propertyCount: player?.properties?.length ?? 0,
      }))
      .sort((a, b) => a.id.localeCompare(b.id))
  )

export default function Lobby() {
  const [session, setSession] = useState<any>(null)
  const [players, setPlayers] = useState<any[]>([])
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [hostId, setHostId] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const searchParams = useSearchParams()
  const router = useRouter()
  const hasInitialized = useRef(false)
  const playersSnapshotRef = useRef<string>("")
  const hostSnapshotRef = useRef<string | null>(null)
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle")
  const copyTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current)
        copyTimeoutRef.current = null
      }
    }
  }, [])

  const handleCopyRoomId = useCallback(async () => {
    if (!session?.session_code) return
    try {
      await navigator.clipboard.writeText(session.session_code)
      setCopyStatus("copied")
    } catch (err) {
      console.error("Copy failed", err)
      setCopyStatus("error")
    }

    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current)
    copyTimeoutRef.current = setTimeout(() => setCopyStatus("idle"), 2000)
  }, [session?.session_code])

  const applyPlayerUpdates = useCallback((nextPlayers: any[], nextHostId: string | null) => {
    const serialized = serializePlayers(nextPlayers)
    if (serialized !== playersSnapshotRef.current) {
      playersSnapshotRef.current = serialized
      setPlayers(nextPlayers)
    }

    const normalizedHost = nextHostId ?? null
    if (hostSnapshotRef.current !== normalizedHost) {
      hostSnapshotRef.current = normalizedHost
      setHostId(normalizedHost)
    }
  }, [])

  // Validate user exists in database on mount
  useEffect(() => {
    validateUserAndLogoutIfInvalid()
  }, [])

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
    // Get sessionId from URL or sessionStorage (client-side only) - only once
    if (hasInitialized.current) return
    if (typeof window === "undefined") return
    
    const urlSessionId = searchParams.get("sessionId")
    if (urlSessionId && urlSessionId !== "undefined" && urlSessionId !== sessionId) {
      setSessionId(urlSessionId)
      hasInitialized.current = true
      sessionStorage.setItem("lastSessionId", urlSessionId)
    } else if (!sessionId) {
      const stored = sessionStorage.getItem("lastSessionId")
      if (stored && stored !== "undefined") {
        setSessionId(stored)
        hasInitialized.current = true
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Only run once on mount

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
    
    let isMounted = true
    ;(async () => {
      try {
        setLoading(true)
        const sessionRes = await fetch(`/api/sessions/${sessionId}`)
        const sessionData = await sessionRes.json()
        if (!isMounted) return
        if (!sessionRes.ok) throw new Error(sessionData?.message || "Failed to load session")
        setSession(sessionData.session)
        applyPlayerUpdates(sessionData.players || [], sessionData.hostId || null)
        setError("")
      } catch (err: any) {
        if (isMounted) setError(err.message)
      } finally {
        if (isMounted) setLoading(false)
      }
    })()
    
    return () => {
      isMounted = false
    }
  }, [sessionId, applyPlayerUpdates])

  // Realtime: refresh when players join/leave
  useEffect(() => {
    if (!sessionId || sessionId === "undefined") return
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(sessionId)
    if (!isUuid) return

    let aborted = false
    const fetchLatest = async () => {
      try {
        const res = await fetch(`/api/sessions/${sessionId}`)
        const data = await res.json()
        if (res.ok && !aborted) {
          setSession(data.session)
          applyPlayerUpdates(data.players || [], data.hostId || null)
        }
      } catch {}
    }

    fetchLatest()
    const interval = setInterval(fetchLatest, 5000)

    return () => {
      aborted = true
      clearInterval(interval)
    }
  }, [sessionId, applyPlayerUpdates])

  useEffect(() => {
    if (session?.status === "active" && sessionId) {
      router.replace(`/game?sessionId=${sessionId}`)
    }
  }, [session?.status, sessionId, router])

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

  const handleStartGame = useCallback(async () => {
    if (!sessionId || sessionId === "undefined" || starting) return
    try {
      setStarting(true)
      setError("")

      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
      const res = await fetch(`/api/sessions/${sessionId}/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      })
      let data: any = {}
      try {
        data = await res.json()
      } catch {}
      if (!res.ok) {
        throw new Error(data?.message || "Failed to start game")
      }

      router.push(`/game?sessionId=${sessionId}`)
    } catch (err: any) {
      console.error("Failed to start game", err)
      setError(err?.message || "Failed to start game")
    } finally {
      setStarting(false)
    }
  }, [sessionId, starting, router])
 
  const isHost = currentUserId === hostId

  return (
    <div className="pixel-grid max-w-6xl mx-auto" suppressHydrationWarning>
      {/* Room ID Header - Full Width */}
      <div className="col-span-1 md:col-span-4 pixel-card" style={{ backgroundColor: "var(--day-input)" }}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <p className="subtitle-pixel text-sm mb-1">Room ID</p>
            <p className="title-pixel text-2xl tracking-wide">{session?.session_code ?? "–"}</p>
      </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyRoomId}
              className="pixel-button text-xs px-3 py-2"
              disabled={!session?.session_code}
            >
              {copyStatus === "copied" ? "COPIED!" : copyStatus === "error" ? "COPY FAILED" : "COPY"}
          </button>
          </div>
        </div>
      </div>

      {/* QR Code and Players Side by Side on Desktop */}
      <div className="col-span-1 md:col-span-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* QR Code for Joining (Host Only) */}
        {isHost && session?.session_code && sessionId && (
          <div className="pixel-card">
            <h2 className="subtitle-pixel text-base mb-3">SCAN TO JOIN</h2>
            <RoomQRCode sessionId={sessionId} roomCode={session.session_code} />
          </div>
        )}

        {/* Player Cards - Horizontal Grid (max 4) */}
        <div className={`pixel-card ${isHost ? "" : "md:col-span-2"}`}>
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
      </div>

      {/* Status Message - Full Width */}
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
          <button
            onClick={handleStartGame}
            disabled={starting}
            className="pixel-button flex-1 text-center font-bold disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {starting ? "STARTING..." : "START GAME"}
          </button>
        )}
      </div>
    </div>
  )
}
