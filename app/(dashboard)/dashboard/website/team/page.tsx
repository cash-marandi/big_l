"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Upload } from "lucide-react";
import { Card, Button, Badge, Modal, Field, Input, Select, Textarea, PageHeader, PageLoader, EmptyState, ConfirmDialog, Avatar } from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";

interface Member { id: string; name: string; title: string; bio?: string; photo?: string; order: number; active: boolean }
const blank = { name: "", title: "", bio: "", photo: "", order: "0", active: true };

export default function WebTeamPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = async () => { try { setMembers(await api.get<Member[]>("/api/webTeam")); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(blank); setOpen(true); };
  const openEdit = (m: Member) => { setEditing(m); setForm({ name: m.name, title: m.title, bio: m.bio || "", photo: m.photo || "", order: String(m.order), active: m.active }); setOpen(true); };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    try { const fd = new FormData(); fd.append("file", f); const up = await api.post<{ path: string }>("/api/upload", fd); setForm({ ...form, photo: up.path }); toast("Photo uploaded"); }
    catch (err) { toast(err instanceof Error ? err.message : "Upload failed", "error"); }
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...form, order: Number(form.order) || 0 };
      if (editing) { await api.put(`/api/webTeam/${editing.id}`, payload); toast("Member updated"); }
      else { await api.post("/api/webTeam", payload); toast("Member added"); }
      setOpen(false); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); } finally { setSaving(false); }
  };
  const remove = async () => { if (!deleteId) return; await api.del(`/api/webTeam/${deleteId}`).catch(() => {}); toast("Member removed"); setDeleteId(null); load(); };

  if (loading) return <PageLoader />;

  return (
    <div>
      <PageHeader title="Website Team" subtitle="Members shown on the website About Us page" action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> Add member</Button>} />
      {members.length === 0 ? <Card><EmptyState title="No team members" description="Add the people to show on the About page." action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> Add member</Button>} /></Card> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {members.map((m) => (
            <Card key={m.id} className="p-5">
              <div className="flex items-start gap-3">
                {m.photo ? <img src={m.photo} alt="" className="w-14 h-14 rounded-xl object-cover" /> : <Avatar name={m.name} size={56} />}
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[var(--earth-dark)] truncate">{m.name}</p>
                  <p className="text-sm text-[var(--clay-brown)]">{m.title}</p>
                  {!m.active && <span className="text-xs text-red-600 font-semibold">Hidden</span>}
                </div>
              </div>
              {m.bio && <p className="text-xs text-[var(--stone-gray)] mt-3 line-clamp-3">{m.bio}</p>}
              <div className="flex gap-1 mt-3 justify-end">
                <button onClick={() => openEdit(m)} className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]"><Pencil className="w-4 h-4" /></button>
                <button onClick={() => setDeleteId(m.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit member" : "Add member"} size="md" footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} loading={saving}>{editing ? "Save" : "Add"}</Button></>}>
        <div className="space-y-4">
          <Field label="Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Title / role"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Civil Engineer" /></Field>
          <Field label="Bio"><Textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></Field>
          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <Field label="Photo"><label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-black/10 text-sm cursor-pointer hover:bg-black/5"><Upload className="w-4 h-4" /> Upload<input type="file" accept="image/*" className="hidden" onChange={upload} /></label>{form.photo && <img src={form.photo} alt="" className="mt-2 w-16 h-16 rounded-lg object-cover" />}</Field>
            <Field label="Order"><Input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} /></Field>
          </div>
          <Field label="Visible on website"><Select value={String(form.active)} onChange={(e) => setForm({ ...form, active: e.target.value === "true" })}><option value="true">Yes</option><option value="false">No</option></Select></Field>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={remove} message="Remove this member from the website?" />
    </div>
  );
}