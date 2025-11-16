"use client"

import type React from "react"

import Link from "next/link"
import { useEffect, useState } from "react"
import { validateUserAndLogoutIfInvalid } from "@/lib/auth-utils"

export default function Dashboard() {
  const [sessionCode, setSessionCode] = useState("")
  const [error, setError] = useState("")
  const [username, setUsername] = useState("PLAYER")
  const [stats, setStats] = useState<{
    totalGames: number
    winRate: number
    accuracy: number
  } | null>(null)
  const [loadingStats, setLoadingStats] = useState(true)

  // Validate user exists in database on mount
  useEffect(() => {
    validateUserAndLogoutIfInvalid()
  }, [])

  useEffect(() => {
    // Attempt to read username from JWT payload if stored locally
    try {
      const token = localStorage.getItem("token")
      if (!token) return
      const payload = JSON.parse(atob(token.split(".")[1]))
      if (payload?.username) setUsername(payload.username)
    } catch {}
  }, [])

  useEffect(() => {
    // Fetch player stats
    ;(async () => {
      try {
        setLoadingStats(true)
        const res = await fetch("/api/profile")
        if (res.ok) {
          const data = await res.json()
          if (data.statistics) {
            setStats({
              totalGames: data.statistics.totalGames || 0,
              winRate: data.statistics.winRate || 0,
              accuracy: data.statistics.accuracy || 0,
            })
          }
        }
      } catch (err) {
        // Silently fail - stats are optional
        console.error("Failed to load stats:", err)
      } finally {
        setLoadingStats(false)
      }
    })()
  }, [])

  const handleJoinGame = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!sessionCode.trim()) {
      setError("Please enter a session code")
      return
    }
    try {
      const res = await fetch("/api/sessions/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: sessionCode.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.message || "Failed to join session")
      try { sessionStorage.setItem("lastSessionId", data.session.session_ID) } catch {}
      window.location.href = `/lobby?sessionId=${data.session.session_ID}`
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleCreateGame = async () => {
    try {
      const res = await fetch("/api/sessions/create", { method: "POST" })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.message || "Failed to create")
      try { sessionStorage.setItem("lastSessionId", data.session.session_ID) } catch {}
      window.location.href = `/lobby?sessionId=${data.session.session_ID}`
    } catch (err: any) {
      setError(err.message)
    }
  }

  return (
    <div className="pixel-grid max-w-6xl mx-auto" suppressHydrationWarning>
      {/* Header */}
      <div className="col-span-1 md:col-span-3 pixel-card">
        <h1 className="title-pixel mb-2">WELCOME BACK!</h1>
        <p className="subtitle-pixel" style={{ color: "var(--day-accent-1)" }}>{username}</p>
      </div>

      {/* Host Game and Join Game - side by side */}
      <div className="col-span-1 md:col-span-1 pixel-card">
        <h2 className="subtitle-pixel mb-3">HOST A GAME</h2>
        <p className="text-sm mb-4">Create a new game and invite friends to join</p>
        <button onClick={handleCreateGame} className="pixel-button w-full">
          CREATE GAME
        </button>
      </div>

      <div className="col-span-1 md:col-span-2 pixel-card">
        <h2 className="subtitle-pixel mb-3">JOIN A GAME</h2>
        <form onSubmit={handleJoinGame} className="space-y-3">
          <input
            type="text"
            placeholder="Enter session code"
            value={sessionCode}
            onChange={(e) => {
              setSessionCode(e.target.value)
              setError("")
            }}
            className="pixel-input uppercase"
          />
          {error && (
            <p style={{ color: "var(--day-error)" }} className="text-xs">
              {error}
            </p>
          )}
          <button type="submit" className="pixel-button w-full">
            JOIN
          </button>
        </form>
      </div>

      {/* Quick Stats */}
      <div className="col-span-1 md:col-span-3 pixel-card">
        <h3 className="subtitle-pixel mb-3">YOUR STATS</h3>
        <div className="grid grid-cols-3 gap-2 text-sm">
          <div className="pixel-border border p-2 text-center">
            <p className="font-bold" style={{ color: "var(--day-accent-2)" }}>
              {loadingStats ? "..." : stats?.totalGames ?? 0}
            </p>
            <p className="text-xs">TOTAL GAMES</p>
          </div>
          <div className="pixel-border border p-2 text-center">
            <p className="font-bold" style={{ color: "var(--day-success)" }}>
              {loadingStats ? "..." : stats?.winRate ?? 0}%
            </p>
            <p className="text-xs">WIN RATE</p>
          </div>
          <div className="pixel-border border p-2 text-center">
            <p className="font-bold" style={{ color: "var(--day-primary)" }}>
              {loadingStats ? "..." : stats?.accuracy ?? 0}%
            </p>
            <p className="text-xs">ACCURACY</p>
          </div>
        </div>
      </div>
    </div>
  )
}
