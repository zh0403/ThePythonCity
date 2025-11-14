"use client"

import { useCallback, useEffect, useRef } from "react"

export function QRScanner({ onDecode, onClose, roomId }: { onDecode: (text: string) => void; onClose: () => void; roomId?: string }) {
  const popupRef = useRef<Window | null>(null)
  const hasOpenedRef = useRef(false)
  const onDecodeRef = useRef(onDecode)
  const onCloseRef = useRef(onClose)
  const checkClosedRef = useRef<NodeJS.Timeout | null>(null)

  // Update refs when callbacks change (without triggering effect)
  useEffect(() => {
    onDecodeRef.current = onDecode
    onCloseRef.current = onClose
  }, [onDecode, onClose])

  useEffect(() => {
    // Don't open if already opened or popup still exists
    if (hasOpenedRef.current) return
    if (popupRef.current && !popupRef.current.closed) return

    // Mark as opened immediately to prevent re-opening
    hasOpenedRef.current = true

    // Listen for messages from the popup window
    const handleMessage = (event: MessageEvent) => {
      // Verify origin for security
      if (event.origin !== window.location.origin) return

      if (event.data.type === "QR_SCANNED") {
        const scannedValue = event.data.data
        if (scannedValue) {
          onDecodeRef.current(scannedValue)
        }
        onCloseRef.current()
      } else if (event.data.type === "QR_SCANNER_CLOSED") {
        onCloseRef.current()
      }
    }

    window.addEventListener("message", handleMessage)

    // Store roomId in a variable to use the current value
    const currentRoomId = roomId

    // Open popup window
    const width = 500
    const height = 700
    const left = window.screen.width / 2 - width / 2
    const top = window.screen.height / 2 - height / 2

    const popup = window.open(
      `/scanner${currentRoomId ? `?roomId=${encodeURIComponent(currentRoomId)}` : ""}`,
      "QRScanner",
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=no,toolbar=no,menubar=no,location=no`
    )

    if (popup) {
      popupRef.current = popup

      // Check if popup is closed
      checkClosedRef.current = setInterval(() => {
        if (popup.closed) {
          if (checkClosedRef.current) {
            clearInterval(checkClosedRef.current)
            checkClosedRef.current = null
          }
          onCloseRef.current()
        }
      }, 500)
    } else {
      // Popup was blocked
      alert("Please allow popups for this site to use the QR scanner.")
      onCloseRef.current()
      hasOpenedRef.current = false
    }

    return () => {
      window.removeEventListener("message", handleMessage)
      if (checkClosedRef.current) {
        clearInterval(checkClosedRef.current)
        checkClosedRef.current = null
      }
      if (popup && !popup.closed) {
        popup.close()
      }
      hasOpenedRef.current = false
      popupRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Only run once on mount

  // This component doesn't render anything - it just opens a popup
  return null
}





