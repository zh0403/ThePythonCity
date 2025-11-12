import { NextResponse } from "next/server"
import { getServerSupabase } from "@/lib/supabase"

export async function GET(req: Request) {
  const url = new URL(req.url)
  const session_id = url.searchParams.get("session_id")
  if (!session_id) return NextResponse.json({ message: "session_id required" }, { status: 400 })
  try {
    const supabase = getServerSupabase()
    const { data, error } = await supabase
      .from("properties")
      .select("property_ID, property_name, cost, rent")
      .eq("session_id", session_id)
    if (error) throw error
    return NextResponse.json({ properties: data })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to fetch properties" }, { status: 400 })
  }
}


