"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Upload, MapPin, Star } from "lucide-react";
import { Card, Button, Badge, Modal, Field, Input, Select, Textarea, PageHeader, PageLoader, EmptyState, ConfirmDialog } from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";

interface Item { id: string; title: string; category: string; location?: string; description: string; year?: string; client?: string; image?: string; featured: boolean }
const blank = { title: "", category: "Residential", location: "", description: "", year: "", client: "", image: "", featured: false };
const CATS = ["Residential", "Commercial", "Infrastructure"];

export default function PortfolioPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = async () => { try { setItems(await api.get<Item[]>("/api/portfolioItems")); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(blank); setOpen(true); };
  const openEdit = (i: Item) => { setEditing(i); setForm({ title: i.title, category: i.category, location: i.location || "", description: i.description, year: i.year || "", client: i.client || "", image: i.image || "", featured: i.featured }); setOpen(true); };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    try { const fd = new FormData(); fd.append("file", f); const up = await api.post<{ path: string }>("/api/upload", fd); setForm({ ...form, image: up.path }); toast("Image uploaded"); }
    catch (err) { toast(err instanceof Error ? err.message : "Upload failed", "error"); }
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) { await api.put(`/api/portfolioItems/${editing.id}`, form); toast("Project updated"); }
      else { await api.post("/api/portfolioItems", form); toast("Project added"); }
      setOpen(false); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); } finally { setSaving(false); }
  };
  const remove = async () => { if (!deleteId) return; await api.del(`/api/portfolioItems/${deleteId}`).catch(() => {}); toast("Project deleted"); setDeleteId(null); load(); };

  if (loading) return <PageLoader />;

  return (
    <div>
      <PageHeader title="Portfolio" subtitle="Projects shown on the website Portfolio page" action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> Add project</Button>} />
      {items.length === 0 ? <Card><EmptyState title="No portfolio projects" description="Add completed projects for the website." action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> Add project</Button>} /></Card> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((i) => (
            <Card key={i.id} className="overflow-hidden">
              <div className="relative aspect-[4/3] bg-[var(--sand-light)]">
                {i.image ? <img src={i.image} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><ImageIcon /></div>}
                {i.featured && <span className="absolute top-3 left-3 px-2 py-1 rounded-full bg-[var(--clay-brown)] text-white text-[10px] font-bold flex items-center gap-1"><Star className="w-3 h-3" /> Featured</span>}
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <Badge>{i.category}</Badge>
                  <span className="text-xs text-[var(--stone-gray)]">{i.year}</span>
                </div>
                <h3 className="font-bold text-[var(--earth-dark)]">{i.title}</h3>
                {i.location && <p className="text-xs text-[var(--stone-gray)] flex items-center gap-1 mt-1"><MapPin className="w-3 h-3" /> {i.location}</p>}
                <div className="flex gap-1 mt-3 justify-end">
                  <button onClick={() => openEdit(i)} className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => setDeleteId(i.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit project" : "Add project"} size="lg" footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} loading={saving}>{editing ? "Save" : "Add"}</Button></>}>
        <div className="space-y-4">
          <Field label="Title" required><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Category"><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Year"><Input value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} /></Field>
            <Field label="Location"><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
            <Field label="Client"><Input value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} /></Field>
          </div>
          <Field label="Description"><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <Field label="Image"><label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-black/10 text-sm cursor-pointer hover:bg-black/5"><Upload className="w-4 h-4" /> Upload<input type="file" accept="image/*" className="hidden" onChange={upload} /></label>{form.image && <img src={form.image} alt="" className="mt-2 w-20 h-20 rounded-lg object-cover" />}</Field>
            <Field label="Featured"><Select value={String(form.featured)} onChange={(e) => setForm({ ...form, featured: e.target.value === "true" })}><option value="false">No</option><option value="true">Yes</option></Select></Field>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={remove} message="Delete this project permanently?" />
    </div>
  );
}

function ImageIcon() { return <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: "var(--stone-gray)" }}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-5-5L5 21" /></svg>; }