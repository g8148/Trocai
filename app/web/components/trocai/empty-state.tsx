import type { LucideIcon } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  children,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: { label: string; href: string }
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4 rounded-lg bg-muted-2 px-6 py-12 text-center",
        className
      )}
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-paper text-ink-2">
        <Icon className="size-8" aria-hidden />
      </span>
      <div className="flex max-w-md flex-col gap-1">
        <p className="text-xl font-bold text-ink">{title}</p>
        {description ? (
          <p className="text-base text-ink-2">{description}</p>
        ) : null}
      </div>
      {action ? (
        <Button asChild variant="primary">
          <Link href={action.href}>{action.label}</Link>
        </Button>
      ) : null}
      {children}
    </div>
  )
}
