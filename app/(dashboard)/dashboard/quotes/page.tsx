"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Printer, FileText, Download, Eye } from "lucide-react";
import {
  Card, Button, Badge, Modal, Field, Input, Select, Textarea,
  PageHeader, PageLoader, EmptyState, ConfirmDialog,
} from "@/components/dashboard/ui";
import { ItemsEditor } from "@/components/dashboard/ItemsEditor";
import { api, toast } from "@/lib/client";
import { formatMoney, formatDate } from "@/lib/utils";
import {
  DEFAULT_INDEMNITY, DEFAULT_PAYMENT_TERMS, DEFAULT_EXCLUSIONS, DEFAULT_SIGNATURE,
  autoNumber, type QItem,
} from "@/lib/quoteTemplate";

interface Quote {
  id: string; number: string; title: string; status: string; total: number;
  projectId?: string; validUntil?: string; projectName?: string; services?: string;
  indemnity?: string; paymentTerms?: string; exclusions?: string; signature?: string;
  client?: { id: string; name: string; company?: string };
  items?: QItem[];
}
interface Client { id: string; name: string; company?: string }
interface Project { id: string; name: string; type?: string }
interface JobCard { id: string; quoteId?: string }

const blank = { title: "", clientId: "", projectId: "", validUntil: "", notes: "", projectName: "", services: "STRUCTURAL ENGINEERING SERVICES", regNumber: "", clientAddress: "" };

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Quote | null>(null);
  const [form, setForm] = useState(blank);
  const [items, setItems] = useState<QItem[]>([]);
  const [taxRate, setTaxRate] = useState(15);
  const [clauses, setClauses] = useState({ indemnity: DEFAULT_INDEMNITY, paymentTerms: DEFAULT_PAYMENT_TERMS, exclusions: DEFAULT_EXCLUSIONS, signature: DEFAULT_SIGNATURE });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Quote | null>(null);

  const load = async () => {
    try {
      const [q, c, p] = await Promise.all([
        api.get<Quote[]>("/api/quotes"),
        api.get<Client[]>("/api/clients").catch(() => []),
        api.get<Project[]>("/api/projects").catch(() => []),
      ]);
      setQuotes(q); setClients(c); setProjects(p);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const newItems = (): QItem[] => autoNumber([
    { id: "g1", kind: "GROUP", parentId: null, description: "DESIGN DEVELOPMENT", number: "" },
    { id: "l1", kind: "LINE", parentId: "g1", description: "", unit: "m²", quantity: 1, unitPrice: 0, rateOnly: false, includes: [] },
  ]);

  const openCreate = () => {
    setEditing(null); setForm(blank); setItems(newItems()); setTaxRate(15);
    setClauses({ indemnity: DEFAULT_INDEMNITY, paymentTerms: DEFAULT_PAYMENT_TERMS, exclusions: DEFAULT_EXCLUSIONS, signature: DEFAULT_SIGNATURE });
    setOpen(true);
  };
  const openEdit = (q: Quote) => {
    setEditing(q);
    setForm({ title: q.title, clientId: q.client?.id || "", projectId: q.projectId || "", validUntil: q.validUntil ? q.validUntil.slice(0, 10) : "", notes: "", projectName: q.projectName || "", services: q.services || "STRUCTURAL ENGINEERING SERVICES", regNumber: "", clientAddress: "" });
    const its: QItem[] = (q.items || []).map((i: any) => ({ ...i, kind: i.kind || "LINE", parentId: i.parentId ?? null, includes: Array.isArray(i.includes) ? i.includes : i.includes ? JSON.parse(i.includes) : [] }));
    setItems(its.length ? its : newItems());
    setClauses({ indemnity: q.indemnity || DEFAULT_INDEMNITY, paymentTerms: q.paymentTerms || DEFAULT_PAYMENT_TERMS, exclusions: q.exclusions || DEFAULT_EXCLUSIONS, signature: q.signature || DEFAULT_SIGNATURE });
    setOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...form, ...clauses, items: autoNumber(items), taxRate, clientId: form.clientId || null, projectId: form.projectId || null };
      if (editing) { await api.put(`/api/quotes/${editing.id}`, payload); toast("Quote updated"); }
      else { await api.post("/api/quotes", payload); toast("Quote created"); }
      setOpen(false); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };

  const setStatus = async (q: Quote, status: string) => {
    try { await api.put(`/api/quotes/${q.id}`, { status }); toast(`Quote ${status.toLowerCase()}`); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  const acceptQuote = async (q: Quote) => {
    try {
      await api.put(`/api/quotes/${q.id}`, { status: "ACCEPTED" });
      const jcs = await api.get<JobCard[]>("/api/jobCards").catch(() => []);
      if (!jcs.some((j) => j.quoteId === q.id)) {
        let type = "STRUCTURAL_DESIGN";
        if (q.projectId) { const p = await api.get<{ type?: string }>(`/api/projects/${q.projectId}`).catch(() => null); if (p?.type) type = p.type; }
        await api.post("/api/jobCards", { projectId: q.projectId, clientId: q.client?.id || null, quoteId: q.id, title: q.title, type, contractPrice: q.total, stages: [
          { key: "INQUIRY", label: "Enquiry", status: "DONE" },
          { key: "DRAFTING", label: "Drafting", status: "ACTIVE" },
          { key: "REVIEW", label: "Engineer review", status: "PENDING" },
          { key: "COMPLETE", label: "Complete", status: "PENDING" },
        ] });
        const deposit = Math.round(q.total * 0.5);
        if (deposit > 0 && q.projectId) {
          await api.post("/api/invoices", { title: `Deposit — ${q.title}`, clientId: q.client?.id || null, projectId: q.projectId, quoteId: q.id, status: "DRAFT", milestone: "Deposit", taxRate: 0, items: [{ kind: "LINE", description: "50% deposit on acceptance", quantity: 1, unitPrice: deposit }] });
        }
        toast("Quote accepted — job card & deposit invoice created");
      } else toast("Quote accepted (job card already exists)");
      load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  const remove = async () => { if (!deleteId) return; await api.del(`/api/quotes/${deleteId}`).catch(() => {}); toast("Quote deleted"); setDeleteId(null); load(); };

  if (loading) return <PageLoader />;

  const accepted = quotes.filter((q) => q.status === "ACCEPTED").reduce((s, q) => s + q.total, 0);
  const pending = quotes.filter((q) => ["SENT", "VIEWED"].includes(q.status));

  return (
    <div>
      <PageHeader title="Quotations" subtitle={`${quotes.length} total · ${formatMoney(accepted)} accepted · ${pending.length} awaiting response`}
        action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New quote</Button>} />

      <Card className="overflow-hidden">
        {quotes.length === 0 ? (
          <EmptyState icon={<FileText className="w-7 h-7" />} title="No quotes yet" description="Build grouped quotations and view/print them in-app." action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New quote</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-black/[0.02] text-left text-xs uppercase tracking-wide text-[var(--stone-gray)]">
                <tr><th className="px-4 py-3">Number</th><th className="px-4 py-3">Client</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Valid until</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {quotes.map((q) => (
                  <tr key={q.id} className="hover:bg-black/[0.02]">
                    <td className="px-4 py-3"><p className="font-semibold text-[var(--earth-dark)]">{q.number}</p><p className="text-xs text-[var(--stone-gray)]">{q.title}</p></td>
                    <td className="px-4 py-3 text-[var(--stone-gray)]">{q.client?.company || q.client?.name || "—"}</td>
                    <td className="px-4 py-3 font-semibold">{formatMoney(q.total)}</td>
                    <td className="px-4 py-3 text-[var(--stone-gray)]">{formatDate(q.validUntil)}</td>
                    <td className="px-4 py-3"><Badge status={q.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 justify-end">
                        <button onClick={() => setViewing(q)} className="p-1.5 rounded-lg hover:bg-[var(--clay-brown)]/10 text-[var(--clay-brown)]" title="View"><Eye className="w-4 h-4" /></button>
                        <a href={`/api/quotes/${q.id}/pdf`} download className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]" title="Download PDF"><Download className="w-4 h-4" /></a>
                        <button onClick={() => openEdit(q)} className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]"><Pencil className="w-4 h-4" /></button>
                        {q.status !== "ACCEPTED" && q.status !== "DECLINED" && <button onClick={() => setStatus(q, "SENT")} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600" title="Mark sent">→</button>}
                        {q.status !== "ACCEPTED" && <button onClick={() => acceptQuote(q)} className="p-1.5 rounded-lg hover:bg-green-50 text-green-600" title="Accept">✓</button>}
                        <button onClick={() => setDeleteId(q.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* In-app viewer */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing ? `${viewing.number} — ${viewing.title}` : "Quote"} size="xl">
        {viewing && (
          <div className="space-y-3">
            <div className="flex justify-end gap-2">
              <a href={`/api/quotes/${viewing.id}/pdf`} download className="text-sm font-semibold text-[var(--clay-brown)] hover:underline">⬇ Download PDF</a>
            </div>
            <iframe src={`/api/quotes/${viewing.id}/pdf`} className="w-full rounded-xl border border-black/10" style={{ height: "70vh" }} title="Quote preview" />
          </div>
        )}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Edit quote ${editing.number}` : "New quote"} size="xl"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} loading={saving}>{editing ? "Save changes" : "Create quote"}</Button></>}>
        <div className="grid sm:grid-cols-2 gap-4 mb-4">
          <div className="sm:col-span-2"><Field label="Title" required><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field></div>
          <Field label="Client"><Select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}><option value="">No client</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.company || c.name}</option>)}</Select></Field>
          <Field label="Project (optional)"><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}><option value="">No project</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
          <Field label="Project name"><Input value={form.projectName} onChange={(e) => setForm({ ...form, projectName: e.target.value })} placeholder="PROPOSED NEW DWELLING HOUSE" /></Field>
          <Field label="Services offered"><Input value={form.services} onChange={(e) => setForm({ ...form, services: e.target.value })} /></Field>
          <Field label="Client / ERF address"><Input value={form.clientAddress} onChange={(e) => setForm({ ...form, clientAddress: e.target.value })} placeholder="ERF 123, Suburb, Town" /></Field>
          <Field label="Valid until"><Input type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} /></Field>
        </div>
        <ItemsEditor items={items} onChange={setItems} taxRate={taxRate} onTaxRateChange={setTaxRate} />
        <div className="mt-6 grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><Field label="Information required (exclusions)"><Textarea rows={2} value={clauses.exclusions} onChange={(e) => setClauses({ ...clauses, exclusions: e.target.value })} /></Field></div>
          <div className="sm:col-span-2"><Field label="Payment terms"><Textarea rows={4} value={clauses.paymentTerms} onChange={(e) => setClauses({ ...clauses, paymentTerms: e.target.value })} /></Field></div>
          <div className="sm:col-span-2"><Field label="Professional indemnity"><Textarea rows={4} value={clauses.indemnity} onChange={(e) => setClauses({ ...clauses, indemnity: e.target.value })} /></Field></div>
          <div className="sm:col-span-2"><Field label="Signature line"><Input value={clauses.signature} onChange={(e) => setClauses({ ...clauses, signature: e.target.value })} /></Field></div>
          <div className="sm:col-span-2"><Field label="Notes"><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field></div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={remove} message="Delete this quote permanently?" />
    </div>
  );
}