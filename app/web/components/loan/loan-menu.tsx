"use client"

import { Ban, Flag, MoreVertical, Scale } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { LoanEntry } from "@/lib/api"

export function LoanMenu({
  loan,
  onDispute,
  onCancel,
}: {
  loan: LoanEntry
  onDispute: () => void
  onCancel: () => void
}) {
  const actions = loan.available_actions
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Mais opções">
          <MoreVertical aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 p-2">
        {actions.includes("dispute") ? (
          <DropdownMenuItem onSelect={onDispute}>
            <Scale aria-hidden />
            Abrir disputa
          </DropdownMenuItem>
        ) : null}
        {actions.includes("cancel") ? (
          <DropdownMenuItem variant="destructive" onSelect={onCancel}>
            <Ban aria-hidden />
            Cancelar pedido
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href={`/reports/new?loan=${loan.id}`}>
            <Flag aria-hidden />
            Denunciar problema
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
