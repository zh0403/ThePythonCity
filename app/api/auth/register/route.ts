import { NextResponse } from "next/server"
import { z } from "zod"
import bcrypt from "bcryptjs"
import { getServerSupabase } from "@/lib/supabase"

const schema = z.object({
  username: z.string().min(3).max(32),
  email: z.string().email(),
  password: z.string().min(6).max(128),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { username, email, password } = schema.parse(body)

    const supabase = getServerSupabase()

    // Check if user exists
    const { data: existing, error: exErr } = await supabase
      .from("players")
      .select("player_ID")
      .or(`email.eq.${email},username.eq.${username}`)
      .limit(1)
      .maybeSingle()
    if (exErr) throw exErr
    if (existing) {
      return NextResponse.json({ message: "User already exists" }, { status: 409 })
    }

    const password_hash = await bcrypt.hash(password, 10)
    const { data, error } = await supabase
      .from("players")
      .insert({ username, email, password_hash })
      .select("player_ID, username, email")
      .single()

    if (error) throw error

    return NextResponse.json({ user: data })
  } catch (err: any) {
    const message = err?.message ?? "Unexpected error"
    return NextResponse.json({ message }, { status: 400 })
  }
}


