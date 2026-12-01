"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft, Plus, CheckCircle2, Circle, Trash2, Upload, FileText, Ruler,
  MessageSquare, Link2, Copy, ExternalLink, Receipt, Clock, Send, Check,
} from "lucide-react";
import {
  Card, CardHeader, Button, Badge, Modal, Field, Input, Select, Textarea,
  ProgressBar, PageLoader, Tabs, EmptyState,
} from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";
import { formatDate, formatMoney } from "@/lib/utils";
import { canViewFinancials } from "@/lib/permissions";

interface Stage { key: string; label: string; status: string; assigneeId?: string | null }
interface Task { id: string; title: string; status: string; priority: string; dueDate?: string }
interface Doc { id: string; name: string; purpose?: string; path: string; createdAt: string }
interface Rev { version: number; path: string; note?: string }
interface Drawing { id: string; number: string; title: string; discipline: string; currentRevision: number; status: string; revisions: Rev[] }
interface CO { id: string; number: string; title: string; amount: number; status: string }
interface RFI { id: string; question: string; answer?: string; status: string }
interface Inv { id: string; number: string; status: string; total: number; paid: number; milestone?: string }
interface Activity { id: string; type: string; message: string; createdAt: string }
interface ShareLink { id: string; token: string; audience: string; sections: string; active: boolean }
interface ShareReq { id: string; name: string; type: string; message: string; status: string; createdAt: string }
interface JobCardDetail {
  id: string; number: string; title: string; type: string; status: string; progress: number;
  contractPrice: number; stages: Stage[]; draftsman?: { name: string }; engineer?: { name: string };
  tasks: Task[]; documents: Doc[]; drawings: Drawing[]; changeOrders: CO[]; rfis: RFI[];
  invoices: Inv[]; activity: Activity[];
}

const STAGE_CYCLE: Record<string, string> = { PENDING: "ACTIVE", ACTIVE: "DONE", DONE: "PENDING" };
const blankTask = { title: "", priority: "MEDIUM", dueDate: "" };

