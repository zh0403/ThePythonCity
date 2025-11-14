import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { randomUUID } from "crypto"
import { z } from "zod"

import { requireAuth } from "@/lib/api-helpers"
import { getServerSupabase } from "@/lib/supabase"

const bodySchema = z.object({
  sessionId: z.string().uuid(),
  turnIndex: z.number().int().min(0),
  phase: z.enum(["idle", "dice", "property", "quiz", "rent", "upgrade"]),
  duration: z.number().int().min(0).max(3600),
  lastRoll: z.number().int().min(0).max(12).nullable().optional(),
  expectedStateId: z.string().uuid().optional(),
  payload: z.record(z.any()).nullable().optional(),
})

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error

  try {
    const body = bodySchema.parse(await req.json())
    const supabase = getServerSupabase()

    // Ensure the caller belongs to the session
    const { data: membership, error: membershipError } = await supabase
      .from("user_game_sessions")
      .select("player_ID")
      .eq("session_ID", body.sessionId)
      .eq("player_ID", auth.payload.playerId)
      .maybeSingle()

    if (membershipError) throw membershipError
    if (!membership) {
      return NextResponse.json({ message: "You are not part of this session" }, { status: 403 })
    }

    const updates = {
      current_turn_index: body.turnIndex,
      current_phase: body.phase,
      phase_duration: body.duration,
      phase_started_at: new Date().toISOString(),
      phase_state_id: randomUUID(),
      last_roll: body.lastRoll ?? null,
      phase_payload: body.payload ?? null,
    }

    let query = supabase
      .from("game_sessions")
      .update(updates)
      .eq("session_ID", body.sessionId)

    if (body.expectedStateId) {
      query = query.eq("phase_state_id", body.expectedStateId)
    }

    const { data: session, error } = await query
      .select(
        "session_ID, session_code, status, public_pool, host_ID, current_turn_index, current_phase, phase_started_at, phase_duration, phase_state_id, last_roll, phase_payload"
      )
      .single()

    if (error) {
      if (body.expectedStateId) {
        return NextResponse.json({ message: "Turn state already advanced" }, { status: 409 })
      }
      throw error
    }

    return NextResponse.json({ success: true, session })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to update turn state" }, { status: 400 })
  }
}
