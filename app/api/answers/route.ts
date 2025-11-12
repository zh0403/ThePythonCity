import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { z } from "zod"
import { getServerSupabase } from "@/lib/supabase"
import { requireAuth } from "@/lib/api-helpers"

const schema = z.object({
  question_ID: z.string().uuid(),
  selected_answer: z.enum(["A", "B", "C", "D"]),
})

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error
  const { payload } = auth
  try {
    const body = await req.json()
    const { question_ID, selected_answer } = schema.parse(body)
    const supabase = getServerSupabase()

    const { data: question, error: qErr } = await supabase
      .from("questions")
      .select("correct_answer")
      .eq("question_ID", question_ID)
      .single()
    if (qErr) throw qErr

    const is_correct = question.correct_answer === selected_answer
    await supabase.from("answers").insert({
      player_ID: payload.playerId,
      question_ID,
      selected_answer,
      is_correct,
    })

    return NextResponse.json({ is_correct })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to submit answer" }, { status: 400 })
  }
}


