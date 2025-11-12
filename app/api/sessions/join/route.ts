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
    const { data: session, error } = await supabase
      .from("game_sessions")
      .select("session_ID, status")
      .eq("session_code", code.toUpperCase())
      .eq("status", "waiting")
      .single()
    if (error || !session) throw error || new Error("Invalid session code")

    // Upsert membership
    await supabase.from("user_game_sessions").upsert(
      { player_ID: payload.playerId, session_ID: session.session_ID },
      { onConflict: "player_ID,session_ID" }
    )

    return NextResponse.json({ session })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to join session" }, { status: 400 })
  }
}


