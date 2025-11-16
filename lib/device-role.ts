/**
 * Device role detection utilities for multi-device game architecture
 * 
 * Supports:
 * - Display device: Shows virtual board and alternate actions (separate from host)
 * - Host: Can play as regular player on their phone
 * - Players: Regular players using phones
 */

export type DeviceRole = "display" | "host" | "player" | "unknown"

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
export function getDeviceRole(playerId: string | null, hostId: string | null, viewParam: string | null): DeviceRole {
  // Display device is determined by URL parameter, not by login
  if (viewParam === "display") return "display"
  
  if (!playerId) return "unknown"
  if (isHost(playerId, hostId)) return "host"
  return "player"
}

/**
 * Check if device should show display view (virtual board + alternate actions)
 * Display view is separate from host - it's a dedicated device for showing the board
 */
export function shouldShowDisplayView(viewParam: string | null): boolean {
  return viewParam === "display"
}

/**
 * Check if device should show central view (legacy - for backward compatibility)
 * Now redirects to display view logic
 * 
 * In the new architecture:
 * - Host plays as regular player (sees player view by default)
 * - Use ?view=display for dedicated display device
 * - Use ?view=central for manual override (legacy)
 */
export function shouldShowCentralView(
  playerId: string | null,
  hostId: string | null,
  viewParam: string | null
): boolean {
  // Display view (new mode - separate device for board display)
  if (viewParam === "display") return true
  
  // Manual override via URL parameter (legacy)
  if (viewParam === "central") return true
  if (viewParam === "player") return false
  
  // Default: All players (including host) see player view
  // Host should use ?view=display on a separate device for board view
  return false
}

