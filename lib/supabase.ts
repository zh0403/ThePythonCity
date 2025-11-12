import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL as string
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY as string | undefined

// Server-side client (uses service role when available for administrative actions)
export function getServerSupabase() {
  const key = SUPABASE_SERVICE_ROLE_KEY ?? SUPABASE_ANON_KEY
  if (!SUPABASE_URL || !key) {
    throw new Error("Supabase env vars are not set")
  }
  return createClient(SUPABASE_URL, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}

// Client-side browser safe anon client
export function getBrowserSupabase() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error("Supabase env vars are not set")
  }
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
}

export type UUID = string


