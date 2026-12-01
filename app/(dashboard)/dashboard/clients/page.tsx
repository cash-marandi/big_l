"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Building2, Mail, Phone, FolderKanban } from "lucide-react";
import {
  Card,
  Button,
  Modal,
  Field,
  Input,
  Textarea,
  PageHeader,
  PageLoader,
  EmptyState,
  ConfirmDialog,
  Avatar,
} from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";

interface Client {
  id: string;
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  _count?: { projects: number; quotes: number; invoices: number };
}

const blank = { name: "", company: "", email: "", phone: "", address: "", notes: "" };

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = async () => {
    try {
      setClients(await api.get<Client[]>("/api/clients"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => { setEditing(null); setForm(blank); setOpen(true); };
  const openEdit = (c: Client) => {
    setEditing(c);
    setForm({ name: c.name, company: c.company || "", email: c.email || "", phone: c.phone || "", address: c.address || "", notes: c.notes || "" });
    setOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) { await api.put(`/api/clients/${editing.id}`, form); toast("Client updated"); }
      else { await api.post("/api/clients", form); toast("Client created"); }
      setOpen(false);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteId) return;
    await api.del(`/api/clients/${deleteId}`).catch(() => {});
    toast("Client deleted");
    setDeleteId(null);
    load();
  };

  if (loading) return <PageLoader />;

  const filtered = clients.filter(
    (c) => `${c.name} ${c.company || ""} ${c.email || ""}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle={`${clients.length} clients`}
        action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New client</Button>}
      />

      <div className="mb-5">
        <Input placeholder="Search clients…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Building2 className="w-7 h-7" />}
            title="No clients"
            description="Add clients to link them to projects, quotes and invoices."
            action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New client</Button>}
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <Card key={c.id} className="p-5">
              <div className="flex items-start gap-3">
                <Avatar name={c.company || c.name} size={44} />
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-[var(--earth-dark)] truncate">{c.company || c.name}</h3>
                  <p className="text-xs text-[var(--stone-gray)] truncate">{c.name}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => setDeleteId(c.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-sm text-[var(--stone-gray)]">
                {c.email && <p className="flex items-center gap-2 truncate"><Mail className="w-3.5 h-3.5 flex-shrink-0" /> {c.email}</p>}
                {c.phone && <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> {c.phone}</p>}
              </div>
              <div className="mt-4 pt-3 border-t border-black/5 flex gap-4 text-xs text-[var(--stone-gray)]">
                <span className="flex items-center gap-1"><FolderKanban className="w-3.5 h-3.5" /> {c._count?.projects ?? 0} projects</span>
                <span>{c._count?.quotes ?? 0} quotes</span>
                <span>{c._count?.invoices ?? 0} invoices</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit client" : "New client"}
        size="lg"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} loading={saving}>{editing ? "Save" : "Create"}</Button></>}
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Company / name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Company (trading name)"><Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Field label="Address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field></div>
          <div className="sm:col-span-2"><Field label="Notes"><Textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field></div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={remove} message="Delete this client? Related records will lose their client link." />
    </div>
  );
}