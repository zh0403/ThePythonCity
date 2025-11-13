import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import bcrypt from "bcryptjs"

import { getServerSupabase } from "@/lib/supabase"

const SESSION_CODE = "PYCTRL01"

async function resolveColumn(
  supabase: ReturnType<typeof getServerSupabase>,
  table: string,
  candidates: string[]
) {
  for (const candidate of candidates) {
    const { error } = await supabase.from(table).select(candidate).limit(1)
    if (!error) return candidate
  }
  throw new Error(`Unable to resolve column for ${table}: ${candidates.join(", ")}`)
}

type QuestionSeed = {
  question_text: string
  option_A: string
  option_B: string
  option_C: string
  option_D: string
  correct_answer: "A" | "B" | "C" | "D"
  difficulty: "easy" | "medium" | "hard"
}

const PROPERTY_SEED = [
  { property_name: "Control Flow Plaza", cost: 120, rent: 12 },
  { property_name: "If Street", cost: 140, rent: 14 },
  { property_name: "Else Avenue", cost: 160, rent: 16 },
  { property_name: "Loop Lane", cost: 180, rent: 18 },
  { property_name: "While Wharf", cost: 200, rent: 20 },
  { property_name: "For Freeway", cost: 220, rent: 22 },
  { property_name: "Break Bridge", cost: 240, rent: 24 },
  { property_name: "Continue Court", cost: 260, rent: 26 },
  { property_name: "Nested Nook", cost: 280, rent: 28 },
  { property_name: "Logic Loop Boulevard", cost: 300, rent: 30 },
]

const PLAYER_SEED = [
  {
    username: "professor",
    email: "professor@example.com",
    password: "python123",
    startingBalance: 1800,
  },
  {
    username: "student",
    email: "student@example.com",
    password: "python123",
    startingBalance: 1500,
  },
]

