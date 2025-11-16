"use client"

import Link from "next/link"
import { useState, useEffect } from "react"
import { validateUserAndLogoutIfInvalid, clearAuthTokens } from "@/lib/auth-utils"

type ProfileData = {
  player: {
    player_ID: string
    username: string
    email: string
    register_time: string
  }
  statistics: {
    totalGames: number
    gamesWon: number
    winRate: number
    accuracy: number
    totalAnswers: number
    correctAnswers: number
  }
  gameHistory: Array<{
    session_ID: string
    session_code: string
    date: string
    players: string[]
    winner: string
    winner_balance: number
    your_rank: number
    your_balance: number
    status: string
    duration: string
  }>
}

export default function Profile() {
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [profileData, setProfileData] = useState<ProfileData | null>(null)
  const [editForm, setEditForm] = useState({ username: "", email: "" })

  // Validate user exists in database on mount
  useEffect(() => {
    validateUserAndLogoutIfInvalid()
  }, [])

  useEffect(() => {
    ;(async () => {
      let res: Response | null = null
      try {
        setLoading(true)
        res = await fetch("/api/profile")
        const data = await res.json()
        if (!res.ok) {
          // If unauthorized, redirect to login
          if (res.status === 401 || res.status === 403) {
            localStorage.removeItem("token")
            sessionStorage.clear()
            window.location.href = "/login"
            return
          }
          throw new Error(data?.message || "Failed to load profile")
        }
        setProfileData(data)
        setEditForm({ username: data.player.username, email: data.player.email })
        setError("")
      } catch (err: any) {
        // If it's an auth error or network error, check if we should redirect
        if (res?.status === 401 || res?.status === 403 || err.message?.includes("Unauthorized")) {
          // Clear any stale tokens
          localStorage.removeItem("token")
          sessionStorage.clear()
          window.location.href = "/login"
          return
        }
        setError(err.message || "Failed to load profile")
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const handleSave = async () => {
    if (!profileData) return

    try {
      setSaving(true)
      setError("")
      setSuccess("")

      const updates: any = {}
      if (editForm.username !== profileData.player.username) {
        updates.username = editForm.username
      }
      if (editForm.email !== profileData.player.email) {
        updates.email = editForm.email
      }

      if (Object.keys(updates).length === 0) {
        setIsEditing(false)
        return
      }

      const res = await fetch("/api/profile/update", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data?.message || "Failed to update profile")

      // Update local state
      setProfileData({
        ...profileData,
        player: { ...profileData.player, ...data.player },
      })
      setSuccess("Profile updated successfully!")
      setIsEditing(false)

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000)
    } catch (err: any) {
      setError(err.message || "Failed to update profile")
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (profileData) {
      setEditForm({ username: profileData.player.username, email: profileData.player.email })
    }
    setIsEditing(false)
    setError("")
    setSuccess("")
  }

  const handleLogout = async () => {
    try {
      // Call logout API to clear HTTP-only cookie
      await fetch("/api/auth/logout", { method: "POST" })
    } catch (err) {
      // Continue even if API call fails
      if (process.env.NODE_ENV === "development") {
        console.error("Logout API error:", err)
      }
    } finally {
      // Clear all auth tokens
      clearAuthTokens()
      sessionStorage.clear()
      // Redirect to login
      window.location.href = "/login"
    }
  }

  if (loading) {
    return (
      <div className="pixel-grid max-w-4xl mx-auto">
        <div className="col-span-1 md:col-span-2 pixel-card">
          <p className="text-center">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (error || !profileData) {
    return (
      <div className="pixel-grid max-w-4xl mx-auto">
        <div className="col-span-1 md:col-span-2 pixel-card">
          <p style={{ color: "var(--day-error)" }} className="text-center">
            {error || "Failed to load profile"}
          </p>
          <Link href="/" className="pixel-button w-full mt-4 text-center font-bold">
            BACK
          </Link>
        </div>
      </div>
    )
  }

  const { player, statistics, gameHistory } = profileData
  const avatar = player.username.charAt(0).toUpperCase()
  const registerDate = new Date(player.register_time).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  })

  return (
    <div className="pixel-grid max-w-4xl mx-auto" suppressHydrationWarning>
      {/* Header */}
      <div className="col-span-1 md:col-span-2 pixel-card">
        <h1 className="title-pixel mb-2">PROFILE</h1>
        <p className="subtitle-pixel">{isEditing ? editForm.username : player.username}</p>
      </div>

      {/* User Card */}
      <div className="col-span-1 md:col-span-2 pixel-card">
        <div className="flex items-center gap-4">
          <div
            className="pixel-border border-2 w-20 h-20 flex items-center justify-center text-white text-2xl font-bold"
            style={{ backgroundColor: "var(--day-primary)" }}
          >
            {isEditing ? editForm.username.charAt(0).toUpperCase() : avatar}
          </div>
          <div className="flex-1">
            {isEditing ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs mb-1 block">Username</label>
                  <input
                    type="text"
                    value={editForm.username}
                    onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                    className="pixel-input w-full"
                    placeholder="Username"
                    minLength={3}
                    maxLength={32}
                  />
                </div>
                <div>
                  <label className="text-xs mb-1 block">Email</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="pixel-input w-full"
                    placeholder="Email"
                  />
                </div>
              </div>
            ) : (
              <>
                <p className="subtitle-pixel mb-2">{player.username}</p>
                <p className="text-sm text-gray-600">{player.email}</p>
                <p className="text-xs mt-2">Joined: {registerDate}</p>
              </>
            )}
          </div>
        </div>
        {(error || success) && (
          <div className="mt-3">
            {error && (
              <p className="text-xs" style={{ color: "var(--day-error)" }}>
                {error}
              </p>
            )}
            {success && (
              <p className="text-xs" style={{ color: "var(--day-success)" }}>
                {success}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="col-span-1 md:col-span-2 pixel-card">
        <h2 className="subtitle-pixel mb-3">STATISTICS</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <div className="pixel-border border p-2 text-center">
            <p className="text-xl font-bold" style={{ color: "var(--day-primary)" }}>
              {statistics.totalGames}
            </p>
            <p className="text-xs">GAMES</p>
          </div>
          <div className="pixel-border border p-2 text-center">
            <p className="text-xl font-bold" style={{ color: "var(--day-success)" }}>
              {statistics.gamesWon}
            </p>
            <p className="text-xs">WINS</p>
          </div>
          <div className="pixel-border border p-2 text-center">
            <p className="text-xl font-bold" style={{ color: "var(--day-accent-2)" }}>
              {statistics.winRate}%
            </p>
            <p className="text-xs">WIN RATE</p>
          </div>
          <div className="pixel-border border p-2 text-center">
            <p className="text-xl font-bold" style={{ color: "var(--day-warning)" }}>
              {statistics.accuracy}%
            </p>
            <p className="text-xs">ACCURACY</p>
          </div>
        </div>
      </div>

      {/* Game History */}
      <div className="col-span-1 md:col-span-2 pixel-card">
        <h2 className="subtitle-pixel mb-3">GAME HISTORY</h2>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {gameHistory.length === 0 ? (
            <p className="text-xs text-center text-gray-500 py-4">No games played yet</p>
          ) : (
            gameHistory.map((game) => (
              <div key={game.session_ID} className="pixel-border border p-2 text-sm">
                <div className="flex justify-between items-start mb-1">
                  <p className="font-bold">{game.date}</p>
                  <p
                    className="text-xs font-bold"
                    style={{
                      color: game.winner === player.username ? "var(--day-success)" : "var(--day-warning)",
                    }}
                  >
                    Rank #{game.your_rank}
                  </p>
                </div>
                <p className="text-xs text-gray-600">
                  Session Code: <span className="font-bold">{game.session_code}</span>
                </p>
                <p className="text-xs mt-1">
                  Winner: <span className="font-bold">{game.winner}</span>
                  {" | "}
                  Status: {game.status === "ended" ? "Completed" : game.status}
                  {game.session_code && ` | Code: ${game.session_code}`}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="col-span-1 md:col-span-2 flex gap-2">
        {isEditing ? (
          <>
            <button
              onClick={handleSave}
              disabled={saving}
              className="pixel-button flex-1 font-bold"
              style={{ opacity: saving ? 0.6 : 1 }}
            >
              {saving ? "SAVING..." : "SAVE"}
            </button>
            <button onClick={handleCancel} className="pixel-button flex-1 font-bold">
              CANCEL
            </button>
          </>
        ) : (
          <>
            <button onClick={() => setIsEditing(true)} className="pixel-button flex-1 font-bold">
              EDIT
            </button>
            <Link href="/" className="pixel-button flex-1 text-center font-bold">
              BACK
            </Link>
          </>
        )}
      </div>

      <div className="col-span-1 md:col-span-2">
        <button
          onClick={handleLogout}
          className="pixel-button w-full font-bold"
          style={{ backgroundColor: "var(--day-error)" }}
        >
          LOGOUT
        </button>
      </div>
    </div>
  )
}

