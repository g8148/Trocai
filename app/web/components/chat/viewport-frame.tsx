"use client"

import { useVisualViewportHeight } from "@/lib/use-visual-viewport-height"

// Moldura da conversa que acompanha o teclado do celular (ver o hook).
export function ViewportFrame({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  useVisualViewportHeight()
  return <div className={className}>{children}</div>
}
