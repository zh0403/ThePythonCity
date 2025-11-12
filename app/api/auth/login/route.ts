import { NextResponse } from "next/server"
import { z } from "zod"
import bcrypt from "bcryptjs"
import { getServerSupabase } from "@/lib/supabase"
import { generateToken } from "@/lib/auth"

const schema = z.object({
  emailOrUsername: z.string().min(3),
  password: z.string().min(6),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { emailOrUsername, password } = schema.parse(body)

    const supabase = getServerSupabase()
    const { data: user, error } = await supabase
      .from("players")
      .select("player_ID, username, email, password_hash")
      .or(`email.eq.${emailOrUsername},username.eq.${emailOrUsername}`)
      .limit(1)
      .single()
    if (error) throw error

    const ok = await bcrypt.compare(password, (user as any).password_hash)
    if (!ok) {
      return NextResponse.json({ message: "Invalid credentials" }, { status: 401 })
    }

    const token = generateToken({ playerId: user.player_ID, username: user.username })

    const res = NextResponse.json({
      token,
      user: { player_ID: user.player_ID, username: user.username, email: user.email },
    })
    // Set httpOnly cookie for convenience
    res.headers.set(
      "Set-Cookie",
      `token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}`
    )
    return res
  } catch (err: any) {
    const message = err?.message ?? "Unexpected error"
    return NextResponse.json({ message }, { status: 400 })
  }
}


