"use client"

import { usePathname } from "next/navigation"
import { Navbar } from "./navbar"

export function ConditionalNavbar() {
  const pathname = usePathname()
  
  // Hide navbar on scanner page
  if (pathname === "/scanner") {
    return null
  }
  
  return <Navbar />
}

