# Gameboard Setup Guide

## How to View Property Cards (QR Codes)

### Option 1: Open the HTML file directly
1. Navigate to the `qr-codes` folder in your project
2. Double-click on `index.html` to open it in your default web browser
3. Or right-click and select "Open with" → choose your browser

### Option 2: Open via file path
- **Windows**: Open File Explorer, navigate to `qr-codes` folder, double-click `index.html`
- **Mac/Linux**: Open Finder/Files, navigate to `qr-codes` folder, double-click `index.html`

### Option 3: Open via command line
```bash
# Windows
start qr-codes/index.html

# Mac
open qr-codes/index.html

# Linux
xdg-open qr-codes/index.html
```

The `index.html` file displays all 44 property cards with their QR codes in a grid layout. You can:
- View all tiles with their QR codes
- Print the page to get physical QR codes
- See tile numbers, names, and QR content for each tile

---

## Viewing the Printable Gameboard

### Step 1: Start the Development Server
Make sure your Next.js development server is running:
```bash
pnpm dev
```
The server should be running on `http://localhost:3000`

### Step 2: Open the Print Page
Navigate to the print page in your browser:
```
http://localhost:3000/print-board
```

This page uses the **exact same virtual board component** from the game page, so you'll see the board exactly as it appears in the game.

### Step 3: Print the Layout
1. Press **Ctrl+P** (Windows) or **Cmd+P** (Mac) to print
2. **Recommended settings:**
   - Paper size: **A3 Landscape** (11" x 17") or larger
   - Margins: **Minimum** or **None**
   - Background graphics: **Enabled**
   - Orientation: **Landscape**
   - Scale: **100%** or **Fit to page**

### Step 4: Assemble the Physical Board
1. Print the gameboard layout on large paper
2. Cut out each tile along the borders
3. Print QR codes from `qr-codes/index.html`
4. Match QR codes to tiles using tile numbers (#0-#43)
5. Attach QR codes to the corresponding tiles
6. Arrange tiles in a square formation:
   - **Top-left corner**: Tile #0 (Start)
   - **Top row**: Tiles #1-#13 (left to right)
   - **Top-right corner**: Tile #14
   - **Right column**: Tiles #15-#23 (top to bottom)
   - **Bottom-right corner**: Tile #24
   - **Bottom row**: Tiles #25-#37 (right to left)
   - **Bottom-left corner**: Tile #38
   - **Left column**: Tiles #39-#43 (bottom to top)

---

## Board Layout Structure

The board follows a standard Monopoly layout:
- **4 corners**: Start, Jail, Free Parking, Go to Jail
- **9 tiles** on left and right columns
- **15 tiles** on top and bottom rows
- **Total: 44 tiles** (numbered 0-43)

The center area is reserved for the game logo and can be used for placing game pieces, money, property cards, etc.

---

## Troubleshooting

### Can't open index.html?
- Make sure you're in the correct directory (`qr-codes` folder)
- Try opening with a different browser
- Check file permissions

### QR codes not generating?
- Ensure the dev server is running (`pnpm dev`)
- Check that the API endpoint `/api/tiles/all` is accessible
- Verify Node.js version (18+ recommended)

### Gameboard layout looks wrong?
- Make sure you're using a modern browser (Chrome, Firefox, Edge)
- Check browser console for errors
- Try printing to PDF first to preview the layout

### Tiles don't match?
- Verify tile numbers match between QR codes and layout
- Check that you're using the latest generated files
- Re-run both generation scripts if needed

---

## Quick Reference

| Command | Purpose |
|---------|---------|
| `pnpm generate-qr` | Generate QR code images |
| `pnpm dev` | Start dev server (required for print page) |
| Open `qr-codes/index.html` | View/print QR codes |
| Open `http://localhost:3000/print-board` | View/print board layout |

---

## File Locations

- **QR Codes**: `qr-codes/index.html` and `qr-codes/tile-*.png`
- **Printable Board**: `app/print-board/page.tsx` (view at `/print-board` when server is running)
- **Game Board Component**: `components/game-board.tsx` (used by both game and print page)
- **Scripts**: `scripts/generate-qr-images.js`

