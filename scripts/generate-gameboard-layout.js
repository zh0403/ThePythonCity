/**
 * Generate printable gameboard layout
 * 
 * Usage:
 *   node scripts/generate-gameboard-layout.js [outputDir]
 * 
 * Example:
 *   node scripts/generate-gameboard-layout.js ./gameboard-layout
 */

const fs = require('fs').promises
const path = require('path')

// Import board tiles data (simplified version for Node.js)
// Since we can't easily import TypeScript, we'll fetch from API or define inline
const BOARD_SIDE_LENGTHS = {
  left: 9,
  top: 15,
  right: 9,
  bottom: 15
}

async function generateGameboardLayout(outputDir = './gameboard-layout') {
  try {
    // Create output directory
    await fs.mkdir(outputDir, { recursive: true })

    // Fetch tile data from API
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
    const apiUrl = `${baseUrl}/api/tiles/all`
    
    console.log(`Fetching tile data from: ${apiUrl}`)
    console.log('Make sure your dev server is running (pnpm dev) if using localhost\n')
    
    const response = await fetch(apiUrl)
    
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || `Failed to fetch tiles: ${response.status}`)
    }

    const data = await response.json()
    const tiles = data.tiles || []

    if (tiles.length === 0) {
      console.log('No tiles returned.')
      return
    }

    console.log(`Found ${tiles.length} tiles. Generating gameboard layout...`)

    // Organize tiles by side (as defined in board-tiles.ts)
    // The board has 44 tiles total, arranged in a square:
    // - LEFT column: 9 tiles (0-8), corners at start (0) and end (8)
    // - TOP row: 15 tiles (9-23), corner at end (22)
    // - RIGHT column: 9 tiles (24-32), corner at end (30)
    // - BOTTOM row: 11 tiles (33-43), no corner (Start is shared)
    const leftTiles = tiles.slice(0, 9)  // Tiles 0-8
    const topTiles = tiles.slice(9, 24)   // Tiles 9-23
    const rightTiles = tiles.slice(24, 33) // Tiles 24-32
    const bottomTiles = tiles.slice(33, 44) // Tiles 33-43
    
    // Extract corners (shared between sides)
    const startCorner = tiles[0]          // Tile 0 - Start (shared by LEFT and BOTTOM)
    const jailCorner = tiles[8]           // Tile 8 - Jail (end of LEFT, start of BOTTOM)
    const freeParkingCorner = tiles[22]   // Tile 22 - Free Parking (end of TOP, start of RIGHT)
    const goToJailCorner = tiles[30]      // Tile 30 - Go to Jail (end of RIGHT, start of TOP)
    
    // Extract sides without corners
    const leftSide = leftTiles.slice(1, 8)  // Tiles 1-7 (excluding corners 0 and 8)
    const topSide = topTiles.slice(0, -1)    // Tiles 9-21 (excluding corner 22)
    const rightSide = rightTiles.slice(0, -1) // Tiles 24-29 (excluding corner 30)
    const bottomSide = bottomTiles            // Tiles 33-43 (no corner, Start is tile 0)

    // Generate HTML layout
    const htmlContent = generateBoardHTML(
      startCorner, jailCorner, freeParkingCorner, goToJailCorner,
      leftSide, topSide, rightSide, bottomSide
    )
    const htmlPath = path.join(outputDir, 'gameboard-layout.html')
    await fs.writeFile(htmlPath, htmlContent, 'utf-8')
    console.log(`\n✓ Created gameboard layout: ${htmlPath}`)

    console.log(`\n✅ Successfully generated gameboard layout`)
    console.log(`\n📋 Next steps:`)
    console.log(`   1. Open ${htmlPath} in your browser`)
    console.log(`   2. Print the page (Ctrl+P / Cmd+P)`)
    console.log(`   3. Use "Print to PDF" or print on large paper`)
    console.log(`   4. Recommended: Print on A3 or larger paper for best results`)

  } catch (error) {
    console.error('❌ Error:', error.message)
    if (error.code === 'MODULE_NOT_FOUND') {
      console.error('\n💡 Install required packages if needed')
    }
    process.exit(1)
  }
}

