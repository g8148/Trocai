"use client"

import { Bell, BellOff, CheckCheck } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { ConfirmDialog } from "@/components/trocai/confirm-dialog"
import { NotificationRow } from "@/components/trocai/notification-row"
import { NotificationRowSkeleton } from "@/components/trocai/skeletons"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { NotificationEntry } from "@/lib/api"
import {
  approveLoanAction,
  getRecentNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
  rejectLoanAction,
} from "@/lib/app-actions"
import { useAction } from "@/lib/use-action"
import { cn } from "@/lib/utils"
import { useBadgeCounts } from "./badges-context"
import { refreshBadges } from "./use-badges"

export function notificationHref(notification: NotificationEntry) {
  if (!notification.related_object_id) return null
  if (notification.related_object_type === "loan")
    return `/loans/${notification.related_object_id}`
  if (notification.related_object_type === "item")
    return `/items/${notification.related_object_id}`
  return null
}

export function isActionableRequest(notification: NotificationEntry) {
  return (
    notification.type === "loan_request" &&
    !notification.is_read &&
    notification.related_object_type === "loan" &&
    Boolean(notification.related_object_id)
  )
}

export function RequestActions({
  loanId,
  onDone,
}: {
  loanId: string
  onDone: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const approve = useAction(approveLoanAction, {
    success: "Pedido aceito",
    onSuccess: onDone,
  })
  const reject = useAction(rejectLoanAction, {
    success: "Pedido recusado",
    onSuccess: () => {
      setConfirming(false)
      onDone()
    },
  })

  return (
    <>
      <Button
        size="sm"
        onClick={() => approve.run(loanId)}
        pending={approve.pending}
        pendingLabel="Aceitando..."
        disabled={reject.pending}
      >
        Aceitar
      </Button>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setConfirming(true)}
        disabled={approve.pending}
      >
        Recusar
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Recusar este pedido?"
        description="O vizinho recebe um aviso de que você não pode emprestar nessas datas."
        confirmLabel="Recusar pedido"
        pendingLabel="Recusando..."
        pending={reject.pending}
        onConfirm={() => reject.run(loanId)}
      />
    </>
  )
}

export function BellMenu() {
  const router = useRouter()
  const { notifications_unread } = useBadgeCounts()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<"new" | "all">("new")
  const [rows, setRows] = useState<NotificationEntry[] | null>(null)

  const load = async () => {
    try {
      setRows(await getRecentNotificationsAction())
    } catch {
      setRows((current) => current ?? [])
    }
  }

  const markAll = useAction(markAllNotificationsReadAction, {
    onSuccess: () => {
      void load()
      refreshBadges()
    },
  })

  const handleOpen = (next: boolean) => {
    setOpen(next)
    if (next) void load()
  }

  const openNotification = async (notification: NotificationEntry) => {
    if (!notification.is_read) {
      await markNotificationReadAction(notification.id)
      refreshBadges()
    }
    const href = notificationHref(notification)
    setOpen(false)
    router.push(href ?? "/notifications")
  }

  const afterRequest = () => {
    void load()
    refreshBadges()
    router.refresh()
  }

  const unreadRows = rows?.filter((row) => !row.is_read) ?? []
  const visible = tab === "new" ? unreadRows : (rows ?? [])

  return (
    <DropdownMenu open={open} onOpenChange={handleOpen} modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={
            notifications_unread > 0
              ? `Avisos, ${notifications_unread} novos`
              : "Avisos"
          }
        >
          <Bell className="size-6" aria-hidden />
          {notifications_unread > 0 ? (
            <span className="absolute top-1 right-1 min-w-5 rounded-full bg-badge px-1.5 text-center text-xs leading-5 font-bold text-paper">
              {notifications_unread > 99 ? "99+" : notifications_unread}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="flex w-100 flex-col gap-2 p-3"
      >
        <div className="flex items-center justify-between gap-2 px-1">
          <p className="text-lg font-bold text-ink">Avisos</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => markAll.run()}
            pending={markAll.pending}
            pendingLabel="Marcando..."
            disabled={unreadRows.length === 0}
          >
            <CheckCheck aria-hidden />
            Marcar como lidos
          </Button>
        </div>
        <div role="tablist" className="flex gap-1 rounded-md bg-muted p-1">
          {(
            [
              ["new", `Novos (${unreadRows.length})`],
              ["all", "Todos"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cn(
                "h-11 flex-1 rounded-sm text-base font-semibold",
                tab === value ? "bg-paper text-ink" : "text-ink-2"
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex max-h-112 flex-col gap-1 overflow-y-auto">
          {rows === null ? (
            <>
              <NotificationRowSkeleton />
              <NotificationRowSkeleton />
            </>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center text-ink-2">
              <BellOff className="size-8" aria-hidden />
              <p className="text-base">
                {tab === "new"
                  ? "Nenhum aviso novo"
                  : "Nenhum aviso por enquanto"}
              </p>
            </div>
          ) : (
            visible.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                compact
                onRead={openNotification}
                actions={
                  isActionableRequest(notification) ? (
                    <RequestActions
                      loanId={notification.related_object_id!}
                      onDone={afterRequest}
                    />
                  ) : undefined
                }
              />
            ))
          )}
        </div>
        <Link
          href="/notifications"
          onClick={() => setOpen(false)}
          className="flex h-12 items-center justify-center rounded-md text-base font-semibold text-brand hover:bg-brand-tint"
        >
          Ver todos os avisos
        </Link>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