export default function JobCardDetailPage() {
  const params = useParams();
  const projectId = params.id as string;
  const jobCardId = params.jobCardId as string;

  const [jc, setJc] = useState<JobCardDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("stages");
  const [fin, setFin] = useState(false);

  const [taskForm, setTaskForm] = useState(blankTask);
  const [docPurpose, setDocPurpose] = useState("FOR_DRAFTING");
  const [drawingOpen, setDrawingOpen] = useState(false);
  const [drawingForm, setDrawingForm] = useState({ number: "", title: "", discipline: "Structural" });
  const [coOpen, setCoOpen] = useState(false);
  const [coForm, setCoForm] = useState({ title: "", scope: "", amount: "" });
  const [rfiOpen, setRfiOpen] = useState(false);
  const [rfiForm, setRfiForm] = useState({ question: "" });
  const [rfiAnswer, setRfiAnswer] = useState<{ id: string; answer: string } | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareAudience, setShareAudience] = useState("BUILDER");
  const [shareSections, setShareSections] = useState<string[]>(["overview", "progress", "documents", "drawings"]);
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([]);
  const [shareReqs, setShareReqs] = useState<ShareReq[]>([]);
  const [invOpen, setInvOpen] = useState(false);
  const [invForm, setInvForm] = useState({ title: "", milestone: "Progress", amount: "" });

  const load = async () => {
    try {
      const [d, sl, sr] = await Promise.all([
        api.get<JobCardDetail>("/api/jobCards/" + jobCardId),
        api.get<ShareLink[]>("/api/shareLinks").catch(() => []),
        api.get<ShareReq[]>("/api/shareRequests").catch(() => []),
      ]);
      setJc(d);
      setShareLinks(sl.filter((x) => (x as any).jobCardId === jobCardId));
      setShareReqs(sr.filter((x) => (x as any).jobCardId === jobCardId));
    } catch {
      toast("Job card not found", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [jobCardId]);
  useEffect(() => {
    api.get<{ user: any }>("/api/auth/me").then((r) => setFin(canViewFinancials(r.user))).catch(() => {});
  }, []);

  if (loading) return <PageLoader />;
  if (!jc) return <div className="p-8">Job card not found.</div>;

  const patchJC = async (patch: Record<string, unknown>) => {
    const updated = await api.put("/api/jobCards/" + jobCardId, patch);
    setJc((prev) => (prev ? { ...prev, ...(updated as object) } : prev));
  };

  const cycleStage = async (i: number) => {
    const stages = jc.stages.map((s, idx) => idx === i ? { ...s, status: STAGE_CYCLE[s.status] || "PENDING" } : s);
    const done = stages.filter((s) => s.status === "DONE").length;
    const progress = Math.round((done / Math.max(1, stages.length)) * 100);
    await patchJC({ stages, progress, status: progress === 100 ? "COMPLETE" : "ACTIVE" });
  };
  const addStage = () => patchJC({ stages: [...jc.stages, { key: "STEP_" + (jc.stages.length + 1), label: "New step", status: "PENDING" }] });
  const removeStage = (i: number) => patchJC({ stages: jc.stages.filter((_, idx) => idx !== i) });

  const addTask = async () => {
    await api.post("/api/tasks", { ...taskForm, projectId, jobCardId });
    setTaskForm(blankTask); toast("Task added"); load();
  };
  const cycleTask = async (t: Task) => {
    const next = t.status === "DONE" ? "TODO" : t.status === "TODO" ? "IN_PROGRESS" : "DONE";
    await api.put("/api/tasks/" + t.id, { status: next });
    setJc((prev) => prev ? { ...prev, tasks: prev.tasks.map((x) => x.id === t.id ? { ...x, status: next } : x) } : prev);
  };

  const uploadDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const fd = new FormData(); fd.append("file", file);
      const up = await api.post<{ path: string; size: number; mimeType: string }>("/api/upload", fd);
      await api.post("/api/documents", { name: file.name, category: "General", projectId, jobCardId, purpose: docPurpose, path: up.path, size: up.size, mimeType: up.mimeType });
      toast("Uploaded"); load();
    } catch (err) { toast(err instanceof Error ? err.message : "Upload failed", "error"); } finally { e.target.value = ""; }
  };

  const addDrawing = async () => {
    try {
      let path = "";
      const fileInput = document.getElementById("drawing-file") as HTMLInputElement | null;
      const file = fileInput?.files?.[0];
      if (file) {
        const fd = new FormData(); fd.append("file", file);
        const up = await api.post<{ path: string }>("/api/upload", fd);
        path = up.path;
      }
      await api.post("/api/drawings", { jobCardId, projectId, ...drawingForm, path, status: "FOR_REVIEW" });
      toast("Drawing added"); setDrawingOpen(false); setDrawingForm({ number: "", title: "", discipline: "Structural" }); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };
  const setDrawingStatus = async (d: Drawing, status: string) => {
    await api.put("/api/drawings/" + d.id, { status });
    setJc((prev) => prev ? { ...prev, drawings: prev.drawings.map((x) => x.id === d.id ? { ...x, status } : x) } : prev);
    toast("Drawing " + status.toLowerCase());
  };

  const addCO = async () => {
    await api.post("/api/changeOrders", { jobCardId, projectId, ...coForm, amount: Number(coForm.amount) || 0 });
    setCoOpen(false); setCoForm({ title: "", scope: "", amount: "" }); toast("Change order requested"); load();
  };
  const approveCO = async (c: CO) => {
    await api.put("/api/changeOrders/" + c.id, { status: "APPROVED" });
    toast("Change order approved"); load();
  };

  const addRFI = async () => {
    await api.post("/api/rfis", { projectId, jobCardId, question: rfiForm.question });
    setRfiOpen(false); setRfiForm({ question: "" }); toast("RFI added"); load();
  };
  const answerRFI = async () => {
    if (!rfiAnswer) return;
    await api.put("/api/rfis/" + rfiAnswer.id, { answer: rfiAnswer.answer, status: "ANSWERED" });
    setRfiAnswer(null); toast("Answer saved"); load();
  };

  const createShare = async () => {
    await api.post("/api/shareLinks", { projectId, jobCardId, audience: shareAudience, sections: shareSections, canSubmit: shareAudience !== "CLIENT", label: shareAudience + " link" });
    setShareOpen(false); toast("Share link created"); load();
  };
  const copyShare = async (t: string) => { await navigator.clipboard.writeText(window.location.origin + "/share/" + t); toast("Copied"); };

  const addInvoice = async () => {
    await api.post("/api/invoices", { title: invForm.title, projectId, jobCardId, clientId: (jc as any).clientId || null, status: "DRAFT", milestone: invForm.milestone, taxRate: 15, items: [{ description: invForm.title, quantity: 1, unitPrice: Number(invForm.amount) || 0 }] });
    setInvOpen(false); setInvForm({ title: "", milestone: "Progress", amount: "" }); toast("Invoice created"); load();
  };

  const doneStages = jc.stages.filter((s) => s.status === "DONE").length;

  return (
    <div>
      <Link href={`/dashboard/projects/${projectId}`} className="inline-flex items-center gap-2 text-sm text-[var(--stone-gray)] hover:text-[var(--clay-brown)] mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to project
      </Link>

      <Card className="p-6 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs font-mono text-[var(--stone-gray)]">{jc.number}</span>
              <Badge status={jc.status} />
              <span className="text-xs text-[var(--stone-gray)]">{jc.type?.replace(/_/g, " ")}</span>
            </div>
            <h1 className="text-2xl font-bold text-[var(--earth-dark)]">{jc.title}</h1>
            <div className="flex flex-wrap gap-4 mt-2 text-sm text-[var(--stone-gray)]">
              {jc.draftsman && <span>Draftsman: {jc.draftsman.name}</span>}
              {jc.engineer && <span>Engineer: {jc.engineer.name}</span>}
              <span>{doneStages}/{jc.stages.length} steps done</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Select value={jc.status} onChange={(e) => patchJC({ status: e.target.value })} className="!w-auto !py-2">
              <option value="PLANNED">Planned</option><option value="ACTIVE">Active</option><option value="ON_HOLD">On hold</option><option value="COMPLETE">Complete</option>
            </Select>
          </div>
        </div>
        {fin && <div className="mt-4 text-sm"><span className="text-[var(--stone-gray)]">Contract price: </span><span className="font-bold text-[var(--earth-dark)]">{formatMoney(jc.contractPrice)}</span></div>}
      </Card>

      <Tabs active={tab} onChange={setTab} tabs={[
        { key: "stages", label: `Stages (${jc.stages.length})` },
        { key: "tasks", label: `Tasks (${jc.tasks.length})` },
        { key: "documents", label: `Documents (${jc.documents.length})` },
        { key: "drawings", label: `Drawings (${jc.drawings.length})` },
        { key: "changes", label: `Change orders (${jc.changeOrders.length})` },
        { key: "rfis", label: `RFIs (${jc.rfis.length})` },
        { key: "share", label: `Share (${shareLinks.length})` },
        { key: "requests", label: `Requests (${shareReqs.length})` },
        ...(fin ? [{ key: "finance", label: "Finance" }] : []),
        { key: "timeline", label: "Timeline" },
      ]} />

      <div className="mt-6">
        {tab === "stages" && (
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[var(--earth-dark)]">Workflow stages</h3>
              <span className="text-xs text-[var(--stone-gray)]">Click a stage to cycle Pending → Active → Done</span>
            </div>
            <div className="space-y-2">
              {jc.stages.map((s, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-black/5">
                  <button onClick={() => cycleStage(i)} className="flex-shrink-0">
                    {s.status === "DONE" ? <CheckCircle2 className="w-5 h-5 text-green-600" /> : s.status === "ACTIVE" ? <span className="block w-5 h-5 rounded-full border-2 border-[var(--clay-brown)]" /> : <Circle className="w-5 h-5 text-[var(--stone-gray)]" />}
                  </button>
                  <span className="w-6 text-xs font-bold text-[var(--stone-gray)]">{i + 1}</span>
                  <span className={`flex-1 text-sm ${s.status === "DONE" ? "line-through text-[var(--stone-gray)]" : "text-[var(--earth-dark)]"}`}>{s.label}</span>
                  <Badge status={s.status === "DONE" ? "DONE" : s.status === "ACTIVE" ? "IN_PROGRESS" : "TODO"} />
                  <button onClick={() => removeStage(i)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
            <Button variant="outline" className="mt-3 !py-2" onClick={addStage}><Plus className="w-4 h-4" /> Add step</Button>
          </Card>
        )}

        {tab === "tasks" && (
          <Card>
            <CardHeader title="Tasks" />
            <div className="p-4 grid sm:grid-cols-[1fr_140px_160px_auto] gap-2 border-b border-black/5">
              <Input placeholder="New task" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
              <Select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></Select>
              <Input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
              <Button onClick={addTask}><Plus className="w-4 h-4" /> Add</Button>
            </div>
            {jc.tasks.length === 0 ? <EmptyState title="No tasks" /> : (
              <div className="divide-y divide-black/5">
                {jc.tasks.map((t) => (
                  <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                    <button onClick={() => cycleTask(t)}>{t.status === "DONE" ? <CheckCircle2 className="w-5 h-5 text-green-600" /> : <Circle className="w-5 h-5 text-[var(--stone-gray)]" />}</button>
                    <div className="flex-1"><p className={`text-sm ${t.status === "DONE" ? "line-through text-[var(--stone-gray)]" : "text-[var(--earth-dark)]"}`}>{t.title}</p><p className="text-xs text-[var(--stone-gray)]">{t.priority} · {formatDate(t.dueDate)}</p></div>
                    <Badge status={t.status} />
                    <button onClick={async () => { await api.del("/api/tasks/" + t.id); load(); }} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {tab === "documents" && (
          <Card>
            <CardHeader title="Documents" subtitle="Reference plans, drawings for drafting, issued docs"
              action={<div className="flex items-center gap-2">
                <Select value={docPurpose} onChange={(e) => setDocPurpose(e.target.value)} className="!w-auto !py-2 text-xs">
                  <option value="REFERENCE">Reference</option><option value="FOR_DRAFTING">For drafting</option><option value="FOR_REVIEW">For review</option><option value="ISSUED">Issued</option>
                </Select>
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--clay-brown)] text-white text-sm font-semibold cursor-pointer hover:bg-[var(--clay-brown-dark)]"><Upload className="w-4 h-4" /> Upload<input type="file" className="hidden" onChange={uploadDoc} /></label>
              </div>} />
            {jc.documents.length === 0 ? <EmptyState icon={<FileText className="w-7 h-7" />} title="No documents" description="Upload reference plans or drawings." /> : (
              <div className="divide-y divide-black/5">
                {jc.documents.map((d) => (
                  <div key={d.id} className="flex items-center gap-3 px-4 py-3">
                    <FileText className="w-5 h-5 text-[var(--clay-brown)]" />
                    <a href={d.path} target="_blank" rel="noreferrer" className="flex-1 min-w-0 hover:underline"><p className="text-sm font-medium text-[var(--earth-dark)] truncate">{d.name}</p><p className="text-xs text-[var(--stone-gray)]">{d.purpose || "REFERENCE"} · {formatDate(d.createdAt)}</p></a>
                    <Badge>{d.purpose || "REFERENCE"}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {tab === "drawings" && (
          <Card>
            <CardHeader title="Drawing register" subtitle="Revisions & review status" action={<Button onClick={() => setDrawingOpen(true)}><Plus className="w-4 h-4" /> Add drawing</Button>} />
            {jc.drawings.length === 0 ? <EmptyState icon={<Ruler className="w-7 h-7" />} title="No drawings" description="Add the structural drawings for this job." /> : (
              <div className="divide-y divide-black/5">
                {jc.drawings.map((d) => (
                  <div key={d.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--earth-dark)]">{d.number} — {d.title}</p>
                        <p className="text-xs text-[var(--stone-gray)]">{d.discipline} · Rev {d.currentRevision} · {d.revisions.length} revision(s)</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge status={d.status} />
                        <Select value={d.status} onChange={(e) => setDrawingStatus(d, e.target.value)} className="!w-auto !py-1.5 text-xs">
                          {["DRAFT", "FOR_REVIEW", "APPROVED", "ISSUED", "PRINTED", "SUBMITTED_NHBRC", "NHBRC_APPROVED", "REJECTED"].map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                        </Select>
                      </div>
                    </div>
                    {d.revisions.length > 0 && (
                      <div className="mt-2 flex gap-2 flex-wrap">
                        {d.revisions.map((r, i) => <a key={i} href={r.path} target="_blank" rel="noreferrer" className="text-xs px-2 py-1 rounded-lg bg-[var(--sand-light)] text-[var(--clay-brown)]">Rev {r.version}</a>)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {tab === "changes" && (
          <Card>
            <CardHeader title="Change orders" action={<Button onClick={() => setCoOpen(true)}><Plus className="w-4 h-4" /> New</Button>} />
            {jc.changeOrders.length === 0 ? <EmptyState title="No change orders" /> : (
              <div className="divide-y divide-black/5">
                {jc.changeOrders.map((c) => (
                  <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="flex-1"><p className="text-sm font-semibold text-[var(--earth-dark)]">{c.number} — {c.title}</p><p className="text-xs text-[var(--stone-gray)]">{formatMoney(c.amount)}</p></div>
                    <Badge status={c.status === "APPROVED" ? "ACCEPTED" : c.status === "REQUESTED" ? "NEW" : c.status} />
                    {c.status === "REQUESTED" && <Button variant="outline" className="!py-1.5 text-xs" onClick={() => approveCO(c)}><Check className="w-3.5 h-3.5" /> Approve</Button>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {tab === "rfis" && (
          <Card>
            <CardHeader title="RFIs / queries" action={<Button onClick={() => setRfiOpen(true)}><Plus className="w-4 h-4" /> New</Button>} />
            {jc.rfis.length === 0 ? <EmptyState icon={<MessageSquare className="w-7 h-7" />} title="No RFIs" /> : (
              <div className="divide-y divide-black/5">
                {jc.rfis.map((r) => (
                  <div key={r.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2"><p className="text-sm text-[var(--earth-dark)] flex-1">{r.question}</p><Badge status={r.status === "ANSWERED" ? "DONE" : "NEW"} /></div>
                    {r.answer ? <p className="text-xs text-[var(--stone-gray)] mt-1">Answer: {r.answer}</p> : <button onClick={() => setRfiAnswer({ id: r.id, answer: "" })} className="text-xs font-semibold text-[var(--clay-brown)] mt-1">Answer</button>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {tab === "share" && (
          <div className="grid lg:grid-cols-3 gap-4">
            <Card className="p-6">
              <h3 className="font-bold text-[var(--earth-dark)] mb-1 flex items-center gap-2"><Link2 className="w-4 h-4 text-[var(--clay-brown)]" /> Create link</h3>
              <p className="text-sm text-[var(--stone-gray)] mb-4">For a builder, draftsman or client. They can view selected sections and submit requests.</p>
              <div className="space-y-3">
                <Field label="Audience"><Select value={shareAudience} onChange={(e) => setShareAudience(e.target.value)}><option value="BUILDER">Builder / Site</option><option value="DRAFTSMAN">Draftsman</option><option value="CLIENT">Client</option></Select></Field>
                <div>
                  <p className="text-sm font-medium mb-2">Sections</p>
                  <div className="space-y-1.5">
                    {["overview", "progress", "documents", "drawings", "inspections"].map((s) => (
                      <label key={s} className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={shareSections.includes(s)} onChange={() => setShareSections(shareSections.includes(s) ? shareSections.filter((x) => x !== s) : [...shareSections, s])} className="w-4 h-4 accent-[var(--clay-brown)]" /><span className="capitalize text-[var(--earth-dark)]">{s}</span></label>
                    ))}
                  </div>
                </div>
                <Button onClick={createShare} className="w-full"><Link2 className="w-4 h-4" /> Create link</Button>
              </div>
            </Card>
            <div className="lg:col-span-2 space-y-3">
              {shareLinks.length === 0 ? <Card><EmptyState icon={<Link2 className="w-7 h-7" />} title="No links" /></Card> : shareLinks.map((l) => (
                <Card key={l.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0"><Badge status={l.audience} /><p className="text-xs font-mono text-[var(--stone-gray)] mt-1 truncate">/share/{l.token}</p></div>
                  <div className="flex gap-1">
                    <button onClick={() => copyShare(l.token)} className="p-2 rounded-lg hover:bg-black/5 text-[var(--clay-brown)]"><Copy className="w-4 h-4" /></button>
                    <a href={"/share/" + l.token} target="_blank" rel="noreferrer" className="p-2 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]"><ExternalLink className="w-4 h-4" /></a>
                    <button onClick={async () => { await api.del("/api/shareLinks/" + l.id); load(); }} className="p-2 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === "requests" && (
          <Card>
            <CardHeader title="Requests & reports" subtitle="From shared links" />
            {shareReqs.length === 0 ? <EmptyState icon={<MessageSquare className="w-7 h-7" />} title="No requests" /> : (
              <div className="divide-y divide-black/5">
                {shareReqs.map((r) => (
                  <div key={r.id} className="px-4 py-3 flex items-start gap-3">
                    <div className="flex-1"><p className="text-sm font-semibold text-[var(--earth-dark)]">{r.name} · {r.type}</p><p className="text-sm text-[var(--stone-gray)] whitespace-pre-wrap">{r.message}</p><p className="text-[10px] text-[var(--stone-gray)] mt-1">{formatDate(r.createdAt)}</p></div>
                    <button onClick={async () => { await api.put("/api/shareRequests/" + r.id, { status: r.status === "DONE" ? "OPEN" : "DONE" }); load(); }} className="p-2 rounded-lg hover:bg-green-50 text-green-600"><CheckCircle2 className="w-5 h-5" /></button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {tab === "finance" && fin && (
          <Card>
            <CardHeader title="Invoices" action={<Button onClick={() => setInvOpen(true)}><Plus className="w-4 h-4" /> New invoice</Button>} />
            {jc.invoices.length === 0 ? <EmptyState icon={<Receipt className="w-7 h-7" />} title="No invoices" /> : (
              <div className="divide-y divide-black/5">
                {jc.invoices.map((i) => (
                  <div key={i.id} className="flex items-center justify-between px-4 py-3">
                    <div><p className="text-sm font-semibold text-[var(--earth-dark)]">{i.number}</p><p className="text-xs text-[var(--stone-gray)]">{i.milestone || "Progress"}</p></div>
                    <div className="flex items-center gap-3"><Badge status={i.status} /><span className="font-semibold text-sm">{formatMoney(i.total - i.paid)} due</span><a href={`/invoice/${i.id}/print`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[var(--clay-brown)]">View</a></div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {tab === "timeline" && (
          <Card className="p-6">
            {jc.activity.length === 0 ? <p className="text-sm text-[var(--stone-gray)] text-center py-8">No activity yet</p> : (
              <div className="space-y-3">
                {jc.activity.map((a) => (
                  <div key={a.id} className="flex gap-2 text-xs"><span className="w-2 h-2 rounded-full bg-[var(--clay-brown)] mt-1" /><div><p className="text-[var(--earth-dark)]">{a.message}</p><p className="text-[var(--stone-gray)]">{formatDate(a.createdAt)}</p></div></div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>

      {/* Modals */}
      <Modal open={drawingOpen} onClose={() => setDrawingOpen(false)} title="Add drawing" size="md" footer={<><Button variant="ghost" onClick={() => setDrawingOpen(false)}>Cancel</Button><Button onClick={addDrawing}>Add</Button></>}>
        <div className="space-y-4">
          <Field label="Drawing number"><Input value={drawingForm.number} onChange={(e) => setDrawingForm({ ...drawingForm, number: e.target.value })} placeholder="S-100" /></Field>
          <Field label="Title"><Input value={drawingForm.title} onChange={(e) => setDrawingForm({ ...drawingForm, title: e.target.value })} /></Field>
          <Field label="Discipline"><Select value={drawingForm.discipline} onChange={(e) => setDrawingForm({ ...drawingForm, discipline: e.target.value })}><option>Structural</option><option>Civil</option><option>Architectural</option></Select></Field>
          <Field label="File (optional)"><input id="drawing-file" type="file" className="w-full text-sm" /></Field>
        </div>
      </Modal>

      <Modal open={coOpen} onClose={() => setCoOpen(false)} title="New change order" size="md" footer={<><Button variant="ghost" onClick={() => setCoOpen(false)}>Cancel</Button><Button onClick={addCO}>Request</Button></>}>
        <div className="space-y-4">
          <Field label="Title"><Input value={coForm.title} onChange={(e) => setCoForm({ ...coForm, title: e.target.value })} /></Field>
          <Field label="Scope"><Textarea rows={3} value={coForm.scope} onChange={(e) => setCoForm({ ...coForm, scope: e.target.value })} /></Field>
          <Field label="Amount (R)"><Input type="number" value={coForm.amount} onChange={(e) => setCoForm({ ...coForm, amount: e.target.value })} /></Field>
        </div>
      </Modal>

      <Modal open={rfiOpen} onClose={() => setRfiOpen(false)} title="New RFI" size="md" footer={<><Button variant="ghost" onClick={() => setRfiOpen(false)}>Cancel</Button><Button onClick={addRFI}>Add</Button></>}>
        <Field label="Question"><Textarea rows={4} value={rfiForm.question} onChange={(e) => setRfiForm({ question: e.target.value })} /></Field>
      </Modal>

      <Modal open={!!rfiAnswer} onClose={() => setRfiAnswer(null)} title="Answer RFI" size="md" footer={<><Button variant="ghost" onClick={() => setRfiAnswer(null)}>Cancel</Button><Button onClick={answerRFI}>Save answer</Button></>}>
        <Field label="Answer"><Textarea rows={4} value={rfiAnswer?.answer || ""} onChange={(e) => setRfiAnswer(rfiAnswer ? { ...rfiAnswer, answer: e.target.value } : null)} /></Field>
      </Modal>

      <Modal open={invOpen} onClose={() => setInvOpen(false)} title="New invoice" size="md" footer={<><Button variant="ghost" onClick={() => setInvOpen(false)}>Cancel</Button><Button onClick={addInvoice}>Create</Button></>}>
        <div className="space-y-4">
          <Field label="Title"><Input value={invForm.title} onChange={(e) => setInvForm({ ...invForm, title: e.target.value })} /></Field>
          <Field label="Milestone"><Select value={invForm.milestone} onChange={(e) => setInvForm({ ...invForm, milestone: e.target.value })}>{["Deposit", "Drafting", "Review", "NHBRC", "Approved", "Progress"].map((m) => <option key={m}>{m}</option>)}</Select></Field>
          <Field label="Amount (R)"><Input type="number" value={invForm.amount} onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}