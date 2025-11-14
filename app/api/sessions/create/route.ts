import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { requireAuth } from "@/lib/api-helpers"
import { getServerSupabase } from "@/lib/supabase"
import { BOARD_TILES } from "@/lib/board-tiles"

function generateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let code = ""
  for (let i = 0; i < 6; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)]
  return code
}

async function resolveColumn(
  supabase: ReturnType<typeof getServerSupabase>,
  table: string,
  candidates: string[]
) {
  for (const candidate of candidates) {
    const { error } = await supabase.from(table).select(candidate).limit(1)
    if (!error) return candidate
  }
  throw new Error(`Unable to resolve column for ${table}: ${candidates.join(", ")}`)
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error
  if (!auth.payload) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }
  const { payload } = auth

  try {
    await req.json().catch(() => ({}))
    const supabase = getServerSupabase()

    // Resolve column names dynamically
    const sessionIdColumn = await resolveColumn(supabase, "game_sessions", ["session_ID", "session_id"])
    const propertySessionColumn = await resolveColumn(supabase, "properties", ["session_ID", "session_id"])

    const code = generateCode()
    const { data: session, error } = await supabase
      .from("game_sessions")
      .insert({ session_code: code, status: "waiting", host_ID: payload.playerId })
      .select(`${sessionIdColumn}, session_code, status, host_ID`)
      .single()
    if (error) throw error
    if (!session) throw new Error("Failed to create session")

    const sessionId = (session as any)[sessionIdColumn] as string

    // add host as participant
    await supabase.from("user_game_sessions").insert({
      player_ID: payload.playerId,
      session_ID: sessionId,
      balance: 1500,
      position: 0,
    })

    // Create properties for this session (property, railroad, and utility tiles - all purchasable)
    const purchasableTiles = BOARD_TILES.filter(
      (tile) => tile.type === "property" || tile.type === "railroad" || tile.type === "utility"
    )
    const propertiesToInsert = purchasableTiles.map((tile) => ({
      [propertySessionColumn]: sessionId,
      property_name: tile.name,
      cost: tile.cost ?? 0,
      rent: tile.rent ?? 0,
      tile_number: tile.tileNumber, // Store stable tile position for QR codes
    }))

    if (propertiesToInsert.length > 0) {
      const { error: propertyError } = await supabase.from("properties").insert(propertiesToInsert)
      if (propertyError) {
        console.error("Failed to create properties:", propertyError)
        // Don't fail the session creation if properties fail, but log it
      }
    }

    return NextResponse.json({ session, code })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to create session" }, { status: 400 })
  }
}


