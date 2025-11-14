"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"

export default function JoinPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const sessionId = searchParams.get("sessionId")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!sessionId) {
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

    // Check if user is authenticated
    const token = localStorage.getItem("token")
    if (!token) {
      setError("Please log in first")
      setLoading(false)
      return
    }

    // Verify session exists and is joinable
    ;(async () => {
      try {
        const res = await fetch(`/api/sessions/${sessionId}`)
        const data = await res.json()
        
        if (!res.ok) {
          throw new Error(data?.message || "Failed to load session")
        }

        // Check if session is in waiting or active state
        if (data.session?.status === "ended") {
          setError("This game has already ended")
          setLoading(false)
          return
        }

        // Check if player is already in the session
        const payload = JSON.parse(atob(token.split(".")[1]))
        const playerId = payload?.playerId
        
        const isAlreadyJoined = (data.players || []).some((p: any) => p.player_ID === playerId)
        
        if (!isAlreadyJoined) {
          // Try to join the session
          const joinRes = await fetch("/api/sessions/join", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ sessionId }),
          })
          
          const joinData = await joinRes.json()
          if (!joinRes.ok) {
            throw new Error(joinData?.message || "Failed to join session")
          }
        }

        // Redirect to game page with player view
        router.replace(`/game?sessionId=${sessionId}&view=player`)
      } catch (err: any) {
        setError(err.message || "Failed to join game")
        setLoading(false)
      }
    })()
  }, [sessionId, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="pixel-card w-full max-w-md">
          <p className="text-center">Joining game...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="pixel-card w-full max-w-md">
          <div className="p-4">
            <p className="text-center text-red-600 font-bold mb-4">Error: {error}</p>
            <div className="flex gap-2">
              <Link href="/" className="pixel-button flex-1 text-center">
                Go Home
              </Link>
              <Link href="/lobby" className="pixel-button flex-1 text-center">
                Back to Lobby
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}

