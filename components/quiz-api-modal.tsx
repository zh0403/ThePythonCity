"use client"

import { useEffect, useMemo, useState } from "react"

type Question = {
  question_ID: string
  question_text: string
  option_A: string
  option_B: string
  option_C: string
  option_D: string
  difficulty: "easy" | "medium" | "hard"
}

export function QuizApiModal({
  propertyId,
  onClose,
  onAnswered,
  roomId,
}: {
  propertyId: string
  onClose: () => void
  onAnswered: (isCorrect: boolean) => void
  roomId?: string
}) {
  const [loading, setLoading] = useState(true)
  const [question, setQuestion] = useState<Question | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<"A" | "B" | "C" | "D" | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState<boolean | null>(null)

  useEffect(() => {
    ;(async () => {
      try {
        setLoading(true)
        setError(null)
        console.log(`[QuizModal] Fetching question for propertyId: ${propertyId}`)
        const res = await fetch(`/api/questions/${propertyId}`)
        const data = await res.json()
        console.log(`[QuizModal] Response:`, { ok: res.ok, status: res.status, data })
        if (!res.ok) {
          const errorMsg = data?.message || "Failed to fetch question"
          console.error(`[QuizModal] Error:`, errorMsg)
          throw new Error(errorMsg)
        }
        if (!data.question) {
          throw new Error("Question data is missing from response")
        }
        setQuestion(data.question)
        console.log(`[QuizModal] Question loaded:`, data.question.question_ID)
      } catch (err: any) {
        console.error(`[QuizModal] Failed to load question:`, err)
        setQuestion(null)
        setError(err?.message || "Failed to load question")
      } finally {
        setLoading(false)
      }
    })()
  }, [propertyId])

  const options = useMemo(() => {
    if (!question) return [] as { key: "A" | "B" | "C" | "D"; text: string }[]
    return [
      { key: "A" as const, text: question.option_A },
      { key: "B" as const, text: question.option_B },
      { key: "C" as const, text: question.option_C },
      { key: "D" as const, text: question.option_D },
    ]
  }, [question])

  const submit = async () => {
    if (!selected || !question) return
    try {
      setSubmitted(true)
      const res = await fetch(`/api/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question_ID: question.question_ID, selected_answer: selected }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.message || "Failed to submit answer")
      setResult(Boolean(data.is_correct))
      setTimeout(() => onAnswered(Boolean(data.is_correct)), 1200)
    } catch {
      setResult(false)
      setTimeout(() => onAnswered(false), 1200)
    }
  }

  const difficultyColor = () => {
    switch (question?.difficulty) {
      case "easy":
        return "var(--day-success)"
      case "medium":
        return "var(--day-warning)"
      case "hard":
        return "var(--day-error)"
      default:
        return "var(--day-primary)"
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50">
      <div className="pixel-card max-w-3xl w-full">
        {roomId && (
          <div className="mb-3 p-2 pixel-border border" style={{ backgroundColor: "var(--day-input)" }}>
            <span className="subtitle-pixel text-sm">Room ID: {roomId}</span>
          </div>
        )}

        {loading && <p className="text-xs">Loading question...</p>}
        {!loading && !question && (
          <>
            <div className="pixel-border border p-4 mb-4" style={{ backgroundColor: "var(--day-input)" }}>
              <p className="text-xs mb-2 font-bold" style={{ color: "var(--day-error)" }}>
                ⚠️ No question found for this property
              </p>
              {error && (
                <p className="text-xs" style={{ color: "var(--day-error)" }}>
                  {error}
                </p>
              )}
              <p className="text-xs mt-2 text-gray-600">
                Make sure questions are seeded in the database. Check the browser console for details.
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={onClose} className="pixel-button flex-1">QUIT</button>
            </div>
          </>
        )}

        {!!question && (
          <>
            <div className="pixel-border border p-4 mb-4" style={{ backgroundColor: "var(--day-input)" }}>
              <p className="subtitle-pixel text-xs mb-2">Question:</p>
              <p className="text-sm whitespace-pre-wrap">{question.question_text}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {options.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => !submitted && setSelected(opt.key)}
                  disabled={submitted}
                  className="pixel-border border-2 p-4 text-left text-sm transition-all"
                  style={{
                    backgroundColor: selected === opt.key ? "var(--day-primary)" : "var(--day-input)",
                    color: selected === opt.key ? "white" : "inherit",
                  }}
                >
                  <span className="font-bold">{opt.key}.</span> {opt.text}
                </button>
              ))}
            </div>
            {submitted && (
              <div className="pixel-border border-2 p-3 mb-4 text-sm font-bold text-center text-white" style={{ backgroundColor: result ? "var(--day-success)" : "var(--day-error)"}}>
                {result ? "CORRECT!" : "WRONG"}
              </div>
            )}
            <div className="flex gap-2">
              {!submitted ? (
                <>
                  <button onClick={onClose} className="pixel-button flex-1">QUIT</button>
                  <button onClick={submit} disabled={!selected} className={`pixel-button flex-1 ${!selected ? "opacity-50 cursor-not-allowed" : ""}`}>CONFIRM</button>
                </>
              ) : (
                <button onClick={onClose} className="pixel-button w-full">CLOSE</button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}





