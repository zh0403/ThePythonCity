import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { z } from "zod"
import { getServerSupabase } from "@/lib/supabase"
import { requireAuth } from "@/lib/api-helpers"

const schema = z.object({ session_ID: z.string().uuid(), houses: z.number().int().min(0).max(4).optional(), hotels: z.number().int().min(0).max(1).optional() })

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
    const { session_ID, houses, hotels } = schema.parse(body)
    const supabase = getServerSupabase()

    // Verify ownership
    const { data: ownership, error: oErr } = await supabase
      .from("player_properties")
      .select("player_property_ID, houses, hotels")
      .eq("player_ID", payload.playerId)
      .eq("property_ID", propertyId)
      .single()
    if (oErr || !ownership) return NextResponse.json({ message: "Not owner" }, { status: 403 })

    const update: any = {}
    if (typeof houses === "number") update.houses = houses
    if (typeof hotels === "number") update.hotels = hotels
    if (Object.keys(update).length === 0) return NextResponse.json({ message: "No changes" }, { status: 400 })

    await supabase
      .from("player_properties")
      .update(update)
      .eq("player_property_ID", ownership.player_property_ID)

    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to upgrade" }, { status: 400 })
  }
}


