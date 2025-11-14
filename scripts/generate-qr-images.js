/**
 * Generate QR code images for all board tiles
 * 
 * Usage:
 *   node scripts/generate-qr-images.js [outputDir]
 * 
 * Example:
 *   node scripts/generate-qr-images.js ./qr-codes
 */

const fs = require('fs').promises
const path = require('path')
const QRCode = require('qrcode')

async function generateQRImages(outputDir = './qr-codes') {
  try {
    // Check Node.js version for fetch support
    const nodeVersion = process.version
    const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0])
    if (majorVersion < 18) {
      console.warn('⚠️  Warning: Node.js 18+ recommended for fetch support')
      console.warn('   Consider using node-fetch or updating Node.js')
    }

    // Create output directory if it doesn't exist
    await fs.mkdir(outputDir, { recursive: true })

    // Fetch tile data from API
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
    const apiUrl = `${baseUrl}/api/tiles/all`
    
    console.log(`Fetching tile data from: ${apiUrl}`)
    console.log('Make sure your dev server is running (pnpm dev) if using localhost\n')
    
    const response = await fetch(apiUrl)
    
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || `Failed to fetch QR codes: ${response.status}`)
    }

    const data = await response.json()
    const tiles = data.tiles || []

    if (tiles.length === 0) {
      console.log('No tiles returned.')
      return
    }

    console.log(`Found ${tiles.length} tiles. Generating QR codes...`)

    // Generate QR code image for each tile
    const results = []
    for (const tile of tiles) {
      const slug = tile.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()
      const filename = `tile-${tile.tile_number}-${slug}.png`
      const filepath = path.join(outputDir, filename)

      // Generate QR code as PNG
      await QRCode.toFile(filepath, tile.qr_content, {
        type: 'png',
        width: 500,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'H', // High error correction for better scanning
      })

      results.push({
        tile_number: tile.tile_number,
        name: tile.name,
        type: tile.type,
        concept: tile.concept,
        qr_content: tile.qr_content,
        filename,
        filepath,
      })

      console.log(`✓ Generated: ${filename} (Tile #${tile.tile_number})`)
    }

    // Create a summary HTML file for easy viewing/printing
    const htmlContent = generateHTMLSummary(results)
    const htmlPath = path.join(outputDir, 'index.html')
    await fs.writeFile(htmlPath, htmlContent, 'utf-8')
    console.log(`\n✓ Created summary page: ${htmlPath}`)

    // Create a CSV file with all QR code data
    const csvContent = generateCSV(results)
    const csvPath = path.join(outputDir, 'qr-codes.csv')
    await fs.writeFile(csvPath, csvContent, 'utf-8')
    console.log(`✓ Created CSV file: ${csvPath}`)

    console.log(`\n✅ Successfully generated ${results.length} QR code images in: ${path.resolve(outputDir)}`)
    console.log(`\n📋 Next steps:`)
    console.log(`   1. Open ${htmlPath} in your browser`)
    console.log(`   2. Print the page (Ctrl+P / Cmd+P)`)
    console.log(`   3. Cut out each QR code and place on your physical board tiles`)

  } catch (error) {
    console.error('❌ Error:', error.message)
    if (error.code === 'MODULE_NOT_FOUND') {
      console.error('\n💡 Install required package: npm install qrcode')
    }
    process.exit(1)
  }
}

function generateHTMLSummary(results) {
  const cards = results
    .sort((a, b) => a.tile_number - b.tile_number)
    .map(qr => `
      <div class="qr-card" style="page-break-inside: avoid;">
        <div class="qr-header">
          <span class="tile-badge">Tile #${qr.tile_number}</span>
          <h3>${qr.name}</h3>
        </div>
        <div class="qr-image">
          <img src="${qr.filename}" alt="QR Code for ${qr.property_name}" />
        </div>
        <div class="qr-footer">
          <code>${qr.qr_content}</code>
          <p class="note">Reusable across all games!</p>
        </div>
      </div>
    `).join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Property QR Codes - Session ${sessionId}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #f5f5f5;
      padding: 20px;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
    }
    .header {
      background: white;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header h1 { margin-bottom: 10px; }
    .header p { color: #666; }
    .qr-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 20px;
      margin-bottom: 20px;
    }
    .qr-card {
      background: white;
      border-radius: 8px;
      padding: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      text-align: center;
    }
    .qr-header {
      margin-bottom: 15px;
    }
    .tile-badge {
      display: inline-block;
      background: #3b82f6;
      color: white;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: bold;
      margin-bottom: 8px;
    }
    .qr-header h3 {
      font-size: 18px;
      margin-top: 8px;
      color: #333;
    }
    .qr-image {
      margin: 15px 0;
    }
    .qr-image img {
      width: 200px;
      height: 200px;
      border: 2px solid #e5e7eb;
      border-radius: 4px;
    }
    .qr-footer {
      margin-top: 15px;
    }
    .qr-footer code {
      display: block;
      background: #f3f4f6;
      padding: 8px;
      border-radius: 4px;
      font-size: 12px;
      color: #666;
      margin-bottom: 5px;
    }
    .qr-footer .note {
      font-size: 11px;
      color: #10b981;
      font-weight: 500;
    }
    .instructions {
      background: #fef3c7;
      border-left: 4px solid #f59e0b;
      padding: 15px;
      border-radius: 4px;
      margin-top: 20px;
    }
    .instructions h2 {
      margin-bottom: 10px;
      color: #92400e;
    }
    .instructions ol {
      margin-left: 20px;
      color: #78350f;
    }
    .instructions li {
      margin: 5px 0;
    }
    @media print {
      body { background: white; padding: 0; }
      .header { page-break-after: avoid; }
      .qr-card { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Property QR Codes</h1>
      <p>Total Tiles: ${results.length}</p>
      <p>Generated: ${new Date().toLocaleString()}</p>
    </div>
    
    <div class="qr-grid">
      ${cards}
    </div>

    <div class="instructions">
      <h2>📋 Instructions:</h2>
      <ol>
        <li>Print this page (Ctrl+P / Cmd+P)</li>
        <li>Cut out each QR code card</li>
        <li>Place each QR code on the corresponding tile on your physical board</li>
        <li>Match the tile number on the QR code with the tile position on your board</li>
        <li><strong>✨ These QR codes work for ALL game sessions - print once, reuse forever!</strong></li>
      </ol>
    </div>
  </div>
</body>
</html>`
}

function generateCSV(results) {
  const headers = ['Tile Number', 'Tile Name', 'Type', 'QR Content', 'Filename']
  const rows = results
    .sort((a, b) => a.tile_number - b.tile_number)
    .map(qr => [
      qr.tile_number,
      qr.name,
      qr.type,
      qr.qr_content,
      qr.filename,
    ])

  return [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
  ].join('\n')
}

// Main execution
const outputDir = process.argv[2] || './qr-codes'

generateQRImages(outputDir)