const QUESTION_SEED: QuestionSeed[] = [
  {
    question_text: 'What will be the output?\n\nx = 10\nif x > 5:\n  print("A")\nelse:\n  print("B")',
    option_A: "A",
    option_B: "B",
    option_C: "10",
    option_D: "None",
    correct_answer: "A",
    difficulty: "easy",
  },
  {
    question_text: "Which statement checks if variable y equals 5?",
    option_A: "if y = 5",
    option_B: "if y == 5",
    option_C: "if y === 5",
    option_D: "if y := 5",
    correct_answer: "B",
    difficulty: "easy",
  },
  {
    question_text: "What happens if the condition in an if statement is False?",
    option_A: "The code under if runs",
    option_B: "It skips the block",
    option_C: "It raises error",
    option_D: "It repeats",
    correct_answer: "B",
    difficulty: "easy",
  },
  {
    question_text: "Which keyword allows checking multiple conditions?",
    option_A: "elseif",
    option_B: "elif",
    option_C: "else if",
    option_D: "when",
    correct_answer: "B",
    difficulty: "easy",
  },
  {
    question_text: "In Python, every if must have an else.",
    option_A: "True",
    option_B: "False",
    option_C: "Sometimes",
    option_D: "Only in loops",
    correct_answer: "B",
    difficulty: "easy",
  },
  {
    question_text: 'What is printed?\n\nnum = 3\nif num > 5:\n  print("Yes")\nelse:\n  print("No")',
    option_A: "Yes",
    option_B: "No",
    option_C: "Error",
    option_D: "Nothing",
    correct_answer: "B",
    difficulty: "easy",
  },
  {
    question_text: "Which of the following is valid syntax?",
    option_A: "if(x>2):",
    option_B: "if x>2 then:",
    option_C: "if x>2",
    option_D: "if x>2:",
    correct_answer: "D",
    difficulty: "easy",
  },
  {
    question_text: "What is output?\n\nfor i in range(3): print(i)",
    option_A: "0 1 2",
    option_B: "1 2 3",
    option_C: "0 1 2 3",
    option_D: "1 2",
    correct_answer: "A",
    difficulty: "easy",
  },
  {
    question_text: "What does range(5) produce?",
    option_A: "0 1 2 3 4",
    option_B: "1 2 3 4 5",
    option_C: "5 numbers starting at 1",
    option_D: "0 to 5 inclusive",
    correct_answer: "A",
    difficulty: "easy",
  },
  {
    question_text: "for loops can iterate over?",
    option_A: "lists",
    option_B: "strings",
    option_C: "tuples",
    option_D: "All of the above",
    correct_answer: "D",
    difficulty: "easy",
  },
  {
    question_text: "What keyword skips the rest of current iteration?",
    option_A: "break",
    option_B: "skip",
    option_C: "continue",
    option_D: "exit",
    correct_answer: "C",
    difficulty: "medium",
  },
  {
    question_text: "What keyword ends a loop early?",
    option_A: "break",
    option_B: "stop",
    option_C: "exit",
    option_D: "terminate",
    correct_answer: "A",
    difficulty: "medium",
  },
  {
    question_text: "What happens if you forget to increment in a while loop?",
    option_A: "Syntax error",
    option_B: "Infinite loop",
    option_C: "Stops automatically",
    option_D: "Runs once",
    correct_answer: "B",
    difficulty: "medium",
  },
  {
    question_text: "Output?\n\nfor i in range(3):\n  if i == 1:\n    continue\n  print(i)",
    option_A: "0 1 2",
    option_B: "0 2",
    option_C: "1 2",
    option_D: "2 only",
    correct_answer: "B",
    difficulty: "medium",
  },
  {
    question_text: "Output?\n\nfor i in range(5):\n  if i == 3:\n    break\n  print(i)",
    option_A: "2",
    option_B: "3",
    option_C: "4",
    option_D: "Error",
    correct_answer: "B",
    difficulty: "medium",
  },
  {
    question_text: "How many times will it print?\n\ncount = 0\nwhile count < 3:\n  print(count)\n  count += 1",
    option_A: "2",
    option_B: "3",
    option_C: "4",
    option_D: "Infinite",
    correct_answer: "B",
    difficulty: "easy",
  },
  {
    question_text: "Which keyword creates a loop that repeats while condition is True?",
    option_A: "while",
    option_B: "for",
    option_C: "loop",
    option_D: "repeat",
    correct_answer: "A",
    difficulty: "easy",
  },
  {
    question_text: "What does while True: mean?",
    option_A: "Runs once",
    option_B: "Runs until False",
    option_C: "Infinite loop",
    option_D: "Syntax error",
    correct_answer: "C",
    difficulty: "medium",
  },
  {
    question_text: "Which part ensures a loop eventually ends?",
    option_A: "Condition",
    option_B: "Indentation",
    option_C: "Break",
    option_D: "Increment",
    correct_answer: "D",
    difficulty: "medium",
  },
  {
    question_text: "What is wrong?\n\nwhile i < 5:\n  print(i)",
    option_A: "Nothing",
    option_B: "Missing colon",
    option_C: "Indentation error",
    option_D: "Syntax error",
    correct_answer: "C",
    difficulty: "medium",
  },
  {
    question_text: "Can a while loop contain another loop?",
    option_A: "Yes",
    option_B: "No",
    option_C: "Only in functions",
    option_D: "Only with lists",
    correct_answer: "A",
    difficulty: "easy",
  },
  {
    question_text: "Which represents a nested loop?",
    option_A: "Two loops side by side",
    option_B: "Loop inside another loop",
    option_C: "Loop runs twice",
    option_D: "Loop with continue",
    correct_answer: "B",
    difficulty: "medium",
  },
  {
    question_text: "How to exit both inner and outer loops?",
    option_A: "break twice",
    option_B: "use flag variable",
    option_C: "continue",
    option_D: "pass",
    correct_answer: "B",
    difficulty: "hard",
  },
  {
    question_text: "What keyword does nothing and acts as placeholder?",
    option_A: "skip",
    option_B: "continue",
    option_C: "pass",
    option_D: "none",
    correct_answer: "C",
    difficulty: "easy",
  },
  {
    question_text: "If an if condition is inside a for loop, it’s called?",
    option_A: "Nested if",
    option_B: "Nested loop",
    option_C: "Chained loop",
    option_D: "Loop chain",
    correct_answer: "A",
    difficulty: "medium",
  },
  {
    question_text: "What is printed?\n\nfor i in range(2):\n  for j in range(2):\n    print(i, j)",
    option_A: "00 01 10 11",
    option_B: "01 10 11",
    option_C: "00 11",
    option_D: "Error",
    correct_answer: "A",
    difficulty: "medium",
  },
  {
    question_text: "True or False: You can use else after a for loop.",
    option_A: "True",
    option_B: "False",
    option_C: "Only in while loops",
    option_D: "Only in Python 3",
    correct_answer: "A",
    difficulty: "hard",
  },
  {
    question_text: "What will happen?\n\nfor i in range(3):\n  if i == 1:\n    break\nelse:\n  print('Done')",
    option_A: "Prints Done",
    option_B: "Does nothing",
    option_C: "Skips Done",
    option_D: "Error",
    correct_answer: "C",
    difficulty: "hard",
  },
  {
    question_text: "In control flow, what does indentation indicate?",
    option_A: "New statement",
    option_B: "Block of code",
    option_C: "Error",
    option_D: "Separator",
    correct_answer: "B",
    difficulty: "easy",
  },
  {
    question_text: "Which statement is invalid?",
    option_A: "if x>0: print(x)",
    option_B: "if x>0: x += 1",
    option_C: "if x>0 then: print(x)",
    option_D: "if(x>0): x += 1",
    correct_answer: "C",
    difficulty: "easy",
  },
]

