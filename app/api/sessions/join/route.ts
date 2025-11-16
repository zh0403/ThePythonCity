import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { z } from "zod"
import { requireAuth } from "@/lib/api-helpers"
import { getServerSupabase } from "@/lib/supabase"

const schema = z.object({ code: z.string().min(4).max(12) })

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error
  const { payload } = auth
  try {
    const body = await req.json()
    const { code } = schema.parse(body)
    const supabase = getServerSupabase()
    
    // First, find the session by code (don't filter by status yet)
    const { data: session, error } = await supabase
      .from("game_sessions")
      .select("session_ID, status, host_ID")
      .eq("session_code", code.toUpperCase())
      .single()
    if (error || !session) throw error || new Error("Invalid session code")

    // Check if player is already in the session
    const { data: existingMembership } = await supabase
      .from("user_game_sessions")
      .select("player_ID")
      .eq("player_ID", payload.playerId)
      .eq("session_ID", session.session_ID)
      .maybeSingle()

    const isHost = session.host_ID === payload.playerId
    const isAlreadyInSession = !!existingMembership

    // Allow joining if:
    // 1. Session is waiting (normal join)
    // 2. Player is the host (can rejoin anytime)
    // 3. Player is already in the session (rejoining)
    if (session.status !== "waiting" && !isHost && !isAlreadyInSession) {
      throw new Error("Game has already started. Only the host or existing players can join.")
    }

    // Upsert membership (will create if new, update if exists)
    await supabase.from("user_game_sessions").upsert(
      { player_ID: payload.playerId, session_ID: session.session_ID },
      { onConflict: "player_ID,session_ID" }
    )

    return NextResponse.json({ session })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to join session" }, { status: 400 })
  }
}


