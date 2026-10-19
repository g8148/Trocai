import { NotificationList } from "@/components/notifications/notification-list"
import { getLoan, getNotifications } from "@/lib/api"
import { isActionableRequest } from "@/lib/notifications"

export const metadata = { title: "Avisos" }

export default async function NotificationsPage() {
  const notifications = await getNotifications()
  // Só os pedidos não lidos cuja troca ainda está pendente ganham Aceitar/Recusar.
  const requests = notifications.filter(isActionableRequest)
  const loans = await Promise.all(
    requests.map((notification) =>
      getLoan(notification.related_object_id!).catch(() => null)
    )
  )
  const actionable = requests
    .filter((_, index) => loans[index]?.available_actions.includes("approve"))
    .map((notification) => notification.id)

  return (
    <div className="mx-auto w-full max-w-205 px-4 py-5 lg:px-0 lg:py-10">
      <NotificationList notifications={notifications} actionable={actionable} />
    </div>
  )
}
