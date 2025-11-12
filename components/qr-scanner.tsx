"use client"

import { useCallback, useEffect, useRef } from "react"

export function QRScanner({ onDecode, onClose, roomId }: { onDecode: (text: string) => void; onClose: () => void; roomId?: string }) {
  const popupRef = useRef<Window | null>(null)

  useEffect(() => {
    // Listen for messages from the popup window
    const handleMessage = (event: MessageEvent) => {
      // Verify origin for security
      if (event.origin !== window.location.origin) return

      if (event.data.type === "QR_SCANNED") {
        const scannedValue = event.data.data
        if (scannedValue) {
          onDecode(scannedValue)
        }
        onClose()
      } else if (event.data.type === "QR_SCANNER_CLOSED") {
        onClose()
      }
    }

    window.addEventListener("message", handleMessage)

    // Open popup window
    const width = 500
    const height = 700
    const left = window.screen.width / 2 - width / 2
    const top = window.screen.height / 2 - height / 2

    const popup = window.open(
      `/scanner${roomId ? `?roomId=${encodeURIComponent(roomId)}` : ""}`,
      "QRScanner",
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=no,toolbar=no,menubar=no,location=no`
    )

    if (popup) {
      popupRef.current = popup

      // Check if popup is closed
      const checkClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkClosed)
          onClose()
        }
      }, 500)

      return () => {
        clearInterval(checkClosed)
        window.removeEventListener("message", handleMessage)
        if (popup && !popup.closed) {
          popup.close()
        }
      }
    } else {
      // Popup was blocked
      alert("Please allow popups for this site to use the QR scanner.")
      onClose()
    }

    return () => {
      window.removeEventListener("message", handleMessage)
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close()
      }
    }
  }, [onDecode, onClose, roomId])

  // This component doesn't render anything - it just opens a popup
  return null
}





