import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getServerSupabase } from "@/lib/supabase"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ playerId: string }> }) {
  try {
    const { playerId } = await params
    if (!playerId) {
      return NextResponse.json({ message: "playerId is required" }, { status: 400 })
    }
    const supabase = getServerSupabase()
    const { data, error } = await supabase
      .from("player_properties")
      .select("property_ID, houses, hotels")
      .eq("player_ID", playerId)
    if (error) throw error
    return NextResponse.json({ properties: data ?? [] })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to fetch properties" }, { status: 400 })
  }
}

