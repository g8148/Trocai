"use client"

import { useSelectedLayoutSegment } from "next/navigation"

import { cn } from "@/lib/utils"

// Desktop: lista e conteúdo lado a lado. Celular: a lista sem troca aberta,
// só a troca quando há uma.
export function LoansShell({
  list,
  children,
}: {
  list: React.ReactNode
  children: React.ReactNode
}) {
  const segment = useSelectedLayoutSegment()
  return (
    <div className="lg:grid lg:h-[calc(100svh-4.5rem)] lg:grid-cols-[21.25rem_1fr] lg:border-x lg:border-line">
      <div
        className={cn(
          "min-h-0 lg:flex lg:flex-col lg:border-r lg:border-line",
          segment ? "hidden" : "flex flex-col"
        )}
      >
        {list}
      </div>
      <div className={cn("min-h-0", segment ? "block" : "hidden lg:block")}>
        {children}
      </div>
    </div>
  )
}
