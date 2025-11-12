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
    const { data: players } = await supabase
      .from("user_game_sessions")
      .select("player_ID, balance, position")
      .eq("session_ID", sessionId)

    if (!players || players.length === 0) {
      return NextResponse.json({ players: [] })
    }

    // Aggregate answers per player
    const ids = players.map((p) => p.player_ID)
    const { data: answers } = await supabase
      .from("answers")
      .select("player_ID, is_correct")
      .in("player_ID", ids)

    const stats = new Map<string, { correct: number; total: number }>()
    for (const id of ids) stats.set(id, { correct: 0, total: 0 })
    for (const a of answers || []) {
      const s = stats.get(a.player_ID)!
      s.total += 1
      if (a.is_correct) s.correct += 1
    }

    const enriched = players.map((p) => {
      const s = stats.get(p.player_ID) || { correct: 0, total: 0 }
      const accuracy = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0
      return { player_ID: p.player_ID, balance: p.balance, position: p.position, correct_answers: s.correct, total_answers: s.total, accuracy }
    })

    return NextResponse.json({ players: enriched })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to fetch scoreboard" }, { status: 400 })
  }
}


