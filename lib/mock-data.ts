export const mockUsers = [
  {
    id: "user-1",
    username: "PythonMaster",
    email: "python@city.com",
    avatar: "PM",
    gamesPlayed: 15,
    gamesWon: 8,
    totalMoney: 45000,
    accuracy: 82,
  },
  {
    id: "user-2",
    username: "CodeNinja",
    email: "ninja@city.com",
    avatar: "CN",
    gamesPlayed: 22,
    gamesWon: 11,
    totalMoney: 62000,
    accuracy: 88,
  },
  {
    id: "user-3",
    username: "LoopMaster",
    email: "loop@city.com",
    avatar: "LM",
    gamesPlayed: 9,
    gamesWon: 3,
    totalMoney: 28000,
    accuracy: 75,
  },
]

export const mockQuestions = [
  {
    id: "q-1",
    category: "if-else",
    difficulty: "easy",
    question: "What will print?\n\nx = 5\nif x > 3:\n  print('big')\nelse:\n  print('small')",
    options: ["big", "small", "Error", "None"],
    correct: 0,
  },
  {
    id: "q-2",
    category: "for-loop",
    difficulty: "easy",
    question: "How many times does the loop run?\n\nfor i in range(5):\n  print(i)",
    options: ["4 times", "5 times", "6 times", "0 times"],
    correct: 1,
  },
  {
    id: "q-3",
    category: "while-loop",
    difficulty: "medium",
    question: "What is the output?\n\nx = 0\nwhile x < 3:\n  print(x)\n  x += 1",
    options: ["0 1 2", "0 1 2 3", "1 2 3", "No output"],
    correct: 0,
  },
  {
    id: "q-4",
    category: "if-else",
    difficulty: "medium",
    question: "What prints?\n\nx = 10\nif x < 5:\n  print('A')\nelif x < 15:\n  print('B')\nelse:\n  print('C')",
    options: ["A", "B", "C", "Error"],
    correct: 1,
  },
  {
    id: "q-5",
    category: "nested-loop",
    difficulty: "hard",
    question: "What is the sum?\n\ntotal = 0\nfor i in range(3):\n  for j in range(2):\n    total += 1\nprint(total)",
    options: ["3", "2", "6", "5"],
    correct: 2,
  },
  {
    id: "q-6",
    category: "break-continue",
    difficulty: "medium",
    question: "What prints?\n\nfor i in range(5):\n  if i == 2:\n    break\n  print(i)",
    options: ["0 1 2 3 4", "0 1", "0 1 2", "1 2 3 4"],
    correct: 1,
  },
]

export const mockProperties = [
  { id: "prop-1", name: "Variable Valley", position: 1, owner: null, price: 200, color: "purple" },
  { id: "prop-2", name: "Function Farm", position: 3, owner: null, price: 240, color: "cyan" },
  { id: "prop-3", name: "Loop Lane", position: 6, owner: null, price: 200, color: "magenta" },
  { id: "prop-4", name: "Syntax Street", position: 9, owner: null, price: 280, color: "orange" },
  { id: "prop-5", name: "Python Park", position: 11, owner: null, price: 300, color: "red" },
  { id: "prop-6", name: "Debug Drive", position: 13, owner: null, price: 300, color: "yellow" },
  { id: "prop-7", name: "Class Court", position: 16, owner: null, price: 350, color: "green" },
  { id: "prop-8", name: "Exception Estate", position: 18, owner: null, price: 350, color: "blue" },
]

export const mockGameSessions = [
  {
    id: "session-1",
    code: "CITY2024",
    host: "PythonMaster",
    players: [
      { id: "user-1", username: "PythonMaster", money: 5000, position: 0, properties: [] },
      { id: "user-2", username: "CodeNinja", money: 5000, position: 3, properties: [] },
    ],
    status: "in-progress",
    currentTurn: "user-1",
    createdAt: new Date(),
  },
]

export const mockGameHistory = [
  {
    id: "game-1",
    date: "2025-01-15",
    players: ["PythonMaster", "CodeNinja", "LoopMaster"],
    winner: "CodeNinja",
    duration: "45 min",
    yourRank: 2,
  },
  {
    id: "game-2",
    date: "2025-01-10",
    players: ["PythonMaster", "DataWiz"],
    winner: "PythonMaster",
    duration: "32 min",
    yourRank: 1,
  },
  {
    id: "game-3",
    date: "2025-01-05",
    players: ["PythonMaster", "CodeNinja", "LoopMaster", "SyntaxKing"],
    winner: "SyntaxKing",
    duration: "68 min",
    yourRank: 3,
  },
]

export const currentUser = mockUsers[0]
