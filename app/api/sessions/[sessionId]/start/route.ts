import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { randomUUID } from "crypto"
import { getServerSupabase } from "@/lib/supabase"
import { requireAuth, badRequest } from "@/lib/api-helpers"

export async function POST(req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error

  try {
    const { sessionId } = await params
    if (!sessionId) {
      return badRequest("sessionId is required")
    }

    const supabase = getServerSupabase()

    const { data: session, error: fetchError } = await supabase
      .from("game_sessions")
      .select("session_ID, host_ID, status")
      .eq("session_ID", sessionId)
      .single()

    if (fetchError) throw fetchError
    if (!session) {
      return NextResponse.json({ message: "Session not found" }, { status: 404 })
    }

    if (session.host_ID !== auth.payload.playerId) {
      return NextResponse.json({ message: "Only the host can start the game" }, { status: 403 })
    }

    if (session.status === "active") {
      return NextResponse.json({ success: true, status: "active" })
    }

    const phaseStateId = randomUUID()
    const now = new Date().toISOString()

    const { data: updatedSession, error: updateError } = await supabase
      .from("game_sessions")
      .update({
        status: "active",
        current_turn_index: 0,
        current_phase: "dice",
        phase_duration: 60,
        phase_started_at: now,
        phase_state_id: phaseStateId,
        last_roll: null,
        phase_payload: null,
      })
      .eq("session_ID", sessionId)
      .select(
        "session_ID, session_code, status, public_pool, host_ID, current_turn_index, current_phase, phase_started_at, phase_duration, phase_state_id, last_roll, phase_payload"
      )
      .single()

    if (updateError) throw updateError

    return NextResponse.json({ success: true, status: "active", session: updatedSession })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to start game" }, { status: 400 })
  }
}
