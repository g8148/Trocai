import type { LoanEntry } from "@/lib/api"
import type { StatusTone } from "@/lib/labels"
import { loanStep } from "@/lib/loan-steps"
import { cn } from "@/lib/utils"

export const TONE_CLASSES: Record<StatusTone, { pill: string; dot: string }> = {
  pending: {
    pill: "bg-status-pending-bg text-status-pending-fg",
    dot: "bg-status-pending-fg",
  },
  approved: {
    pill: "bg-status-approved-bg text-status-approved-fg",
    dot: "bg-status-approved-fg",
  },
  progress: {
    pill: "bg-status-progress-bg text-status-progress-fg",
    dot: "bg-status-progress-fg",
  },
  overdue: {
    pill: "bg-status-overdue-bg text-status-overdue-fg",
    dot: "bg-status-overdue-fg",
  },
  done: {
    pill: "bg-status-done-bg text-status-done-fg",
    dot: "bg-status-done-fg",
  },
  closed: {
    pill: "bg-status-closed-bg text-status-closed-fg",
    dot: "bg-status-closed-fg",
  },
  disputed: {
    pill: "bg-status-disputed-bg text-status-disputed-fg",
    dot: "bg-status-disputed-fg",
  },
}

export function StatusPill({
  loan,
  className,
}: {
  loan: LoanEntry
  className?: string
}) {
  const step = loanStep(loan)
  const tone = TONE_CLASSES[step.tone]
  return (
    <span
      className={cn(
        "inline-flex w-fit max-w-full items-center gap-2 rounded-full px-3 py-1 text-sm font-bold",
        tone.pill,
        className
      )}
    >
      <span
        aria-hidden
        className={cn("size-2 shrink-0 rounded-full", tone.dot)}
      />
      <span className="truncate">{step.pill}</span>
    </span>
  )
}
