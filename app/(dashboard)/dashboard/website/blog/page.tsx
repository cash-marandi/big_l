"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Upload, Eye, EyeOff, FileText } from "lucide-react";
import { Card, Button, Badge, Modal, Field, Input, Select, Textarea, PageHeader, PageLoader, EmptyState, ConfirmDialog } from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";
import { formatDate } from "@/lib/utils";

interface Post { id: string; title: string; slug: string; excerpt: string; body: string; category: string; coverImage?: string; published: boolean; author?: string; createdAt: string }
const blank = { title: "", slug: "", excerpt: "", body: "", category: "Company News", coverImage: "", author: "Select Group Team", published: true };
const CATS = ["Company News", "Project Update", "Team", "Community", "Insights"];

export default function BlogPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Post | null>(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = async () => { try { setPosts(await api.get<Post[]>("/api/blogPosts")); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(blank); setOpen(true); };
  const openEdit = (p: Post) => { setEditing(p); setForm({ title: p.title, slug: p.slug, excerpt: p.excerpt, body: p.body, category: p.category, coverImage: p.coverImage || "", author: p.author || "Select Group Team", published: p.published }); setOpen(true); };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    try { const fd = new FormData(); fd.append("file", f); const up = await api.post<{ path: string }>("/api/upload", fd); setForm({ ...form, coverImage: up.path }); toast("Image uploaded"); }
    catch (err) { toast(err instanceof Error ? err.message : "Upload failed", "error"); }
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) { await api.put(`/api/blogPosts/${editing.id}`, form); toast("Post updated"); }
      else { await api.post("/api/blogPosts", form); toast("Post created"); }
      setOpen(false); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); } finally { setSaving(false); }
  };
  const remove = async () => { if (!deleteId) return; await api.del(`/api/blogPosts/${deleteId}`).catch(() => {}); toast("Post deleted"); setDeleteId(null); load(); };
  const toggle = async (p: Post) => { await api.put(`/api/blogPosts/${p.id}`, { published: !p.published }).catch(() => {}); load(); };

  if (loading) return <PageLoader />;

  return (
    <div>
      <PageHeader title="Blog Posts" subtitle="Create posts that appear on the website News page" action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New post</Button>} />
      <Card className="overflow-hidden">
        {posts.length === 0 ? <EmptyState icon={<FileText className="w-7 h-7" />} title="No posts yet" description="Publish news and updates for the website." action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New post</Button>} /> : (
          <div className="divide-y divide-black/5">
            {posts.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                {p.coverImage ? <img src={p.coverImage} alt="" className="w-12 h-12 rounded-lg object-cover" /> : <div className="w-12 h-12 rounded-lg bg-[var(--sand-light)] flex items-center justify-center"><FileText className="w-5 h-5 text-[var(--clay-brown)]" /></div>}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-[var(--earth-dark)] truncate">{p.title}</p>
                  <p className="text-xs text-[var(--stone-gray)]">{p.category} · {formatDate(p.createdAt)}</p>
                </div>
                <Badge status={p.published ? "COMPLETE" : "DRAFT"}>{p.published ? "Published" : "Draft"}</Badge>
                <button onClick={() => toggle(p)} className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]" title={p.published ? "Unpublish" : "Publish"}>{p.published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]"><Pencil className="w-4 h-4" /></button>
                <button onClick={() => setDeleteId(p.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit post" : "New post"} size="lg" footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} loading={saving}>{editing ? "Save" : "Create"}</Button></>}>
        <div className="space-y-4">
          <Field label="Title" required><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Category"><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Author"><Input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} /></Field>
          </div>
          <Field label="Excerpt"><Textarea rows={2} value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} /></Field>
          <Field label="Body"><Textarea rows={8} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <Field label="Cover image">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-black/10 text-sm cursor-pointer hover:bg-black/5"><Upload className="w-4 h-4" /> Upload<input type="file" accept="image/*" className="hidden" onChange={upload} /></label>
              {form.coverImage && <img src={form.coverImage} alt="" className="mt-2 w-20 h-20 rounded-lg object-cover" />}
            </Field>
            <Field label="Published"><Select value={String(form.published)} onChange={(e) => setForm({ ...form, published: e.target.value === "true" })}><option value="true">Published</option><option value="false">Draft</option></Select></Field>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={remove} message="Delete this post permanently?" />
    </div>
  );
}