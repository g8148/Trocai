import { MapPin } from "lucide-react"

import { formatDistance } from "@/lib/format"
import { cn } from "@/lib/utils"

export function DistanceChip({
  km,
  within,
  className,
}: {
  km: number | null
  within: boolean | null
  className?: string
}) {
  const text = formatDistance(km, within)
  if (!text) return null
  return (
    <span
      className={cn(
        "inline-flex min-w-0 items-start gap-1.5 text-sm font-bold",
        within === false ? "text-warn" : "text-brand",
        className
      )}
    >
      <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span className="min-w-0 text-pretty">{text}</span>
    </span>
  )
}
