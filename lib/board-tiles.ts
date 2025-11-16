/**
 * The Python City - Board Tile Definitions
 * 
 * This file defines all 44 tiles on the game board, including their types,
 * properties, and visual characteristics. This is the single source of truth
 * for board layout and tile data.
 * 
 * @module board-tiles
 */

/**
 * Types of tiles on the board
 */
export type TileType = "corner" | "property" | "chance" | "tax" | "utility" | "railroad"

/**
 * Color groups for property tiles (used for visual grouping and monopoly rules)
 */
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

/**
 * Represents a single tile on the game board
 */
export interface BoardTile {
  /** Tile number (0-43, 44 tiles total, wraps from 43 back to 0) */
  tileNumber: number
  /** Type of tile (corner, property, chance, tax, utility, railroad) */
  type: TileType
  /** Display name of the tile */
  name: string
  /** Python concept associated with this tile (for properties) */
  concept?: string
  /** Color group for property tiles */
  colorGroup?: ColorGroup
  /** Purchase cost (for properties) */
  cost?: number
  /** Base rent amount (for properties) */
  rent?: number
}

type TileDefinition = Omit<BoardTile, "tileNumber">

const LEFT_COLUMN_TILES: TileDefinition[] = [
  {
    type: "corner",
    name: "Run Code (Start)",
    concept: "Starting point",
  },
  {
    type: "property",
    name: "If Street",
    concept: "if condition basics",
    colorGroup: "brown",
    cost: 60,
    rent: 2,
  },
  {
    type: "property",
    name: "Else Avenue",
    concept: "else branch",
    colorGroup: "brown",
    cost: 60,
    rent: 4,
  },
  {
    type: "property",
    name: "Elif Road",
    concept: "Multiple conditions",
    colorGroup: "light-blue",
    cost: 100,
    rent: 6,
  },
  {
    type: "tax",
    name: "Syntax Tax",
    concept: "Pay fine for missing colon",
  },
  {
    type: "property",
    name: "Boolean Boulevard",
    concept: "Boolean logic",
    colorGroup: "light-blue",
    cost: 100,
    rent: 6,
  },
  {
    type: "property",
    name: "Comparison Court",
    concept: "Comparison operators",
    colorGroup: "light-blue",
    cost: 120,
    rent: 8,
  },
  {
    type: "property",
    name: "Logic Lane",
    concept: "Logical operators",
    colorGroup: "light-blue",
    cost: 130,
    rent: 10,
  },
  {
    type: "corner",
    name: "Syntax Error (Jail)",
    concept: "Just visiting / In jail",
  },
]

const TOP_ROW_TILES: TileDefinition[] = [
  {
    type: "property",
    name: "For Loop Lane",
    concept: "for loops",
    colorGroup: "pink",
    cost: 140,
    rent: 10,
  },
  {
    type: "property",
    name: "Range Road",
    concept: "range() and iteration",
    colorGroup: "pink",
    cost: 140,
    rent: 10,
  },
  {
    type: "property",
    name: "Iterate Avenue",
    concept: "Loop examples",
    colorGroup: "pink",
    cost: 160,
    rent: 12,
  },
  {
    type: "property",
    name: "While Way",
    concept: "while loops",
    colorGroup: "orange",
    cost: 180,
    rent: 14,
  },
  {
    type: "property",
    name: "Condition Circle",
    concept: "Loop condition logic",
    colorGroup: "orange",
    cost: 180,
    rent: 14,
  },
  {
    type: "property",
    name: "Loop Control Court",
    concept: "Loop control flow",
    colorGroup: "orange",
    cost: 200,
    rent: 16,
  },
  {
    type: "chance",
    name: "Debug Card",
    concept: "Random event",
  },
  {
    type: "property",
    name: "Break Boulevard",
    concept: "Loop break control",
    colorGroup: "red",
    cost: 200,
    rent: 16,
  },
  {
    type: "property",
    name: "Continue Crescent",
    concept: "Skip iteration control",
    colorGroup: "red",
    cost: 220,
    rent: 18,
  },
  {
    type: "property",
    name: "Pass Park",
    concept: "Placeholder statements",
    colorGroup: "yellow",
    cost: 220,
    rent: 18,
  },
  {
    type: "property",
    name: "Nested Loop Tower",
    concept: "Nested loop logic",
    colorGroup: "yellow",
    cost: 240,
    rent: 20,
  },
  {
    type: "railroad",
    name: "Code Path B",
    concept: "2nd loop path",
    cost: 200,
    rent: 25,
  },
  {
    type: "property",
    name: "Try Lane",
    concept: "try-except concept",
    colorGroup: "green",
    cost: 260,
    rent: 22,
  },
  {
    type: "corner",
    name: "Code Review Break (Free Parking)",
    concept: "Rest space",
  },
]

