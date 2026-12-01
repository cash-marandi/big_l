"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft, Plus, CalendarDays, MapPin, FileText, Upload, Layers, Trash2,
} from "lucide-react";
import {
  Card, CardHeader, Button, Badge, Modal, Field, Input, Select, Textarea,
  ProgressBar, PageLoader, EmptyState,
} from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";
import { formatDate, formatMoney } from "@/lib/utils";
import { canViewFinancials } from "@/lib/permissions";
import { STAGE_TEMPLATES, getTemplate } from "@/lib/templates";

interface Stage { key: string; label: string; status: string; assigneeId?: string | null }
interface JobCard {
  id: string; number: string; title: string; type: string; status: string;
  progress: number; contractPrice: number; stages: Stage[];
  draftsman?: { id: string; name: string }; engineer?: { id: string; name: string };
}
interface Doc { id: string; name: string; category: string; purpose?: string; path: string; createdAt: string }
interface Inspection { id: string; title: string; date: string; status: string }
interface Activity { id: string; type: string; message: string; createdAt: string }
interface ProjectDetail {
  id: string; name: string; reference: string; status: string; progress: number;
  budget: number; description?: string; location?: string; dueDate?: string;
  client?: { id: string; name: string; company?: string };
  manager?: { id: string; name: string };
  jobCards: JobCard[]; documents: Doc[]; inspections: Inspection[]; activity: Activity[];
}
interface TeamMember { id: string; name: string }

const blankJob = { title: "", type: "STRUCTURAL_DESIGN", templateId: "nhbrc_housing", draftsmanId: "", engineerId: "", contractPrice: "" };

