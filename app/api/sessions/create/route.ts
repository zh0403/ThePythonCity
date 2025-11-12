import { NextResponse } from "next/server"
import { z } from "zod"
import type { NextRequest } from "next/server"
import { requireAuth } from "@/lib/api-helpers"
import { getServerSupabase } from "@/lib/supabase"

const schema = z.object({ session_name: z.string().min(1).max(64).optional() })

function generateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let code = ""
  for (let i = 0; i < 6; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)]
  return code
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error
  const { payload } = auth

  try {
    const body = await req.json().catch(() => ({}))
    const { session_name } = schema.parse(body)
    const supabase = getServerSupabase()

    const code = generateCode()
    const { data: session, error } = await supabase
      .from("game_sessions")
      .insert({ session_name, session_code: code, status: "waiting" })
      .select("session_ID, session_name, session_code, status")
      .single()
    if (error) throw error

    // add host as participant
    await supabase.from("user_game_sessions").insert({
      player_ID: payload.playerId,
      session_ID: session.session_ID,
      balance: 1500,
      position: 0,
    })

    return NextResponse.json({ session, code })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to create session" }, { status: 400 })
  }
}


