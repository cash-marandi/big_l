"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Printer, Banknote, Receipt, Download, Eye } from "lucide-react";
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

interface Invoice {
  id: string; number: string; title: string; status: string; total: number; paid: number;
  issueDate: string; dueDate?: string; milestone?: string;
  projectId?: string; jobCardId?: string; projectName?: string; services?: string;
  indemnity?: string; paymentTerms?: string; exclusions?: string; signature?: string;
  client?: { id: string; name: string; company?: string };
  items?: QItem[];
}
interface Client { id: string; name: string; company?: string }
interface Project { id: string; name: string; type?: string }

const blank = { title: "", clientId: "", projectId: "", issueDate: "", dueDate: "", notes: "", milestone: "Progress", projectName: "", services: "STRUCTURAL ENGINEERING SERVICES", clientAddress: "" };
const METHODS = ["EFT", "CARD", "CASH", "PAYFAST", "OZOW", "YOCO"];

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [form, setForm] = useState(blank);
  const [items, setItems] = useState<QItem[]>([]);
  const [taxRate, setTaxRate] = useState(15);
  const [clauses, setClauses] = useState({ indemnity: DEFAULT_INDEMNITY, paymentTerms: DEFAULT_PAYMENT_TERMS, exclusions: DEFAULT_EXCLUSIONS, signature: DEFAULT_SIGNATURE });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [payFor, setPayFor] = useState<Invoice | null>(null);
  const [payForm, setPayForm] = useState({ amount: "", method: "EFT", reference: "", paidAt: "" });
  const [viewing, setViewing] = useState<Invoice | null>(null);

  const load = async () => {
    try {
      const [i, c, p] = await Promise.all([
        api.get<Invoice[]>("/api/invoices"),
        api.get<Client[]>("/api/clients").catch(() => []),
        api.get<Project[]>("/api/projects").catch(() => []),
      ]);
      setInvoices(i); setClients(c); setProjects(p);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const newItems = (): QItem[] => autoNumber([
    { id: "g1", kind: "GROUP", parentId: null, description: "PROFESSIONAL SERVICES", number: "" },
    { id: "l1", kind: "LINE", parentId: "g1", description: "", unit: "ea", quantity: 1, unitPrice: 0, rateOnly: false, includes: [] },
  ]);

  const openCreate = () => {
    setEditing(null); setForm({ ...blank, issueDate: new Date().toISOString().slice(0, 10) }); setItems(newItems()); setTaxRate(15);
    setClauses({ indemnity: DEFAULT_INDEMNITY, paymentTerms: DEFAULT_PAYMENT_TERMS, exclusions: DEFAULT_EXCLUSIONS, signature: DEFAULT_SIGNATURE });
    setOpen(true);
  };
  const openEdit = (inv: Invoice) => {
    setEditing(inv);
    setForm({ title: inv.title, clientId: inv.client?.id || "", projectId: inv.projectId || "", issueDate: inv.issueDate ? inv.issueDate.slice(0, 10) : "", dueDate: inv.dueDate ? inv.dueDate.slice(0, 10) : "", notes: "", milestone: inv.milestone || "Progress", projectName: inv.projectName || "", services: inv.services || "STRUCTURAL ENGINEERING SERVICES", clientAddress: "" });
    const its: QItem[] = (inv.items || []).map((i: any) => ({ ...i, kind: i.kind || "LINE", parentId: i.parentId ?? null, includes: Array.isArray(i.includes) ? i.includes : i.includes ? JSON.parse(i.includes) : [] }));
    setItems(its.length ? its : newItems());
    setClauses({ indemnity: inv.indemnity || DEFAULT_INDEMNITY, paymentTerms: inv.paymentTerms || DEFAULT_PAYMENT_TERMS, exclusions: inv.exclusions || DEFAULT_EXCLUSIONS, signature: inv.signature || DEFAULT_SIGNATURE });
    setOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...form, ...clauses, items: autoNumber(items), taxRate, clientId: form.clientId || null, projectId: form.projectId || null };
      if (editing) { await api.put(`/api/invoices/${editing.id}`, payload); toast("Invoice updated"); }
      else { await api.post("/api/invoices", payload); toast("Invoice created"); }
      setOpen(false); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };

  const recordPayment = async () => {
    if (!payFor) return;
    try {
      await api.post("/api/payments", { invoiceId: payFor.id, ...payForm, amount: Number(payForm.amount) });
      toast("Payment recorded"); setPayFor(null); setPayForm({ amount: "", method: "EFT", reference: "", paidAt: "" }); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  const remove = async () => { if (!deleteId) return; await api.del(`/api/invoices/${deleteId}`).catch(() => {}); toast("Invoice deleted"); setDeleteId(null); load(); };

  if (loading) return <PageLoader />;

  const totalInvoiced = invoices.filter((i) => i.status !== "VOID").reduce((s, i) => s + i.total, 0);
  const totalPaid = invoices.reduce((s, i) => s + i.paid, 0);
  const outstanding = totalInvoiced - totalPaid;

  return (
    <div>
      <PageHeader title="Invoices" subtitle={`Invoiced ${formatMoney(totalInvoiced)} · Paid ${formatMoney(totalPaid)} · Outstanding ${formatMoney(outstanding)}`}
        action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New invoice</Button>} />

      <Card className="overflow-hidden">
        {invoices.length === 0 ? (
          <EmptyState icon={<Receipt className="w-7 h-7" />} title="No invoices yet" description="Grouped invoices you can view, print or send to clients." action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New invoice</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-black/[0.02] text-left text-xs uppercase tracking-wide text-[var(--stone-gray)]">
                <tr><th className="px-4 py-3">Number</th><th className="px-4 py-3">Client</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Balance</th><th className="px-4 py-3">Due</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {invoices.map((inv) => {
                  const balance = inv.total - inv.paid;
                  return (
                    <tr key={inv.id} className="hover:bg-black/[0.02]">
                      <td className="px-4 py-3"><p className="font-semibold text-[var(--earth-dark)]">{inv.number}</p><p className="text-xs text-[var(--stone-gray)]">{inv.title}</p></td>
                      <td className="px-4 py-3 text-[var(--stone-gray)]">{inv.client?.company || inv.client?.name || "—"}</td>
                      <td className="px-4 py-3 font-semibold">{formatMoney(inv.total)}</td>
                      <td className={`px-4 py-3 font-semibold ${balance > 0 ? "text-[var(--earth-dark)]" : "text-green-600"}`}>{formatMoney(balance)}</td>
                      <td className="px-4 py-3 text-[var(--stone-gray)]">{formatDate(inv.dueDate)}</td>
                      <td className="px-4 py-3"><Badge status={inv.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1 justify-end">
                          <button onClick={() => setViewing(inv)} className="p-1.5 rounded-lg hover:bg-[var(--clay-brown)]/10 text-[var(--clay-brown)]" title="View"><Eye className="w-4 h-4" /></button>
                          <a href={`/api/invoices/${inv.id}/pdf`} download className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]" title="Download PDF"><Download className="w-4 h-4" /></a>
                          <button onClick={() => openEdit(inv)} className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]"><Pencil className="w-4 h-4" /></button>
                          {inv.status !== "PAID" && inv.status !== "VOID" && <button onClick={() => { setPayFor(inv); setPayForm({ amount: String(Math.max(0, balance)), method: "EFT", reference: "", paidAt: new Date().toISOString().slice(0, 10) }); }} className="p-1.5 rounded-lg hover:bg-green-50 text-green-600" title="Record payment"><Banknote className="w-4 h-4" /></button>}
                          <button onClick={() => setDeleteId(inv.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing ? `${viewing.number} — ${viewing.title}` : "Invoice"} size="xl">
        {viewing && (
          <div className="space-y-3">
            <div className="flex justify-end"><a href={`/api/invoices/${viewing.id}/pdf`} download className="text-sm font-semibold text-[var(--clay-brown)] hover:underline">⬇ Download PDF</a></div>
            <iframe src={`/api/invoices/${viewing.id}/pdf`} className="w-full rounded-xl border border-black/10" style={{ height: "70vh" }} title="Invoice preview" />
          </div>
        )}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Edit invoice ${editing.number}` : "New invoice"} size="xl"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} loading={saving}>{editing ? "Save changes" : "Create invoice"}</Button></>}>
        <div className="grid sm:grid-cols-2 gap-4 mb-4">
          <div className="sm:col-span-2"><Field label="Title" required><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field></div>
          <Field label="Client"><Select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}><option value="">No client</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.company || c.name}</option>)}</Select></Field>
          <Field label="Project (optional)"><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}><option value="">No project</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
          <Field label="Project name"><Input value={form.projectName} onChange={(e) => setForm({ ...form, projectName: e.target.value })} /></Field>
          <Field label="Services offered"><Input value={form.services} onChange={(e) => setForm({ ...form, services: e.target.value })} /></Field>
          <Field label="Client / ERF address"><Input value={form.clientAddress} onChange={(e) => setForm({ ...form, clientAddress: e.target.value })} /></Field>
          <Field label="Milestone"><Select value={form.milestone} onChange={(e) => setForm({ ...form, milestone: e.target.value })}>{["Deposit", "Drafting", "Review", "NHBRC", "Approved", "Progress"].map((m) => <option key={m}>{m}</option>)}</Select></Field>
          <Field label="Issue date"><Input type="date" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} /></Field>
          <Field label="Due date"><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></Field>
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

      <Modal open={!!payFor} onClose={() => setPayFor(null)} title={`Record payment — ${payFor?.number || ""}`} size="sm"
        footer={<><Button variant="ghost" onClick={() => setPayFor(null)}>Cancel</Button><Button onClick={recordPayment}>Record payment</Button></>}>
        <div className="space-y-4">
          <Field label="Amount (R)" required><Input type="number" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} /></Field>
          <Field label="Method"><Select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>{METHODS.map((m) => <option key={m} value={m}>{m}</option>)}</Select></Field>
          <Field label="Reference"><Input value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} /></Field>
          <Field label="Payment date"><Input type="date" value={payForm.paidAt} onChange={(e) => setPayForm({ ...payForm, paidAt: e.target.value })} /></Field>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={remove} message="Delete this invoice permanently? Payments will also be removed." />
    </div>
  );
}