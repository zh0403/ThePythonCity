import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getServerSupabase } from "@/lib/supabase"
import { requireAuth } from "@/lib/api-helpers"

export async function GET(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error
  const { payload } = auth

  try {
    const supabase = getServerSupabase()

    // Fetch user info
    const { data: player, error: playerError } = await supabase
      .from("players")
      .select("player_ID, username, email, register_time")
      .eq("player_ID", payload.playerId)
      .single()
    if (playerError) throw playerError

    // Fetch all games the user participated in
    const { data: userSessions, error: ugsError } = await supabase
      .from("user_game_sessions")
      .select("session_ID, balance, position")
      .eq("player_ID", payload.playerId)

    if (ugsError) throw ugsError

    const sessionIds = (userSessions || []).map((us) => us.session_ID)

    // Fetch game session details
    let gameSessions: any[] = []
    if (sessionIds.length > 0) {
      const { data: sessions, error: sessionsError } = await supabase
        .from("game_sessions")
        .select("session_ID, session_name, session_code, status, create_time")
        .in("session_ID", sessionIds)
        .order("create_time", { ascending: false })

      if (sessionsError) throw sessionsError
      gameSessions = sessions || []
    }

    // Calculate statistics
    const totalGames = gameSessions.length
    const endedGames = gameSessions.filter((g) => g.status === "ended")
    let gamesWon = 0

    // For each ended game, find the winner (player with highest balance)
    for (const game of endedGames) {
      const { data: allPlayersInGame } = await supabase
        .from("user_game_sessions")
        .select("player_ID, balance")
        .eq("session_ID", game.session_ID)
        .order("balance", { ascending: false })
        .limit(1)

      if (allPlayersInGame && allPlayersInGame.length > 0) {
        const winner = allPlayersInGame[0]
        if (winner.player_ID === payload.playerId) {
          gamesWon++
        }
      }
    }

    const winRate = totalGames > 0 ? Math.round((gamesWon / totalGames) * 100) : 0

    // Calculate accuracy from answers
    // Note: Using lowercase player_id as PostgreSQL converts unquoted identifiers to lowercase
    const { data: answers, error: answersError } = await supabase
      .from("answers")
      .select("player_id, is_correct")
      .eq("player_id", payload.playerId)

    if (answersError) throw answersError

    const totalAnswers = answers?.length || 0
    const correctAnswers = answers?.filter((a) => a.is_correct).length || 0
    const accuracy = totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0

    // Build game history with winner info
    const gameHistory = await Promise.all(
      gameSessions.map(async (game) => {
        // Get all players in this game
        const { data: gamePlayers } = await supabase
          .from("user_game_sessions")
          .select("player_ID, balance")
          .eq("session_ID", game.session_ID)

        // Get player usernames
        const playerIds = (gamePlayers || []).map((p) => p.player_ID)
        let playerData: any[] = []
        if (playerIds.length > 0) {
          const { data } = await supabase
            .from("players")
            .select("player_ID, username")
            .in("player_ID", playerIds)
          playerData = data || []
        }

        const playerMap = new Map(playerData.map((p) => [p.player_ID, p.username]))
        const players = (gamePlayers || [])
          .map((p) => ({
            player_ID: p.player_ID,
            username: playerMap.get(p.player_ID) || "Unknown",
            balance: p.balance,
          }))
          .sort((a, b) => (b.balance || 0) - (a.balance || 0))

        const winner = players[0]
        const userPlayer = players.find((p) => p.player_ID === payload.playerId)
        const userRank = players.findIndex((p) => p.player_ID === payload.playerId) + 1

        // Calculate duration (simplified - time from creation to now, or a default)
        const duration = game.status === "ended" ? "Completed" : "In Progress"

        return {
          session_ID: game.session_ID,
          session_code: game.session_code,
          session_name: game.session_name,
          date: new Date(game.create_time).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          players: players.map((p) => p.username),
          winner: winner?.username || "Unknown",
          winner_balance: winner?.balance || 0,
          your_rank: userRank,
          your_balance: userPlayer?.balance || 0,
          status: game.status,
          duration,
        }
      })
    )

    return NextResponse.json({
      player: {
        player_ID: player.player_ID,
        username: player.username,
        email: player.email,
        register_time: player.register_time,
      },
      statistics: {
        totalGames,
        gamesWon,
        winRate,
        accuracy,
        totalAnswers,
        correctAnswers,
      },
      gameHistory: gameHistory.slice(0, 20), // Limit to last 20 games
    })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to fetch profile" }, { status: 400 })
  }
}

