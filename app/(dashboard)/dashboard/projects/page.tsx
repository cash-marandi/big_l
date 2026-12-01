"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, MapPin, CalendarDays, FolderKanban, Layers, Trash2 } from "lucide-react";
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
  ProgressBar,
} from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";
import { formatDate } from "@/lib/utils";
import { PROJECT_STATUSES } from "@/lib/pipeline";
import { STAGE_TEMPLATES, getTemplate } from "@/lib/templates";

interface Project {
  id: string;
  name: string;
  reference: string;
  status: string;
  progress: number;
  budget: number;
  location?: string;
  dueDate?: string;
  client?: { id: string; name: string; company?: string };
  manager?: { id: string; name: string };
  _count?: { tasks: number; documents: number; inspections: number; jobCards: number };
}
interface Client { id: string; name: string; company?: string }
interface TeamMember { id: string; name: string }
interface Step { key: string; label: string }

const emptyForm = {
  name: "",
  clientId: "",
  type: "STRUCTURAL_DESIGN",
  description: "",
  budget: "",
  location: "",
  dueDate: "",
  managerId: "",
  templateId: "nhbrc_housing",
  jobCardTitle: "",
  createJobCard: true,
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [steps, setSteps] = useState<Step[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [p, c, t] = await Promise.all([
        api.get<Project[]>("/api/projects"),
        api.get<Client[]>("/api/clients").catch(() => []),
        api.get<TeamMember[]>("/api/users").catch(() => []),
      ]);
      setProjects(p);
      setClients(c);
      setTeam(t);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const applyTemplate = (templateId: string) => {
    const tpl = getTemplate(templateId);
    setSteps(tpl ? tpl.stages.map((s) => ({ key: s.key, label: s.label })) : []);
  };

  const openCreate = () => {
    setForm(emptyForm);
    applyTemplate(emptyForm.templateId);
    setOpen(true);
  };

  const create = async () => {
    setSaving(true);
    try {
      const project = await api.post<Project>("/api/projects", {
        name: form.name,
        clientId: form.clientId || null,
        type: form.type,
        description: form.description,
        budget: Number(form.budget) || 0,
        location: form.location,
        dueDate: form.dueDate || null,
        managerId: form.managerId || null,
        status: "INQUIRY",
      });
      if (form.createJobCard) {
        const stages = steps.map((s, i) => ({
          key: s.key || "STEP_" + i,
          label: s.label || "Step",
          status: i === 0 ? "ACTIVE" : "PENDING",
        }));
        await api.post("/api/jobCards", {
          projectId: project.id,
          clientId: form.clientId || null,
          title: form.jobCardTitle || form.name,
          type: form.type,
          stages,
          contractPrice: Number(form.budget) || 0,
          managerId: form.managerId || null,
        });
      }
      toast("Project created");
      setOpen(false);
      setForm(emptyForm);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  const filtered = filter === "ALL" ? projects : projects.filter((p) => p.status === filter);

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} total · ${projects.filter((p) => p.status !== "COMPLETE").length} active`}
        action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New project</Button>}
      />

      <div className="flex flex-wrap gap-2 mb-6">
        {["ALL", ...PROJECT_STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === s ? "bg-[var(--clay-brown)] text-white" : "bg-white border border-black/10 text-[var(--stone-gray)] hover:bg-black/5"
            }`}
          >
            {s.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FolderKanban className="w-7 h-7" />}
            title="No projects here"
            description="Create a project (and its job cards) to start tracking work."
            action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New project</Button>}
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <Link key={p.id} href={`/dashboard/projects/${p.id}`}>
              <Card className="p-5 h-full hover:shadow-md transition-shadow flex flex-col">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-xs font-mono text-[var(--stone-gray)]">{p.reference}</span>
                  <Badge status={p.status} />
                </div>
                <h3 className="font-bold text-[var(--earth-dark)] leading-snug">{p.name}</h3>
                <p className="text-sm text-[var(--stone-gray)] mt-1">
                  {p.client?.company || p.client?.name || "No client"}
                </p>
                {p.location && (
                  <p className="text-xs text-[var(--stone-gray)] mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> {p.location}
                  </p>
                )}
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-[var(--stone-gray)] mb-1">
                    <span>Progress</span>
                    <span className="font-semibold text-[var(--earth-dark)]">{p.progress}%</span>
                  </div>
                  <ProgressBar value={p.progress} />
                </div>
                <div className="mt-4 pt-3 border-t border-black/5 flex items-center justify-between text-xs text-[var(--stone-gray)]">
                  <span className="flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> {p._count?.jobCards ?? 0} job cards</span>
                  <span className="flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" /> {formatDate(p.dueDate)}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New project / job card"
        size="xl"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={create} loading={saving}>Create project</Button></>}
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="Project name" required>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Riverside Estate" />
            </Field>
          </div>
          <Field label="Client">
            <Select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
              <option value="">No client</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.company || c.name}</option>)}
            </Select>
          </Field>
          <Field label="Project manager">
            <Select value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })}>
              <option value="">Unassigned</option>
              {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </Select>
          </Field>
          <Field label="Project type">
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="STRUCTURAL_DESIGN">Structural Design</option>
              <option value="BUILDING">Building / Construction</option>
              <option value="PROJECT_MANAGEMENT">Project Management</option>
              <option value="INFRASTRUCTURE">Civil / Infrastructure</option>
              <option value="OTHER">Other</option>
            </Select>
          </Field>
          <Field label="Budget (R)">
            <Input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
          </Field>
          <Field label="Location"><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
          <Field label="Due date"><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></Field>
          <div className="sm:col-span-2">
            <Field label="Description"><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          </div>
        </div>

        {/* Job card + steps */}
        <div className="mt-6 pt-5 border-t border-black/5">
          <label className="flex items-center gap-2 mb-4 cursor-pointer">
            <input type="checkbox" checked={form.createJobCard} onChange={(e) => setForm({ ...form, createJobCard: e.target.checked })} className="w-4 h-4 accent-[var(--clay-brown)]" />
            <span className="font-semibold text-sm text-[var(--earth-dark)]">Create a job card with configurable steps</span>
          </label>

          {form.createJobCard && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Job card title">
                  <Input value={form.jobCardTitle} onChange={(e) => setForm({ ...form, jobCardTitle: e.target.value })} placeholder={form.name || "Job card title"} />
                </Field>
                <Field label="Workflow template">
                  <Select
                    value={form.templateId}
                    onChange={(e) => { setForm({ ...form, templateId: e.target.value }); applyTemplate(e.target.value); }}
                  >
                    {STAGE_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </Select>
                </Field>
              </div>

              <div>
                <p className="text-sm font-medium text-[var(--earth-dark)] mb-2">Steps (add / remove / rename to fit this project)</p>
                <div className="space-y-2">
                  {steps.map((s, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-[var(--sand-light)] flex items-center justify-center text-xs font-bold text-[var(--clay-brown)]">{i + 1}</span>
                      <Input value={s.label} onChange={(e) => setSteps(steps.map((x, idx) => idx === i ? { ...x, label: e.target.value } : x))} className="flex-1" />
                      <button onClick={() => setSteps(steps.filter((_, idx) => idx !== i))} className="p-2 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="mt-2 !py-2" onClick={() => setSteps([...steps, { key: "STEP_" + (steps.length + 1), label: "New step" }])}>
                  <Plus className="w-4 h-4" /> Add step
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}