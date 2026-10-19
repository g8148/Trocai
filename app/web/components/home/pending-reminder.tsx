import { ChevronRight, Clock } from "lucide-react"
import Link from "next/link"

import type { LoanEntry } from "@/lib/api"
import { loanStep } from "@/lib/loan-steps"

export function PendingReminder({ loans }: { loans: LoanEntry[] }) {
  const loan = loans.find((entry) => loanStep(entry).primary !== null)
  if (!loan) return null
  const step = loanStep(loan)

  return (
    <Link
      href={`/loans/${loan.id}`}
      className="flex items-center gap-3 rounded-lg bg-warn-soft p-4 transition-colors hover:bg-status-done-bg"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-paper text-warn">
        <Clock className="size-5" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base font-bold text-ink">{step.title}</span>
        <span className="line-clamp-2 text-sm text-ink-2">
          {loan.item_name}
          {step.hint ? ` · ${step.hint}` : ""}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-ink-2" aria-hidden />
    </Link>
  )
}
