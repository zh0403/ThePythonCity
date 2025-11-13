export type TileType = "corner" | "property" | "chance" | "tax" | "utility" | "railroad"

export type ColorGroup =
  | "brown"
  | "light-blue"
  | "pink"
  | "orange"
  | "red"
  | "yellow"
  | "green"
  | "dark-blue"
  | null

export interface BoardTile {
  tileNumber: number // 0-39
  type: TileType
  name: string
  concept?: string
  colorGroup?: ColorGroup
  cost?: number
  rent?: number
}

export const BOARD_TILES: BoardTile[] = [
  // Side 1: Tiles 0-9 (Bottom, left to right)
  {
    tileNumber: 0,
    type: "corner",
    name: "Run Code (Start)",
    concept: "Starting point",
  },
  {
    tileNumber: 1,
    type: "property",
    name: "If Street",
    concept: "if condition basics",
    colorGroup: "brown",
    cost: 60,
    rent: 2,
  },
  {
    tileNumber: 2,
    type: "property",
    name: "Else Avenue",
    concept: "else branch",
    colorGroup: "brown",
    cost: 60,
    rent: 4,
  },
  {
    tileNumber: 3,
    type: "chance",
    name: "Debug Card",
    concept: "Random event",
  },
  {
    tileNumber: 4,
    type: "property",
    name: "Elif Road",
    concept: "Multiple conditions",
    colorGroup: "light-blue",
    cost: 100,
    rent: 6,
  },
  {
    tileNumber: 5,
    type: "tax",
    name: "Syntax Tax",
    concept: "Pay fine for missing colon",
  },
  {
    tileNumber: 6,
    type: "property",
    name: "Boolean Boulevard",
    concept: "Boolean logic",
    colorGroup: "light-blue",
    cost: 100,
    rent: 6,
  },
  {
    tileNumber: 7,
    type: "utility",
    name: "CPU Resource",
    concept: "Utility property",
    cost: 150,
    rent: 25, // Base rent (can be multiplied by dice roll in game logic)
  },
  {
    tileNumber: 8,
    type: "property",
    name: "Comparison Court",
    concept: "Comparison operators",
    colorGroup: "light-blue",
    cost: 120,
    rent: 8,
  },
  {
    tileNumber: 9,
    type: "corner",
    name: "Syntax Error (Jail)",
    concept: "Just visiting / In jail",
  },

  // Side 2: Tiles 10-19 (Left, bottom to top)
  {
    tileNumber: 10,
    type: "corner",
    name: "Code Review Break (Free Parking)",
    concept: "Rest space",
  },
  {
    tileNumber: 11,
    type: "property",
    name: "For Loop Lane",
    concept: "for loops",
    colorGroup: "pink",
    cost: 140,
    rent: 10,
  },
  {
    tileNumber: 12,
    type: "property",
    name: "Range Road",
    concept: "range() and iteration",
    colorGroup: "pink",
    cost: 140,
    rent: 10,
  },
  {
    tileNumber: 13,
    type: "property",
    name: "Iterate Avenue",
    concept: "Loop examples",
    colorGroup: "pink",
    cost: 160,
    rent: 12,
  },
  {
    tileNumber: 14,
    type: "railroad",
    name: "Code Path A",
    concept: "Loop path property",
    cost: 200,
    rent: 25,
  },
  {
    tileNumber: 15,
    type: "property",
    name: "While Way",
    concept: "while loops",
    colorGroup: "orange",
    cost: 180,
    rent: 14,
  },
  {
    tileNumber: 16,
    type: "property",
    name: "Condition Circle",
    concept: "Loop condition logic",
    colorGroup: "orange",
    cost: 180,
    rent: 14,
  },
  {
    tileNumber: 17,
    type: "chance",
    name: "Debug Card",
    concept: "Random event",
  },
  {
    tileNumber: 18,
    type: "property",
    name: "Break Boulevard",
    concept: "Loop break control",
    colorGroup: "red",
    cost: 200,
    rent: 16,
  },
  {
    tileNumber: 19,
    type: "property",
    name: "Continue Crescent",
    concept: "Skip iteration control",
    colorGroup: "red",
    cost: 220,
    rent: 18,
  },

  // Side 3: Tiles 20-29 (Top, right to left)
  {
    tileNumber: 20,
    type: "corner",
    name: "Syntax Error (Jail)",
    concept: "Corner tile",
  },
  {
    tileNumber: 21,
    type: "property",
    name: "Pass Park",
    concept: "Placeholder statements",
    colorGroup: "yellow",
    cost: 220,
    rent: 18,
  },
  {
    tileNumber: 22,
    type: "property",
    name: "Nested Loop Tower",
    concept: "Nested loop logic",
    colorGroup: "yellow",
    cost: 240,
    rent: 20,
  },
  {
    tileNumber: 23,
    type: "property",
    name: "Condition Nest",
    concept: "Multi-level conditions",
    colorGroup: "yellow",
    cost: 240,
    rent: 20,
  },
  {
    tileNumber: 24,
    type: "railroad",
    name: "Code Path B",
    concept: "2nd loop path",
    cost: 200,
    rent: 25,
  },
  {
    tileNumber: 25,
    type: "property",
    name: "Try Lane",
    concept: "try-except concept",
    colorGroup: "green",
    cost: 260,
    rent: 22,
  },
  {
    tileNumber: 26,
    type: "property",
    name: "Except Street",
    concept: "Exception handling",
    colorGroup: "green",
    cost: 260,
    rent: 22,
  },
  {
    tileNumber: 27,
    type: "property",
    name: "Finally Court",
    concept: "final block handling",
    colorGroup: "green",
    cost: 280,
    rent: 24,
  },
  {
    tileNumber: 28,
    type: "chance",
    name: "Compile Card",
    concept: "Random event",
  },
  {
    tileNumber: 29,
    type: "corner",
    name: "Infinite Loop (Go To Jail)",
    concept: "Forced reset corner",
  },

  // Side 4: Tiles 30-39 (Right, top to bottom)
  {
    tileNumber: 30,
    type: "corner",
    name: "Infinite Loop (Go To Jail)",
    concept: "Corner tile",
  },
  {
    tileNumber: 31,
    type: "property",
    name: "Function Freeway",
    concept: "Functions in flow control",
    colorGroup: "dark-blue",
    cost: 300,
    rent: 26,
  },
  {
    tileNumber: 32,
    type: "property",
    name: "Recursion Road",
    concept: "Recursive logic",
    colorGroup: "dark-blue",
    cost: 300,
    rent: 26,
  },
  {
    tileNumber: 33,
    type: "utility",
    name: "Memory Resource",
    concept: "Second utility property",
    cost: 150,
    rent: 25, // Base rent (can be multiplied by dice roll in game logic)
  },
  {
    tileNumber: 34,
    type: "railroad",
    name: "Code Path C",
    concept: "3rd path property",
    cost: 200,
    rent: 25,
  },
  {
    tileNumber: 35,
    type: "property",
    name: "Try-Except Expressway",
    concept: "Combined flow handling",
    colorGroup: "dark-blue",
    cost: 320,
    rent: 28,
  },
  {
    tileNumber: 36,
    type: "chance",
    name: "Debug Card",
    concept: "Random event",
  },
  {
    tileNumber: 37,
    type: "property",
    name: "Control Flow Plaza",
    concept: "End-game mastery concept",
    colorGroup: "dark-blue",
    cost: 350,
    rent: 35,
  },
  {
    tileNumber: 38,
    type: "property",
    name: "Python Central",
    concept: "Final (highest) property",
    colorGroup: "dark-blue",
    cost: 400,
    rent: 50,
  },
  {
    tileNumber: 39,
    type: "corner",
    name: "Run Complete",
    concept: "Final stop (back to start)",
  },
]

export function getTileByNumber(tileNumber: number): BoardTile | undefined {
  return BOARD_TILES.find((tile) => tile.tileNumber === tileNumber)
}

export function getColorGroupColor(colorGroup: ColorGroup): string {
  const colors: Record<string, string> = {
    brown: "#8B4513",
    "light-blue": "#87CEEB",
    pink: "#FFB6C1",
    orange: "#FFA500",
    red: "#FF4444",
    yellow: "#FFD700",
    green: "#32CD32",
    "dark-blue": "#000080",
  }
  return colors[colorGroup || ""] || "#CCCCCC"
}

