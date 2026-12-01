"use client";

import { useState } from "react";
import {
  Sparkles, FileText, Zap, ClipboardCheck, ScanText, Calculator, Mic,
  MessageSquare, TrendingUp, ShieldCheck, Megaphone, Copy, AlertTriangle, Link2,
} from "lucide-react";
import { Card, Button, Field, Input, Textarea, Badge, PageHeader } from "@/components/dashboard/ui";
import { runAI, toast } from "@/lib/client";

interface FieldDef { key: string; label: string; type?: "text" | "textarea" | "date"; placeholder?: string; rows?: number; span?: boolean }
interface ToolDef { key: string; name: string; icon: typeof Sparkles; description: string; auto?: boolean; fields: FieldDef[] }

const TOOLS: ToolDef[] = [
  { key: "proposal", name: "Proposal generator", icon: FileText, description: "Turn an enquiry into a professional proposal & scope.", fields: [
    { key: "clientName", label: "Client name" }, { key: "company", label: "Company" }, { key: "email", label: "Email" }, { key: "phone", label: "Phone" },
    { key: "service", label: "Service" }, { key: "projectName", label: "Project name" }, { key: "location", label: "Location" }, { key: "budget", label: "Budget (R)" },
    { key: "message", label: "Client brief / message", type: "textarea", rows: 4, span: true } ] },
  { key: "triage", name: "Enquiry triage", icon: Zap, description: "Score urgency, categorise and draft a reply to an enquiry.", fields: [
    { key: "name", label: "Name" }, { key: "company", label: "Company" }, { key: "email", label: "Email" }, { key: "phone", label: "Phone" },
    { key: "service", label: "Service enquired" }, { key: "message", label: "Enquiry message", type: "textarea", rows: 4, span: true } ] },
  { key: "site_report", name: "Site report writer", icon: ClipboardCheck, description: "Turn rough site notes into a clean report.", fields: [
    { key: "projectName", label: "Project" }, { key: "location", label: "Location" }, { key: "date", label: "Date", type: "date" }, { key: "inspector", label: "Inspector" },
    { key: "weather", label: "Weather" }, { key: "observations", label: "Observations", type: "textarea", rows: 3 }, { key: "notes", label: "Rough notes", type: "textarea", rows: 5, span: true } ] },
  { key: "doc_assistant", name: "Document assistant", icon: ScanText, description: "Summarise & extract key facts from specs, contracts & reports.", fields: [
    { key: "name", label: "Document name" }, { key: "category", label: "Category" }, { key: "text", label: "Document text", type: "textarea", rows: 10, span: true } ] },
  { key: "cost_estimate", name: "Cost & risk estimator", icon: Calculator, description: "Indicative cost breakdown, timeline and risks.", fields: [
    { key: "projectName", label: "Project name" }, { key: "service", label: "Service" }, { key: "location", label: "Location" }, { key: "size", label: "Size / extent" },
    { key: "budget", label: "Client budget (R)" }, { key: "description", label: "Scope / description", type: "textarea", rows: 5, span: true } ] },
  { key: "meeting_notes", name: "Meeting minutes", icon: Mic, description: "Convert raw notes into minutes with action items.", fields: [
    { key: "title", label: "Meeting title" }, { key: "date", label: "Date", type: "date" }, { key: "attendees", label: "Attendees" }, { key: "notes", label: "Raw notes / transcript", type: "textarea", rows: 10, span: true } ] },
  { key: "chatbot", name: "Ask the assistant", icon: MessageSquare, description: "Answers about services, process, ECSA/NHBRC and more.", fields: [
    { key: "message", label: "Your question", type: "textarea", rows: 4, span: true } ] },
  { key: "business_intel", name: "Business intelligence", icon: TrendingUp, description: "Live insights & recommendations from your business data.", auto: true, fields: [] },
  { key: "missing_link", name: "Missing-link checker", icon: Link2, description: "Finds broken workflow steps (e.g. accepted quote with no job card, NHBRC approved but no handover).", auto: true, fields: [] },
  { key: "compliance", name: "Compliance watchdog", icon: ShieldCheck, description: "Upcoming deadlines & registration risks (ECSA/NHBRC).", auto: true, fields: [] },
  { key: "marketing", name: "Marketing engine", icon: Megaphone, description: "Blog post + social caption from a completed project.", fields: [
    { key: "projectName", label: "Project name" }, { key: "clientName", label: "Client" }, { key: "location", label: "Location" }, { key: "service", label: "Service" },
    { key: "highlights", label: "Highlights", type: "textarea", rows: 3 }, { key: "description", label: "Description", type: "textarea", rows: 4, span: true } ] },
];

