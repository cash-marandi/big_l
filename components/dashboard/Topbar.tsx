"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Menu, LogOut, Check, ExternalLink, Sparkles } from "lucide-react";
import { api } from "@/lib/client";
import { Avatar } from "@/components/dashboard/ui";

interface Notification {
  id: string;
  title: string;
  message?: string;
  type: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function Topbar({
  user,
  onMenuClick,
}: {
  user: { name: string; role: string };
  onMenuClick: () => void;
}) {
  const [open, setOpen] = useState<"notifications" | "user" | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  const loadNotifications = async () => {
    try {
      const data = await api.get<Notification[]>("/api/notifications");
      setNotifications(data);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    loadNotifications();
    const id = setInterval(loadNotifications, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const unread = notifications.filter((n) => !n.read);

  const markAllRead = async () => {
    await Promise.all(
      unread.map((n) => api.put(`/api/notifications/${n.id}`, {}).catch(() => {}))
    );
    loadNotifications();
  };

  const markRead = async (n: Notification) => {
    if (!n.read) {
      await api.put(`/api/notifications/${n.id}`, {}).catch(() => {});
      loadNotifications();
    }
  };

  const logout = async () => {
    await api.post("/api/auth/logout").catch(() => {});
    window.location.href = "/login";
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur border-b border-black/5 flex items-center gap-3 px-4 lg:px-8">
      <button
        onClick={onMenuClick}
        className="md:hidden p-2 rounded-lg hover:bg-black/5 text-[var(--earth-dark)]"
        aria-label="Open menu"
      >
        <Menu className="w-6 h-6" />
      </button>

      <div className="flex-1" />

      <Link
        href="/dashboard/ai"
        className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium bg-[var(--clay-brown)]/10 text-[var(--clay-brown)] hover:bg-[var(--clay-brown)]/20 transition-colors"
      >
        <Sparkles className="w-4 h-4" />
        AI Studio
      </Link>

      <div className="relative" ref={ref}>
        <button
          onClick={() => setOpen(open === "notifications" ? null : "notifications")}
          className="relative p-2 rounded-lg hover:bg-black/5 text-[var(--earth-dark)]"
          aria-label="Notifications"
        >
          <Bell className="w-5 h-5" />
          {unread.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--clay-brown)] text-white text-[10px] font-bold flex items-center justify-center">
              {unread.length > 9 ? "9+" : unread.length}
            </span>
          )}
        </button>

        {open === "notifications" && (
          <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white rounded-2xl shadow-xl border border-black/5 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-black/5">
              <h3 className="font-bold text-sm text-[var(--earth-dark)]">
                Notifications {unread.length > 0 && `(${unread.length})`}
              </h3>
              {unread.length > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-xs font-semibold text-[var(--clay-brown)] hover:underline flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Mark all read
                </button>
              )}
            </div>
            <div className="max-h-96 overflow-y-auto dash-scroll">
              {notifications.length === 0 ? (
                <p className="text-sm text-[var(--stone-gray)] text-center py-8">
                  You&apos;re all caught up 🎉
                </p>
              ) : (
                notifications.map((n) => (
                  <Link
                    key={n.id}
                    href={n.link || "/dashboard"}
                    onClick={() => {
                      markRead(n);
                      setOpen(null);
                    }}
                    className={`flex gap-3 px-4 py-3 border-b border-black/5 last:border-0 hover:bg-black/[0.02] ${
                      n.read ? "opacity-60" : "bg-[var(--clay-brown)]/[0.03]"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-[var(--clay-brown)] mt-1.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[var(--earth-dark)]">
                        {n.title}
                      </p>
                      {n.message && (
                        <p className="text-xs text-[var(--stone-gray)] mt-0.5 line-clamp-2">
                          {n.message}
                        </p>
                      )}
                      <p className="text-[10px] text-[var(--stone-gray)] mt-1">
                        {timeAgo(n.createdAt)}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      <div className="relative">
        <button
          onClick={() => setOpen(open === "user" ? null : "user")}
          className="flex items-center gap-2 p-1 rounded-lg hover:bg-black/5"
        >
          <Avatar name={user.name} size={34} />
        </button>
        {open === "user" && (
          <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-black/5 overflow-hidden">
            <div className="px-4 py-3 border-b border-black/5">
              <p className="text-sm font-semibold text-[var(--earth-dark)] truncate">
                {user.name}
              </p>
              <p className="text-xs text-[var(--stone-gray)]">{user.role}</p>
            </div>
            {user.role === "CLIENT" && (
              <Link
                href="/portal"
                className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-black/5"
              >
                <ExternalLink className="w-4 h-4" /> Client Portal
              </Link>
            )}
            <button
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 w-full text-left"
            >
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}