const RIGHT_COLUMN_TILES: TileDefinition[] = [
  {
    type: "property",
    name: "Except Street",
    concept: "Exception handling",
    colorGroup: "green",
    cost: 260,
    rent: 22,
  },
  {
    type: "property",
    name: "Finally Court",
    concept: "final block handling",
    colorGroup: "green",
    cost: 280,
    rent: 24,
  },
  {
    type: "property",
    name: "Function Freeway",
    concept: "Functions in flow control",
    colorGroup: "dark-blue",
    cost: 300,
    rent: 26,
  },
  {
    type: "property",
    name: "Recursion Road",
    concept: "Recursive logic",
    colorGroup: "dark-blue",
    cost: 300,
    rent: 26,
  },
  {
    type: "utility",
    name: "Memory Resource",
    concept: "Second utility property",
    cost: 150,
    rent: 25,
  },
  {
    type: "property",
    name: "Control Flow Plaza",
    concept: "End-game mastery concept",
    colorGroup: "dark-blue",
    cost: 350,
    rent: 35,
  },
  {
    type: "property",
    name: "Python Central",
    concept: "Final (highest) property",
    colorGroup: "dark-blue",
    cost: 400,
    rent: 50,
  },
  {
    type: "corner",
    name: "Infinite Loop (Go To Jail)",
    concept: "Forced reset corner",
  },
]

const BOTTOM_ROW_TILES: TileDefinition[] = [
  // Bottom row ordered LEFT TO RIGHT (clockwise from corner 0)
  // After reversing in game-board.tsx, this will render RIGHT TO LEFT on the board
  {
    type: "property",
    name: "Try-Except Expressway",
    concept: "Combined flow handling",
    colorGroup: "dark-blue",
    cost: 320,
    rent: 28,
  },
  {
    type: "tax",
    name: "Luxury Tax",
    concept: "Pay fine for excessive complexity",
  },
  {
    type: "property",
    name: "Generator Grove",
    concept: "Generator expressions",
    colorGroup: "brown",
    cost: 80,
    rent: 6,
  },
  {
    type: "chance",
    name: "Debug Card",
    concept: "Random event",
  },
  {
    type: "property",
    name: "Lambda Lane",
    concept: "Lambda functions",
    colorGroup: "brown",
    cost: 70,
    rent: 5,
  },
  {
    type: "property",
    name: "Decorator Drive",
    concept: "Function decorators",
    colorGroup: "pink",
    cost: 150,
    rent: 12,
  },
  {
    type: "property",
    name: "Context Manager",
    concept: "with statements",
    colorGroup: "pink",
    cost: 170,
    rent: 14,
  },
  {
    type: "railroad",
    name: "Code Path D",
    concept: "4th path property",
    cost: 200,
    rent: 25,
  },
  {
    type: "property",
    name: "Async Avenue",
    concept: "Async/await patterns",
    colorGroup: "orange",
    cost: 190,
    rent: 15,
  },
  {
    type: "property",
    name: "Yield Yard",
    concept: "Generator yield",
    colorGroup: "orange",
    cost: 210,
    rent: 17,
  },
  {
    type: "property",
    name: "Comprehension Court",
    concept: "List comprehensions",
    colorGroup: "red",
    cost: 230,
    rent: 19,
  },
  {
    type: "property",
    name: "Iterator Island",
    concept: "Iterator protocol",
    colorGroup: "red",
    cost: 250,
    rent: 21,
  },
  {
    type: "tax",
    name: "Complexity Tax",
    concept: "Pay fine for over-engineering",
  },
]

const BOARD_SIDES: TileDefinition[][] = [
  LEFT_COLUMN_TILES,
  TOP_ROW_TILES,
  RIGHT_COLUMN_TILES,
  BOTTOM_ROW_TILES,
]

export const BOARD_SIDE_LENGTHS = {
  left: LEFT_COLUMN_TILES.length,
  top: TOP_ROW_TILES.length,
  right: RIGHT_COLUMN_TILES.length,
  bottom: BOTTOM_ROW_TILES.length,
}

export const BOARD_TILES: BoardTile[] = BOARD_SIDES.flat().map((tile, index) => ({
  tileNumber: index,
  ...tile,
}))

export const TOTAL_TILES = BOARD_TILES.length

export function getTileByNumber(tileNumber: number): BoardTile | undefined {
  return BOARD_TILES.find((tile) => tile.tileNumber === tileNumber)
}

export function getColorGroupColor(colorGroup: ColorGroup): string {
  const colors: Record<string, string> = {
    brown: "#92400e",
    "light-blue": "#2563eb", // Blue
    pink: "#ec4899",
    orange: "#ea580c",
    red: "#dc2626",
    yellow: "#f59e0b",
    green: "#16a34a",
    "dark-blue": "#7c3aed", // Purple
  }
  return colors[colorGroup || ""] || "#CCCCCC"
}

