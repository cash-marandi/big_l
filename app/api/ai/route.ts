import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser, logActivity } from "@/lib/auth";
import { runTool, callAI, aiEnabled, aiModel, type AITool } from "@/lib/ai";
import { store, type Invoice } from "@/lib/db";
import { apiError, readJson } from "@/lib/server";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

const VALID_TOOLS = [
  "proposal", "triage", "site_report", "doc_assistant", "cost_estimate",
  "meeting_notes", "chatbot", "business_intel", "compliance", "marketing",
  "missing_link",
] as const;

function businessSnapshot() {
  const projects = store.all("projects");
  const jobCards = store.all("jobCards");
  const leads = store.all("leads");
  const invoices = store.all<Invoice>("invoices");
  const quotes = store.all("quotes");
  const drawings = store.all("drawings");
  const clients = store.count("clients");
  const team = store.count("users", (u) => u.role !== "CLIENT");

  const outstanding = invoices.filter((i) => i.status !== "PAID" && i.status !== "VOID").reduce((s, i) => s + (i.total - i.paid), 0);
  const revenue = invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.paid, 0);
  const pipeline = leads.filter((l) => l.status !== "LOST" && l.status !== "WON").reduce((s, l) => s + l.value, 0);

  return {
    summary: `${projects.length} projects, ${jobCards.length} job cards, ${leads.length} leads, ${clients} clients, ${team} team`,
    revenue: formatMoney(revenue),
    outstandingInvoices: formatMoney(outstanding),
    projects: JSON.stringify(projects.map((p) => ({ name: p.name, reference: p.reference, status: p.status, budget: p.budget }))),
    jobCards: JSON.stringify(jobCards.map((j) => ({ number: j.number, title: j.title, projectId: j.projectId, status: j.status, contractPrice: j.contractPrice, quoteId: j.quoteId, depositInvoiceId: j.depositInvoiceId, nhbrcReference: j.nhbrcReference, stages: (() => { try { return JSON.parse(j.stages || "[]"); } catch { return []; } })() }))),
    leads: JSON.stringify(leads.map((l) => ({ name: l.name, status: l.status, value: l.value, service: l.service }))),
    quotes: JSON.stringify(quotes.map((q) => ({ number: q.number, status: q.status, total: q.total, projectId: q.projectId }))),
    drawings: JSON.stringify(drawings.map((d) => ({ number: d.number, jobCardId: d.jobCardId, status: d.status, currentRevision: d.currentRevision }))),
    team: `${team} members`,
    pipeline: JSON.stringify({ pipelineValue: pipeline, invoices: invoices.map((i) => ({ number: i.number, jobCardId: i.jobCardId, status: i.status, total: i.total, paid: i.paid, milestone: i.milestone, dueDate: i.dueDate })) }),
  };
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (!aiEnabled()) {
      return NextResponse.json({ error: "AI is not configured. Add OPENROUTER_API_KEY to .env.local." }, { status: 400 });
    }

    const body = await readJson(req);
    const tool = String(body.tool || "");
    if (!(VALID_TOOLS as readonly string[]).includes(tool)) {
      return NextResponse.json({ error: "Unknown AI tool" }, { status: 400 });
    }

    if (tool === "missing_link") {
      const snap = businessSnapshot();
      const result = await callAI({
        json: true,
        user: `Analyse this engineering business data and find BROKEN LINKS / missing steps in the workflow. Look for: a quote marked ACCEPTED but no job card exists; a job card with no deposit invoice; a deposit paid but job card still PLANNED; drawings stuck FOR_REVIEW; NHBRC approved but no completion/handover; a project with no job cards; overdue invoices; leads WON but never became a project. Return JSON: { "missingLinks": [{"job": "...", "issue": "...", "severity": "HIGH|MEDIUM|LOW"}], "recommendations": ["..."] }.

Data:
${JSON.stringify(snap).slice(0, 12000)}`,
      });
      await logActivity(user.id, "ai.run", "AITool", "missing_link");
      let parsed: unknown = result;
      try { parsed = JSON.parse(result); } catch {}
      return NextResponse.json({ result, parsed, model: aiModel() });
    }

    let payload = (body.payload as Record<string, unknown>) || {};
    if (tool === "business_intel" || tool === "compliance") {
      payload = { ...payload, ...businessSnapshot(), today: new Date().toISOString() };
    }

    const result = await runTool(tool as AITool, payload);
    await logActivity(user.id, "ai.run", "AITool", tool);

    let parsed: unknown = result;
    try { parsed = JSON.parse(result); } catch {}
    return NextResponse.json({ result, parsed, model: aiModel() });
  } catch (e) {
    return apiError(e);
  }
}