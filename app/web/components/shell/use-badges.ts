"use client"

import { useEffect, useState } from "react"

import type { Badges } from "@/lib/api"
import { getBadgesAction } from "@/lib/app-actions"

const REFRESH_MS = 30_000

export function useBadges(initial: Badges): Badges {
  const [badges, setBadges] = useState(initial)

  useEffect(() => {
    let alive = true
    const refresh = async () => {
      try {
        const next = await getBadgesAction()
        if (alive) setBadges(next)
      } catch {
        // Sem rede: mantém o último valor.
      }
    }
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh()
    }
    const timer = window.setInterval(refresh, REFRESH_MS)
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("trocai:badges", refresh)
    return () => {
      alive = false
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("trocai:badges", refresh)
    }
  }, [])

  return badges
}

// Telas que mudam contadores (aceitar pedido, ler aviso) pedem atualização já.
export function refreshBadges() {
  window.dispatchEvent(new Event("trocai:badges"))
}
