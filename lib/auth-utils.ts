/**
 * Client-side authentication utilities
 */

/**
 * Clear authentication tokens from localStorage and cookies
 */
export function clearAuthTokens() {
  if (typeof window === "undefined") return
  
  // Clear localStorage token
  localStorage.removeItem("token")
  
  // Clear cookie by setting it to expire (multiple methods for compatibility)
  document.cookie = "token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax"
  document.cookie = "token=; Path=/; Max-Age=0; SameSite=Lax"
}

/**
 * Validate that the current user still exists in the database
 * Auto-logout if user doesn't exist
 * @returns Promise<boolean> - true if user is valid, false if logged out
 */
export async function validateUserAndLogoutIfInvalid(): Promise<boolean> {
  if (typeof window === "undefined") return false
  
  try {
    const token = localStorage.getItem("token")
    if (!token) return false

    const res = await fetch("/api/auth/validate", {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    })

    const data = await res.json()

    if (!res.ok || !data.valid) {
      // User doesn't exist or token is invalid
      clearAuthTokens()
      if (window.location.pathname !== "/login") {
        window.location.href = "/login?message=Your account has been deleted. Please register again."
      }
      return false
    }

    return true
  } catch (err) {
    // On error, assume invalid and logout
    clearAuthTokens()
    if (window.location.pathname !== "/login") {
      window.location.href = "/login?message=Authentication error. Please login again."
    }
    return false
  }
}

