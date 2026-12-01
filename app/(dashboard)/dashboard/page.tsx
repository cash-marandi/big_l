"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DollarSign,
  Wallet,
  FolderKanban,
  TrendingUp,
  ArrowUpRight,
  AlertTriangle,
  Users,
  Sparkles,
  Plus,
} from "lucide-react";
import {
  Card,
  CardHeader,
  StatCard,
  Badge,
  ProgressBar,
  PageLoader,
  PageHeader,
  EmptyState,
} from "@/components/dashboard/ui";
import { BarChart, Donut } from "@/components/dashboard/Charts";
import { api } from "@/lib/client";
import { formatMoney, formatDate } from "@/lib/utils";

interface Invoice {
  id: string;
  number: string;
  status: string;
  total: number;
  paid: number;
  dueDate?: string;
  client?: { name: string; company?: string };
}
interface Project {
  id: string;
  name: string;
  reference: string;
  status: string;
  progress: number;
  dueDate?: string;
  client?: { name: string };
}
interface Lead {
  id: string;
  name: string;
  service?: string;
  status: string;
  value: number;
  createdAt: string;
}

function formatMonth(d: Date) {
  return d.toLocaleDateString("en-ZA", { month: "short" });
}

export default function OverviewPage() {
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<Invoice[]>("/api/invoices"),
      api.get<Project[]>("/api/projects"),
      api.get<Lead[]>("/api/leads"),
    ])
      .then(([inv, proj, lds]) => {
        setInvoices(inv);
        setProjects(proj);
        setLeads(lds);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  const revenue = invoices
    .filter((i) => i.status === "PAID")
    .reduce((s, i) => s + i.paid, 0);
  const outstanding = invoices
    .filter((i) => i.status !== "PAID" && i.status !== "VOID")
    .reduce((s, i) => s + (i.total - i.paid), 0);
  const overdue = invoices.filter((i) => i.status === "OVERDUE" || (i.dueDate && new Date(i.dueDate) < new Date() && i.status !== "PAID"));
  const activeProjects = projects.filter((p) => !["COMPLETE"].includes(p.status));
  const pipeline = leads
    .filter((l) => !["LOST", "WON"].includes(l.status))
    .reduce((s, l) => s + l.value, 0);

  // Revenue by month (last 6 months) from paid invoices.
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return { date: d, label: formatMonth(d), value: 0 };
  });
  for (const inv of invoices.filter((i) => i.status === "PAID")) {
    const d = new Date(inv.dueDate || now);
    const m = months.find(
      (x) => x.date.getMonth() === d.getMonth() && x.date.getFullYear() === d.getFullYear()
    );
    if (m) m.value += inv.paid;
  }

  // Lead status distribution.
  const leadStatusColors: Record<string, string> = {
    NEW: "#3b82f6",
    CONTACTED: "#6366f1",
    PROPOSAL: "#f59e0b",
    WON: "#22c55e",
    LOST: "#ef4444",
  };
  const leadGroups = ["NEW", "CONTACTED", "PROPOSAL", "WON", "LOST"].map((s) => ({
    label: s.charAt(0) + s.slice(1).toLowerCase(),
    status: s,
    value: leads.filter((l) => l.status === s).length,
    color: leadStatusColors[s],
  }));

  return (
    <div>
      <PageHeader
        title={`Welcome back 👋`}
        subtitle={`Here's what's happening at Select Group today — ${new Date().toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`}
        action={
          <>
            <Link
              href="/dashboard/leads"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-black/10 text-sm font-semibold hover:bg-black/5"
            >
              <Plus className="w-4 h-4" /> New Lead
            </Link>
            <Link
              href="/dashboard/projects"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--clay-brown)] text-white text-sm font-semibold hover:bg-[var(--clay-brown-dark)]"
            >
              <Plus className="w-4 h-4" /> New Project
            </Link>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total revenue (paid)"
          value={formatMoney(revenue)}
          icon={<DollarSign className="w-5 h-5" />}
          tone="green"
        />
        <StatCard
          label="Outstanding"
          value={formatMoney(outstanding)}
          icon={<Wallet className="w-5 h-5" />}
          hint={`${overdue.length} overdue`}
          tone="amber"
        />
        <StatCard
          label="Active projects"
          value={activeProjects.length}
          icon={<FolderKanban className="w-5 h-5" />}
          hint={`${projects.length} total`}
          tone="clay"
        />
        <StatCard
          label="Pipeline value"
          value={formatMoney(pipeline)}
          icon={<TrendingUp className="w-5 h-5" />}
          hint={`${leads.filter((l) => !["WON", "LOST"].includes(l.status)).length} open leads`}
          tone="blue"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card className="lg:col-span-2">
          <CardHeader title="Revenue — last 6 months" subtitle="Payments received" />
          <div className="p-6">
            <BarChart
              data={months.map((m) => ({ label: m.label, value: m.value }))}
              valueFormat={formatMoney}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Lead pipeline" subtitle="By stage" />
          <div className="p-6 flex flex-col items-center gap-4">
            {leads.length === 0 ? (
              <p className="text-sm text-[var(--stone-gray)] py-8">No leads yet</p>
            ) : (
              <>
                <Donut
                  segments={leadGroups.filter((g) => g.value > 0)}
                  centerValue={String(leads.length)}
                  centerLabel="Total leads"
                />
                <div className="w-full grid grid-cols-2 gap-x-4 gap-y-1.5">
                  {leadGroups.map((g) => (
                    <div key={g.label} className="flex items-center gap-2 text-xs">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ background: g.color }} />
                      <span className="text-[var(--stone-gray)] flex-1">{g.label}</span>
                      <span className="font-semibold">{g.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Active projects */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Active projects"
            action={
              <Link href="/dashboard/projects" className="text-xs font-semibold text-[var(--clay-brown)] hover:underline">
                View all →
              </Link>
            }
          />
          {activeProjects.length === 0 ? (
            <EmptyState title="No active projects" description="Create your first project to start tracking progress." />
          ) : (
            <div className="divide-y divide-black/5">
              {activeProjects.slice(0, 6).map((p) => (
                <Link
                  key={p.id}
                  href={`/dashboard/projects/${p.id}`}
                  className="flex items-center gap-4 px-6 py-3.5 hover:bg-black/[0.02]"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-[var(--earth-dark)] truncate">{p.name}</p>
                    <p className="text-xs text-[var(--stone-gray)]">
                      {p.reference} · {p.client?.name || "No client"}
                    </p>
                  </div>
                  <div className="w-32 hidden sm:block">
                    <ProgressBar value={p.progress} />
                  </div>
                  <Badge status={p.status} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Overdue invoices */}
        <Card>
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" /> Overdue invoices
              </span>
            }
            action={
              <Link href="/dashboard/invoices" className="text-xs font-semibold text-[var(--clay-brown)] hover:underline">
                View all →
              </Link>
            }
          />
          {overdue.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-[var(--stone-gray)]">
              No overdue invoices 🎉
            </div>
          ) : (
            <div className="divide-y divide-black/5">
              {overdue.slice(0, 5).map((i) => (
                <div key={i.id} className="flex items-center justify-between px-6 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[var(--earth-dark)]">{i.number}</p>
                    <p className="text-xs text-[var(--stone-gray)] truncate">
                      {i.client?.name || i.client?.company}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-red-600">{formatMoney(i.total - i.paid)}</p>
                    <p className="text-[10px] text-[var(--stone-gray)]">due {formatDate(i.dueDate)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* AI banner */}
      <Card className="mt-6 bg-gradient-to-r from-[var(--earth-dark)] to-[var(--clay-brown-dark)] border-0 text-white overflow-hidden relative">
        <div className="absolute -right-10 -top-10 w-48 h-48 bg-[var(--clay-brown)]/30 rounded-full blur-3xl" />
        <div className="relative p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Your AI engineering copilot is ready</h3>
              <p className="text-white/70 text-sm mt-1 max-w-xl">
                Generate proposals, triage enquiries, write site reports, estimate costs and get
                business insights — in seconds.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/ai"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[var(--clay-brown)] font-semibold text-sm hover:bg-[var(--warm-cream)] whitespace-nowrap"
          >
            Open AI Studio <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </Card>
    </div>
  );
}