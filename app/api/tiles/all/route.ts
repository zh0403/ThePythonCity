import { NextResponse } from "next/server"
import { BOARD_TILES } from "@/lib/board-tiles"

export async function GET() {
  const tiles = BOARD_TILES.map((tile) => ({
    tile_number: tile.tileNumber,
    name: tile.name,
    concept: tile.concept ?? null,
    type: tile.type,
    color_group: tile.colorGroup ?? null,
    cost: tile.cost ?? null,
    rent: tile.rent ?? null,
    qr_content: `tile:${tile.tileNumber}`,
  }))

  return NextResponse.json({ tiles })
}


