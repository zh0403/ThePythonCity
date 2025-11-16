import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { z } from "zod"

import { getServerSupabase } from "@/lib/supabase"
import { requireAuth } from "@/lib/api-helpers"
import { TOTAL_TILES } from "@/lib/board-tiles"

const bodySchema = z
  .object({
    propertyId: z.string().uuid().optional(),
    tileNumber: z.number().int().min(0).max(TOTAL_TILES - 1).optional(),
    sessionId: z.string().uuid(),
  })
  .refine((data) => data.propertyId || data.tileNumber !== undefined, {
    message: "Either propertyId or tileNumber must be provided",
  })

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error

  try {
    const body = await req.json()
    const { propertyId, tileNumber, sessionId } = bodySchema.parse(body)

    const supabase = getServerSupabase()

    // Look up property by tileNumber (preferred) or propertyId (legacy)
    let propertyQuery = supabase
      .from("properties")
      .select("property_ID, property_name, cost, rent, session_ID")
      .eq("session_ID", sessionId)

    if (tileNumber !== undefined) {
      propertyQuery = propertyQuery.eq("tile_number", tileNumber)
    } else if (propertyId) {
      propertyQuery = propertyQuery.eq("property_ID", propertyId)
    } else {
      throw new Error("Either propertyId or tileNumber must be provided")
    }

    const { data: property, error: propertyErr } = await propertyQuery.single()
    if (propertyErr || !property) throw propertyErr ?? new Error("Property not found")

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
      .select("player_ID, houses, hotels")
      .eq("property_ID", property.property_ID)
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
    
    let rent = baseRent
    if (hotels > 0) {
      rent = baseRent * 5
    } else if (houses === 4) {
      rent = baseRent * 3
    } else if (houses === 3) {
      rent = baseRent * 2.5
    } else if (houses === 2) {
      rent = baseRent * 2
    } else if (houses === 1) {
      rent = baseRent * 1.5
    }

    // Don't deduct rent yet - wait for quiz result
    // Rent will be processed after quiz (with 1.5x penalty if wrong)

    const { data: ownerPlayer } = await supabase
      .from("players")
      .select("username")
      .eq("player_ID", ownership.player_ID)
      .maybeSingle()

    const { data: ownerSession } = await supabase
      .from("user_game_sessions")
      .select("balance")
      .eq("player_ID", ownership.player_ID)
      .eq("session_ID", sessionId)
      .single()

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
        balance: ownerSession?.balance ?? 0,
      },
      rentCharged: rent,
      playerBalance: playerSession.balance,
    })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to resolve property" }, { status: 400 })
  }
}


