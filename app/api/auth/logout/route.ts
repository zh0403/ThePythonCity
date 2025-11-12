import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ ok: true })
  
  // Clear the HTTP-only cookie
  // Use delete method which properly clears the cookie
  res.cookies.delete("token")
  
  // Also set an empty cookie with same settings as login to ensure it's cleared
  // This is a fallback for browsers that don't respect delete
  res.cookies.set("token", "", {
    path: "/",
    httpOnly: true,
    maxAge: 0,
    sameSite: "lax",
  })
  
  return res
}


