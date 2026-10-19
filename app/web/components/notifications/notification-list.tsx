"use client"

import { BellOff, CheckCheck } from "lucide-react"
import { useRouter } from "next/navigation"

import { RequestActions } from "@/components/shell/bell-menu"
import { refreshBadges } from "@/components/shell/use-badges"
import { EmptyState } from "@/components/trocai/empty-state"
import { NotificationRow } from "@/components/trocai/notification-row"
import { Button } from "@/components/ui/button"
import type { NotificationEntry } from "@/lib/api"
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/lib/app-actions"
import { groupByPeriod } from "@/lib/format"
import { notificationHref } from "@/lib/notifications"
import { useAction } from "@/lib/use-action"

export function NotificationList({
  notifications,
  actionable,
}: {
  notifications: NotificationEntry[]
  // Pedidos recebidos cuja troca ainda está pendente: mostram Aceitar/Recusar.
  actionable: string[]
}) {
  const router = useRouter()
  const unread = notifications.filter(
    (notification) => !notification.is_read
  ).length
  const markAll = useAction(markAllNotificationsReadAction, {
    onSuccess: () => {
      refreshBadges()
      router.refresh()
    },
  })

  const open = async (notification: NotificationEntry) => {
    if (!notification.is_read) {
      await markNotificationReadAction(notification.id)
      refreshBadges()
    }
    const href = notificationHref(notification)
    if (href) router.push(href)
    else router.refresh()
  }

  const done = () => {
    refreshBadges()
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink lg:text-4xl">
          Avisos
        </h1>
        <Button
          variant="secondary"
          onClick={() => markAll.run()}
          pending={markAll.pending}
          pendingLabel="Marcando..."
          disabled={unread === 0}
        >
          <CheckCheck aria-hidden />
          Marcar todos como lidos
        </Button>
      </div>
      {notifications.length === 0 ? (
        <EmptyState icon={BellOff} title="Nenhum aviso por enquanto" />
      ) : (
        groupByPeriod(notifications).map((group) => (
          <section key={group.label} className="flex flex-col gap-2">
            <h2 className="mt-2 text-base font-bold text-ink-2">
              {group.label}
            </h2>
            {group.rows.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onRead={open}
                actions={
                  actionable.includes(notification.id) ? (
                    <RequestActions
                      loanId={notification.related_object_id!}
                      onDone={done}
                    />
                  ) : undefined
                }
              />
            ))}
          </section>
        ))
      )}
    </div>
  )
}
