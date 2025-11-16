"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "./theme-provider"
import { useEffect, useState } from "react"
import { clearAuthTokens } from "@/lib/auth-utils"

export function Navbar() {
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return null
  }

  const isAuthPage = pathname === "/login" || pathname === "/register"

  if (isAuthPage) {
    return (
      <nav
        style={{
          borderWidth: "4px",
          borderStyle: "solid",
          borderColor: "var(--day-border)",
          backgroundColor: "var(--day-bg)",
          padding: "1rem",
        }}
      >
        <div className="flex justify-between items-center">
          <Link href="/" className="flex items-center">
            <div style={{ position: "relative", width: 50, height: 50 }}>
              <Image src="/logo.png" alt="Monopoly: The Python City" fill style={{ objectFit: "contain" }} priority />
            </div>
          </Link>
          <button onClick={toggleTheme} className="pixel-button text-xs">
            {theme === "light" ? "🌙 NIGHT" : "☀️ DAY"}
          </button>
        </div>
      </nav>
    )
  }

  return (
    <nav
      style={{
        borderWidth: "4px",
        borderStyle: "solid",
        borderColor: "var(--day-border)",
        backgroundColor: "var(--day-bg)",
        padding: "1rem",
      }}
    >
      <div className="flex justify-between items-center max-w-7xl mx-auto">
        <Link href="/" className="flex items-center">
          <div style={{ position: "relative", width: 180, height: 44 }}>
            <Image src="/logo.png" alt="Monopoly: The Python City" fill style={{ objectFit: "contain" }} priority />
          </div>
        </Link>
        <div className="flex gap-2">
          <Link href="/profile" className="pixel-button text-xs">
            PROFILE
          </Link>
          <button
            onClick={async () => {
              try {
                await fetch("/api/auth/logout", { method: "POST" })
              } catch {}
              clearAuthTokens()
              window.location.href = "/login"
            }}
            className="pixel-button text-xs"
            title="Logout"
          >
            LOGOUT
          </button>
          <button onClick={toggleTheme} className="pixel-button text-xs">
            {theme === "light" ? "🌙 NIGHT" : "☀️ DAY"}
          </button>
        </div>
      </div>
    </nav>
  )
}
