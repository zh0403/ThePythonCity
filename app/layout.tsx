import type React from "react"
import type { Metadata } from "next"
import { Press_Start_2P, Courier_Prime } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { ConditionalNavbar } from "@/components/conditional-navbar"

const pressStart = Press_Start_2P({ weight: "400", subsets: ["latin"] })
const courierPrime = Courier_Prime({ weight: "400", subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Monopoly: The Python City",
  description: "Learn Control Flow in Python through an interactive board game",
  generator: 'v0.app',
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
    userScalable: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className={`${courierPrime.className}`} style={{ backgroundColor: "var(--day-bg)" }}>
        <ThemeProvider>
          <ConditionalNavbar />
          <main className="min-h-screen" suppressHydrationWarning>{children}</main>
        </ThemeProvider>
      </body>
    </html>
  )
}
