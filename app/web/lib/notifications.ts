import type { NotificationEntry } from "./api"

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
