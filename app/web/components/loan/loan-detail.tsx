"use client"

import {
  ArrowLeft,
  Ban,
  CalendarDays,
  Flag,
  MessageCircleOff,
  Package,
  Scale,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useState } from "react"

import { ChatThread } from "@/components/chat/chat-thread"
import { refreshBadges } from "@/components/shell/use-badges"
import { ConfirmDialog } from "@/components/trocai/confirm-dialog"
import { LoanTimeline } from "@/components/trocai/loan-timeline"
import { NextStepCard } from "@/components/trocai/next-step-card"
import { StatusPill } from "@/components/trocai/status-pill"
import { UserAvatar } from "@/components/ui/avatar"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { LoanEntry, MessageEntry } from "@/lib/api"
import {
  approveLoanAction,
  cancelLoanAction,
  fetchLoanAction,
  pickupLoanAction,
  rejectLoanAction,
  returnLoanAction,
} from "@/lib/app-actions"
import { formatShortDate } from "@/lib/format"
import type { LoanAction } from "@/lib/labels"
import { useAction } from "@/lib/use-action"
import { useIsDesktop } from "@/lib/use-is-desktop"
import { useVisualViewportHeight } from "@/lib/use-visual-viewport-height"
import { toast } from "sonner"
import { DisputeDialog } from "./dispute-dialog"
import { LoanMenu } from "./loan-menu"
import { ReviewInline } from "./review-inline"

const RUN: Partial<
  Record<LoanAction, (id: string) => Promise<{ ok: boolean; error?: string }>>
> = {
  approve: approveLoanAction,
  reject: rejectLoanAction,
  pickup: pickupLoanAction,
  return: returnLoanAction,
  cancel: cancelLoanAction,
}

const SUCCESS: Partial<Record<LoanAction, string>> = {
  approve: "Pedido aceito",
  reject: "Pedido recusado",
  pickup: "Retirada confirmada",
  return: "Devolução confirmada",
  cancel: "Pedido cancelado",
}

function period(loan: LoanEntry) {
  const start = formatShortDate(loan.pickup_date)
  return loan.expected_return_date
    ? `${start} a ${formatShortDate(loan.expected_return_date)}`
    : start
}

function days(loan: LoanEntry) {
  if (!loan.expected_return_date) return null
  const ms =
    new Date(loan.expected_return_date).getTime() -
    new Date(loan.pickup_date).getTime()
  const count = Math.max(1, Math.round(ms / 86_400_000))
  return `${count} ${count === 1 ? "dia" : "dias"}`
}

