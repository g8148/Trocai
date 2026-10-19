"use client"

import {
  Check,
  Clock,
  Package,
  RotateCcw,
  Scale,
  Star,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import type { LoanEntry } from "@/lib/api"
import { LOAN_ACTION_LABEL, type LoanAction } from "@/lib/labels"
import { loanStep } from "@/lib/loan-steps"
import { cn } from "@/lib/utils"

const ACTION_ICON: Partial<Record<LoanAction, LucideIcon>> = {
  approve: Check,
  pickup: Check,
  return: RotateCcw,
  review: Star,
}

const PENDING_LABEL: Partial<Record<LoanAction, string>> = {
  approve: "Aceitando...",
  reject: "Recusando...",
  pickup: "Confirmando...",
  return: "Confirmando...",
}

export function NextStepCard({
  loan,
  onAction,
  pendingAction = null,
  className,
  children,
}: {
  loan: LoanEntry
  onAction: (action: LoanAction) => void
  pendingAction?: LoanAction | null
  className?: string
  children?: React.ReactNode
}) {
  const step = loanStep(loan)
  const showReject = step.secondary.includes("reject")
  const TitleIcon =
    step.branch === "disputed"
      ? Scale
      : step.primary
        ? step.stage === 2
          ? Package
          : Check
        : Clock
  const PrimaryIcon = step.primary ? ACTION_ICON[step.primary] : null
  const busy = pendingAction !== null

  return (
    <section
      aria-label="Próximo passo"
      className={cn(
        "flex flex-col gap-3 rounded-lg bg-brand-soft p-4 lg:p-5",
        className
      )}
    >
      <p className="flex items-start gap-2 text-lg font-bold text-brand">
        <TitleIcon className="mt-0.5 size-5 shrink-0" aria-hidden />
        {step.title}
      </p>
      {step.hint ? <p className="text-base text-ink">{step.hint}</p> : null}
      {step.primary || showReject ? (
        <div className="flex flex-wrap gap-2">
          {step.primary ? (
            <Button
              size="lg"
              className="min-w-0 flex-1"
              onClick={() => onAction(step.primary!)}
              pending={pendingAction === step.primary}
              pendingLabel={PENDING_LABEL[step.primary] ?? "Enviando..."}
              disabled={busy}
            >
              {PrimaryIcon ? <PrimaryIcon aria-hidden /> : null}
              {LOAN_ACTION_LABEL[step.primary]}
            </Button>
          ) : null}
          {showReject ? (
            <Button
              size="lg"
              variant="ghost"
              onClick={() => onAction("reject")}
              pending={pendingAction === "reject"}
              pendingLabel={PENDING_LABEL.reject}
              disabled={busy}
            >
              {LOAN_ACTION_LABEL.reject}
            </Button>
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  )
}
