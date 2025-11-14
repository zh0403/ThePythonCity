"use client"

import { QRCodeSVG } from "qrcode.react"
import { useCallback, useState } from "react"

interface RoomQRCodeProps {
  sessionId: string
  roomCode: string
}

export function RoomQRCode({ sessionId, roomCode }: RoomQRCodeProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle")
  const joinUrl = typeof window !== "undefined" 
    ? `${window.location.origin}/join?sessionId=${sessionId}`
    : ""

  const handleCopyUrl = useCallback(async () => {
    if (!joinUrl) return
    
    try {
      await navigator.clipboard.writeText(joinUrl)
      setCopyStatus("copied")
      setTimeout(() => setCopyStatus("idle"), 2000)
    } catch (err) {
      console.error("Failed to copy URL", err)
      setCopyStatus("error")
      setTimeout(() => setCopyStatus("idle"), 2000)
    }
  }, [joinUrl])

  if (!joinUrl) {
    return (
      <div className="pixel-border border p-4 text-center">
        <p className="text-xs text-gray-500">Loading QR code...</p>
      </div>
    )
  }

  return (
    <div className="pixel-border border p-4" style={{ backgroundColor: "var(--day-input)" }}>
      <div className="flex flex-col items-center gap-3">
        <div>
          <p className="text-sm font-bold mb-2 text-center">Scan to Join Game</p>
          <div className="flex justify-center p-4 bg-white rounded">
            <QRCodeSVG
              value={joinUrl}
              size={200}
              level="M"
              includeMargin={true}
            />
          </div>
        </div>
        
        <div className="w-full space-y-2">
          <div className="text-center">
            <p className="text-xs text-gray-600 mb-1">Room Code</p>
            <p className="text-lg font-bold tracking-wider">{roomCode}</p>
          </div>
          
          <button
            onClick={handleCopyUrl}
            className="pixel-button w-full text-xs"
            disabled={copyStatus !== "idle"}
          >
            {copyStatus === "copied" ? "✓ COPIED!" : copyStatus === "error" ? "✗ COPY FAILED" : "COPY JOIN URL"}
          </button>
          
          <p className="text-xs text-gray-500 text-center">
            Or share the room code: <strong>{roomCode}</strong>
          </p>
        </div>
      </div>
    </div>
  )
}