export default function AIStudioPage() {
  const [active, setActive] = useState(TOOLS[0]);
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const generate = async () => {
    setBusy(true);
    setResult(null);
    try {
      const res = await runAI(active.key, form);
      setResult(res.result);
    } catch (e) {
      toast(e instanceof Error ? e.message : "AI request failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result);
    toast("Copied to clipboard");
  };

  return (
    <div>
      <PageHeader title="AI Studio" subtitle="Your AI copilot — proposals, reports, estimates, insights & more" />
      <div className="grid lg:grid-cols-[280px_1fr] gap-5">
        <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
          {TOOLS.map((t) => (
            <button key={t.key} onClick={() => { setActive(t); setResult(null); }}
              className={`flex items-center gap-3 p-3 rounded-xl text-left whitespace-nowrap lg:whitespace-normal transition-colors ${active.key === t.key ? "bg-[var(--clay-brown)] text-white" : "bg-white border border-black/5 hover:bg-black/[0.02]"}`}>
              <t.icon className={`w-5 h-5 flex-shrink-0 ${active.key === t.key ? "" : "text-[var(--clay-brown)]"}`} />
              <div className="min-w-0"><p className="text-sm font-semibold">{t.name}</p><p className={`text-xs hidden lg:block ${active.key === t.key ? "text-white/70" : "text-[var(--stone-gray)]"}`}>{t.description}</p></div>
            </button>
          ))}
        </div>

        <div>
          <Card className="p-6">
            <div className="flex items-start gap-3 mb-5">
              <div className="w-11 h-11 rounded-xl bg-[var(--clay-brown)]/10 flex items-center justify-center flex-shrink-0"><active.icon className="w-5 h-5 text-[var(--clay-brown)]" /></div>
              <div><h2 className="font-bold text-lg text-[var(--earth-dark)]">{active.name}</h2><p className="text-sm text-[var(--stone-gray)]">{active.description}</p></div>
            </div>
            {active.auto ? (
              <div className="py-6 text-center">
                <p className="text-sm text-[var(--stone-gray)] mb-4">This tool uses your live platform data automatically.</p>
                <Button onClick={generate} loading={busy}><Sparkles className="w-4 h-4" /> Run analysis</Button>
              </div>
            ) : (
              <>
                <div className="grid sm:grid-cols-2 gap-4">
                  {active.fields.map((f) => (
                    <div key={f.key} className={f.span ? "sm:col-span-2" : ""}>
                      <Field label={f.label}>
                        {f.type === "textarea" ? (
                          <Textarea rows={f.rows || 3} placeholder={f.placeholder} value={form[f.key] || ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                        ) : (
                          <Input type={f.type === "date" ? "date" : "text"} placeholder={f.placeholder} value={form[f.key] || ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                        )}
                      </Field>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center gap-3">
                  <Button onClick={generate} loading={busy}><Sparkles className="w-4 h-4" /> Generate</Button>
                  <span className="text-xs text-[var(--stone-gray)]">Powered by OpenRouter AI</span>
                </div>
              </>
            )}
          </Card>

          {result && (
            <Card className="mt-5">
              <div className="flex items-center justify-between px-6 py-4 border-b border-black/5">
                <h3 className="font-bold text-[var(--earth-dark)] flex items-center gap-2"><Sparkles className="w-4 h-4 text-[var(--clay-brown)]" /> Result</h3>
                <Button variant="outline" className="!py-2" onClick={copy}><Copy className="w-4 h-4" /> Copy</Button>
              </div>
              <div className="p-6">
                <div className="flex items-start gap-2 mb-3 p-3 rounded-xl bg-amber-50 text-amber-800 text-xs">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" /> AI output is a draft. A registered engineer must verify all technical and commercial content before use.
                </div>
                <pre className="whitespace-pre-wrap text-sm text-[var(--earth-dark)] leading-relaxed">{result}</pre>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}