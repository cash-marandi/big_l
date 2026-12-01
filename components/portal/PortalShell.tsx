"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import { HardHat, LogOut } from "lucide-react";
import { api } from "@/lib/client";
import { Avatar } from "@/components/dashboard/ui";

export default function PortalShell({
  user,
  children,
}: {
  user: { name: string; email: string };
  children: ReactNode;
}) {
  const logout = async () => {
    await api.post("/api/auth/logout").catch(() => {});
    window.location.href = "/login";
  };

  return (
    <div className="min-h-screen bg-[#f7f5f5]">
      <header className="bg-white border-b border-black/5 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 lg:px-8 h-16 flex items-center gap-3">
          <Link href="/portal" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--clay-brown)] flex items-center justify-center">
              <HardHat className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="font-bold text-[var(--earth-dark)] leading-tight">Select Group</p>
              <p className="text-xs text-[var(--stone-gray)]">Client Portal</p>
            </div>
          </Link>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <Avatar name={user.name} size={34} />
            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-[var(--earth-dark)] leading-tight">{user.name}</p>
            </div>
            <button onClick={logout} className="p-2 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]" title="Sign out">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 lg:px-8 py-8">{children}</main>
    </div>
  );
}