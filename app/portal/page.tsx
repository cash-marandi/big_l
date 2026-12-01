"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FolderKanban, Wallet, FileText, ArrowRight, Receipt } from "lucide-react";
import { Card, Badge, ProgressBar, PageLoader, EmptyState, StatCard } from "@/components/dashboard/ui";
import { api } from "@/lib/client";
import { formatMoney, formatDate } from "@/lib/utils";

interface Project { id: string; name: string; reference: string; status: string; progress: number; dueDate?: string }
interface Invoice { id: string; number: string; status: string; total: number; paid: number; dueDate?: string }
interface Doc { id: string; name: string; category: string; path: string }

export default function PortalHome() {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<Project[]>("/api/projects"),
      api.get<Invoice[]>("/api/invoices"),
      api.get<Doc[]>("/api/documents").catch(() => []),
    ])
      .then(([p, i, d]) => { setProjects(p); setInvoices(i); setDocs(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  const outstanding = invoices.filter((i) => i.status !== "PAID" && i.status !== "VOID").reduce((s, i) => s + (i.total - i.paid), 0);
  const activeProjects = projects.filter((p) => p.status !== "COMPLETE");

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-bold text-[var(--earth-dark)]">Welcome 👋</h1>
        <p className="text-sm text-[var(--stone-gray)] mt-1">Here&apos;s the latest on your projects with Select Group.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Active projects" value={activeProjects.length} icon={<FolderKanban className="w-5 h-5" />} />
        <StatCard label="Outstanding balance" value={formatMoney(outstanding)} icon={<Wallet className="w-5 h-5" />} tone="amber" />
        <StatCard label="Documents" value={docs.length} icon={<FileText className="w-5 h-5" />} tone="blue" />
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <div className="px-6 py-4 border-b border-black/5">
              <h2 className="font-bold text-[var(--earth-dark)]">Your projects</h2>
            </div>
            {projects.length === 0 ? (
              <EmptyState icon={<FolderKanban className="w-7 h-7" />} title="No projects yet" description="Your projects will appear here once they're set up." />
            ) : (
              <div className="divide-y divide-black/5">
                {projects.map((p) => (
                  <Link key={p.id} href={`/portal/projects/${p.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-black/[0.02]">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-[var(--earth-dark)] truncate">{p.name}</p>
                      <p className="text-xs text-[var(--stone-gray)]">{p.reference} · Due {formatDate(p.dueDate)}</p>
                      <div className="mt-2 max-w-xs"><ProgressBar value={p.progress} /></div>
                    </div>
                    <Badge status={p.status} />
                    <ArrowRight className="w-4 h-4 text-[var(--stone-gray)]" />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="px-6 py-4 border-b border-black/5 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[var(--clay-brown)]" />
              <h2 className="font-bold text-[var(--earth-dark)]">Your invoices</h2>
            </div>
            {invoices.length === 0 ? (
              <EmptyState icon={<Receipt className="w-7 h-7" />} title="No invoices" />
            ) : (
              <div className="divide-y divide-black/5">
                {invoices.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between px-6 py-3">
                    <div>
                      <p className="font-semibold text-sm text-[var(--earth-dark)]">{inv.number}</p>
                      <p className="text-xs text-[var(--stone-gray)]">Due {formatDate(inv.dueDate)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-semibold text-sm">{formatMoney(inv.total)}</p>
                        {inv.paid < inv.total && <p className="text-xs text-red-600">{formatMoney(inv.total - inv.paid)} due</p>}
                      </div>
                      <Badge status={inv.status} />
                      <a href={`/invoice/${inv.id}/print`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[var(--clay-brown)] hover:underline">View</a>
                      <a href={`/api/invoices/${inv.id}/pdf`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[var(--clay-brown)] hover:underline">PDF</a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div>
          <Card>
            <div className="px-6 py-4 border-b border-black/5">
              <h2 className="font-bold text-[var(--earth-dark)]">Documents</h2>
            </div>
            {docs.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-[var(--stone-gray)]">No documents</div>
            ) : (
              <div className="divide-y divide-black/5">
                {docs.map((d) => (
                  <a key={d.id} href={d.path} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-6 py-3 hover:bg-black/[0.02]">
                    <FileText className="w-4 h-4 text-[var(--clay-brown)]" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--earth-dark)] truncate">{d.name}</p>
                      <p className="text-xs text-[var(--stone-gray)]">{d.category}</p>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}