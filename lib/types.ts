export type Player = {
  player_ID: string
  username: string
  email: string
  password_hash: string
  register_time: string
}

export type GameSession = {
  session_ID: string
  session_code: string
  status: "waiting" | "active" | "ended"
  create_time: string
  host_ID: string | null
  public_pool: number
  current_turn_index: number
  current_phase: "idle" | "dice" | "property" | "quiz" | "rent" | "upgrade"
  phase_started_at: string | null
  phase_duration: number
  phase_state_id: string | null
  last_roll: number | null
  phase_payload: Record<string, any> | null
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


