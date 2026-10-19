import { cn } from "@/lib/utils"

export function Wordmark({
  size = "md",
  className,
}: {
  size?: "md" | "lg"
  className?: string
}) {
  return (
    <span
      className={cn(
        "font-extrabold tracking-tight text-ink",
        size === "lg" ? "text-3xl" : "text-2xl",
        className
      )}
    >
      trocai<span className="text-brand">.</span>
    </span>
  )
}
