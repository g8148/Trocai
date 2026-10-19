import { Package } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { StatusPill } from "@/components/trocai/status-pill"
import type { LoanEntry } from "@/lib/api"
import { loanStep } from "@/lib/loan-steps"
import { cn } from "@/lib/utils"

export function LoanRow({
  loan,
  selected,
}: {
  loan: LoanEntry
  selected: boolean
}) {
  const other = loan.my_role === "lender" ? loan.borrower : loan.lender
  const needsAction = loanStep(loan).primary !== null
  return (
    <Link
      href={`/loans/${loan.id}`}
      aria-current={selected ? "page" : undefined}
      className={cn(
        "flex gap-3 border-t border-line px-4 py-4 transition-colors",
        selected ? "bg-brand-tint" : "hover:bg-muted-2"
      )}
    >
      <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-muted">
        {loan.item_cover ? (
          <Image
            src={loan.item_cover}
            alt=""
            fill
            sizes="48px"
            className="object-cover"
            unoptimized
          />
        ) : (
          <Package className="size-6 text-ink-3" aria-hidden />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <span className="truncate text-base font-bold text-ink">
            {loan.item_name}
          </span>
          {needsAction ? (
            <span className="size-2.5 shrink-0 rounded-full bg-badge">
              <span className="sr-only">Pede sua ação</span>
            </span>
          ) : null}
        </span>
        <span className="truncate text-sm text-ink-2">
          Com {other.first_name}
        </span>
        <StatusPill loan={loan} className="mt-1" />
      </span>
    </Link>
  )
}
