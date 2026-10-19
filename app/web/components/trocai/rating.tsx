import { Star } from "lucide-react"

import { formatRating } from "@/lib/format"
import { cn } from "@/lib/utils"

export function Rating({
  avg,
  count,
  size = "md",
  compact = false,
  className,
}: {
  avg: number | null
  count: number
  size?: "md" | "lg"
  compact?: boolean
  className?: string
}) {
  const { value, text } = formatRating(avg, count)
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-ink-2",
        size === "lg" ? "text-lg" : "text-sm",
        className
      )}
    >
      {value ? (
        <Star
          className={cn(
            "shrink-0 fill-star text-star",
            size === "lg" ? "size-5" : "size-4"
          )}
          aria-hidden
        />
      ) : null}
      {value && !compact ? (
        <span>
          <b className="font-bold text-ink">{value} de 5</b>
          {text.slice(`${value} de 5`.length)}
        </span>
      ) : (
        <span className={value ? "font-semibold text-ink" : undefined}>
          {value ?? text}
        </span>
      )}
    </span>
  )
}
