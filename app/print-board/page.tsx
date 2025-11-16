"use client"

import { GameBoard } from "@/components/game-board"

/**
 * Print-friendly page that renders the game board without players
 * for physical board printing
 */
export default function PrintBoardPage() {
  // Empty players array - just render the board
  const emptyPlayers: any[] = []

  return (
    <div style={{
      padding: "20px",
      backgroundColor: "#f5f5f5",
      minHeight: "100vh",
    }}>
      <div className="no-print" style={{
        background: "white",
        padding: "20px",
        borderRadius: "8px",
        marginBottom: "20px",
        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
      }}>
        <h1>🎲 The Python City - Printable Gameboard</h1>
        <p><strong>Print Instructions:</strong></p>
        <ul style={{ marginLeft: "20px", marginTop: "10px" }}>
          <li>Click <strong>Ctrl+P</strong> (Windows) or <strong>Cmd+P</strong> (Mac) to print</li>
          <li>Select "Print to PDF" or use a large format printer</li>
          <li>Recommended: <strong>A3 Landscape</strong> (11" x 17" or bigger)</li>
          <li>Set margins to "Minimum" or "None"</li>
          <li>Enable "Background graphics" in print settings</li>
          <li>Set orientation to <strong>Landscape</strong></li>
          <li>Scale: <strong>100%</strong> or "Fit to page"</li>
        </ul>
      </div>

      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        width: "100%",
      }}>
        <div style={{
          maxWidth: "min(90vw, 1400px)",
          maxHeight: "min(90vh, 900px)",
          aspectRatio: "15 / 9",
        }}>
          <GameBoard players={emptyPlayers} />
        </div>
      </div>

      <div className="no-print" style={{
        background: "white",
        padding: "20px",
        borderRadius: "8px",
        marginTop: "20px",
        maxWidth: "1400px",
        marginLeft: "auto",
        marginRight: "auto",
      }}>
        <h2>📋 Setup Instructions</h2>
        <ul style={{ marginLeft: "20px", lineHeight: "1.8" }}>
          <li>Print this layout on large paper (A3 or 11"x17" recommended)</li>
          <li>Cut out each tile along the borders</li>
          <li>Print QR codes from <code>qr-codes/index.html</code></li>
          <li>Attach QR codes to the corresponding tiles using tile numbers (#0-#43)</li>
          <li>Arrange tiles in a square formation following the layout</li>
        </ul>
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: A3 landscape;
            margin: 0.5cm;
          }
          body {
            margin: 0;
            padding: 0;
            background: white;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  )
}

