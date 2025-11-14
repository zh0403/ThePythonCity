import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { z } from "zod"

import { requireAuth } from "@/lib/api-helpers"
import { getServerSupabase } from "@/lib/supabase"
import { BOARD_TILES, TOTAL_TILES } from "@/lib/board-tiles"

const bodySchema = z.object({
  sessionId: z.string().uuid(),
  tileNumber: z.number().int().min(0).max(TOTAL_TILES - 1),
})

// Tax amounts for different tax tiles
const TAX_AMOUNTS: Record<string, number> = {
  "Syntax Tax": 200,
  "Luxury Tax": 100,
  "Complexity Tax": 150,
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error

  try {
    const body = bodySchema.parse(await req.json())
    const { sessionId, tileNumber } = body

    const tile = BOARD_TILES.find((t) => t.tileNumber === tileNumber)
    if (!tile || tile.type !== "tax") {
      return NextResponse.json({ message: "Tile is not a tax space" }, { status: 400 })
    }

    const supabase = getServerSupabase()

    const { data: playerSession, error: playerSessionErr } = await supabase
      .from("user_game_sessions")
      .select("balance")
      .eq("player_ID", auth.payload.playerId)
      .eq("session_ID", sessionId)
      .single()

    if (playerSessionErr || !playerSession) {
      return NextResponse.json({ message: "Player not part of session" }, { status: 403 })
    }

    const taxAmount = TAX_AMOUNTS[tile.name] || 100 // Default tax amount
    const currentBalance = Number(playerSession.balance ?? 0)
    const newBalance = currentBalance - taxAmount

    // Check for bankruptcy
    const isBankrupt = newBalance < 0

    if (isBankrupt) {
      // Set balance to 0 and add remaining to public pool
      const remainingDebt = Math.abs(newBalance)
      await supabase
        .from("user_game_sessions")
        .update({ balance: 0 })
        .eq("player_ID", auth.payload.playerId)
        .eq("session_ID", sessionId)

      // Add to public pool
      const { data: session } = await supabase
        .from("game_sessions")
        .select("public_pool")
        .eq("session_ID", sessionId)
        .single()

      const currentPool = Number(session?.public_pool ?? 0)
      await supabase
        .from("game_sessions")
        .update({ public_pool: currentPool + remainingDebt })
        .eq("session_ID", sessionId)

      return NextResponse.json({
        success: true,
        taxAmount,
        newBalance: 0,
        isBankrupt: true,
        message: `Paid $${taxAmount} tax. Bankrupt!`,
      })
    }

    // Update player balance
    await supabase
      .from("user_game_sessions")
      .update({ balance: newBalance })
      .eq("player_ID", auth.payload.playerId)
      .eq("session_ID", sessionId)

    // Add tax to public pool
    const { data: session } = await supabase
      .from("game_sessions")
      .select("public_pool")
      .eq("session_ID", sessionId)
      .single()

    const currentPool = Number(session?.public_pool ?? 0)
    await supabase
      .from("game_sessions")
      .update({ public_pool: currentPool + taxAmount })
      .eq("session_ID", sessionId)

    // Fetch updated session and player data
    const { data: updatedSession } = await supabase
      .from("game_sessions")
      .select("*")
      .eq("session_ID", sessionId)
      .single()

    const { data: updatedPlayers } = await supabase
      .from("user_game_sessions")
      .select("*, players(*)")
      .eq("session_ID", sessionId)

    return NextResponse.json({
      success: true,
      taxAmount,
      newBalance,
      isBankrupt: false,
      message: `Paid $${taxAmount} tax.`,
      session: updatedSession,
      players: updatedPlayers,
    })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to process tax" }, { status: 400 })
  }
}

