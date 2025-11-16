"use client"

import { useCallback } from "react"
import dynamic from "next/dynamic"

type ScannerWrapperProps = {
  onDecode: (text: string) => void
  onError?: (error: unknown) => void
  constraints?: MediaTrackConstraints
}

// Dynamically import to avoid SSR camera issues
const LazyScanner = dynamic(
  async () => {
    const mod = await import("@yudiel/react-qr-scanner")
    const Scanner = mod.Scanner
    const Wrapper = ({ onDecode, onError, constraints }: ScannerWrapperProps) => (
      <Scanner
        constraints={constraints}
        onError={onError}
        onScan={(codes) => {
          const first = codes[0]?.rawValue
          if (first) onDecode(first)
        }}
      />
    )
    return { default: Wrapper }
  },
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full text-white">
        <p className="text-xl font-bold">Loading camera...</p>
      </div>
    ),
  }
)

export default function ScannerPage() {
  const handleDecode = useCallback(
    (value: string) => {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage({ type: "QR_SCANNED", data: value }, window.location.origin)
        window.close()
      }
    },
    []
  )

  const handleClose = useCallback(() => {
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({ type: "QR_SCANNER_CLOSED" }, window.location.origin)
    }
    window.close()
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: "var(--day-bg)" }}>
      <div className="pixel-card w-full max-w-md">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="subtitle-pixel text-sm">Scan QR Code</p>
          </div>
          <button onClick={handleClose} className="pixel-button px-3 py-1 text-xs">
            CLOSE
          </button>
        </div>
        <div
          className="pixel-border border mb-3"
          style={{ aspectRatio: "3 / 4", backgroundColor: "#1f2937", position: "relative", minHeight: "320px" }}
        >
          <div className="absolute inset-0 flex items-center justify-center text-white z-10 pointer-events-none">
            <p className="text-lg font-bold">Open Your Camera</p>
          </div>
          <LazyScanner onDecode={handleDecode} onError={() => {}} constraints={{ facingMode: "environment" }} />
        </div>
        <div className="flex justify-start">
          <p className="text-xs text-gray-500">Position the property card inside the frame.</p>
        </div>
      </div>
    </div>
  )
}

