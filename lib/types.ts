export type Player = {
  player_ID: string
  username: string
  email: string
  password_hash: string
  register_time: string
}

export type GameSession = {
  session_ID: string
  session_name: string | null
  status: "waiting" | "in-progress" | "ended"
  create_time: string
}

export type UserGameSession = {
  player_ID: string
  session_ID: string
  balance: number
  position: number
}

export type Property = {
  property_ID: string
  session_ID: string
  property_name: string
  cost: number
  rent: number
}

export type PlayerProperty = {
  player_property_ID: string
  player_ID: string
  property_ID: string
  houses: number
  hotels: number
}

export type Question = {
  question_ID: string
  property_ID: string
  question_text: string
  option_A: string
  option_B: string
  option_C: string
  option_D: string
  correct_answer: "A" | "B" | "C" | "D"
  difficulty: "easy" | "medium" | "hard"
}

export type Answer = {
  answer_ID: string
  player_ID: string
  question_ID: string
  selected_answer: "A" | "B" | "C" | "D"
  is_correct: boolean
  answer_time: string
}