function generateBoardHTML(startCorner, jailCorner, freeParkingCorner, goToJailCorner, leftSide, topSide, rightSide, bottomSide) {
  // Get color for tile type
  const getTileStyle = (tile) => {
    let bgColor = '#ffffff'
    let textColor = '#1a1a1a'
    let borderColor = '#e5e7eb'
    let borderWidth = '2px'
    
    if (tile.type === 'corner') {
      bgColor = '#6366f1'
      textColor = '#ffffff'
      borderColor = '#4f46e5'
      borderWidth = '3px'
    } else if (tile.type === 'chance') {
      bgColor = '#f3f4f6'
      borderColor = '#9ca3af'
      borderWidth = '2px'
    } else if (tile.type === 'tax') {
      bgColor = '#fee2e2'
      borderColor = '#ef4444'
      borderWidth = '2px'
    } else if (tile.type === 'railroad') {
      bgColor = '#f3f4f6'
      borderColor = '#6b7280'
      borderWidth = '2px'
    } else if (tile.type === 'utility') {
      bgColor = '#f3f4f6'
      borderColor = '#9ca3af'
      borderWidth = '2px'
    } else if (tile.type === 'property' && tile.color_group) {
      // Property with color group - add subtle color bar
      const colorMap = {
        brown: '#92400e',
        'light-blue': '#2563eb',
        pink: '#ec4899',
        orange: '#ea580c',
        red: '#dc2626',
        yellow: '#f59e0b',
        green: '#16a34a',
        'dark-blue': '#7c3aed'
      }
      borderColor = colorMap[tile.color_group] || '#e5e7eb'
      borderWidth = '3px'
    }
    
    return { bgColor, textColor, borderColor, borderWidth }
  }
  
  // Generate tile cells with optimized styling
  const generateTileCell = (tile) => {
    const style = getTileStyle(tile)
    const isCorner = tile.type === 'corner'
    
    return `
      <div class="tile-cell" style="background-color: ${style.bgColor}; color: ${style.textColor}; border: ${style.borderWidth} solid ${style.borderColor};">
        ${tile.color_group && !isCorner ? `<div class="color-bar" style="background-color: ${style.borderColor};"></div>` : ''}
        <div class="tile-number">#${tile.tile_number}</div>
        <div class="tile-name">${tile.name}</div>
        ${tile.concept ? `<div class="tile-concept">${tile.concept}</div>` : ''}
        ${tile.cost ? `<div class="tile-cost">$${tile.cost}</div>` : ''}
        ${tile.rent ? `<div class="tile-rent">$${tile.rent}</div>` : ''}
        ${!isCorner ? `<div class="tile-type">${tile.type.toUpperCase()}</div>` : ''}
      </div>
    `
  }

  // Generate corner tile with optimized styling
  const generateCornerTile = (tile) => {
    return `
      <div class="corner-tile">
        <div class="tile-number">#${tile.tile_number}</div>
        <div class="tile-name">${tile.name}</div>
        ${tile.concept ? `<div class="tile-concept">${tile.concept}</div>` : ''}
      </div>
    `
  }

  // Build the board grid (15x9 layout)
  // Note: Bottom row renders right-to-left, so we reverse it
  const bottomSideReversed = [...bottomSide].reverse()
  
  const boardHTML = `
    <div class="board-container">
      <!-- Top-left corner (Start) -->
      ${generateCornerTile(startCorner)}
      
      <!-- Top row (left to right) -->
      <div class="top-row">
        ${topSide.map(tile => generateTileCell(tile)).join('')}
      </div>
      
      <!-- Top-right corner (Free Parking) -->
      ${generateCornerTile(freeParkingCorner)}
      
      <!-- Middle section -->
      <div class="middle-section">
        <!-- Left column (top to bottom, excluding corners) -->
        <div class="left-column">
          ${leftSide.map(tile => generateTileCell(tile)).join('')}
        </div>
        
        <!-- Center area -->
        <div class="center-area">
          <div class="center-logo">
            <h1>THE PYTHON CITY</h1>
            <p>Monopoly Game Board</p>
            <p style="font-size: 12px; margin-top: 10px;">Print this layout to create your physical board</p>
            <p style="font-size: 10px; margin-top: 5px; color: #999;">44 Tiles Total</p>
          </div>
        </div>
        
        <!-- Right column (top to bottom, excluding corners) -->
        <div class="right-column">
          ${rightSide.map(tile => generateTileCell(tile)).join('')}
        </div>
      </div>
      
      <!-- Bottom-left corner (Jail - shared with left column end) -->
      ${generateCornerTile(jailCorner)}
      
      <!-- Bottom row (right to left) -->
      <div class="bottom-row">
        ${bottomSideReversed.map(tile => generateTileCell(tile)).join('')}
      </div>
      
      <!-- Bottom-right corner (Start - shared with left column start) -->
      ${generateCornerTile(startCorner)}
    </div>
  `

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Gameboard Layout - Printable</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    @media print {
      @page {
        size: A3 landscape;
        margin: 0.5cm;
      }
      body {
        margin: 0;
        padding: 10px;
        background: white;
      }
      .no-print {
        display: none;
      }
      .board-container {
        transform: scale(1);
        page-break-inside: avoid;
        max-width: 100%;
        width: 100%;
        margin: 0;
      }
      .tile-cell, .corner-tile {
        page-break-inside: avoid;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .color-bar {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: #f5f5f5;
      padding: 20px;
    }
    
    .header {
      background: white;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    
    .header h1 {
      margin-bottom: 10px;
    }
    
    .header p {
      color: #666;
      margin: 5px 0;
    }
    
    .board-container {
      display: grid;
      grid-template-columns: 100px repeat(13, 1fr) 100px;
      grid-template-rows: 100px repeat(7, 1fr) 100px;
      gap: 1px;
      background: #1a1a1a;
      padding: 3px;
      max-width: 1200px;
      margin: 0 auto;
      border: 3px solid #1a1a1a;
      aspect-ratio: 15 / 9;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    
    .corner-tile {
      grid-column: 1 / 2;
      grid-row: 1 / 2;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 8px;
      background-color: #6366f1;
      color: #ffffff;
      border: 3px solid #4f46e5;
      font-size: 9px;
      text-align: center;
      font-weight: bold;
      min-height: 100px;
    }
    
    .corner-tile:nth-of-type(2) {
      grid-column: 15 / 16;
      grid-row: 1 / 2;
    }
    
    .corner-tile:nth-of-type(3) {
      grid-column: 1 / 2;
      grid-row: 9 / 10;
    }
    
    .corner-tile:nth-of-type(4) {
      grid-column: 15 / 16;
      grid-row: 9 / 10;
    }
    
    .top-row {
      grid-column: 2 / 15;
      grid-row: 1 / 2;
      display: grid;
      grid-template-columns: repeat(13, 1fr);
      gap: 1px;
    }
    
    .bottom-row {
      grid-column: 2 / 15;
      grid-row: 9 / 10;
      display: grid;
      grid-template-columns: repeat(11, 1fr);
      gap: 1px;
      direction: rtl;
    }
    
    /* Ensure tiles are properly sized */
    .tile-cell, .corner-tile {
      box-sizing: border-box;
      overflow: hidden;
    }
    
    .middle-section {
      grid-column: 1 / 16;
      grid-row: 2 / 9;
      display: grid;
      grid-template-columns: 100px 1fr 100px;
      grid-template-rows: 1fr;
      gap: 1px;
    }
    
    .left-column {
      grid-column: 1 / 2;
      display: grid;
      grid-template-rows: repeat(7, 1fr);
      gap: 1px;
      direction: rtl;
    }
    
    .right-column {
      grid-column: 3 / 4;
      display: grid;
      grid-template-rows: repeat(6, 1fr);
      gap: 1px;
    }
    
    .center-area {
      grid-column: 2 / 3;
      background: #f9fafb;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px dashed #d1d5db;
      min-height: 100%;
    }
    
    .center-logo {
      text-align: center;
      padding: 15px;
    }
    
    .center-logo h1 {
      font-size: 28px;
      color: #1a1a1a;
      margin-bottom: 8px;
      font-weight: bold;
    }
    
    .center-logo p {
      color: #666;
      font-size: 12px;
      margin: 4px 0;
    }
    
    .tile-cell {
      background: #ffffff;
      padding: 6px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-size: 8px;
      text-align: center;
      min-height: 70px;
      position: relative;
      word-break: break-word;
    }
    
    .color-bar {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 6px;
      z-index: 1;
    }
    
    .tile-number {
      font-weight: bold;
      font-size: 9px;
      margin-bottom: 3px;
      color: #666;
      z-index: 2;
    }
    
    .tile-name {
      font-weight: bold;
      font-size: 10px;
      margin-bottom: 2px;
      line-height: 1.2;
      z-index: 2;
    }
    
    .tile-concept {
      font-size: 8px;
      color: #666;
      margin-bottom: 2px;
      font-style: italic;
      line-height: 1.1;
      z-index: 2;
    }
    
    .tile-cost {
      font-size: 9px;
      color: #16a34a;
      font-weight: bold;
      margin-top: 3px;
      z-index: 2;
    }
    
    .tile-rent {
      font-size: 8px;
      color: #dc2626;
      z-index: 2;
    }
    
    .tile-type {
      font-size: 7px;
      color: #999;
      margin-top: 3px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      z-index: 2;
    }
    
    .instructions {
      background: white;
      padding: 20px;
      border-radius: 8px;
      margin-top: 20px;
      max-width: 1400px;
      margin-left: auto;
      margin-right: auto;
    }
    
    .instructions h2 {
      margin-bottom: 15px;
    }
    
    .instructions ul {
      margin-left: 20px;
      line-height: 1.8;
    }
    
    .instructions li {
      margin-bottom: 8px;
    }
  </style>
</head>
<body>
  <div class="header no-print">
    <h1>🎲 The Python City - Gameboard Layout</h1>
    <p><strong>Print Instructions:</strong></p>
    <ul style="margin-left: 20px; margin-top: 10px;">
      <li>Click <strong>Ctrl+P</strong> (Windows) or <strong>Cmd+P</strong> (Mac) to print</li>
      <li>Select "Print to PDF" or use a large format printer</li>
      <li>Recommended paper size: <strong>A3 Landscape</strong> (11" x 17" or bigger)</li>
      <li>Set margins to "Minimum" or "None"</li>
      <li>Enable "Background graphics" in print settings</li>
      <li>Set orientation to <strong>Landscape</strong></li>
      <li>Scale: <strong>100%</strong> or "Fit to page"</li>
      <li>After printing, cut out each tile and place QR codes on them</li>
    </ul>
  </div>
  
  ${boardHTML}
  
  <div class="instructions no-print">
    <h2>📋 Setup Instructions</h2>
    <ul>
      <li>Print this layout on large paper (A3 or 11"x17" recommended)</li>
      <li>Cut out each tile along the borders</li>
      <li>Print QR codes from <code>qr-codes/index.html</code></li>
      <li>Attach QR codes to the corresponding tiles</li>
      <li>Arrange tiles in a square formation following the layout</li>
      <li>Use the tile numbers (#0-#43) to match QR codes correctly</li>
      <li>The board should form a complete square with corners at the four corners</li>
    </ul>
  </div>
</body>
</html>
  `
}

// Run if called directly
if (require.main === module) {
  const outputDir = process.argv[2] || './gameboard-layout'
  generateGameboardLayout(outputDir).catch(console.error)
}

module.exports = { generateGameboardLayout }

