import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getServerSupabase } from "@/lib/supabase"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const { sessionId } = await params
    if (!sessionId) {
      return NextResponse.json({ message: "sessionId is required" }, { status: 400 })
    }
    const supabase = getServerSupabase()
    const { data: session, error } = await supabase
      .from("game_sessions")
      .select(
        "session_ID, session_code, status, public_pool, create_time, host_ID, current_turn_index, current_phase, phase_started_at, phase_duration, phase_state_id, last_roll, phase_payload"
      )
      .eq("session_ID", sessionId)
      .single()
    if (error) throw error

    const { data: userSessions } = await supabase
      .from("user_game_sessions")
      .select("player_ID, balance, position")
      .eq("session_ID", sessionId)

    // Fetch player usernames
    const playerIds = (userSessions ?? []).map((us) => us.player_ID)
    let playersData: any[] = []
    if (playerIds.length > 0) {
      const { data } = await supabase
        .from("players")
        .select("player_ID, username")
        .in("player_ID", playerIds)
      playersData = data ?? []
    }

    const playerMap = new Map((playersData ?? []).map((p) => [p.player_ID, p.username]))
    
    const hostId = session?.host_ID ?? null

    // Fetch properties for each player (reuse playerIds from above)
    const { data: allPlayerProperties } = await supabase
      .from("player_properties")
      .select("player_ID, property_ID, houses, hotels")
      .in("player_ID", playerIds.length > 0 ? playerIds : ["00000000-0000-0000-0000-000000000000"])

    const propertiesByPlayer = new Map<string, any[]>()
    for (const prop of allPlayerProperties || []) {
      const existing = propertiesByPlayer.get(prop.player_ID) || []
      existing.push({ property_ID: prop.property_ID, houses: prop.houses, hotels: prop.hotels })
      propertiesByPlayer.set(prop.player_ID, existing)
    }

    const players = (userSessions ?? []).map((us) => ({
      player_ID: us.player_ID,
      balance: us.balance,
      position: us.position,
      username: playerMap.get(us.player_ID) || "Unknown",
      isHost: hostId ? us.player_ID === hostId : false,
      properties: propertiesByPlayer.get(us.player_ID) || [],
    }))

    // Sort players consistently: host first, then by player_ID (stable ordering)
    const sortedPlayers = players.sort((a, b) => {
      // Host always first
      if (a.isHost && !b.isHost) return -1
      if (!a.isHost && b.isHost) return 1
      // Then sort by player_ID for consistent ordering
      return a.player_ID.localeCompare(b.player_ID)
    })

    return NextResponse.json({ session, players: sortedPlayers, hostId })
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || "Failed to fetch session" }, { status: 400 })
  }
}


