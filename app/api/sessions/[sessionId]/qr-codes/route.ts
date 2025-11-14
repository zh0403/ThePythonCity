import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getServerSupabase } from "@/lib/supabase"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const { sessionId } = await params
    if (!sessionId) {
      return NextResponse.json({ message: "sessionId is required" }, { status: 400 })
    }

    const supabase = getServerSupabase()

    // Fetch all properties for this session
    const { data: properties, error } = await supabase
      .from("properties")
      .select("property_ID, property_name, cost, rent, tile_number")
      .eq("session_ID", sessionId)
      .order("tile_number")

    if (error) throw error

    // Generate QR code data for each property
    // QR code contains: just the tile number (e.g., "1" or "tile:1")
    // This is stable across ALL games - same tile number always refers to the same position
    // Format: "tile:1" or just "1" - both work
    const qrCodes = (properties || []).map((prop) => ({
      property_ID: prop.property_ID,
      property_name: prop.property_name,
      cost: prop.cost,
      rent: prop.rent,
      tile_number: prop.tile_number,
      // QR code content: "tile:1" format (or just "1")
      // This allows the same QR codes to work across ALL game sessions
      qr_content: `tile:${prop.tile_number}`,
    }))

    return NextResponse.json({
      sessionId,
      qrCodes,
      instructions: {
        format: "Each QR code contains: tile:NUMBER (e.g., 'tile:1')",
        example: "tile:1",
        note: "Tile numbers (0-43) are stable across ALL games - print once, reuse forever!",
        stable: "These QR codes work for every game session. Print them once and place on your physical board.",
      },
    })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to fetch QR codes" }, { status: 400 })
  }
}

