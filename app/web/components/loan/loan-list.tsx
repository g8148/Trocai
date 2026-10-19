"use client"

import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronDown,
  MessageCircle,
} from "lucide-react"
import Link from "next/link"
import { useSelectedLayoutSegment } from "next/navigation"
import { useState } from "react"

import type { LoanEntry } from "@/lib/api"
import { loanStep } from "@/lib/loan-steps"
import { cn } from "@/lib/utils"
import { LoanRow } from "./loan-row"

type Tab = "borrower" | "lender"

function isFinished(loan: LoanEntry) {
  return (
    loan.status === "rejected" ||
    loan.status === "cancelled" ||
    (loan.status === "returned" && !loan.available_actions.includes("review"))
  )
}

function needsAction(loan: LoanEntry) {
  return loanStep(loan).primary !== null
}

function byPriority(a: LoanEntry, b: LoanEntry) {
  const action = Number(needsAction(b)) - Number(needsAction(a))
  return action || b.updated_at.localeCompare(a.updated_at)
}

export function LoanList({ loans }: { loans: LoanEntry[] }) {
  const selectedId = useSelectedLayoutSegment()
  const selected = loans.find((loan) => loan.id === selectedId)
  const counts = {
    borrower: loans.filter(
      (loan) => loan.my_role === "borrower" && needsAction(loan)
    ).length,
    lender: loans.filter(
      (loan) => loan.my_role === "lender" && needsAction(loan)
    ).length,
  }
  const [tab, setTab] = useState<Tab>(
    selected?.my_role ??
      (counts.lender > counts.borrower ? "lender" : "borrower")
  )
  const [showFinished, setShowFinished] = useState(false)

  const mine = loans.filter((loan) => loan.my_role === tab)
  const active = mine.filter((loan) => !isFinished(loan)).sort(byPriority)
  const finished = mine.filter(isFinished).sort(byPriority)
  // A troca aberta nunca fica escondida dentro de "Concluídas" recolhida.
  const finishedOpen =
    showFinished || (selected !== undefined && isFinished(selected))

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pt-4 lg:hidden">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          Trocas
        </h1>
        <Link
          href="/chat"
          className="flex min-h-11 items-center gap-1.5 text-base font-semibold text-brand"
        >
          <MessageCircle className="size-5" aria-hidden />
          Conversas
        </Link>
      </div>
      <div
        role="tablist"
        aria-label="Tipo de troca"
        className="m-4 flex gap-1 rounded-md bg-muted p-1"
      >
        {(
          [
            ["borrower", "Pegando"],
            ["lender", "Emprestando"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              "flex h-11 flex-1 items-center justify-center gap-1.5 rounded-sm text-base font-semibold whitespace-nowrap",
              tab === value ? "bg-paper text-ink" : "text-ink-2"
            )}
          >
            {label}
            {counts[value] > 0 ? (
              <span className="min-w-6 rounded-full bg-badge px-1.5 text-center text-xs leading-6 font-bold text-paper">
                {counts[value]}
                <span className="sr-only"> pedem sua ação</span>
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {active.length === 0 ? (
          <p className="px-4 py-6 text-base text-ink-2">
            {tab === "borrower"
              ? "Você não está pegando nada agora."
              : "Ninguém está com coisas suas agora."}
          </p>
        ) : (
          active.map((loan) => (
            <LoanRow
              key={loan.id}
              loan={loan}
              selected={loan.id === selectedId}
            />
          ))
        )}
        {finished.length > 0 ? (
          <div className="border-t border-line">
            <button
              type="button"
              aria-expanded={finishedOpen}
              onClick={() => setShowFinished(!finishedOpen)}
              className="flex min-h-12 w-full items-center justify-between px-4 text-base font-semibold text-ink-2"
            >
              Concluídas ({finished.length})
              <ChevronDown
                className={cn(
                  "size-5 transition-transform",
                  finishedOpen && "rotate-180"
                )}
                aria-hidden
              />
            </button>
            {finishedOpen
              ? finished.map((loan) => (
                  <LoanRow
                    key={loan.id}
                    loan={loan}
                    selected={loan.id === selectedId}
                  />
                ))
              : null}
          </div>
        ) : null}
        <Link
          href="/chat"
          className="hidden min-h-12 items-center gap-2 border-t border-line px-4 text-base font-semibold text-brand lg:flex"
        >
          <MessageCircle className="size-5" aria-hidden />
          Conversas sem pedido
        </Link>
      </div>
    </div>
  )
}
