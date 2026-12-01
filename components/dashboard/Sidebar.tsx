"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, FolderKanban, FileText, Receipt, Building2,
  ClipboardCheck, FolderOpen, BarChart3, Sparkles, Settings, X, HardHat, Ruler, Send, Image,
} from "lucide-react";
import { Avatar } from "@/components/dashboard/ui";
import { can } from "@/lib/permissions";
import type { ShellUser } from "@/components/dashboard/DashboardShell";

interface NavItem { href: string; label: string; icon: typeof LayoutDashboard; module: string }

const simpleItems: NavItem[] = [
  { href: "/dashboard/simple", label: "Today", icon: Sparkles, module: "projects" },
  { href: "/dashboard/simple/new", label: "New Job", icon: Sparkles, module: "projects" },
  { href: "/dashboard/simple/jobs", label: "Jobs", icon: FolderKanban, module: "projects" },
];

const websiteItems: NavItem[] = [
  { href: "/dashboard/website/blog", label: "Blog Posts", icon: FileText, module: "settings" },
  { href: "/dashboard/website/portfolio", label: "Portfolio", icon: Image, module: "settings" },
  { href: "/dashboard/website/team", label: "Website Team", icon: Users, module: "settings" },
];

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, module: "overview" },
  { href: "/dashboard/leads", label: "Leads & CRM", icon: Users, module: "leads" },
  { href: "/dashboard/projects", label: "Projects", icon: FolderKanban, module: "projects" },
  { href: "/dashboard/quotes", label: "Quotations", icon: FileText, module: "quotes" },
  { href: "/dashboard/invoices", label: "Invoices", icon: Receipt, module: "invoices" },
  { href: "/dashboard/clients", label: "Clients", icon: Building2, module: "clients" },
  { href: "/dashboard/inspections", label: "Inspections", icon: ClipboardCheck, module: "inspections" },
  { href: "/dashboard/documents", label: "Documents", icon: FolderOpen, module: "documents" },
  { href: "/dashboard/drawings", label: "Drawings", icon: Ruler, module: "drawings" },
  { href: "/dashboard/transmittals", label: "Transmittals", icon: Send, module: "drawings" },
  { href: "/dashboard/reports", label: "Reports", icon: BarChart3, module: "reports" },
  { href: "/dashboard/ai", label: "AI Studio", icon: Sparkles, module: "ai" },
  { href: "/dashboard/team", label: "Team", icon: Users, module: "team" },
  { href: "/dashboard/settings", label: "Settings", icon: Settings, module: "settings" },
];

export default function Sidebar({ user, mobileOpen, onClose }: { user: ShellUser; mobileOpen: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const isActive = (href: string) => href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(href + "/");

  const simple = simpleItems.filter((i) => can(user, i.module));
  const website = websiteItems.filter((i) => can(user, i.module));
  const items = navItems.filter((i) => can(user, i.module));

  const renderItem = (item: NavItem) => {
    const active = isActive(item.href);
    return (
      <Link key={item.href} href={item.href} onClick={onClose}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${active ? "bg-[var(--clay-brown)] text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}`}>
        <item.icon className="w-5 h-5 flex-shrink-0" />{item.label}
      </Link>
    );
  };
  const heading = (label: string) => <p className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--sand-beige)]/70">{label}</p>;
  const divider = <div className="my-2 border-t border-white/10" />;

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={onClose} />}
      <aside className={`fixed top-0 left-0 h-screen w-64 bg-[var(--earth-dark)] text-white z-50 flex flex-col transition-transform duration-300 ${mobileOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}>
        <div className="flex items-center gap-3 px-6 h-20 border-b border-white/10">
          <div className="w-10 h-10 rounded-xl bg-[var(--clay-brown)] flex items-center justify-center"><HardHat className="w-6 h-6" /></div>
          <div className="flex-1"><p className="font-bold leading-tight">Select Group</p><p className="text-xs text-white/50">Engineering Platform</p></div>
          <button onClick={onClose} className="md:hidden p-1 text-white/60 hover:text-white" aria-label="Close menu"><X className="w-5 h-5" /></button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 dash-scroll">
          {simple.length > 0 && <>{heading("Simple Mode")}{simple.map(renderItem)}{divider}</>}
          {website.length > 0 && <>{heading("Website")}{website.map(renderItem)}{divider}</>}
          {items.map(renderItem)}
        </nav>

        <div className="p-3 border-t border-white/10">
          <div className="flex items-center gap-3 px-2 py-2">
            <Avatar name={user.name} />
            <div className="flex-1 min-w-0"><p className="text-sm font-semibold truncate">{user.name}</p><p className="text-xs text-white/50 truncate">{user.email}</p></div>
          </div>
        </div>
      </aside>
    </>
  );
}