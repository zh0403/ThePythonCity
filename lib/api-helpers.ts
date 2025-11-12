import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getTokenFromRequest, verifyToken } from "@/lib/auth"

export function unauthorized(message = "Unauthorized") {
  return NextResponse.json({ message }, { status: 401 })
}

export function badRequest(message = "Bad Request") {
  return NextResponse.json({ message }, { status: 400 })
}

export function requireAuth(req: NextRequest) {
  const token = getTokenFromRequest(req)
  if (!token) return { error: unauthorized() as any }
  try {
    const payload = verifyToken(token)
    return { payload }
  } catch {
    return { error: unauthorized() as any }
  }
}


