"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  LayoutGrid,
  List,
  Sparkles,
  Pencil,
  Trash2,
  ArrowRightLeft,
  UserPlus,
} from "lucide-react";
import {
  Card,
  Button,
  Badge,
  Modal,
  Field,
  Input,
  Select,
  Textarea,
  PageHeader,
  PageLoader,
  EmptyState,
  ConfirmDialog,
} from "@/components/dashboard/ui";
import { api, toast, runAI } from "@/lib/client";
import { formatMoney } from "@/lib/utils";

interface Lead {
  id: string;
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  service?: string;
  message?: string;
  status: string;
  source: string;
  value: number;
  assignedTo?: string;
  assignee?: { id: string; name: string };
  notes?: string;
  clientId?: string | null;
  createdAt: string;
}
interface TeamMember {
  id: string;
  name: string;
}

const STATUSES = ["NEW", "CONTACTED", "PROPOSAL", "WON", "LOST"];
const SERVICES = [
  "Structural Engineering",
  "Civil Engineering",
  "Infrastructure",
  "Project Management",
  "Building Control",
  "Geotechnical",
  "Other",
];

const emptyLead = {
  name: "",
  company: "",
  email: "",
  phone: "",
  service: "",
  message: "",
  value: "",
  assignedTo: "",
  status: "NEW",
  notes: "",
};

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"board" | "list">("board");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [form, setForm] = useState(emptyLead);
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [triageResult, setTriageResult] = useState<string | null>(null);
  const [triaging, setTriaging] = useState(false);

  const load = async () => {
    try {
      const [lds, mem] = await Promise.all([
        api.get<Lead[]>("/api/leads"),
        api.get<TeamMember[]>("/api/users").catch(() => []),
      ]);
      setLeads(lds);
      setTeam(mem);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyLead);
    setTriageResult(null);
    setModalOpen(true);
  };

  const openEdit = (lead: Lead) => {
    setEditing(lead);
    setForm({
      name: lead.name,
      company: lead.company || "",
      email: lead.email || "",
      phone: lead.phone || "",
      service: lead.service || "",
      message: lead.message || "",
      value: String(lead.value || ""),
      assignedTo: lead.assignedTo || "",
      status: lead.status,
      notes: lead.notes || "",
    });
    setTriageResult(null);
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...form, value: Number(form.value) || 0 };
      if (editing) {
        await api.put(`/api/leads/${editing.id}`, payload);
        toast("Lead updated");
      } else {
        await api.post("/api/leads", payload);
        toast("Lead created");
      }
      setModalOpen(false);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteId) return;
    try {
      await api.del(`/api/leads/${deleteId}`);
      toast("Lead deleted");
      setDeleteId(null);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
    }
  };

  const quickStatus = async (lead: Lead, status: string) => {
    try {
      await api.put(`/api/leads/${lead.id}`, { status });
      setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, status } : l)));
      toast(`Moved to ${status}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
    }
  };

  const aiTriage = async () => {
    setTriaging(true);
    setTriageResult(null);
    try {
      const res = await runAI("triage", {
        name: form.name,
        company: form.company,
        email: form.email,
        phone: form.phone,
        service: form.service,
        message: form.message,
      });
      setTriageResult(res.result);
    } catch (e) {
      toast(e instanceof Error ? e.message : "AI failed", "error");
    } finally {
      setTriaging(false);
    }
  };

  const convertToProject = async (lead: Lead) => {
    try {
      await api.post("/api/projects", {
        name: `${lead.name}${lead.service ? ` - ${lead.service}` : ""}`,
        budget: lead.value,
        status: "INQUIRY",
        description: lead.message,
        clientId: lead.clientId || null,
        clientName: lead.company || lead.name,
      });
      await api.put(`/api/leads/${lead.id}`, { status: "WON" });
      toast("Converted to project & marked WON");
      setModalOpen(false);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
    }
  };

  if (loading) return <PageLoader />;

  const openLeads = leads.filter((l) => !["WON", "LOST"].includes(l.status));

  return (
    <div>
      <PageHeader
        title="Leads & CRM"
        subtitle={`${openLeads.length} open · ${leads.length} total · ${formatMoney(
          openLeads.reduce((s, l) => s + l.value, 0)
        )} pipeline`}
        action={
          <>
            <div className="flex rounded-xl border border-black/10 overflow-hidden">
              <button
                onClick={() => setView("board")}
                className={`px-3 py-2.5 text-sm font-semibold flex items-center gap-1.5 ${
                  view === "board" ? "bg-[var(--clay-brown)] text-white" : "hover:bg-black/5"
                }`}
              >
                <LayoutGrid className="w-4 h-4" /> Board
              </button>
              <button
                onClick={() => setView("list")}
                className={`px-3 py-2.5 text-sm font-semibold flex items-center gap-1.5 ${
                  view === "list" ? "bg-[var(--clay-brown)] text-white" : "hover:bg-black/5"
                }`}
              >
                <List className="w-4 h-4" /> List
              </button>
            </div>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" /> New Lead
            </Button>
          </>
        }
      />

      {view === "board" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          {STATUSES.map((status) => {
            const items = leads.filter((l) => l.status === status);
            return (
              <div key={status} className="bg-black/[0.03] rounded-2xl p-3">
                <div className="flex items-center justify-between px-1 mb-2">
                  <Badge status={status} />
                  <span className="text-xs font-semibold text-[var(--stone-gray)]">
                    {items.length} · {formatMoney(items.reduce((s, l) => s + l.value, 0))}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.map((lead) => (
                    <div
                      key={lead.id}
                      className="bg-white rounded-xl p-3 shadow-sm border border-black/5 hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => openEdit(lead)}
                    >
                      <p className="font-semibold text-sm text-[var(--earth-dark)]">{lead.name}</p>
                      {lead.company && (
                        <p className="text-xs text-[var(--stone-gray)]">{lead.company}</p>
                      )}
                      {lead.service && (
                        <span className="inline-block mt-2 text-[10px] px-2 py-0.5 rounded-full bg-[var(--sand-light)] text-[var(--clay-brown)]">
                          {lead.service}
                        </span>
                      )}
                      {lead.value > 0 && (
                        <p className="text-sm font-bold text-[var(--earth-dark)] mt-2">
                          {formatMoney(lead.value)}
                        </p>
                      )}
                    </div>
                  ))}
                  {items.length === 0 && (
                    <p className="text-center text-xs text-[var(--stone-gray)] py-4">—</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-black/[0.02] text-left text-xs uppercase tracking-wide text-[var(--stone-gray)]">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-black/[0.02]">
                    <td className="px-4 py-3">
                      <button onClick={() => openEdit(lead)} className="text-left">
                        <p className="font-semibold text-[var(--earth-dark)]">{lead.name}</p>
                        <p className="text-xs text-[var(--stone-gray)]">{lead.company || lead.email}</p>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-[var(--stone-gray)]">{lead.service || "—"}</td>
                    <td className="px-4 py-3 font-semibold">{formatMoney(lead.value)}</td>
                    <td className="px-4 py-3 text-[var(--stone-gray)]">{lead.assignee?.name || "—"}</td>
                    <td className="px-4 py-3"><Badge status={lead.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button
                          onClick={() => openEdit(lead)}
                          className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteId(lead.id)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {leads.length === 0 && (
            <EmptyState
              icon={<UserPlus className="w-7 h-7" />}
              title="No leads yet"
              description="New website enquiries and manual leads will appear here."
              action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> Add lead</Button>}
            />
          )}
        </Card>
      )}

      {/* Create / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit lead" : "New lead"}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving}>
              {editing ? "Save changes" : "Create lead"}
            </Button>
          </>
        }
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Company">
            <Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label="Service">
            <Select value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })}>
              <option value="">Select service</option>
              {SERVICES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label="Estimated value (R)">
            <Input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label="Assigned to">
            <Select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
              <option value="">Unassigned</option>
              {team.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Message / brief">
              <Textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Internal notes">
              <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
          </div>
        </div>

        {/* AI triage */}
        <div className="mt-5 pt-5 border-t border-black/5">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-sm flex items-center gap-2 text-[var(--earth-dark)]">
              <Sparkles className="w-4 h-4 text-[var(--clay-brown)]" /> AI triage
            </h4>
            <Button variant="outline" onClick={aiTriage} loading={triaging} className="!py-2">
              <Sparkles className="w-4 h-4" /> Analyse enquiry
            </Button>
          </div>
          {triageResult && (
            <pre className="whitespace-pre-wrap text-xs bg-[var(--sand-light)]/50 rounded-xl p-4 text-[var(--earth-dark)] max-h-60 overflow-y-auto">
              {triageResult}
            </pre>
          )}
        </div>

        {editing && editing.status !== "WON" && (
          <div className="mt-4 flex gap-2 flex-wrap">
            <Button variant="secondary" onClick={() => convertToProject(editing)}>
              <ArrowRightLeft className="w-4 h-4" /> Convert to project
            </Button>
            {STATUSES.filter((s) => s !== editing.status).map((s) => (
              <Button key={s} variant="outline" className="!py-2" onClick={() => quickStatus(editing, s)}>
                → {s}
              </Button>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={remove}
        message="Delete this lead permanently?"
      />
    </div>
  );
}