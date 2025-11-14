import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getServerSupabase } from "@/lib/supabase"

const QUESTIONS = [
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
    option_B: "0 1 2",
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
    option_C: "",
    option_D: "",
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
    question_text: "If an if condition is inside a for loop, it's called?",
    option_A: "Nested if",
    option_B: "Nested loop",
    option_C: "Chained loop",
    option_D: "Loop chain",
    correct_answer: "A",
    difficulty: "medium",
  },
  {
    question_text: "What is printed?\n\nfor i in range(2):\n  for j in range(2):\n    print(i, j)",
    option_A: "0 0\n0 1\n1 0\n1 1",
    option_B: "0 1\n1 0\n1 1",
    option_C: "0 0\n1 1",
    option_D: "Error",
    correct_answer: "A",
    difficulty: "medium",
  },
  {
    question_text: "True or False: You can use else after a for loop.",
    option_A: "True",
    option_B: "False",
    option_C: "",
    option_D: "",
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

    // Clear existing questions
    await supabase.from("questions").delete().neq("question_ID", "00000000-0000-0000-0000-000000000000")

    // Insert all 30 questions as general questions (property_ID = null)
    const questionRows = QUESTIONS.map((q) => ({
      question_text: q.question_text,
      option_a: q.option_A,
      option_b: q.option_B,
      option_c: q.option_C,
      option_d: q.option_D,
      correct_answer: q.correct_answer,
      difficulty: q.difficulty,
      property_ID: null, // General questions, not tied to specific properties
    }))

    const { error: questionError } = await supabase.from("questions").insert(questionRows)
    if (questionError) {
      console.error("Question insert error:", questionError)
      throw questionError
    }

    return NextResponse.json({
      ok: true,
      questionsSeeded: QUESTIONS.length,
      message: `Successfully seeded ${QUESTIONS.length} general questions`,
    })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to seed questions" }, { status: 400 })
  }
}

