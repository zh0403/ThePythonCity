import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { z } from "zod"
import { getServerSupabase } from "@/lib/supabase"
import { requireAuth } from "@/lib/api-helpers"

const schema = z.object({
  username: z.string().min(3).max(32).optional(),
  email: z.string().email().optional(),
})

export async function PUT(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error
  const { payload } = auth

  try {
    const body = await req.json()
    const updates = schema.parse(body)

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ message: "No fields to update" }, { status: 400 })
    }

    const supabase = getServerSupabase()

    // Check if username or email already exists (if being changed)
    if (updates.username) {
      const { data: existingUser } = await supabase
        .from("players")
        .select("player_ID")
        .eq("username", updates.username)
        .neq("player_ID", payload.playerId)
        .single()

      if (existingUser) {
        return NextResponse.json({ message: "Username already taken" }, { status: 400 })
      }
    }

    if (updates.email) {
      const { data: existingEmail } = await supabase
        .from("players")
        .select("player_ID")
        .eq("email", updates.email)
        .neq("player_ID", payload.playerId)
        .single()

      if (existingEmail) {
        return NextResponse.json({ message: "Email already taken" }, { status: 400 })
      }
    }

    // Update the player
    const { data: updatedPlayer, error: updateError } = await supabase
      .from("players")
      .update(updates)
      .eq("player_ID", payload.playerId)
      .select("player_ID, username, email, register_time")
      .single()

    if (updateError) throw updateError

    return NextResponse.json({
      player: updatedPlayer,
      message: "Profile updated successfully",
    })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to update profile" }, { status: 400 })
  }
}

