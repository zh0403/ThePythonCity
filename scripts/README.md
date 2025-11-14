# QR Code Generator Script

Generate QR code images for all properties in a game session.

## Prerequisites

- Node.js 18+ (for built-in `fetch` support)
- Dev server running (for API access) OR set `NEXT_PUBLIC_BASE_URL` environment variable

## Installation

The required package is already installed:
```bash
pnpm add qrcode
```

## Usage

### Basic Usage

```bash
# Using npm script
pnpm generate-qr <sessionId>

# Or directly with node
node scripts/generate-qr-images.js <sessionId>
```

### With Custom Output Directory

```bash
pnpm generate-qr <sessionId> ./my-qr-codes
```

### Examples

```bash
# Generate QR codes for a session (default output: ./qr-codes)
pnpm generate-qr abc123-def456-ghi789

# Generate to custom directory
pnpm generate-qr abc123-def456-ghi789 ./printed-qr-codes

# Using full UUID
node scripts/generate-qr-images.js 550e8400-e29b-41d4-a716-446655440000
```

## Output

The script generates:

1. **PNG Images**: Individual QR code images for each property
   - Format: `tile-{number}-{property-name}.png`
   - Example: `tile-1-if-street.png`

2. **HTML Summary**: `index.html` - Printable page with all QR codes
   - Open in browser and print
   - Each QR code shows tile number and property name

3. **CSV File**: `qr-codes.csv` - Spreadsheet with all QR code data
   - Useful for reference or bulk operations

## Output Structure

```
qr-codes/
├── index.html          # Printable summary page
├── qr-codes.csv        # CSV with all QR code data
├── tile-1-if-street.png
├── tile-2-else-avenue.png
├── tile-3-loop-lane.png
└── ...
```

## Environment Variables

- `NEXT_PUBLIC_BASE_URL`: Base URL for API (default: `http://localhost:3000`)
  - Set this if your API is on a different URL
  - Example: `NEXT_PUBLIC_BASE_URL=https://yourdomain.com pnpm generate-qr <sessionId>`

## Notes

- QR codes contain: `tile:{number}` (e.g., `tile:1`)
- These QR codes are **reusable across ALL game sessions**
- Tile numbers (0-43) are stable and don't change between games
- Print once, use forever!

## Troubleshooting

**Error: "Failed to fetch QR codes"**
- Make sure your dev server is running (`pnpm dev`)
- Or set `NEXT_PUBLIC_BASE_URL` to your API URL

**Error: "MODULE_NOT_FOUND: qrcode"**
- Run: `pnpm add qrcode`

**Error: "fetch is not defined"**
- Update to Node.js 18+ or use a fetch polyfill

