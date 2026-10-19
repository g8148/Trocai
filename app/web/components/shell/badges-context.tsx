"use client"

import { createContext, useContext } from "react"

import type { Badges } from "@/lib/api"
import { useBadges } from "./use-badges"

const BadgesContext = createContext<Badges>({
  notifications_unread: 0,
  loans_action_needed: 0,
})

export function BadgesProvider({
  initial,
  children,
}: {
  initial: Badges
  children: React.ReactNode
}) {
  const badges = useBadges(initial)
  return (
    <BadgesContext.Provider value={badges}>{children}</BadgesContext.Provider>
  )
}

export function useBadgeCounts() {
  return useContext(BadgesContext)
}
