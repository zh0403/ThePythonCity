/**
 * Device role detection utilities for multi-device game architecture
 */

export type DeviceRole = "host" | "player" | "unknown"

/**
 * Get current player ID from JWT token stored in localStorage
 */
export function getCurrentPlayerId(): string | null {
  if (typeof window === "undefined") return null
  
  try {
    const token = localStorage.getItem("token")
    if (!token) return null
    
    const payload = JSON.parse(atob(token.split(".")[1]))
    return payload?.playerId ?? null
  } catch {
    return null
  }
}

/**
 * Determine if current user is the host of a session
 */
export function isHost(playerId: string | null, hostId: string | null): boolean {
  if (!playerId || !hostId) return false
  return playerId === hostId
}

/**
 * Get device role based on player ID and session host ID
 */
export function getDeviceRole(playerId: string | null, hostId: string | null): DeviceRole {
  if (!playerId) return "unknown"
  if (isHost(playerId, hostId)) return "host"
  return "player"
}

/**
 * Check if device should show central view (host) or player view
 */
export function shouldShowCentralView(
  playerId: string | null,
  hostId: string | null,
  viewParam: string | null
): boolean {
  // Manual override via URL parameter
  if (viewParam === "central") return true
  if (viewParam === "player") return false
  
  // Auto-detect based on role
  return isHost(playerId, hostId)
}

