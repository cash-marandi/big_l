// AI service layer - talks to OpenRouter (OpenAI-compatible chat API).
// The user provides OPENROUTER_API_KEY in .env.local. Includes model fallback so
// the app keeps working if a free model is retired or rate-limited.

export type AITool =
  | "proposal" | "triage" | "site_report" | "doc_assistant" | "cost_estimate"
  | "meeting_notes" | "chatbot" | "business_intel" | "compliance" | "marketing";

const DEFAULT_MODEL = "google/gemma-4-31b-it:free";

const FALLBACK_MODELS = [
  DEFAULT_MODEL,
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "google/gemma-4-26b-a4b-it:free",
  "baidu/ernie-5.5-flash-preview:free",
  "nvidia/nemotron-3.5-super-vl:free",
];

const SYSTEM_BASE = `You are the AI assistant for Select Group (Pty) Ltd, a consulting civil & structural engineering firm in Nelspruit, Mpumalanga, South Africa (ECSA & NHBRC registered, established 2017). You help staff save time and win work. Be professional, concise, and practical. When producing anything engineering-related, always remind that a registered engineer must verify outputs. Use South African context: ZAR currency, SANS codes, ECSA/NHBRC, provinces Mpumalanga/KZN/Gauteng/Limpopo.`;

export function aiEnabled(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

export function aiModel(): string {
  return process.env.OPENROUTER_MODEL || DEFAULT_MODEL;
}

interface CallOptions {
  system?: string;
  user: string;
  json?: boolean;
  temperature?: number;
}

export async function callAI({ system, user, json = false, temperature = 0.4 }: CallOptions): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured. Add it to .env.local to enable AI features.");
  }

  const override = process.env.OPENROUTER_MODEL;
  const candidates = override ? [override, ...FALLBACK_MODELS.filter((m) => m !== override)] : FALLBACK_MODELS;

  let lastError = "";
  for (const model of candidates) {
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
          "X-Title": "Select Group Platform",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: system || SYSTEM_BASE },
            { role: "user", content: user },
          ],
          temperature,
          ...(json ? { response_format: { type: "json_object" } } : {}),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const content = data?.choices?.[0]?.message?.content;
        if (content) return content as string;
        lastError = "AI returned an empty response.";
        continue;
      }

      const text = await res.text().catch(() => "");
      lastError = `AI request failed (${res.status}): ${text.slice(0, 300)}`;
      // Try the next fallback model on any error (rate limit, retired, etc.).
      continue;
    } catch (e) {
      lastError = e instanceof Error ? e.message : "AI request failed";
      continue;
    }
  }
  throw new Error(lastError || "All AI models failed. Please try again shortly.");
}

/* ----------------------------- Prompt builders ----------------------------- */

function p(data: Record<string, unknown>, keys: string[]): string {
  return keys
    .map((k) => {
      const v = data[k];
      return v !== undefined && v !== null && v !== "" ? `- ${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}` : null;
    })
    .filter(Boolean)
    .join("\n");
}

export async function runTool(tool: AITool, payload: Record<string, unknown>): Promise<string> {
  switch (tool) {
    case "proposal": {
      const user = `Draft a professional engineering proposal/quotation covering letter and scope for the following client enquiry. Include: a warm opening, understanding of the brief, proposed scope of services, deliverables, assumptions, indicative timeline, next steps, and a professional closing. Keep fee amounts as placeholders like [FEE] where unknown.

Client / project details:
${p(payload, ["clientName", "company", "email", "phone", "service", "projectName", "location", "budget", "message", "description", "notes"])}`;
      return callAI({ user });
    }
    case "triage": {
      const user = `Analyse this incoming engineering enquiry and return JSON with fields: urgency (HIGH/MEDIUM/LOW), category (best-fit service), summary (1 sentence), suggestedResponse (a short, friendly reply), suggestedAssignee role, and budgetBand (estimate in ZAR if possible).

Enquiry:
${p(payload, ["name", "company", "email", "phone", "service", "message"])}`;
      return callAI({ user, json: true });
    }
    case "site_report": {
      const user = `Compile a site inspection report from an engineer's rough notes and observations. Produce: header (project, date, inspector, location/weather), executive summary, observations grouped by category with status (OK / ISSUE / ACTION REQUIRED), risks, and recommendations. Do not invent facts.

Details:
${p(payload, ["projectName", "location", "date", "inspector", "weather", "notes", "observations"])}`;
      return callAI({ user });
    }
    case "doc_assistant": {
      const user = `Summarise the following document/text, extract key facts (parties, dates, values, obligations, technical specs), flag risks or missing items, and list SANS code / compliance references. Use headings.

Document:
${p(payload, ["name", "category", "text", "content"])}`;
      return callAI({ user });
    }
    case "cost_estimate": {
      const user = `Estimate project cost and risks for this civil/structural project. Provide a cost breakdown by category (design, site work, materials, professional fees, contingency) in ZAR, an estimated timeline with phases, key cost risks, and assumptions. Label all figures as indicative and to be verified.

Project:
${p(payload, ["projectName", "service", "location", "size", "scope", "budget", "startDate", "description"])}`;
      return callAI({ user });
    }
    case "meeting_notes": {
      const user = `Convert these raw meeting/site notes into professional minutes: attendees, agenda, discussion summary, decisions, and action items in a table (action, owner, due date). Use placeholders if unclear. Do not fabricate.

Notes:
${p(payload, ["title", "date", "attendees", "notes", "transcript"])}`;
      return callAI({ user });
    }
    case "chatbot": {
      const system = `${SYSTEM_BASE}\nYou are the website & staff help assistant. Answer questions about Select Group's services, process, ECSA/NHBRC registration, and general civil/structural engineering at a high level. For anything requiring professional judgement, advise consulting a registered engineer. Keep answers short and helpful.`;
      const user = String(payload.message || payload.question || "");
      return callAI({ system, user, temperature: 0.5 });
    }
    case "business_intel": {
      const user = `Act as a business analyst for Select Group. Using the data below, provide: key insights, cash-flow observations, most/least profitable service lines, pipeline health, risks, and 5 concrete recommended actions to make more money and save time. Return JSON with fields: insights (array), recommendations (array), cashFlow (string), pipeline (string).

Business data:
${p(payload, ["summary", "revenue", "outstandingInvoices", "projects", "leads", "quotes", "team", "notes"])}`;
      return callAI({ user, json: true });
    }
    case "compliance": {
      const user = `Act as a compliance watchdog for a South African civil/structural engineering firm. From the register/notes below, identify upcoming deadlines, expiring registrations/certificates (ECSA, NHBRC), and compliance risks. Return JSON with fields: deadlines (array of {item, date, severity}), risks (array), actions (array).

Register / notes:
${p(payload, ["registrations", "certificates", "notes", "today"])}`;
      return callAI({ user, json: true });
    }
    case "marketing": {
      const user = `Write an engaging news/blog post and a short social caption about this completed engineering project for Select Group's website. Professional but warm, highlight value to the client/community, include a call to action. Provide a headline, article body, and social caption with hashtags.

Project:
${p(payload, ["projectName", "clientName", "location", "service", "description", "completedDate", "highlights"])}`;
      return callAI({ user });
    }
    default:
      throw new Error(`Unknown AI tool: ${tool}`);
  }
}

export { SYSTEM_BASE };