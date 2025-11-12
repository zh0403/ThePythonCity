import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getServerSupabase } from "@/lib/supabase"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ propertyId: string }> }) {
  try {
    const { propertyId } = await params
    if (!propertyId) {
      return NextResponse.json({ message: "propertyId is required" }, { status: 400 })
    }
    const supabase = getServerSupabase()
    const { data, error } = await supabase
      .from("questions")
      .select(
        "question_ID, question_text, option_A, option_B, option_C, option_D, difficulty"
      )
      .eq("property_id", propertyId)
      .limit(1)
      .single()
    if (error) throw error
    return NextResponse.json({ question: data })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to fetch question" }, { status: 400 })
  }
}


