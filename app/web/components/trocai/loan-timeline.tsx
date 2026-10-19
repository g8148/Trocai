"use client"

import {
  AlertTriangle,
  Ban,
  Check,
  ChevronDown,
  Package,
  RotateCcw,
  Scale,
  Send,
  Star,
  XCircle,
  type LucideIcon,
} from "lucide-react"
import { useState } from "react"

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { LoanEntry } from "@/lib/api"
import { formatShortDate } from "@/lib/format"
import { loanStep, type LoanBranch } from "@/lib/loan-steps"
import { cn } from "@/lib/utils"

type StepState = "done" | "current" | "next" | "branch"

const BRANCH: Record<
  LoanBranch,
  { icon: LucideIcon; label: string; className: string; bar: string }
> = {
  rejected: {
    icon: XCircle,
    label: "Pedido recusado",
    className: "bg-status-closed-bg text-status-closed-fg",
    bar: "bg-status-closed-fg",
  },
  cancelled: {
    icon: Ban,
    label: "Pedido cancelado",
    className: "bg-status-closed-bg text-status-closed-fg",
    bar: "bg-status-closed-fg",
  },
  overdue: {
    icon: AlertTriangle,
    label: "Devolução atrasada",
    className: "bg-status-overdue-bg text-status-overdue-fg",
    bar: "bg-status-overdue-fg",
  },
  disputed: {
    icon: Scale,
    label: "Em disputa",
    className: "bg-status-disputed-bg text-status-disputed-fg",
    bar: "bg-status-disputed-fg",
  },
}

function buildSteps(loan: LoanEntry) {
  const step = loanStep(loan)
  const lenderName = loan.lender.first_name
  const expected = loan.expected_return_date
  const steps: { icon: LucideIcon; label: string }[] = [
    { icon: Send, label: "Pedido enviado" },
    {
      icon: Check,
      label:
        step.stage >= 2
          ? loan.my_role === "lender"
            ? "Você aceitou"
            : `${lenderName} aceitou`
          : "Aceito",
    },
    { icon: Package, label: "Buscar o item" },
    {
      icon: RotateCcw,
      label: expected
        ? `Devolver até ${formatShortDate(expected)}`
        : "Devolver",
    },
    { icon: Star, label: "Avaliar a troca" },
  ]
  const finished =
    loan.status === "returned" && !loan.available_actions.includes("review")

  // Com o pedido pendente, "Pedido enviado" já aconteceu: a etapa da vez é o aceite.
  const current = step.stage === 0 ? 1 : step.stage

  return steps.map((entry, index) => {
    let state: StepState = "next"
    if (finished || index < current) state = "done"
    else if (index === current && !step.branch) state = "current"
    return { ...entry, state }
  })
}

function FullTimeline({ loan }: { loan: LoanEntry }) {
  const step = loanStep(loan)
  const steps = buildSteps(loan)
  const visible = step.branch ? steps.slice(0, Math.max(step.stage, 1)) : steps
  const branch = step.branch ? BRANCH[step.branch] : null

  return (
    <ol className="flex flex-col" aria-label="Etapas da troca">
      {visible.map(({ icon: Icon, label, state }) => (
        <li
          key={label}
          aria-current={state === "current" ? "step" : undefined}
          className={cn(
            "flex items-center gap-3 py-2 text-base",
            state === "current"
              ? "font-bold text-ink"
              : state === "done"
                ? "text-ink"
                : "text-ink-3"
          )}
        >
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full",
              state === "done" && "bg-brand text-paper",
              state === "current" && "bg-brand-soft text-brand",
              state === "next" && "bg-muted text-ink-3"
            )}
          >
            {state === "done" ? (
              <Check className="size-5" aria-hidden />
            ) : (
              <Icon className="size-5" aria-hidden />
            )}
          </span>
          {label}
        </li>
      ))}
      {branch ? (
        <li
          aria-current="step"
          className="flex items-center gap-3 py-2 text-base font-bold text-ink"
        >
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full",
              branch.className
            )}
          >
            <branch.icon className="size-5" aria-hidden />
          </span>
          {branch.label}
        </li>
      ) : null}
    </ol>
  )
}

function BarTimeline({ loan }: { loan: LoanEntry }) {
  const [open, setOpen] = useState(false)
  const step = loanStep(loan)
  const steps = buildSteps(loan)
  const branchTone = step.branch ? BRANCH[step.branch].bar : null

  return (
    <div className="flex flex-col gap-2">
      <div
        className="flex gap-1.5"
        role="img"
        aria-label={`Etapa ${Math.min(Math.max(step.stage, 1) + 1, 5)} de 5`}
      >
        {steps.map(({ label, state }, index) => (
          <span
            key={label}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              state === "done" && "bg-brand",
              state === "current" && "bg-brand opacity-45",
              state === "next" && "bg-paper",
              step.branch && index === Math.max(step.stage, 1) && branchTone
            )}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 items-center gap-1 self-center text-sm font-semibold text-brand"
      >
        Ver todas as etapas
        <ChevronDown className="size-4" aria-hidden />
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Etapas da troca</SheetTitle>
          </SheetHeader>
          <div className="px-5 pb-6">
            <FullTimeline loan={loan} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

export function LoanTimeline({
  loan,
  variant,
}: {
  loan: LoanEntry
  variant: "full" | "bar"
}) {
  return variant === "bar" ? (
    <BarTimeline loan={loan} />
  ) : (
    <FullTimeline loan={loan} />
  )
}