export default function ProjectDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [jobOpen, setJobOpen] = useState(false);
  const [jobForm, setJobForm] = useState(blankJob);
  const [steps, setSteps] = useState<{ key: string; label: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [fin, setFin] = useState(false);

  const load = async () => {
    try {
      const [p, t] = await Promise.all([
        api.get<ProjectDetail>("/api/projects/" + id),
        api.get<TeamMember[]>("/api/users").catch(() => []),
      ]);
      setProject(p);
      setTeam(t);
    } catch {
      toast("Project not found", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);
  useEffect(() => {
    api.get<{ user: any }>("/api/auth/me").then((r) => setFin(canViewFinancials(r.user))).catch(() => {});
  }, []);

  if (loading) return <PageLoader />;
  if (!project) return <div className="p-8">Project not found.</div>;

  const applyTemplate = (tid: string) => {
    const tpl = getTemplate(tid);
    setSteps(tpl ? tpl.stages.map((s) => ({ key: s.key, label: s.label })) : []);
  };

  const openJob = () => {
    setJobForm(blankJob);
    applyTemplate(blankJob.templateId);
    setJobOpen(true);
  };

  const createJob = async () => {
    setSaving(true);
    try {
      await api.post("/api/jobCards", {
        projectId: id,
        clientId: project!.client?.id || null,
        title: jobForm.title || project!.name,
        type: jobForm.type,
        draftsmanId: jobForm.draftsmanId || null,
        engineerId: jobForm.engineerId || null,
        contractPrice: Number(jobForm.contractPrice) || 0,
        managerId: project!.manager?.id || null,
        stages: steps.map((s, i) => ({ key: s.key || "STEP_" + i, label: s.label || "Step", status: i === 0 ? "ACTIVE" : "PENDING" })),
      });
      toast("Job card created");
      setJobOpen(false);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const uploadRef = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append("file", file);
      const up = await api.post<{ path: string; size: number; mimeType: string }>("/api/upload", fd);
      await api.post("/api/documents", {
        name: file.name, category: "Reference", projectId: id,
        purpose: "REFERENCE", audience: "INTERNAL",
        path: up.path, size: up.size, mimeType: up.mimeType,
      });
      toast("Reference plan uploaded");
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      e.target.value = "";
    }
  };

  const referenceDocs = project.documents.filter((d) => (d.purpose || "REFERENCE") === "REFERENCE" || d.category === "Reference");

  return (
    <div>
      <Link href="/dashboard/projects" className="inline-flex items-center gap-2 text-sm text-[var(--stone-gray)] hover:text-[var(--clay-brown)] mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to projects
      </Link>

      <Card className="p-6 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs font-mono text-[var(--stone-gray)]">{project.reference}</span>
              <Badge status={project.status} />
            </div>
            <h1 className="text-2xl font-bold text-[var(--earth-dark)]">{project.name}</h1>
            <div className="flex flex-wrap gap-4 mt-2 text-sm text-[var(--stone-gray)]">
              <span>Client: <span className="font-medium text-[var(--earth-dark)]">{project.client?.company || project.client?.name || "—"}</span></span>
              {project.location && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {project.location}</span>}
              <span className="flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" /> Due {formatDate(project.dueDate)}</span>
            </div>
          </div>
          <Button onClick={openJob}><Plus className="w-4 h-4" /> New job card</Button>
        </div>
        {fin && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-black/5">
            <div><p className="text-xs text-[var(--stone-gray)]">Budget</p><p className="font-bold text-[var(--earth-dark)]">{formatMoney(project.budget)}</p></div>
            <div><p className="text-xs text-[var(--stone-gray)]">Job cards</p><p className="font-bold text-[var(--earth-dark)]">{project.jobCards.length}</p></div>
            <div><p className="text-xs text-[var(--stone-gray)]">Progress</p><p className="font-bold text-[var(--earth-dark)]">{project.progress}%</p></div>
          </div>
        )}
      </Card>

      <h2 className="font-bold text-[var(--earth-dark)] flex items-center gap-2 mb-3"><Layers className="w-4 h-4 text-[var(--clay-brown)]" /> Job cards</h2>
      {project.jobCards.length === 0 ? (
        <Card className="mb-6"><EmptyState icon={<Layers className="w-7 h-7" />} title="No job cards yet" description="A project can have multiple job cards (e.g. structural design, then building)." action={<Button onClick={openJob}><Plus className="w-4 h-4" /> New job card</Button>} /></Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          {project.jobCards.map((jc) => {
            const done = jc.stages.filter((s) => s.status === "DONE").length;
            return (
              <Link key={jc.id} href={`/dashboard/projects/${id}/jobcards/${jc.id}`}>
                <Card className="p-5 h-full hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-2">
                    <span className="text-xs font-mono text-[var(--stone-gray)]">{jc.number}</span>
                    <Badge status={jc.status} />
                  </div>
                  <h3 className="font-bold text-[var(--earth-dark)]">{jc.title}</h3>
                  <p className="text-xs text-[var(--stone-gray)] mt-0.5">{jc.type?.replace(/_/g, " ")}</p>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-[var(--stone-gray)] mb-1"><span>{done}/{jc.stages.length} steps</span><span className="font-semibold">{jc.progress}%</span></div>
                    <ProgressBar value={jc.progress} />
                  </div>
                  <div className="mt-3 flex items-center gap-3 text-xs text-[var(--stone-gray)]">
                    {jc.draftsman && <span>Draftsman: {jc.draftsman.name}</span>}
                    {jc.engineer && <span>Eng: {jc.engineer.name}</span>}
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader
              title="Reference plans & drawings"
              subtitle="Uploaded by the director for the draftsman to work from"
              action={<label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--clay-brown)] text-white text-sm font-semibold cursor-pointer hover:bg-[var(--clay-brown-dark)]"><Upload className="w-4 h-4" /> Upload<input type="file" className="hidden" onChange={uploadRef} /></label>}
            />
            {referenceDocs.length === 0 ? (
              <EmptyState icon={<FileText className="w-7 h-7" />} title="No reference plans" description="Upload the client's plans / brief so the draftsman can start." />
            ) : (
              <div className="divide-y divide-black/5">
                {referenceDocs.map((d) => (
                  <div key={d.id} className="flex items-center gap-3 px-4 py-3">
                    <FileText className="w-5 h-5 text-[var(--clay-brown)]" />
                    <a href={d.path} target="_blank" rel="noreferrer" className="flex-1 min-w-0 hover:underline">
                      <p className="text-sm font-medium text-[var(--earth-dark)] truncate">{d.name}</p>
                      <p className="text-xs text-[var(--stone-gray)]">{formatDate(d.createdAt)}</p>
                    </a>
                    <Badge>Reference</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Site inspections" action={<Link href="/dashboard/inspections" className="text-xs font-semibold text-[var(--clay-brown)]">Open →</Link>} />
            {project.inspections.length === 0 ? <div className="px-6 py-8 text-center text-sm text-[var(--stone-gray)]">No inspections</div> : (
              <div className="divide-y divide-black/5">
                {project.inspections.map((i) => (
                  <div key={i.id} className="flex items-center justify-between px-4 py-3">
                    <span className="text-sm font-medium text-[var(--earth-dark)]">{i.title}</span>
                    <span className="text-xs text-[var(--stone-gray)]">{formatDate(i.date)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <Card>
          <CardHeader title="Timeline" />
          {project.activity.length === 0 ? <div className="px-6 py-8 text-center text-sm text-[var(--stone-gray)]">No activity yet</div> : (
            <div className="p-4 space-y-3 max-h-[520px] overflow-y-auto dash-scroll">
              {project.activity.map((a) => (
                <div key={a.id} className="flex gap-2 text-xs">
                  <span className="w-2 h-2 rounded-full bg-[var(--clay-brown)] mt-1 flex-shrink-0" />
                  <div><p className="text-[var(--earth-dark)]">{a.message}</p><p className="text-[var(--stone-gray)]">{formatDate(a.createdAt)}</p></div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal open={jobOpen} onClose={() => setJobOpen(false)} title="New job card" size="lg"
        footer={<><Button variant="ghost" onClick={() => setJobOpen(false)}>Cancel</Button><Button onClick={createJob} loading={saving}>Create job card</Button></>}>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><Field label="Job card title"><Input value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} placeholder={project!.name} /></Field></div>
          <Field label="Type">
            <Select value={jobForm.type} onChange={(e) => setJobForm({ ...jobForm, type: e.target.value })}>
              <option value="STRUCTURAL_DESIGN">Structural Design</option>
              <option value="BUILDING">Building / Construction</option>
              <option value="PROJECT_MANAGEMENT">Project Management</option>
              <option value="INFRASTRUCTURE">Civil / Infrastructure</option>
              <option value="OTHER">Other</option>
            </Select>
          </Field>
          <Field label="Template">
            <Select value={jobForm.templateId} onChange={(e) => { setJobForm({ ...jobForm, templateId: e.target.value }); applyTemplate(e.target.value); }}>
              {STAGE_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
          <Field label="Draftsman"><Select value={jobForm.draftsmanId} onChange={(e) => setJobForm({ ...jobForm, draftsmanId: e.target.value })}><option value="">Unassigned</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></Field>
          <Field label="Engineer"><Select value={jobForm.engineerId} onChange={(e) => setJobForm({ ...jobForm, engineerId: e.target.value })}><option value="">Unassigned</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></Field>
          {fin && <Field label="Contract price (R)"><Input type="number" value={jobForm.contractPrice} onChange={(e) => setJobForm({ ...jobForm, contractPrice: e.target.value })} /></Field>}
          <div className="sm:col-span-2">
            <p className="text-sm font-medium text-[var(--earth-dark)] mb-2">Steps</p>
            <div className="space-y-2">
              {steps.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[var(--sand-light)] flex items-center justify-center text-xs font-bold text-[var(--clay-brown)]">{i + 1}</span>
                  <Input value={s.label} onChange={(e) => setSteps(steps.map((x, idx) => idx === i ? { ...x, label: e.target.value } : x))} className="flex-1" />
                  <button onClick={() => setSteps(steps.filter((_, idx) => idx !== i))} className="p-2 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
            <Button variant="outline" className="mt-2 !py-2" onClick={() => setSteps([...steps, { key: "STEP_" + (steps.length + 1), label: "New step" }])}><Plus className="w-4 h-4" /> Add step</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}