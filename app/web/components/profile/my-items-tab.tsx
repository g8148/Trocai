import { ChevronRight, Package, Plus } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { itemCover } from "@/components/trocai/item-card"
import { Button } from "@/components/ui/button"
import type { ItemSummary, LoanEntry } from "@/lib/api"
import { formatShortDate } from "@/lib/format"
import { cn } from "@/lib/utils"

const IN_USE = new Set(["approved", "in_progress", "overdue", "disputed"])

function badge(item: ItemSummary, loans: LoanEntry[]) {
  if (!item.is_active)
    return { text: "Pausado", className: "bg-muted text-ink-2" }
  const current = loans.find(
    (loan) => loan.item === item.id && IN_USE.has(loan.status)
  )
  if (current?.expected_return_date) {
    return {
      text: `Emprestado até ${formatShortDate(current.expected_return_date)}`,
      className: "bg-status-progress-bg text-status-progress-fg",
    }
  }
  if (item.availability === "available")
    return { text: "Disponível", className: "bg-brand-soft text-brand" }
  if (item.availability === "reserved")
    return {
      text: "Com pedido",
      className: "bg-status-pending-bg text-status-pending-fg",
    }
  return {
    text: "Emprestado",
    className: "bg-status-progress-bg text-status-progress-fg",
  }
}

export function MyItemsTab({
  items,
  loans,
}: {
  items: ItemSummary[]
  loans: LoanEntry[]
}) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 py-4">
        <p className="text-base text-ink-2">Você ainda não emprestou nada.</p>
        <Button asChild>
          <Link href="/items/new">
            <Plus aria-hidden />
            Emprestar um item
          </Link>
        </Button>
      </div>
    )
  }
  return (
    <ul className="flex flex-col">
      {items.map((item) => {
        const tag = badge(item, loans)
        const cover = itemCover(item)
        return (
          <li
            key={item.id}
            className="flex items-center gap-3 border-t border-line py-3 first:border-t-0"
          >
            <Link
              href={`/items/${item.id}`}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                {cover ? (
                  <Image
                    src={cover}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <Package className="size-6 text-ink-3" aria-hidden />
                )}
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="truncate text-base font-semibold text-ink">
                  {item.name}
                </span>
                <span
                  className={cn(
                    "w-fit rounded-full px-2.5 py-0.5 text-xs font-bold",
                    tag.className
                  )}
                >
                  {tag.text}
                </span>
              </span>
            </Link>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/items/${item.id}/edit`}>Editar</Link>
            </Button>
            <ChevronRight
              className="hidden size-5 text-ink-3 sm:block"
              aria-hidden
            />
          </li>
        )
      })}
    </ul>
  )
}
