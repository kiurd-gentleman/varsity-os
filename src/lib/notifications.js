// VarsityOS · Notification Dispatcher (Blueprint Phase 2 — Shared Service)
import { add, getWhere, update } from "./firestore-helpers";
import { COLLECTIONS } from "./datamodel";

export async function dispatchNotification(type, recipients, payload) {
  if (!recipients || recipients.length === 0) return [];
  const results = [];
  for (const recipientId of recipients) {
    if (!recipientId) continue;
    const saved = await add(COLLECTIONS.notifications, {
      type, recipient: recipientId, payload, read: false,
    });
    results.push(saved);
  }
  return results;
}

export async function getUnreadNotifications(userId) {
  const all = await getWhere(COLLECTIONS.notifications, "recipient", userId);
  return all.filter(n => !n.read).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function markNotificationRead(notificationId) {
  await update(COLLECTIONS.notifications, notificationId, { read: true });
}
