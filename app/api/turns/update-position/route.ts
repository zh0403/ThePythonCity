import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { z } from "zod"
import { getServerSupabase } from "@/lib/supabase"
import { requireAuth } from "@/lib/api-helpers"

const bodySchema = z.object({
  sessionId: z.string().uuid(),
  position: z.number().int().min(0).max(39),
})

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error

  try {
    const body = await req.json()
    const { sessionId, position } = bodySchema.parse(body)

    const supabase = getServerSupabase()

    // Update player position
    const { error } = await supabase
      .from("user_game_sessions")
      .update({ position })
      .eq("player_ID", auth.payload.playerId)
      .eq("session_ID", sessionId)

    if (error) throw error

    return NextResponse.json({ success: true, position })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to update position" }, { status: 400 })
  }
}

