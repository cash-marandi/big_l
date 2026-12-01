import { store, type User } from "@/lib/db";

export type NotificationType =
  | "INFO"
  | "LEAD"
  | "INVOICE"
  | "TASK"
  | "DEADLINE"
  | "SYSTEM";

export function notify(
  userId: string | null | undefined,
  title: string,
  message?: string,
  type: NotificationType = "INFO",
  link?: string
) {
  if (!userId) return;
  try {
    store.insert("notifications", {
      userId,
      title,
      message: message ?? null,
      type,
      link: link ?? null,
      read: false,
    });
  } catch {
    // never break the flow
  }
}

export function notifyAdmins(
  title: string,
  message?: string,
  type: NotificationType = "INFO",
  link?: string
) {
  try {
    const admins = store.find<User>("users", (u) => u.role === "ADMIN" && u.active);
    if (admins.length === 0) return;
    store.insertMany(
      "notifications",
      admins.map((a) => ({
        userId: a.id,
        title,
        message: message ?? null,
        type,
        link: link ?? null,
        read: false,
      }))
    );
  } catch {
    // ignore
  }
}

export function notifyProjectManager(
  managerId: string | null | undefined,
  title: string,
  message?: string,
  type: NotificationType = "INFO",
  link?: string
) {
  notify(managerId, title, message, type, link);
}