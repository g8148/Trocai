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
        "inline-flex min-w-0 items-center gap-1.5 text-sm font-bold",
        within === false ? "text-warn" : "text-brand",
        className
      )}
    >
      <MapPin className="size-4 shrink-0" aria-hidden />
      <span className="truncate">{text}</span>
    </span>
  )
}
