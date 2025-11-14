export type ChanceEffect =
  | {
      type: "money"
      amount: number
      toPool?: boolean
    }
  | {
      type: "collect_pool"
    }

export interface ChanceEvent {
  id: string
  title: string
  description: string
  effect: ChanceEffect
}

export const CHANCE_EVENTS: ChanceEvent[] = [
  {
    id: "lint-bonus",
    title: "Linting Bonus",
    description: "Your code passed linting with zero warnings. Collect $150.",
    effect: { type: "money", amount: 150 },
  },
  {
    id: "bug-fix-bill",
    title: "Production Bug Fix",
    description: "Hotfix deployed in production. Pay $120 into the debugging pool.",
    effect: { type: "money", amount: -120, toPool: true },
  },
  {
    id: "hackathon-win",
    title: "Hackathon Victory",
    description: "You won a weekend hackathon prize. Collect $200.",
    effect: { type: "money", amount: 200 },
  },
  {
    id: "cloud-bill",
    title: "Cloud Bill Spike",
    description: "Unexpected cloud costs ate into the budget. Pay $90 into the pool.",
    effect: { type: "money", amount: -90, toPool: true },
  },
  {
    id: "community-love",
    title: "Open Source Love",
    description: "Community tips fill your wallet. Collect the entire debugging pool.",
    effect: { type: "collect_pool" },
  },
  {
    id: "refactor-boost",
    title: "Refactor Boost",
    description: "Smart refactor saves compute time. Collect $100.",
    effect: { type: "money", amount: 100 },
  },
]

export function drawChanceEvent(): ChanceEvent {
  return CHANCE_EVENTS[Math.floor(Math.random() * CHANCE_EVENTS.length)]
}

