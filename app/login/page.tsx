"use client"

import type React from "react"

import Link from "next/link"
import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"

export default function Login() {
  const searchParams = useSearchParams()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    // Check for redirect message
    const message = searchParams.get("message")
    if (message) {
      setError(message)
    }
  }, [searchParams])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      setError("Please fill in all fields")
      return
    }
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailOrUsername: email, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.message || "Login failed")
      localStorage.setItem("token", data.token)
      window.location.href = "/"
    } catch (err: any) {
      setError(err.message)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center pixel-grid max-w-md mx-auto py-8">
      <div className="col-span-1 w-full pixel-card">
        <h1 className="title-pixel text-2xl mb-6 text-center">LOGIN</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="subtitle-pixel block mb-2">EMAIL</label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError("")
              }}
              placeholder="your@email.com"
              className="pixel-input"
            />
          </div>

          <div>
            <label className="subtitle-pixel block mb-2">PASSWORD</label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setError("")
              }}
              placeholder="••••••••"
              className="pixel-input"
            />
          </div>

          {error && (
            <p
              style={{
                color: "var(--day-error)",
                borderWidth: "2px",
                borderStyle: "solid",
                borderColor: "var(--day-error)",
              }}
              className="pixel-border text-xs p-2"
            >
              ERROR: {error}
            </p>
          )}

          <button type="submit" className="pixel-button w-full font-bold">
            LOGIN
          </button>
        </form>

        <p className="text-sm mt-6 text-right">
          No account yet?{" "}
          <Link href="/register" className="font-bold" style={{ color: "var(--day-primary)" }}>
            REGISTER
          </Link>
        </p>
      </div>
    </div>
  )
}
