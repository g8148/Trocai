"use client"

import { useEffect, useState } from "react"

export const DESKTOP_QUERY = "(min-width: 64rem)"

export function useIsDesktop() {
  const [desktop, setDesktop] = useState(false)
  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY)
    const update = () => setDesktop(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])
  return desktop
}
