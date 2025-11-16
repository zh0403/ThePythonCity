import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { requireAuth } from "@/lib/api-helpers"
import { getServerSupabase } from "@/lib/supabase"

/**
 * Validate that the authenticated user still exists in the database
 * Returns 401 if user doesn't exist (was deleted)
 */
export async function GET(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error
  const { payload } = auth

  try {
    const supabase = getServerSupabase()
    const { data: user, error } = await supabase
      .from("players")
      .select("player_ID, username, email")
      .eq("player_ID", payload.playerId)
      .single()

    if (error || !user) {
      return NextResponse.json({ valid: false, message: "User not found" }, { status: 401 })
    }

    return NextResponse.json({ 
      valid: true, 
      user: { player_ID: user.player_ID, username: user.username, email: user.email }
    })
  } catch (err: any) {
    return NextResponse.json({ valid: false, message: err?.message || "Validation failed" }, { status: 401 })
  }
}

