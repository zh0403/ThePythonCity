"use client"

import { mockQuestions } from "@/lib/mock-data"
import { useState } from "react"

interface QuizModalProps {
  onClose: () => void
  onSubmit: (answer: number) => void
}

export function QuizModal({ onClose, onSubmit }: QuizModalProps) {
  const question = mockQuestions[Math.floor(Math.random() * mockQuestions.length)]
  const [selected, setSelected] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = () => {
    if (selected === null) return
    setSubmitted(true)
    setTimeout(() => {
      onSubmit(selected)
    }, 1500)
  }

  const isCorrect = selected === question.correct

  const getDifficultyColor = () => {
    switch (question.difficulty) {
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
      <div className="pixel-card max-w-md w-full">
        <h2 className="title-pixel text-lg mb-4">QUIZ TIME!</h2>

        {/* Question */}
        <div className="pixel-border border p-3 mb-4 text-sm font-mono" style={{ backgroundColor: "var(--day-input)" }}>
          <p className="whitespace-pre-wrap">{question.question}</p>
        </div>

        {/* Difficulty */}
        <p className="subtitle-pixel text-xs mb-3 uppercase">
          Difficulty: <span style={{ color: getDifficultyColor() }}>{question.difficulty}</span>
        </p>

        {/* Options */}
        <div className="space-y-2 mb-4">
          {question.options.map((option, idx) => (
            <button
              key={idx}
              onClick={() => !submitted && setSelected(idx)}
              disabled={submitted}
              className={`w-full pixel-border border-2 p-2 text-left text-sm font-bold transition-all`}
              style={{
                backgroundColor:
                  selected === idx
                    ? "var(--day-primary)"
                    : submitted && isCorrect && idx === question.correct
                      ? "var(--day-success)"
                      : submitted && !isCorrect && idx === selected
                        ? "var(--day-error)"
                        : "var(--day-input)",
                color: selected === idx || (submitted && (isCorrect || idx === selected)) ? "white" : "inherit",
              }}
            >
              {String.fromCharCode(65 + idx)}. {option}
            </button>
          ))}
        </div>

        {/* Feedback */}
        {submitted && (
          <div
            className={`pixel-border border-2 p-2 mb-4 text-sm font-bold text-center text-white`}
            style={{
              backgroundColor: isCorrect ? "var(--day-success)" : "var(--day-error)",
            }}
          >
            {isCorrect ? "CORRECT! +$500" : "WRONG! -$200"}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {!submitted ? (
            <>
              <button onClick={onClose} className="pixel-button flex-1">
                SKIP
              </button>
              <button
                onClick={handleSubmit}
                disabled={selected === null}
                className={`pixel-button flex-1 ${selected === null ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                SUBMIT
              </button>
            </>
          ) : (
            <button onClick={onClose} className="pixel-button w-full">
              CONTINUE
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
