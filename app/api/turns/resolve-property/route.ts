import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { z } from "zod"

import { getServerSupabase } from "@/lib/supabase"
import { requireAuth } from "@/lib/api-helpers"

const bodySchema = z.object({
  propertyId: z.string().uuid(),
  sessionId: z.string().uuid(),
})

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error

  try {
    const body = await req.json()
    const { propertyId, sessionId } = bodySchema.parse(body)

    const supabase = getServerSupabase()

    const { data: property, error: propertyErr } = await supabase
      .from("properties")
      .select("property_ID, property_name, cost, rent, session_ID")
      .eq("property_ID", propertyId)
      .single()
    if (propertyErr || !property) throw propertyErr ?? new Error("Property not found")

    if (property.session_ID !== sessionId) {
      return NextResponse.json({ message: "Property does not belong to this session" }, { status: 400 })
    }

    const { data: playerSession, error: playerSessionErr } = await supabase
      .from("user_game_sessions")
      .select("balance")
      .eq("player_ID", auth.payload.playerId)
      .eq("session_ID", sessionId)
      .single()

    if (playerSessionErr || !playerSession) {
      return NextResponse.json({ message: "Player not part of session" }, { status: 403 })
    }

    const { data: ownership } = await supabase
      .from("player_properties")
      .select("player_ID")
      .eq("property_ID", propertyId)
      .maybeSingle()

    if (!ownership) {
      return NextResponse.json({
        status: "unowned",
        property: {
          id: property.property_ID,
          name: property.property_name,
          cost: property.cost,
          rent: property.rent,
        },
      })
    }

    if (ownership.player_ID === auth.payload.playerId) {
      return NextResponse.json({
        status: "owned_by_self",
        property: {
          id: property.property_ID,
          name: property.property_name,
          cost: property.cost,
          rent: property.rent,
        },
      })
    }

    const rent = Number(property.rent ?? 0)

    const { data: ownerSession, error: ownerSessionErr } = await supabase
      .from("user_game_sessions")
      .select("balance")
      .eq("player_ID", ownership.player_ID)
      .eq("session_ID", sessionId)
      .single()

    if (ownerSessionErr || !ownerSession) {
      return NextResponse.json({ message: "Owner not part of session" }, { status: 400 })
    }

    const updatedPlayerBalance = Number(playerSession.balance ?? 0) - rent
    const updatedOwnerBalance = Number(ownerSession.balance ?? 0) + rent

    await supabase
      .from("user_game_sessions")
      .update({ balance: updatedPlayerBalance })
      .eq("player_ID", auth.payload.playerId)
      .eq("session_ID", sessionId)

    await supabase
      .from("user_game_sessions")
      .update({ balance: updatedOwnerBalance })
      .eq("player_ID", ownership.player_ID)
      .eq("session_ID", sessionId)

    const { data: ownerPlayer } = await supabase
      .from("players")
      .select("username")
      .eq("player_ID", ownership.player_ID)
      .maybeSingle()

    return NextResponse.json({
      status: "pay_rent",
      property: {
        id: property.property_ID,
        name: property.property_name,
        cost: property.cost,
        rent: property.rent,
      },
      owner: {
        player_ID: ownership.player_ID,
        username: ownerPlayer?.username ?? "Unknown",
        balance: updatedOwnerBalance,
      },
      rentCharged: rent,
      playerBalance: updatedPlayerBalance,
    })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to resolve property" }, { status: 400 })
  }
}


