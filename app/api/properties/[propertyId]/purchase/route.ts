import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { z } from "zod"
import { getServerSupabase } from "@/lib/supabase"
import { requireAuth } from "@/lib/api-helpers"

const schema = z.object({ session_ID: z.string().uuid(), price: z.number().int().positive() })

export async function POST(req: NextRequest, { params }: { params: Promise<{ propertyId: string }> }) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error
  const { payload } = auth
  try {
    const { propertyId } = await params
    if (!propertyId) {
      return NextResponse.json({ message: "propertyId is required" }, { status: 400 })
    }
    const body = await req.json()
    const { session_ID, price } = schema.parse(body)
    const supabase = getServerSupabase()

    // Check if property is already owned
    const { data: existingOwnership } = await supabase
      .from("player_properties")
      .select("player_ID")
      .eq("property_ID", propertyId)
      .maybeSingle()
    
    if (existingOwnership) {
      return NextResponse.json({ message: "Property is already owned" }, { status: 400 })
    }

    // Check balance
    const { data: ugs, error: uErr } = await supabase
      .from("user_game_sessions")
      .select("balance")
      .eq("player_ID", payload.playerId)
      .eq("session_ID", session_ID)
      .single()
    if (uErr) throw uErr
    if ((ugs?.balance ?? 0) < price) return NextResponse.json({ message: "Insufficient funds" }, { status: 400 })

    await supabase.from("player_properties").insert({
      player_ID: payload.playerId,
      property_ID: propertyId,
      houses: 0,
      hotels: 0,
    })
    await supabase
      .from("user_game_sessions")
      .update({ balance: (ugs!.balance as number) - price })
      .eq("player_ID", payload.playerId)
      .eq("session_ID", session_ID)

    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to purchase" }, { status: 400 })
  }
}


