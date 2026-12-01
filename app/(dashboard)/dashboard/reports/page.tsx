"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Card, CardHeader, Button, PageHeader, PageLoader, Badge } from "@/components/dashboard/ui";
import { BarChart, Donut } from "@/components/dashboard/Charts";
import { api, toast, runAI } from "@/lib/client";
import { formatMoney } from "@/lib/utils";

interface Invoice { id: string; status: string; total: number; paid: number; issueDate: string; jobCardId?: string; client?: { name: string; company?: string } }
interface Project { id: string; status: string; budget: number; name: string }
interface Lead { id: string; status: string; value: number }
interface Quote { id: string; status: string; total: number }
interface JobCard { id: string; number: string; title: string; contractPrice: number; status: string }

const INV_COLORS: Record<string, string> = { DRAFT: "#94a3b8", SENT: "#3b82f6", PAID: "#22c55e", OVERDUE: "#ef4444", VOID: "#cbd5e1" };
const PROJ_COLORS: Record<string, string> = { INQUIRY: "#94a3b8", DESIGN: "#3b82f6", APPROVAL: "#a855f7", CONSTRUCTION: "#f59e0b", HANDOVER: "#14b8a6", COMPLETE: "#22c55e", ON_HOLD: "#ef4444" };

export default function ReportsPage() {
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [jobCards, setJobCards] = useState<JobCard[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [aiRaw, setAiRaw] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<Invoice[]>("/api/invoices"),
      api.get<Project[]>("/api/projects"),
      api.get<Lead[]>("/api/leads"),
      api.get<Quote[]>("/api/quotes").catch(() => []),
      api.get<JobCard[]>("/api/jobCards").catch(() => []),
    ]).then(([i, p, l, q, jc]) => { setInvoices(i); setProjects(p); setLeads(l); setQuotes(q); setJobCards(jc); })
      .catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  const now = new Date();
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
    return { date: d, label: d.toLocaleDateString("en-ZA", { month: "short" }), value: 0 };
  });
  for (const inv of invoices) {
    if (inv.status !== "PAID") continue;
    const d = new Date(inv.issueDate);
    const m = months.find((x) => x.date.getMonth() === d.getMonth() && x.date.getFullYear() === d.getFullYear());
    if (m) m.value += inv.paid;
  }

  const invoiceGroups = Object.keys(INV_COLORS).map((s) => ({ label: s.charAt(0) + s.slice(1).toLowerCase(), status: s, value: invoices.filter((i) => i.status === s).length, color: INV_COLORS[s] })).filter((g) => g.value > 0);
  const projectGroups = Object.keys(PROJ_COLORS).map((s) => ({ label: s.replace(/_/g, " ").toLowerCase(), value: projects.filter((p) => p.status === s).length, color: PROJ_COLORS[s] })).filter((g) => g.value > 0);

  const clientTotals: Record<string, number> = {};
  for (const inv of invoices) { const name = inv.client?.company || inv.client?.name || "Unknown"; clientTotals[name] = (clientTotals[name] || 0) + inv.total; }
  const topClients = Object.entries(clientTotals).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const totalRevenue = invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.paid, 0);
  const outstanding = invoices.filter((i) => i.status !== "PAID" && i.status !== "VOID").reduce((s, i) => s + (i.total - i.paid), 0);
  const pipeline = leads.filter((l) => !["WON", "LOST"].includes(l.status)).reduce((s, l) => s + l.value, 0);
  const winRate = leads.length ? Math.round((leads.filter((l) => l.status === "WON").length / leads.length) * 100) : 0;

  // Profitability per job card
  const profitability = jobCards.map((jc) => {
    const invs = invoices.filter((i) => i.jobCardId === jc.id && i.status !== "VOID");
    const invoiced = invs.reduce((s, i) => s + i.total, 0);
    const paid = invs.reduce((s, i) => s + i.paid, 0);
    return { ...jc, invoiced, paid, outstanding: invoiced - paid, margin: jc.contractPrice - invoiced };
  });

  const runBI = async () => {
    setAiBusy(true); setAiInsights(null); setAiRaw(null);
    try { const res = await runAI("business_intel", {}); setAiRaw(res.result); if (res.parsed && typeof res.parsed === "object") setAiInsights(res.parsed as any); }
    catch (e) { toast(e instanceof Error ? e.message : "AI failed", "error"); }
    finally { setAiBusy(false); }
  };

  return (
    <div>
      <PageHeader title="Reports & analytics" subtitle="Revenue, pipeline, profitability and project health"
        action={<Button onClick={runBI} loading={aiBusy}><Sparkles className="w-4 h-4" /> AI business insights</Button>} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Revenue (paid)", value: formatMoney(totalRevenue) },
          { label: "Outstanding", value: formatMoney(outstanding) },
          { label: "Pipeline", value: formatMoney(pipeline) },
          { label: "Lead win rate", value: `${winRate}%` },
        ].map((k) => (
          <Card key={k.label} className="p-5"><p className="text-sm text-[var(--stone-gray)]">{k.label}</p><p className="text-2xl font-bold text-[var(--earth-dark)] mt-1">{k.value}</p></Card>
        ))}
      </div>

      {aiInsights && (
        <Card className="mb-6 border-[var(--clay-brown)]/30">
          <CardHeader title={<span className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-[var(--clay-brown)]" /> AI business insights</span>} />
          <div className="p-6 grid lg:grid-cols-3 gap-6 text-sm">
            <div><h4 className="font-semibold mb-2">Key insights</h4><ul className="space-y-1.5 text-[var(--stone-gray)] list-disc list-inside">{aiInsights.insights?.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul></div>
            <div><h4 className="font-semibold mb-2">Recommended actions</h4><ul className="space-y-1.5 text-[var(--stone-gray)] list-disc list-inside">{aiInsights.recommendations?.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul></div>
            <div><h4 className="font-semibold mb-2">Cash flow & pipeline</h4><p className="text-[var(--stone-gray)] whitespace-pre-wrap">{aiInsights.cashFlow}</p></div>
          </div>
          {!aiInsights.insights && aiRaw && <pre className="px-6 pb-6 text-xs whitespace-pre-wrap text-[var(--stone-gray)]">{aiRaw}</pre>}
        </Card>
      )}

      {/* Profitability */}
      <Card className="mb-6">
        <CardHeader title="Job profitability" subtitle="Contract price vs invoiced vs paid, per job card" />
        {profitability.length === 0 ? <p className="p-6 text-sm text-[var(--stone-gray)]">No job cards yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-black/[0.02] text-left text-xs uppercase text-[var(--stone-gray)]">
                <tr><th className="px-4 py-3">Job card</th><th className="px-4 py-3">Contract</th><th className="px-4 py-3">Invoiced</th><th className="px-4 py-3">Paid</th><th className="px-4 py-3">Outstanding</th><th className="px-4 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {profitability.map((j) => (
                  <tr key={j.id} className="hover:bg-black/[0.02]">
                    <td className="px-4 py-3"><p className="font-medium text-[var(--earth-dark)]">{j.title}</p><p className="text-xs text-[var(--stone-gray)]">{j.number}</p></td>
                    <td className="px-4 py-3">{formatMoney(j.contractPrice)}</td>
                    <td className="px-4 py-3">{formatMoney(j.invoiced)}</td>
                    <td className="px-4 py-3 text-green-600">{formatMoney(j.paid)}</td>
                    <td className="px-4 py-3 font-semibold">{formatMoney(j.outstanding)}</td>
                    <td className="px-4 py-3"><Badge status={j.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card><CardHeader title="Revenue trend — last 12 months" subtitle="Payments received" /><div className="p-6"><BarChart data={months.map((m) => ({ label: m.label, value: m.value }))} valueFormat={formatMoney} /></div></Card>
        <Card><CardHeader title="Invoice status" /><div className="p-6 flex justify-center">{invoiceGroups.length === 0 ? <p className="text-sm text-[var(--stone-gray)] py-10">No invoices</p> : <Donut segments={invoiceGroups} centerValue={String(invoices.length)} centerLabel="invoices" />}</div></Card>
        <Card><CardHeader title="Project pipeline" /><div className="p-6 flex justify-center">{projectGroups.length === 0 ? <p className="text-sm text-[var(--stone-gray)] py-10">No projects</p> : <Donut segments={projectGroups} centerValue={String(projects.length)} centerLabel="projects" />}</div></Card>
        <Card><CardHeader title="Top clients by invoiced value" /><div className="p-6 space-y-3">{topClients.length === 0 ? <p className="text-sm text-[var(--stone-gray)]">No data</p> : topClients.map(([name, total], idx) => <div key={name} className="flex items-center gap-3"><span className="w-6 h-6 rounded-lg bg-[var(--sand-light)] flex items-center justify-center text-xs font-bold text-[var(--clay-brown)]">{idx + 1}</span><span className="flex-1 text-sm text-[var(--earth-dark)] truncate">{name}</span><span className="font-semibold text-sm">{formatMoney(total)}</span></div>)}</div></Card>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label: "Total quotes", value: quotes.length, sub: `${quotes.filter((q) => q.status === "ACCEPTED").length} accepted` },
          { label: "Quotes value", value: formatMoney(quotes.reduce((s, q) => s + q.total, 0)), sub: "all time" },
          { label: "Avg project budget", value: formatMoney(projects.length ? projects.reduce((s, p) => s + p.budget, 0) / projects.length : 0), sub: `${projects.length} projects` },
        ].map((k) => <Card key={k.label} className="p-5"><p className="text-sm text-[var(--stone-gray)]">{k.label}</p><p className="text-2xl font-bold text-[var(--earth-dark)] mt-1">{k.value}</p><p className="text-xs text-[var(--stone-gray)] mt-1">{k.sub}</p></Card>)}
      </div>
    </div>
  );
}