"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { QRCodeSVG } from "qrcode.react"

interface QRCodeData {
  property_ID: string
  property_name: string
  cost: number
  rent: number
  tile_number: number
  qr_content: string
}

export default function GenerateQRPage() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get("sessionId")
  const [qrCodes, setQrCodes] = useState<QRCodeData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!sessionId) {
      setError("No sessionId provided. Add ?sessionId=YOUR_SESSION_ID to the URL")
      setLoading(false)
      return
    }

    ;(async () => {
      try {
        const res = await fetch(`/api/sessions/${sessionId}/qr-codes`)
        const data = await res.json()
        if (!res.ok) throw new Error(data?.message || "Failed to fetch QR codes")
        setQrCodes(data.qrCodes || [])
      } catch (err: any) {
        setError(err.message || "Failed to load QR codes")
      } finally {
        setLoading(false)
      }
    })()
  }, [sessionId])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading QR codes...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="pixel-card max-w-md">
          <p className="text-red-600">{error}</p>
          <p className="text-sm text-gray-600 mt-2">
            Usage: /generate-qr?sessionId=YOUR_SESSION_ID
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-2">Property QR Codes</h1>
          <p className="text-gray-600">
            Print these QR codes and place them on your physical board tiles. Each QR code contains the property ID.
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Session ID: {sessionId}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {qrCodes.map((qr) => (
            <div
              key={qr.property_ID}
              className="pixel-card p-4 bg-white"
              style={{ pageBreakInside: "avoid" }}
            >
              <div className="text-center mb-3">
                <div className="mb-2">
                  <span className="inline-block px-2 py-1 text-xs font-bold bg-blue-100 text-blue-800 rounded">
                    Tile #{qr.tile_number}
                  </span>
                </div>
                <h3 className="font-bold text-lg mb-1">{qr.property_name}</h3>
                <p className="text-xs text-gray-600">
                  Cost: ${qr.cost.toLocaleString()} | Rent: ${qr.rent.toLocaleString()}
                </p>
              </div>
              
              <div className="flex justify-center mb-3">
                <QRCodeSVG
                  value={qr.qr_content}
                  size={200}
                  level="H"
                  includeMargin={true}
                />
              </div>
              
              <div className="text-center">
                <p className="text-xs text-gray-500 font-mono">
                  {qr.qr_content}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  (Reusable across all games!)
                </p>
              </div>
            </div>
          ))}
        </div>

        {qrCodes.length === 0 && (
          <div className="pixel-card p-8 text-center">
            <p className="text-gray-600">No properties found for this session.</p>
            <p className="text-sm text-gray-500 mt-2">
              Make sure the session has been created and has properties.
            </p>
          </div>
        )}

        <div className="mt-8 p-4 pixel-card bg-yellow-50">
          <h2 className="font-bold mb-2">📋 Instructions:</h2>
          <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
            <li>Print this page (or use browser print: Ctrl+P / Cmd+P)</li>
            <li>Cut out each QR code card</li>
            <li>Place each QR code on the corresponding tile on your physical board</li>
            <li>Make sure the QR code matches the property name and tile number</li>
            <li>Players will scan these QR codes when they land on properties</li>
            <li className="font-bold text-green-700">✨ These QR codes work for ALL game sessions - print once, reuse forever!</li>
          </ol>
        </div>
      </div>
    </div>
  )
}

