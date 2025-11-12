"use client"

import type React from "react"

import Link from "next/link"
import { useState } from "react"

export default function Register() {
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username || !email || !password || !confirmPassword) {
      setError("Please fill in all fields")
      return
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match")
      return
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters")
      return
    }
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.message || "Registration failed")
      // Auto login after register
      const loginRes = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailOrUsername: email, password }),
      })
      const loginData = await loginRes.json()
      if (!loginRes.ok) throw new Error(loginData?.message || "Auto-login failed")
      localStorage.setItem("token", loginData.token)
      window.location.href = "/"
    } catch (err: any) {
      setError(err.message)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center pixel-grid max-w-md mx-auto py-8">
      <div className="col-span-1 w-full pixel-card">
        <h1 className="title-pixel text-2xl mb-6 text-center">REGISTER</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="subtitle-pixel block mb-2">USERNAME</label>
            <input
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                setError("")
              }}
              placeholder="PythonMaster"
              className="pixel-input"
            />
          </div>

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

          <div>
            <label className="subtitle-pixel block mb-2">CONFIRM PASSWORD</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value)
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
            REGISTER
          </button>
        </form>

        <p className="text-sm mt-6">
          Already have an account?{" "}
          <Link href="/login" className="font-bold" style={{ color: "var(--day-primary)" }}>
            LOGIN
          </Link>
        </p>
      </div>
    </div>
  )
}
