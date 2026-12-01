"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Plus, Trash2, Sparkles } from "lucide-react";
import { Card, Button, Field, Input, Select } from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";
import { STAGE_TEMPLATES, getTemplate } from "@/lib/templates";

interface Client { id: string; name: string; company?: string }
interface TeamMember { id: string; name: string }
interface Step { key: string; label: string }

export default function SimpleNewJobPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [clients, setClients] = useState<Client[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [saving, setSaving] = useState(false);

  const [clientMode, setClientMode] = useState("existing");
  const [clientId, setClientId] = useState("");
  const [newClient, setNewClient] = useState({ name: "", company: "" });
  const [projectName, setProjectName] = useState("");
  const [templateId, setTemplateId] = useState("nhbrc_housing");
  const [steps, setSteps] = useState<Step[]>([]);
  const [draftsmanId, setDraftsmanId] = useState("");
  const [engineerId, setEngineerId] = useState("");
  const [contractPrice, setContractPrice] = useState("");

  useEffect(() => {
    Promise.all([
      api.get<Client[]>("/api/clients").catch(() => []),
      api.get<TeamMember[]>("/api/users").catch(() => []),
    ]).then(([c, t]) => { setClients(c); setTeam(t); });
    applyTemplate("nhbrc_housing");
  }, []);

  const applyTemplate = (tid: string) => {
    const tpl = getTemplate(tid);
    setSteps(tpl ? tpl.stages.map((s) => ({ key: s.key, label: s.label })) : []);
  };

  const canNext = step === 1 ? projectName.trim().length > 0 && (clientMode === "existing" ? true : newClient.name.trim().length > 0) : true;

  const finish = async () => {
    setSaving(true);
    try {
      let cid = clientId;
      if (clientMode === "new") {
        const c = await api.post<Client>("/api/clients", { name: newClient.name, company: newClient.company || null });
        cid = c.id;
      }
      const project = await api.post<any>("/api/projects", {
        name: projectName,
        clientId: cid || null,
        type: getTemplate(templateId)?.type || "STRUCTURAL_DESIGN",
        status: "INQUIRY",
        budget: Number(contractPrice) || 0,
        managerId: engineerId || null,
      });
      await api.post("/api/jobCards", {
        projectId: project.id,
        clientId: cid || null,
        title: projectName,
        type: getTemplate(templateId)?.type || "STRUCTURAL_DESIGN",
        contractPrice: Number(contractPrice) || 0,
        draftsmanId: draftsmanId || null,
        engineerId: engineerId || null,
        stages: steps.map((s, i) => ({ key: s.key || "STEP_" + i, label: s.label || "Step", status: i === 0 ? "ACTIVE" : "PENDING" })),
      });
      toast("Job created");
      router.push("/dashboard/simple/jobs");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
      setSaving(false);
    }
  };

  const StepDots = () => (
    <div className="flex items-center gap-2 mb-6">
      {[1, 2, 3].map((n) => (
        <div key={n} className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${step >= n ? "bg-[var(--clay-brown)] text-white" : "bg-black/5 text-[var(--stone-gray)]"}`}>{step > n ? <Check className="w-4 h-4" /> : n}</div>
          {n < 3 && <div className={`h-0.5 w-10 ${step > n ? "bg-[var(--clay-brown)]" : "bg-black/10"}`} />}
        </div>
      ))}
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto">
      <button onClick={() => router.push("/dashboard/simple")} className="inline-flex items-center gap-2 text-sm text-[var(--stone-gray)] hover:text-[var(--clay-brown)] mb-4">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <Card className="p-6 lg:p-8">
        <StepDots />

        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-[var(--earth-dark)]">Who is it for?</h2>
            <div className="flex gap-2">
              <button onClick={() => setClientMode("existing")} className={`flex-1 py-3 rounded-xl text-sm font-semibold ${clientMode === "existing" ? "bg-[var(--clay-brown)] text-white" : "bg-black/5"}`}>Existing client</button>
              <button onClick={() => setClientMode("new")} className={`flex-1 py-3 rounded-xl text-sm font-semibold ${clientMode === "new" ? "bg-[var(--clay-brown)] text-white" : "bg-black/5"}`}>New client</button>
            </div>
            {clientMode === "existing" ? (
              <Field label="Client"><Select value={clientId} onChange={(e) => setClientId(e.target.value)}><option value="">Select client</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.company || c.name}</option>)}</Select></Field>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Name" required><Input value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} /></Field>
                <Field label="Company"><Input value={newClient.company} onChange={(e) => setNewClient({ ...newClient, company: e.target.value })} /></Field>
              </div>
            )}
            <Field label="Project / job name" required><Input value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g. Riverside Estate — New dwelling" /></Field>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[var(--earth-dark)]">What type of work?</h2>
            <div className="grid sm:grid-cols-2 gap-2">
              {STAGE_TEMPLATES.map((t) => (
                <button key={t.id} onClick={() => { setTemplateId(t.id); applyTemplate(t.id); }}
                  className={`p-4 rounded-xl text-left border-2 ${templateId === t.id ? "border-[var(--clay-brown)] bg-[var(--clay-brown)]/5" : "border-black/10"}`}>
                  <p className="font-semibold text-sm text-[var(--earth-dark)]">{t.name}</p>
                  <p className="text-xs text-[var(--stone-gray)] mt-0.5">{t.stages.length} steps</p>
                </button>
              ))}
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--earth-dark)] mb-2">Steps (you can edit)</p>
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
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-[var(--earth-dark)]">Who&apos;s doing the work?</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Draftsman"><Select value={draftsmanId} onChange={(e) => setDraftsmanId(e.target.value)}><option value="">Unassigned</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></Field>
              <Field label="Engineer"><Select value={engineerId} onChange={(e) => setEngineerId(e.target.value)}><option value="">Unassigned</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></Field>
              <Field label="Contract price (R)"><Input type="number" value={contractPrice} onChange={(e) => setContractPrice(e.target.value)} /></Field>
            </div>
            <div className="rounded-xl bg-[var(--sand-light)]/50 p-4 text-sm text-[var(--stone-gray)]">
              <p className="font-semibold text-[var(--earth-dark)] mb-1">Ready to create</p>
              <p>{projectName} · {steps.length} steps · {getTemplate(templateId)?.name}</p>
            </div>
          </div>
        )}

        <div className="flex justify-between mt-8">
          <Button variant="ghost" onClick={() => (step === 1 ? router.push("/dashboard/simple") : setStep(step - 1))}>
            <ArrowLeft className="w-4 h-4" /> {step === 1 ? "Cancel" : "Back"}
          </Button>
          {step < 3 ? (
            <Button onClick={() => setStep(step + 1)} disabled={!canNext}>Next <ArrowRight className="w-4 h-4" /></Button>
          ) : (
            <Button onClick={finish} loading={saving}><Check className="w-4 h-4" /> Create job</Button>
          )}
        </div>
      </Card>
    </div>
  );
}