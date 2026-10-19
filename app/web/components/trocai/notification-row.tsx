import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Inbox,
  Info,
  MessageCircle,
  Star,
  XCircle,
  type LucideIcon,
} from "lucide-react"

import type { NotificationEntry } from "@/lib/api"
import { formatRelative } from "@/lib/format"
import { cn } from "@/lib/utils"

const TYPE_ICON: Record<string, { icon: LucideIcon; className: string }> = {
  loan_request: { icon: Inbox, className: "bg-brand-soft text-brand" },
  loan_approved: { icon: CheckCircle2, className: "bg-brand-soft text-brand" },
  loan_rejected: { icon: XCircle, className: "bg-muted text-ink-2" },
  return_reminder: { icon: Clock, className: "bg-warn-soft text-warn" },
  return_overdue: {
    icon: AlertTriangle,
    className: "bg-status-overdue-bg text-status-overdue-fg",
  },
  reservation: { icon: CalendarCheck, className: "bg-brand-soft text-brand" },
  new_message: {
    icon: MessageCircle,
    className: "bg-status-progress-bg text-status-progress-fg",
  },
  review: { icon: Star, className: "bg-status-done-bg text-status-done-fg" },
  system: { icon: Info, className: "bg-muted text-ink-2" },
}

export function NotificationRow({
  notification,
  onRead,
  actions,
  compact = false,
  now,
}: {
  notification: NotificationEntry
  onRead?: (notification: NotificationEntry) => void
  actions?: React.ReactNode
  compact?: boolean
  now?: Date
}) {
  const { icon: Icon, className } =
    TYPE_ICON[notification.type] ?? TYPE_ICON.system
  const unread = !notification.is_read

  return (
    <div
      className={cn(
        "relative flex gap-4 rounded-lg",
        compact ? "p-3" : "p-4",
        unread ? "bg-brand-tint" : "bg-paper"
      )}
    >
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-md",
          compact ? "size-10" : "size-12",
          className
        )}
      >
        <Icon className={compact ? "size-5" : "size-6"} aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <button
          type="button"
          onClick={() => onRead?.(notification)}
          className="flex flex-col gap-0.5 text-left after:absolute after:inset-0 after:content-['']"
        >
          <span
            className={cn(
              "text-base text-ink",
              unread ? "font-bold" : "font-medium"
            )}
          >
            {notification.title}
          </span>
          {notification.message ? (
            <span className="line-clamp-2 text-sm text-ink-2">
              {notification.message}
            </span>
          ) : null}
          <span className="text-sm text-ink-3">
            {formatRelative(notification.created_at, now)}
          </span>
        </button>
        {actions ? (
          <div className="relative z-10 mt-2 flex flex-wrap gap-2">
            {actions}
          </div>
        ) : null}
      </div>
      {unread ? (
        <span className="mt-2 size-2.5 shrink-0 rounded-full bg-badge">
          <span className="sr-only">Não lido</span>
        </span>
      ) : null}
    </div>
  )
}