export function LoanDetail({
  initialLoan,
  messages,
  meId,
}: {
  initialLoan: LoanEntry
  messages: MessageEntry[]
  meId: string | null
}) {
  const router = useRouter()
  const desktop = useIsDesktop()
  useVisualViewportHeight()
  const [loan, setLoan] = useState(initialLoan)
  const [current, setCurrent] = useState<LoanAction | null>(null)
  const [confirm, setConfirm] = useState<"reject" | "cancel" | null>(null)
  const [disputing, setDisputing] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const other = loan.my_role === "lender" ? loan.borrower : loan.lender

  const refresh = useCallback(async () => {
    try {
      const fresh = await fetchLoanAction(loan.id)
      if (fresh) setLoan(fresh)
    } catch {
      // Mantém o último estado; o polling tenta de novo.
    }
  }, [loan.id])

  const afterChange = () => {
    setConfirm(null)
    void refresh()
    refreshBadges()
    router.refresh()
  }

  const action = useAction(
    async (name: LoanAction) => {
      setCurrent(name)
      try {
        const result = await RUN[name]!(loan.id)
        if (result.ok && SUCCESS[name]) toast.success(SUCCESS[name])
        return result
      } finally {
        setCurrent(null)
      }
    },
    { onSuccess: afterChange }
  )

  const handle = (name: LoanAction) => {
    if (name === "review") return setReviewing(true)
    if (name === "dispute") return setDisputing(true)
    if (name === "reject" || name === "cancel") return setConfirm(name)
    void action.run(name)
  }

  const runConfirmed = () => {
    if (confirm) void action.run(confirm)
  }

  const nextStep = (
    <NextStepCard
      loan={loan}
      onAction={handle}
      pendingAction={action.pending ? current : null}
    >
      <div className="lg:hidden">
        <LoanTimeline loan={loan} variant="bar" />
      </div>
      {reviewing && desktop ? (
        <div className="rounded-lg bg-paper p-4">
          <ReviewInline
            loan={loan}
            onDone={() => (setReviewing(false), afterChange())}
          />
        </div>
      ) : null}
    </NextStepCard>
  )

  const chat = loan.conversation ? (
    <ChatThread
      conversationId={loan.conversation}
      initialMessages={messages}
      meId={meId}
      onPoll={refresh}
    />
  ) : (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-ink-2">
      <MessageCircleOff className="size-8" aria-hidden />
      <p className="text-base">Esta troca não tem conversa.</p>
    </div>
  )

  const cover = loan.item_cover ? (
    <Image
      src={loan.item_cover}
      alt=""
      fill
      sizes="72px"
      className="object-cover"
      unoptimized
    />
  ) : (
    <Package className="size-8 text-ink-3" aria-hidden />
  )

  return (
    <>
      {/* Celular: topo, próximo passo e chat ocupando o resto da tela. */}
      <div className="flex h-(--app-height,100svh) flex-col lg:hidden">
        <header className="flex items-center gap-2 border-b border-line px-2 py-2">
          <Link
            href="/loans"
            aria-label="Voltar"
            className="flex size-11 shrink-0 items-center justify-center rounded-md"
          >
            <ArrowLeft className="size-6" aria-hidden />
          </Link>
          <UserAvatar user={other} size="md" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-lg font-bold text-ink">
              {other.first_name}
            </span>
            <span className="truncate text-sm text-ink-2">
              {loan.item_name} · {period(loan)}
            </span>
          </div>
          <LoanMenu
            loan={loan}
            onDispute={() => setDisputing(true)}
            onCancel={() => setConfirm("cancel")}
          />
        </header>
        <div className="px-3 pt-3">{nextStep}</div>
        {desktop ? null : chat}
      </div>

      {/* Desktop: conversa no meio e a troca à direita. */}
      <div className="hidden h-full min-h-0 lg:grid lg:grid-cols-9">
        <section className="col-span-5 flex min-h-0 flex-col border-r border-line">
          <header className="flex items-center gap-3 border-b border-line px-6 py-3">
            <UserAvatar user={other} size="md" />
            <div className="flex min-w-0 flex-col">
              <Link
                href={`/users/${other.id}`}
                className="truncate text-lg font-bold text-ink hover:text-brand"
              >
                {other.first_name}
              </Link>
              <span className="truncate text-sm text-ink-2">
                Sobre: {loan.item_name}
              </span>
            </div>
          </header>
          <div className="flex min-h-0 flex-1 flex-col bg-muted-2">
            {desktop ? chat : null}
          </div>
        </section>
        <aside className="col-span-4 flex min-h-0 flex-col gap-5 overflow-y-auto px-6 py-5">
          <Link
            href={`/items/${loan.item}`}
            className="group flex items-center gap-4"
          >
            <span className="relative flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
              {cover}
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="line-clamp-2 text-lg font-bold text-ink group-hover:text-brand">
                {loan.item_name}
              </span>
              <span className="flex items-center gap-1.5 text-base text-ink-2">
                <CalendarDays className="size-4" aria-hidden />
                {period(loan)}
                {days(loan) ? ` · ${days(loan)}` : ""}
              </span>
            </span>
          </Link>
          <StatusPill loan={loan} />
          <LoanTimeline loan={loan} variant="full" />
          {nextStep}
          <div className="mt-auto flex flex-wrap justify-between gap-2 pt-2 text-base">
            {loan.available_actions.includes("cancel") ? (
              <button
                type="button"
                onClick={() => setConfirm("cancel")}
                className="flex min-h-11 items-center gap-1.5 text-ink-2 hover:text-danger"
              >
                <Ban className="size-4" aria-hidden />
                Cancelar pedido
              </button>
            ) : null}
            {loan.available_actions.includes("dispute") ? (
              <button
                type="button"
                onClick={() => setDisputing(true)}
                className="flex min-h-11 items-center gap-1.5 text-ink-2 hover:text-ink"
              >
                <Scale className="size-4" aria-hidden />
                Abrir disputa
              </button>
            ) : null}
            <Link
              href={`/reports/new?loan=${loan.id}`}
              className="flex min-h-11 items-center gap-1.5 text-ink-2 hover:text-ink"
            >
              <Flag className="size-4" aria-hidden />
              Denunciar problema
            </Link>
          </div>
        </aside>
      </div>

      <Sheet open={reviewing && !desktop} onOpenChange={setReviewing}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Como foi a troca?</SheetTitle>
          </SheetHeader>
          <div className="px-5 pb-6">
            <ReviewInline
              loan={loan}
              onDone={() => (setReviewing(false), afterChange())}
            />
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirm === "reject"
            ? "Recusar este pedido?"
            : "Cancelar este pedido?"
        }
        description={
          confirm === "reject"
            ? `${other.first_name} recebe um aviso de que você não pode emprestar nessas datas.`
            : `${other.first_name} recebe um aviso do cancelamento.`
        }
        confirmLabel={
          confirm === "reject" ? "Recusar pedido" : "Cancelar pedido"
        }
        pendingLabel={confirm === "reject" ? "Recusando..." : "Cancelando..."}
        pending={action.pending}
        onConfirm={runConfirmed}
      />
      <DisputeDialog
        loanId={loan.id}
        open={disputing}
        onOpenChange={setDisputing}
        onDone={afterChange}
      />
    </>
  )
}
