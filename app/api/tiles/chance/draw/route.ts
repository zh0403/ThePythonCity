import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { z } from "zod"

import { requireAuth } from "@/lib/api-helpers"
import { getServerSupabase } from "@/lib/supabase"
import { BOARD_TILES, TOTAL_TILES } from "@/lib/board-tiles"
import { drawChanceEvent } from "@/lib/chance-events"

const bodySchema = z.object({
  sessionId: z.string().uuid(),
  tileNumber: z.number().int().min(0).max(TOTAL_TILES - 1),
})

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error

  try {
    const body = await req.json()
    const { sessionId, tileNumber } = bodySchema.parse(body)

    const tile = BOARD_TILES.find((t) => t.tileNumber === tileNumber)
    if (!tile || tile.type !== "chance") {
      return NextResponse.json({ message: "Tile is not a chance space" }, { status: 400 })
    }

    const supabase = getServerSupabase()

    const { data: playerSession, error: playerSessionErr } = await supabase
      .from("user_game_sessions")
      .select("balance, position")
      .eq("player_ID", auth.payload.playerId)
      .eq("session_ID", sessionId)
      .single()

    if (playerSessionErr || !playerSession) {
      return NextResponse.json({ message: "Player not part of session" }, { status: 403 })
    }

    const { data: session, error: sessionErr } = await supabase
      .from("game_sessions")
      .select("public_pool")
      .eq("session_ID", sessionId)
      .single()

    if (sessionErr || !session) throw sessionErr ?? new Error("Session not found")

    const event = drawChanceEvent()
    let updatedBalance = Number(playerSession.balance ?? 0)
    let updatedPool = Number(session.public_pool ?? 0)

    if (event.effect.type === "money") {
      updatedBalance += event.effect.amount
      if (event.effect.amount < 0 && event.effect.toPool) {
        updatedPool += Math.abs(event.effect.amount)
      }
    } else if (event.effect.type === "collect_pool") {
      updatedBalance += updatedPool
      updatedPool = 0
    }

    await supabase
      .from("user_game_sessions")
      .update({ balance: updatedBalance })
      .eq("player_ID", auth.payload.playerId)
      .eq("session_ID", sessionId)

    if (updatedPool !== Number(session.public_pool ?? 0)) {
      await supabase
        .from("game_sessions")
        .update({ public_pool: updatedPool })
        .eq("session_ID", sessionId)
    }

    return NextResponse.json({
      success: true,
      event,
      playerBalance: updatedBalance,
      publicPool: updatedPool,
      message: event.description,
    })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to resolve chance tile" }, { status: 400 })
  }
}

