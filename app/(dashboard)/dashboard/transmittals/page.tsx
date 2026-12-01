"use client";

import { useEffect, useState } from "react";
import { Plus, Send, Trash2, FileText } from "lucide-react";
import {
  Card, CardHeader, Button, Badge, Modal, Field, Input, Select, Textarea,
  PageHeader, PageLoader, EmptyState,
} from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";
import { formatDate } from "@/lib/utils";

interface JobCard { id: string; number: string; title: string; projectId: string }
interface Drawing { id: string; number: string; title: string; jobCardId: string }
interface Transmittal {
  id: string; sentToName: string; sentToRole?: string; method: string; sentAt: string;
  note?: string; jobCardId?: string; drawings?: Drawing[];
}

const blank = { jobCardId: "", sentToName: "", sentToRole: "Builder", method: "LINK", note: "" };

export default function TransmittalsPage() {
  const [items, setItems] = useState<Transmittal[]>([]);
  const [jobCards, setJobCards] = useState<JobCard[]>([]);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [selectedDrawings, setSelectedDrawings] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [t, jc, dr] = await Promise.all([
        api.get<Transmittal[]>("/api/transmittals").catch(() => []),
        api.get<JobCard[]>("/api/jobCards").catch(() => []),
        api.get<Drawing[]>("/api/drawings").catch(() => []),
      ]);
      setItems(t); setJobCards(jc); setDrawings(dr);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const jcDrawings = drawings.filter((d) => d.jobCardId === form.jobCardId);
  const toggleDrawing = (id: string) => setSelectedDrawings(selectedDrawings.includes(id) ? selectedDrawings.filter((x) => x !== id) : [...selectedDrawings, id]);

  const create = async () => {
    if (!form.jobCardId || selectedDrawings.length === 0) return toast("Pick a job card and at least one drawing", "error");
    setSaving(true);
    try {
      await api.post("/api/transmittals", {
        projectId: jobCards.find((j) => j.id === form.jobCardId)?.projectId,
        jobCardId: form.jobCardId,
        drawingIds: selectedDrawings,
        sentToName: form.sentToName || "Recipient",
        sentToRole: form.sentToRole,
        method: form.method,
        note: form.note,
      });
      toast("Transmittal recorded");
      setOpen(false); setForm(blank); setSelectedDrawings([]);
      load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };

  if (loading) return <PageLoader />;

  return (
    <div>
      <PageHeader title="Transmittals" subtitle="Record who received which drawing revisions"
        action={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> New transmittal</Button>} />

      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <EmptyState icon={<Send className="w-7 h-7" />} title="No transmittals" description="Record when drawings are issued to a builder, client, NHBRC or engineer." action={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> New transmittal</Button>} />
        ) : (
          <div className="divide-y divide-black/5">
            {items.map((t) => (
              <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                <div className="w-10 h-10 rounded-lg bg-[var(--sand-light)] flex items-center justify-center flex-shrink-0"><Send className="w-5 h-5 text-[var(--clay-brown)]" /></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--earth-dark)]">To {t.sentToName} {t.sentToRole ? `(${t.sentToRole})` : ""}</p>
                  <p className="text-xs text-[var(--stone-gray)]">{t.drawings?.length || 0} drawing(s) · {t.method} · {formatDate(t.sentAt)}</p>
                  {t.note && <p className="text-xs text-[var(--stone-gray)] truncate">{t.note}</p>}
                </div>
                <Badge>{t.method}</Badge>
                <button onClick={async () => { await api.del("/api/transmittals/" + t.id); load(); }} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New transmittal" size="lg"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={create} loading={saving}>Record transmittal</Button></>}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Job card">
            <Select value={form.jobCardId} onChange={(e) => { setForm({ ...form, jobCardId: e.target.value }); setSelectedDrawings([]); }}>
              <option value="">Select job card</option>
              {jobCards.map((j) => <option key={j.id} value={j.id}>{j.number} — {j.title}</option>)}
            </Select>
          </Field>
          <Field label="Recipient name"><Input value={form.sentToName} onChange={(e) => setForm({ ...form, sentToName: e.target.value })} placeholder="e.g. John (Builder)" /></Field>
          <Field label="Recipient role">
            <Select value={form.sentToRole} onChange={(e) => setForm({ ...form, sentToRole: e.target.value })}>
              {["Builder", "Client", "Engineer", "Draftsman", "NHBRC", "Other"].map((r) => <option key={r}>{r}</option>)}
            </Select>
          </Field>
          <Field label="Method">
            <Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
              <option value="LINK">Share link</option><option value="EMAIL">Email</option><option value="HAND">Hand delivery</option>
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <p className="text-sm font-medium text-[var(--earth-dark)] mb-2">Drawings to include</p>
            {jcDrawings.length === 0 ? <p className="text-xs text-[var(--stone-gray)]">No drawings on this job card yet.</p> : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {jcDrawings.map((d) => (
                  <label key={d.id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" checked={selectedDrawings.includes(d.id)} onChange={() => toggleDrawing(d.id)} className="w-4 h-4 accent-[var(--clay-brown)]" />
                    <span className="text-[var(--earth-dark)]">{d.number} — {d.title}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
          <div className="sm:col-span-2"><Field label="Note"><Textarea rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field></div>
        </div>
      </Modal>
    </div>
  );
}