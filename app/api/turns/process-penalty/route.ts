import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { z } from "zod"
import { getServerSupabase } from "@/lib/supabase"
import { requireAuth } from "@/lib/api-helpers"

const bodySchema = z.object({
  sessionId: z.string().uuid(),
  propertyId: z.string().uuid(),
  isCorrect: z.boolean(),
  isTimeout: z.boolean().optional().default(false),
})

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error
  const { payload } = auth
  if (!payload) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { sessionId, propertyId, isCorrect, isTimeout } = bodySchema.parse(body)

    const supabase = getServerSupabase()

    // Get property details
    const { data: property, error: propertyErr } = await supabase
      .from("properties")
      .select("property_ID, property_name, rent, session_ID")
      .eq("property_ID", propertyId)
      .single()
    if (propertyErr || !property) throw propertyErr ?? new Error("Property not found")

    if (property.session_ID !== sessionId) {
      return NextResponse.json({ message: "Property does not belong to this session" }, { status: 400 })
    }

    // Get current player session
    const { data: playerSession, error: playerSessionErr } = await supabase
      .from("user_game_sessions")
      .select("balance")
      .eq("player_ID", payload.playerId)
      .eq("session_ID", sessionId)
      .single()

    if (playerSessionErr || !playerSession) {
      return NextResponse.json({ message: "Player not part of session" }, { status: 403 })
    }

    // Check if property is owned and get houses/hotels
    const { data: ownership } = await supabase
      .from("player_properties")
      .select("player_ID, houses, hotels")
      .eq("property_ID", propertyId)
      .maybeSingle()

    if (!ownership) {
      // Unowned property - wrong answer or timeout means no purchase
      return NextResponse.json({
        success: true,
        action: "purchase_skipped",
        message: isTimeout ? "Purchase skipped due to timeout" : "Purchase skipped due to wrong answer",
      })
    }

    // Property is owned - process rent payment
    // Calculate rent based on houses/hotels
    // Adjusted multipliers for $1500 starting balance:
    // 0 houses: base rent (1x)
    // 1 house: 1.5x base rent
    // 2 houses: 2x base rent
    // 3 houses: 2.5x base rent
    // 4 houses: 3x base rent
    // Hotel: 5x base rent
    const baseRent = Number(property.rent ?? 0)
    const houses = ownership.houses ?? 0
    const hotels = ownership.hotels ?? 0
    
    let calculatedRent = baseRent
    if (hotels > 0) {
      calculatedRent = baseRent * 5
    } else if (houses === 4) {
      calculatedRent = baseRent * 3
    } else if (houses === 3) {
      calculatedRent = baseRent * 2.5
    } else if (houses === 2) {
      calculatedRent = baseRent * 2
    } else if (houses === 1) {
      calculatedRent = baseRent * 1.5
    }
    
    let finalRent = calculatedRent
    let penaltyAmount = 0

    if (!isCorrect || isTimeout) {
      // Wrong answer or timeout: 1.5x rent penalty
      finalRent = Math.floor(calculatedRent * 1.5)
      penaltyAmount = finalRent - calculatedRent
    }

    // Get owner session
    const { data: ownerSession, error: ownerSessionErr } = await supabase
      .from("user_game_sessions")
      .select("balance")
      .eq("player_ID", ownership.player_ID)
      .eq("session_ID", sessionId)
      .single()

    if (ownerSessionErr || !ownerSession) {
      return NextResponse.json({ message: "Owner not part of session" }, { status: 400 })
    }

    // Deduct rent from player
    const newPlayerBalance = Number(playerSession.balance ?? 0) - finalRent
    const isBankrupt = newPlayerBalance < 0

    // Add calculated rent (before penalty) to owner
    const updatedOwnerBalance = Number(ownerSession.balance ?? 0) + calculatedRent

    // Add penalty to public pool
    const { data: session, error: sessionErr } = await supabase
      .from("game_sessions")
      .select("public_pool")
      .eq("session_ID", sessionId)
      .single()

    if (sessionErr) throw sessionErr

    const currentPool = Number(session?.public_pool ?? 0)
    const newPool = currentPool + penaltyAmount

    // Update balances and pool (allow negative balance to indicate bankruptcy)
    await supabase
      .from("user_game_sessions")
      .update({ balance: newPlayerBalance })
      .eq("player_ID", payload.playerId)
      .eq("session_ID", sessionId)

    await supabase
      .from("user_game_sessions")
      .update({ balance: updatedOwnerBalance })
      .eq("player_ID", ownership.player_ID)
      .eq("session_ID", sessionId)

    await supabase
      .from("game_sessions")
      .update({ public_pool: newPool })
      .eq("session_ID", sessionId)

    return NextResponse.json({
      success: true,
      action: "rent_processed",
      rentCharged: finalRent,
      baseRent,
      penaltyAmount,
      playerBalance: newPlayerBalance,
      ownerBalance: updatedOwnerBalance,
      publicPool: newPool,
      isBankrupt,
      message: isCorrect && !isTimeout
        ? `Rent of $${calculatedRent} paid successfully${houses > 0 || hotels > 0 ? ` (${hotels > 0 ? `${hotels} hotel(s)` : `${houses} house(s)`})` : ""}`
        : `Penalty applied: $${finalRent} charged ($${calculatedRent} rent + $${penaltyAmount} penalty)${houses > 0 || hotels > 0 ? ` (${hotels > 0 ? `${hotels} hotel(s)` : `${houses} house(s)`})` : ""}`,
    })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to process penalty" }, { status: 400 })
  }
}

