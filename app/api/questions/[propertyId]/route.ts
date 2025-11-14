import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getServerSupabase } from "@/lib/supabase"

// Helper to resolve column names dynamically
async function resolveColumn(
  supabase: ReturnType<typeof getServerSupabase>,
  table: string,
  candidates: string[]
): Promise<string> {
  const { data, error } = await supabase.from(table).select(candidates[0]).limit(0)
  if (!error) return candidates[0]
  
  for (const candidate of candidates.slice(1)) {
    const { error: err } = await supabase.from(table).select(candidate).limit(0)
    if (!err) return candidate
  }
  
  throw new Error(`Unable to resolve column for ${table}: ${candidates.join(", ")}`)
}

// Normalize question data to expected format
function normalizeQuestion(q: any): any {
  // Handle both camelCase and snake_case column names
  return {
    question_ID: q.question_ID || q.question_id,
    question_text: q.question_text || q.question_text,
    option_A: q.option_A || q.option_a,
    option_B: q.option_B || q.option_b,
    option_C: q.option_C || q.option_c,
    option_D: q.option_D || q.option_d,
    difficulty: q.difficulty,
  }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ propertyId: string }> }) {
  try {
    const { propertyId } = await params
    if (!propertyId) {
      return NextResponse.json({ message: "propertyId is required" }, { status: 400 })
    }
    const supabase = getServerSupabase()
    
    // Resolve column names dynamically
    const propertyIdColumn = await resolveColumn(supabase, "questions", ["property_ID", "property_id"])
    
    // First, try to get a property-specific question
    const { data: propertyQuestion, error: propertyError } = await supabase
      .from("questions")
      .select("*")
      .eq(propertyIdColumn, propertyId)
      .limit(1)
      .maybeSingle()
    
    // If property-specific question exists, return it
    if (propertyQuestion && !propertyError) {
      return NextResponse.json({ question: normalizeQuestion(propertyQuestion) })
    }
    
    // Otherwise, fetch a random general question (property_ID is null)
    const { data: generalQuestions, error: generalError } = await supabase
      .from("questions")
      .select("*")
      .is(propertyIdColumn, null)
    
    if (generalError) {
      console.error("Error fetching general questions:", generalError)
      throw generalError
    }
    
    if (!generalQuestions || generalQuestions.length === 0) {
      return NextResponse.json({ 
        message: "No questions available. Please seed questions first using /api/dev/seed-questions" 
      }, { status: 404 })
    }
    
    // Return a random general question
    const randomQuestion = generalQuestions[Math.floor(Math.random() * generalQuestions.length)]
    return NextResponse.json({ question: normalizeQuestion(randomQuestion) })
  } catch (err: any) {
    console.error("[Questions API] Error:", err)
    return NextResponse.json({ message: err?.message || "Failed to fetch question" }, { status: 400 })
  }
}