export async function POST(req: NextRequest) {
  try {
    const secret = req.headers.get("x-seed-secret")
    if (!secret || secret !== process.env.SEED_SECRET) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 })
    }

    const supabase = getServerSupabase()

    const playerIdColumn = await resolveColumn(supabase, "players", ["player_ID", "player_id"])
    const sessionIdColumn = await resolveColumn(supabase, "game_sessions", ["session_ID", "session_id"])
    const sessionCodeColumn = await resolveColumn(supabase, "game_sessions", ["session_code"])
    const userSessionPlayerColumn = await resolveColumn(supabase, "user_game_sessions", ["player_ID", "player_id"])
    const userSessionSessionColumn = await resolveColumn(supabase, "user_game_sessions", ["session_ID", "session_id"])
    const propertyIdColumn = await resolveColumn(supabase, "properties", ["property_ID", "property_id"])
    const propertySessionColumn = await resolveColumn(supabase, "properties", ["session_ID", "session_id"])
    const playerPropertyPlayerColumn = await resolveColumn(supabase, "player_properties", ["player_ID", "player_id"])
    const playerPropertyPropertyColumn = await resolveColumn(supabase, "player_properties", ["property_ID", "property_id"])
    const questionPropertyColumn = await resolveColumn(supabase, "questions", ["property_ID", "property_id"])

    const ensurePlayer = async (username: string, email: string, password: string) => {
      const { data: existing, error: selectError } = await supabase
        .from("players")
        .select(playerIdColumn)
        .eq("email", email)
        .maybeSingle()
      if (selectError) throw selectError
      if (existing) return existing[playerIdColumn] as string

      const password_hash = await bcrypt.hash(password, 10)
      const { data: inserted, error: insertError } = await supabase
        .from("players")
        .insert({ username, email, password_hash })
        .select(playerIdColumn)
        .single()
      if (insertError) throw insertError
      return inserted[playerIdColumn] as string
    }

    const playerIds: string[] = []
    for (const player of PLAYER_SEED) {
      const id = await ensurePlayer(player.username, player.email, player.password)
      playerIds.push(id)
    }

    const { data: existingSession, error: selectSessionError } = await supabase
      .from("game_sessions")
      .select(sessionIdColumn)
      .eq(sessionCodeColumn, SESSION_CODE)
      .maybeSingle()
    if (selectSessionError) throw selectSessionError

    let sessionId = existingSession?.[sessionIdColumn] as string | undefined
    if (!sessionId) {
      const { data: createdSession, error: insertSessionError } = await supabase
        .from("game_sessions")
        .insert({
          session_code: SESSION_CODE,
          status: "waiting",
        })
        .select(sessionIdColumn)
        .single()
      if (insertSessionError) throw insertSessionError
      sessionId = createdSession[sessionIdColumn] as string
    }

    // Ensure the session has a host assigned (first seeded player)
    if (playerIds.length > 0 && sessionId) {
      await supabase
        .from("game_sessions")
        .update({ host_ID: playerIds[0] })
        .eq(sessionIdColumn, sessionId)
    }

    await supabase
      .from("user_game_sessions")
      .upsert(
        PLAYER_SEED.map((player, index) => ({
          [userSessionPlayerColumn]: playerIds[index],
          [userSessionSessionColumn]: sessionId!,
          balance: player.startingBalance,
          position: 0,
        })),
        { onConflict: `${userSessionPlayerColumn},${userSessionSessionColumn}` }
      )

    const { data: previousProperties } = await supabase
      .from("properties")
      .select(propertyIdColumn)
      .eq(propertySessionColumn, sessionId!)

    if (previousProperties && previousProperties.length > 0) {
      await supabase.from("player_properties").delete().in(
        playerPropertyPropertyColumn,
        previousProperties.map((prop) => prop[propertyIdColumn])
      )
      await supabase.from("questions").delete().in(
        questionPropertyColumn,
        previousProperties.map((prop) => prop[propertyIdColumn])
      )
      await supabase.from("properties").delete().eq(propertySessionColumn, sessionId!)
    }

    const { data: insertedProperties, error: propertyInsertError } = await supabase
      .from("properties")
      .insert(PROPERTY_SEED.map((prop) => ({ ...prop, [propertySessionColumn]: sessionId! })))
      .select(propertyIdColumn)
    if (propertyInsertError) throw propertyInsertError

    const propertyIds = insertedProperties?.map((prop) => prop[propertyIdColumn] as string) ?? []

    if (propertyIds.length >= 2) {
      await supabase.from("player_properties").insert([
        {
          [playerPropertyPlayerColumn]: playerIds[0],
          [playerPropertyPropertyColumn]: propertyIds[0],
          houses: 0,
          hotels: 0,
        },
        {
          [playerPropertyPlayerColumn]: playerIds[1],
          [playerPropertyPropertyColumn]: propertyIds[1],
          houses: 0,
          hotels: 0,
        },
      ])
    }

    if (propertyIds.length > 0) {
      const questionRows = QUESTION_SEED.map((question, index) => ({
        question_text: question.question_text,
        option_a: question.option_A,
        option_b: question.option_B,
        option_c: question.option_C,
        option_d: question.option_D,
        correct_answer: question.correct_answer,
        difficulty: question.difficulty,
        [questionPropertyColumn]: propertyIds[index % propertyIds.length],
      }))
      const { error: questionError } = await supabase.from("questions").insert(questionRows)
      if (questionError) {
        console.error("Question insert error:", questionError)
        throw questionError
      }
    }

    return NextResponse.json({
      ok: true,
      sessionId,
      playersSeeded: playerIds.length,
      propertiesSeeded: propertyIds.length,
      questionsSeeded: QUESTION_SEED.length,
    })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to seed database" }, { status: 400 })
  }
}



