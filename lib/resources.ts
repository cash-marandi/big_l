import {
  store,
  type User,
  type Project,
  type Lead,
  type Invoice,
  type Client,
  type ShareLink,
  type JobCard,
  type Drawing,
  type ChangeOrder,
  type RFI,
} from "@/lib/db";
import { randomUUID } from "crypto";
import {
  requireUser,
  requireAdmin,
  logActivity,
  hashPassword,
  type Role,
} from "@/lib/auth";
import { notifyAdmins, notifyProjectManager, notify } from "@/lib/notify";
import { toNumber, toDate, toBool, str } from "@/lib/utils";
import { can, dataScope } from "@/lib/permissions";

type AnyUser = Awaited<ReturnType<typeof requireUser>>;

interface Ctx {
  user: AnyUser;
  params: URLSearchParams;
  body: Record<string, unknown>;
}

export interface ResourceHandlers {
  list?: (ctx: Ctx) => Promise<unknown> | unknown;
  get?: (id: string, ctx: Ctx) => Promise<unknown> | unknown;
  create?: (ctx: Ctx) => Promise<unknown> | unknown;
  update?: (id: string, ctx: Ctx) => Promise<unknown> | unknown;
  remove?: (id: string, ctx: Ctx) => Promise<unknown> | unknown;
}

/* -------------------------------- Helpers --------------------------------- */

function iso(value: unknown): string | undefined {
  const d = toDate(value);
  return d ? d.toISOString() : undefined;
}

function parseItems(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return raw.map((it) => {
    const o = it as Record<string, unknown>;
    const quantity = toNumber(o.quantity, 1);
    const unitPrice = toNumber(o.unitPrice, 0);
    return {
      description: String(o.description ?? ""),
      quantity,
      unitPrice,
      total: Math.round(quantity * unitPrice * 100) / 100,
    };
  });
}

function totals(subtotal: number, taxRatePct: number) {
  const tax = Math.round(subtotal * taxRatePct) / 100;
  return { subtotal, tax, total: Math.round((subtotal + tax) * 100) / 100 };
}

function userRef(userId?: string | null) {
  if (!userId) return null;
  const u = store.get<User>("users", userId);
  return u ? { id: u.id, name: u.name, role: u.role } : null;
}

function clientRef(clientId?: string | null) {
  if (!clientId) return null;
  const c = store.get("clients", clientId);
  return c ? { id: c.id, name: c.name, company: c.company } : null;
}

function decorateLead(l: Lead) {
  return { ...l, assignee: userRef(l.assignedTo) };
}

function decorateProject(p: Project) {
  return {
    ...p,
    client: clientRef(p.clientId),
    manager: userRef(p.managerId),
    _count: {
      tasks: store.count("tasks", (t) => t.projectId === p.id),
      documents: store.count("documents", (d) => d.projectId === p.id),
      inspections: store.count("inspections", (i) => i.projectId === p.id),
      jobCards: store.count("jobCards", (j) => j.projectId === p.id),
    },
  };
}

function decorateInvoice(i: Invoice) {
  return {
    ...i,
    client: clientRef(i.clientId),
    items: store.find("invoiceItems", (it) => it.invoiceId === i.id),
    payments: store.find("payments", (p) => p.invoiceId === i.id),
  };
}

function decorateQuote(q: any) {
  return {
    ...q,
    client: clientRef(q.clientId),
    items: store.find("quoteItems", (it) => it.quoteId === q.id),
  };
}

function decorateInspection(insp: any) {
  return {
    ...insp,
    project: (() => {
      const p = store.get<Project>("projects", insp.projectId);
      return p ? { id: p.id, name: p.name } : null;
    })(),
    inspector: userRef(insp.inspectorId),
    items: store.find("inspectionItems", (it) => it.inspectionId === insp.id),
  };
}

function parseStages(raw: unknown): any[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }
  return [];
}

function decorateJobCard(jc: JobCard) {
  return {
    ...jc,
    stages: parseStages(jc.stages),
    client: clientRef(jc.clientId),
    draftsman: userRef(jc.draftsmanId),
    engineer: userRef(jc.engineerId),
    manager: userRef(jc.managerId),
    project: (() => {
      const p = store.get<Project>("projects", jc.projectId);
      return p ? { id: p.id, name: p.name, reference: p.reference } : null;
    })(),
  };
}

// Projects the user may access (null = all).
function accessibleProjectIds(user: AnyUser): Set<string> | null {
  if (dataScope(user) === "ALL") return null;
  const ids = new Set<string>();
  for (const p of store.all<Project>("projects")) {
    if (p.managerId === user.id) ids.add(p.id);
  }
  for (const jc of store.all<JobCard>("jobCards")) {
    if (jc.draftsmanId === user.id || jc.engineerId === user.id || jc.managerId === user.id) {
      ids.add(jc.projectId);
    }
  }
  for (const t of store.all("tasks")) {
    if (t.assigneeId === user.id) ids.add(t.projectId);
  }
  return ids;
}

function canAccessProject(user: AnyUser, projectId: string): boolean {
  const ids = accessibleProjectIds(user);
  return ids === null || ids.has(projectId);
}

/* --------------------------- Lead <-> Client ------------------------------ */

function ensureClientForLead(lead: Lead): Client {
  if (lead.clientId) {
    const existing = store.get<Client>("clients", lead.clientId);
    if (existing) return existing;
  }
  if (lead.email) {
    const byEmail = store.findOne<Client>(
      "clients",
      (c) => !!c.email && c.email.toLowerCase() === lead.email!.toLowerCase()
    );
    if (byEmail) {
      store.update("leads", lead.id, { clientId: byEmail.id });
      return byEmail;
    }
  }
  const client = store.insert<Client>("clients", {
    name: lead.name,
    company: lead.company ?? null,
    email: lead.email ?? null,
    phone: lead.phone ?? null,
    address: null,
    notes: lead.notes ?? null,
    updatedAt: new Date().toISOString(),
  });
  store.update("leads", lead.id, { clientId: client.id });
  return client;
}

export function backfillLeadClients(): void {
  try {
    for (const lead of store.all<Lead>("leads")) {
      if (!lead.clientId || !store.get("clients", lead.clientId)) {
        ensureClientForLead(lead);
      }
    }
  } catch {
    /* ignore */
  }
}

function addActivity(user: AnyUser, projectId: string, type: string, message: string, jobCardId?: string | null) {
  try {
    store.insert("projectActivity", {
      projectId,
      jobCardId: jobCardId ?? null,
      userId: user.id,
      type,
      message,
    });
  } catch {
    /* ignore */
  }
}

/* ========================================================================== */
/*                                   LEADS                                    */
/* ========================================================================== */

const leads: ResourceHandlers = {
  list: ({ user }) => {
    if (!can(user, "leads")) return [];
    return store.all<Lead>("leads").map(decorateLead);
  },
  get: (id) => {
    const lead = store.get<Lead>("leads", id);
    return lead ? decorateLead(lead) : null;
  },
  create: ({ user, body }) => {
    if (!can(user, "leads")) throw new Error("Not allowed");
    const lead = store.insert<Lead>("leads", {
      name: str(body.name) || "Unknown",
      company: str(body.company) ?? null,
      email: str(body.email) ?? null,
      phone: str(body.phone) ?? null,
      service: str(body.service) ?? null,
      message: str(body.message) ?? null,
      source: str(body.source) || "Manual",
      status: "NEW",
      value: toNumber(body.value),
      assignedTo: str(body.assignedTo) || user.id,
      clientId: str(body.clientId) ?? null,
      notes: str(body.notes) ?? null,
      updatedAt: new Date().toISOString(),
    });
    notifyAdmins("New lead captured", `${lead.name} - ${lead.service || "General enquiry"}`, "LEAD", "/dashboard/leads");
    logActivity(user.id, "lead.create", "Lead", lead.id);
    ensureClientForLead(lead);
    const fresh = store.get<Lead>("leads", lead.id) || lead;
    return decorateLead(fresh);
  },
  update: (id, { user, body }) => {
    const prev = store.get<Lead>("leads", id);
    if (!prev) return null;
    const lead = store.update<Lead>("leads", id, {
      name: str(body.name),
      company: str(body.company),
      email: str(body.email),
      phone: str(body.phone),
      service: str(body.service),
      message: str(body.message),
      status: str(body.status),
      value: body.value !== undefined ? toNumber(body.value, prev.value) : undefined,
      assignedTo: str(body.assignedTo),
      notes: str(body.notes),
    });
    if (prev.status !== lead?.status && lead?.status === "WON") {
      notifyAdmins("Lead won", `${lead.name} moved to WON`, "LEAD", "/dashboard/leads");
    }
    logActivity(user.id, "lead.update", "Lead", id);
    if (lead) ensureClientForLead(lead);
    const fresh = store.get<Lead>("leads", id) || lead!;
    return decorateLead(fresh);
  },
  remove: (id, { user }) => {
    store.remove("leads", id);
    logActivity(user.id, "lead.delete", "Lead", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                  PROJECTS                                  */
/* ========================================================================== */

const projects: ResourceHandlers = {
  list: ({ user }) => {
    const ids = accessibleProjectIds(user);
    let items = store.all<Project>("projects");
    if (ids) items = items.filter((p) => ids.has(p.id));
    return items.map(decorateProject);
  },
  get: (id, { user }) => {
    const p = store.get<Project>("projects", id);
    if (!p) return null;
    if (!canAccessProject(user, id)) return null;
    const jobCards = store.find<JobCard>("jobCards", (j) => j.projectId === id);
    return {
      ...decorateProject(p),
      jobCards: jobCards.map(decorateJobCard),
      tasks: store.find("tasks", (t) => t.projectId === id && !t.jobCardId).map((t) => ({ ...t, assignee: userRef(t.assigneeId) })),
      documents: store.find("documents", (d) => d.projectId === id).map((d) => ({ ...d, uploadedBy: userRef(d.uploadedBy) })),
      inspections: store.find("inspections", (i) => i.projectId === id).map(decorateInspection),
      activity: store.find("projectActivity", (a) => a.projectId === id).slice(0, 50),
    };
  },
  create: ({ body, user }) => {
    if (!can(user, "projects")) throw new Error("Not allowed");
    const existing = store.all<Project>("projects").map((p) => p.reference);
    const ref = "PRJ-" + new Date().getFullYear() + "-" + String(existing.length + 1).padStart(4, "0");
    const project = store.insert<Project>("projects", {
      name: str(body.name) || "Untitled Project",
      reference: ref,
      clientId: str(body.clientId) ?? null,
      description: str(body.description) ?? null,
      type: str(body.type) ?? null,
      status: str(body.status) || "INQUIRY",
      budget: toNumber(body.budget),
      location: str(body.location) ?? null,
      startDate: iso(body.startDate) ?? null,
      dueDate: iso(body.dueDate) ?? null,
      progress: 0,
      managerId: str(body.managerId) || user.id,
      updatedAt: new Date().toISOString(),
    });
    logActivity(user.id, "project.create", "Project", project.id);
    addActivity(user, project.id, "CREATE", `Project created: ${project.name}`);
    return decorateProject(project);
  },
  update: (id, { body, user }) => {
    const project = store.update<Project>("projects", id, {
      name: str(body.name),
      clientId: body.clientId === "" ? null : str(body.clientId),
      description: str(body.description),
      type: str(body.type),
      status: str(body.status),
      budget: body.budget !== undefined ? toNumber(body.budget) : undefined,
      location: str(body.location),
      startDate: body.startDate !== undefined ? iso(body.startDate) ?? null : undefined,
      dueDate: body.dueDate !== undefined ? iso(body.dueDate) ?? null : undefined,
      progress: body.progress !== undefined ? Math.min(100, Math.max(0, toNumber(body.progress))) : undefined,
      managerId: str(body.managerId),
    });
    logActivity(user.id, "project.update", "Project", id);
    return project ? decorateProject(project) : null;
  },
  remove: (id, { user }) => {
    store.remove("projects", id);
    store.removeWhere("tasks", (t) => t.projectId === id);
    store.removeWhere("documents", (d) => d.projectId === id);
    store.removeWhere("inspections", (i) => i.projectId === id);
    store.removeWhere("jobCards", (j) => j.projectId === id);
    logActivity(user.id, "project.delete", "Project", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                  JOB CARDS                                 */
/* ========================================================================== */

function nextJobCardNumber(): string {
  const year = new Date().getFullYear();
  const re = new RegExp(`^JC-${year}-(\\d+)$`);
  let max = 0;
  for (const jc of store.all<JobCard>("jobCards")) {
    const m = jc.number.match(re);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `JC-${year}-${String(max + 1).padStart(4, "0")}`;
}

const jobCards: ResourceHandlers = {
  list: ({ user }) => {
    const ids = accessibleProjectIds(user);
    let items = store.all<JobCard>("jobCards");
    if (ids) items = items.filter((j) => ids.has(j.projectId));
    return items.map(decorateJobCard);
  },
  get: (id, { user }) => {
    const jc = store.get<JobCard>("jobCards", id);
    if (!jc || !canAccessProject(user, jc.projectId)) return null;
    const drawings = store.find<Drawing>("drawings", (d) => d.jobCardId === id);
    return {
      ...decorateJobCard(jc),
      tasks: store.find("tasks", (t) => t.jobCardId === id).map((t) => ({ ...t, assignee: userRef(t.assigneeId) })),
      documents: store.find("documents", (d) => d.jobCardId === id).map((d) => ({ ...d, uploader: userRef(d.uploadedBy) })),
      drawings: drawings.map((d) => {
        let revs: any[] = [];
        try { revs = JSON.parse(d.revisions || "[]"); } catch {}
        return { ...d, revisions: revs };
      }),
      changeOrders: store.find("changeOrders", (c) => c.jobCardId === id),
      rfis: store.find("rfis", (r) => r.jobCardId === id),
      invoices: store.find("invoices", (i) => i.jobCardId === id).map(decorateInvoice),
      activity: store.find("projectActivity", (a) => a.jobCardId === id).slice(0, 50),
    };
  },
  create: ({ body, user }) => {
    if (!can(user, "projects")) throw new Error("Not allowed");
    const projectId = str(body.projectId);
    if (!projectId) throw new Error("projectId is required");
    const stages = Array.isArray(body.stages)
      ? body.stages
      : parseStages(body.stages);
    const jc = store.insert<JobCard>("jobCards", {
      number: str(body.number) || nextJobCardNumber(),
      projectId,
      clientId: str(body.clientId) ?? null,
      quoteId: str(body.quoteId) ?? null,
      title: str(body.title) || "Job Card",
      type: str(body.type) || "STRUCTURAL_DESIGN",
      status: str(body.status) || "PLANNED",
      stages: JSON.stringify(stages),
      contractPrice: toNumber(body.contractPrice),
      draftsmanId: str(body.draftsmanId) ?? null,
      engineerId: str(body.engineerId) ?? null,
      managerId: str(body.managerId) || user.id,
      startDate: iso(body.startDate) ?? null,
      dueDate: iso(body.dueDate) ?? null,
      progress: 0,
      updatedAt: new Date().toISOString(),
    });
    logActivity(user.id, "jobcard.create", "JobCard", jc.id);
    addActivity(user, projectId, "JOB_CARD", `Job card created: ${jc.title}`, jc.id);
    return decorateJobCard(jc);
  },
  update: (id, { body, user }) => {
    const patch: Record<string, unknown> = {
      title: str(body.title),
      type: str(body.type),
      status: str(body.status),
      contractPrice: body.contractPrice !== undefined ? toNumber(body.contractPrice) : undefined,
      draftsmanId: body.draftsmanId === "" ? null : str(body.draftsmanId),
      engineerId: body.engineerId === "" ? null : str(body.engineerId),
      managerId: str(body.managerId),
      nhbrcReference: str(body.nhbrcReference),
      startDate: body.startDate !== undefined ? iso(body.startDate) ?? null : undefined,
      dueDate: body.dueDate !== undefined ? iso(body.dueDate) ?? null : undefined,
    };
    if (body.stages !== undefined) {
      patch.stages = JSON.stringify(Array.isArray(body.stages) ? body.stages : parseStages(body.stages));
    }
    const jc = store.update<JobCard>("jobCards", id, patch);
    logActivity(user.id, "jobcard.update", "JobCard", id);
    return jc ? decorateJobCard(jc) : null;
  },
  remove: (id) => {
    store.remove("jobCards", id);
    store.removeWhere("drawings", (d) => d.jobCardId === id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                   TASKS                                    */
/* ========================================================================== */

const tasks: ResourceHandlers = {
  list: ({ user }) => {
    const ids = accessibleProjectIds(user);
    let items = store.all("tasks");
    if (ids) items = items.filter((t) => ids.has(t.projectId));
    return items.map((t) => ({
      ...t,
      project: (() => { const p = store.get<Project>("projects", t.projectId); return p ? { id: p.id, name: p.name } : null; })(),
      assignee: userRef(t.assigneeId),
    }));
  },
  get: (id) => store.get("tasks", id) ?? null,
  create: ({ body, user }) => {
    const projectId = str(body.projectId);
    if (!projectId) throw new Error("projectId is required");
    const task = store.insert("tasks", {
      projectId,
      jobCardId: str(body.jobCardId) ?? null,
      title: str(body.title) || "Untitled task",
      description: str(body.description) ?? null,
      status: str(body.status) || "TODO",
      priority: str(body.priority) || "MEDIUM",
      assigneeId: str(body.assigneeId) ?? null,
      dueDate: iso(body.dueDate) ?? null,
      updatedAt: new Date().toISOString(),
    });
    notify(task.assigneeId, "Task assigned", task.title, "TASK", `/dashboard/projects/${projectId}`);
    logActivity(user.id, "task.create", "Task", task.id);
    return task;
  },
  update: (id, { body, user }) => {
    const task = store.update("tasks", id, {
      title: str(body.title),
      description: str(body.description),
      status: str(body.status),
      priority: str(body.priority),
      assigneeId: body.assigneeId === "" ? null : str(body.assigneeId),
      dueDate: body.dueDate !== undefined ? iso(body.dueDate) ?? null : undefined,
    });
    logActivity(user.id, "task.update", "Task", id);
    return task;
  },
  remove: (id) => {
    store.remove("tasks", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                   QUOTES                                   */
/* ========================================================================== */

const quotes: ResourceHandlers = {
  list: ({ user }) => (can(user, "quotes") ? store.all("quotes").map(decorateQuote) : []),
  get: (id) => {
    const q = store.get("quotes", id);
    if (!q) return null;
    const p = store.get<Project>("projects", q.projectId || "");
    return { ...decorateQuote(q), project: p ?? null };
  },
  create: ({ body, user }) => {
    if (!can(user, "quotes")) throw new Error("Not allowed");
    const items = parseItems(body.items);
    const subtotal = items.reduce((s, i) => s + i.total, 0);
    const t = totals(subtotal, toNumber(body.taxRate, 15));
    const number = str(body.number) || nextNumberSync("QT", store.all("quotes").map((q) => q.number));
    const quote = store.insert("quotes", {
      number,
      title: str(body.title) || "Quotation",
      clientId: str(body.clientId) ?? null,
      projectId: str(body.projectId) ?? null,
      status: str(body.status) || "DRAFT",
      subtotal: t.subtotal,
      tax: t.tax,
      total: t.total,
      notes: str(body.notes) ?? null,
      validUntil: iso(body.validUntil) ?? null,
      updatedAt: new Date().toISOString(),
    });
    if (items.length) store.insertMany("quoteItems", items.map((i) => ({ ...i, quoteId: quote.id })));
    logActivity(user.id, "quote.create", "Quote", quote.id);
    return decorateQuote(quote);
  },
  update: (id, { body, user }) => {
    const patch: Record<string, unknown> = {
      title: str(body.title),
      clientId: body.clientId === "" ? null : str(body.clientId),
      status: str(body.status),
      notes: str(body.notes),
      validUntil: body.validUntil !== undefined ? iso(body.validUntil) ?? null : undefined,
    };
    if (body.items !== undefined) {
      const items = parseItems(body.items);
      const subtotal = items.reduce((s, i) => s + i.total, 0);
      const t = totals(subtotal, toNumber(body.taxRate, 15));
      Object.assign(patch, { subtotal: t.subtotal, tax: t.tax, total: t.total });
      store.removeWhere("quoteItems", (it) => it.quoteId === id);
      if (items.length) store.insertMany("quoteItems", items.map((i) => ({ ...i, quoteId: id })));
    }
    const quote = store.update("quotes", id, patch);
    logActivity(user.id, "quote.update", "Quote", id);
    return quote ? decorateQuote(quote) : null;
  },
  remove: (id) => {
    store.remove("quotes", id);
    store.removeWhere("quoteItems", (it) => it.quoteId === id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                  INVOICES                                  */
/* ========================================================================== */

function recomputeInvoice(invoiceId: string) {
  const inv = store.get<Invoice>("invoices", invoiceId);
  if (!inv) return;
  const payments = store.find("payments", (p) => p.invoiceId === invoiceId);
  const paid = payments.reduce((s, p) => s + p.amount, 0);
  let status = inv.status;
  if (paid >= inv.total && inv.total > 0) status = "PAID";
  else if (inv.status !== "DRAFT" && inv.status !== "VOID") {
    status = inv.dueDate && new Date(inv.dueDate).getTime() < Date.now() ? "OVERDUE" : "SENT";
  }
  store.update("invoices", invoiceId, { paid, status });
}

const invoices: ResourceHandlers = {
  list: ({ user }) => {
    if (!can(user, "invoices")) return [];
    let items = store.all<Invoice>("invoices");
    const ids = accessibleProjectIds(user);
    if (ids) items = items.filter((i) => !i.projectId || ids.has(i.projectId));
    return items.map(decorateInvoice);
  },
  get: (id, { user }) => {
    const inv = store.get<Invoice>("invoices", id);
    if (!inv) return null;
    if (user.role === "CLIENT" && inv.clientId !== user.clientId) return null;
    const p = store.get<Project>("projects", inv.projectId || "");
    return { ...decorateInvoice(inv), project: p ?? null };
  },
  create: ({ body, user }) => {
    if (!can(user, "invoices")) throw new Error("Not allowed");
    const items = parseItems(body.items);
    const subtotal = items.reduce((s, i) => s + i.total, 0);
    const t = totals(subtotal, toNumber(body.taxRate, 15));
    const number = str(body.number) || nextNumberSync("INV", store.all("invoices").map((i) => i.number));
    const invoice = store.insert<Invoice>("invoices", {
      number,
      title: str(body.title) || "Invoice",
      clientId: str(body.clientId) ?? null,
      projectId: str(body.projectId) ?? null,
      jobCardId: str(body.jobCardId) ?? null,
      quoteId: str(body.quoteId) ?? null,
      milestone: str(body.milestone) ?? null,
      status: str(body.status) || "DRAFT",
      issueDate: iso(body.issueDate) || new Date().toISOString(),
      dueDate: iso(body.dueDate) ?? null,
      subtotal: t.subtotal,
      tax: t.tax,
      total: t.total,
      paid: 0,
      notes: str(body.notes) ?? null,
      updatedAt: new Date().toISOString(),
    });
    if (items.length) store.insertMany("invoiceItems", items.map((i) => ({ ...i, invoiceId: invoice.id })));
    logActivity(user.id, "invoice.create", "Invoice", invoice.id);
    if (invoice.projectId) addActivity(user, invoice.projectId, "INVOICE", `Invoice ${invoice.number} created`, invoice.jobCardId);
    return decorateInvoice(invoice);
  },
  update: (id, { body, user }) => {
    const patch: Record<string, unknown> = {
      title: str(body.title),
      clientId: body.clientId === "" ? null : str(body.clientId),
      status: str(body.status),
      notes: str(body.notes),
      dueDate: body.dueDate !== undefined ? iso(body.dueDate) ?? null : undefined,
      milestone: str(body.milestone),
    };
    if (body.items !== undefined) {
      const items = parseItems(body.items);
      const subtotal = items.reduce((s, i) => s + i.total, 0);
      const t = totals(subtotal, toNumber(body.taxRate, 15));
      Object.assign(patch, { subtotal: t.subtotal, tax: t.tax, total: t.total });
      store.removeWhere("invoiceItems", (it) => it.invoiceId === id);
      if (items.length) store.insertMany("invoiceItems", items.map((i) => ({ ...i, invoiceId: id })));
    }
    const invoice = store.update("invoices", id, patch);
    recomputeInvoice(id);
    logActivity(user.id, "invoice.update", "Invoice", id);
    const fresh = store.get<Invoice>("invoices", id);
    return fresh ? decorateInvoice(fresh) : null;
  },
  remove: (id) => {
    store.remove("invoices", id);
    store.removeWhere("invoiceItems", (it) => it.invoiceId === id);
    store.removeWhere("payments", (p) => p.invoiceId === id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                  PAYMENTS                                  */
/* ========================================================================== */

const payments: ResourceHandlers = {
  list: () =>
    store.all("payments").map((p) => {
      const inv = store.get<Invoice>("invoices", p.invoiceId);
      return { ...p, invoice: inv ? { id: inv.id, number: inv.number } : null };
    }),
  create: ({ body, user }) => {
    const invoiceId = str(body.invoiceId);
    if (!invoiceId) throw new Error("invoiceId is required");
    const payment = store.insert("payments", {
      invoiceId,
      amount: toNumber(body.amount),
      method: str(body.method) || "EFT",
      reference: str(body.reference) ?? null,
      note: str(body.note) ?? null,
      paidAt: iso(body.paidAt) || new Date().toISOString(),
    });
    recomputeInvoice(invoiceId);
    const inv = store.get<Invoice>("invoices", invoiceId);
    if (inv?.projectId) addActivity(user, inv.projectId, "PAYMENT", `Payment of ${payment.amount} received for ${inv.number}`, inv.jobCardId);
    logActivity(user.id, "payment.create", "Payment", payment.id);
    return payment;
  },
  remove: (id) => {
    const payment = store.get("payments", id);
    store.remove("payments", id);
    if (payment) recomputeInvoice(payment.invoiceId);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                  CLIENTS                                   */
/* ========================================================================== */

const clients: ResourceHandlers = {
  list: ({ user }) => {
    if (!can(user, "clients")) return [];
    return store.all("clients").map((c) => ({
      ...c,
      _count: {
        projects: store.count("projects", (p) => p.clientId === c.id),
        quotes: store.count("quotes", (q) => q.clientId === c.id),
        invoices: store.count("invoices", (i) => i.clientId === c.id),
      },
    }));
  },
  get: (id) => {
    const c = store.get("clients", id);
    if (!c) return null;
    return {
      ...c,
      projects: store.find("projects", (p) => p.clientId === id),
      quotes: store.find("quotes", (q) => q.clientId === id),
      invoices: store.find("invoices", (i) => i.clientId === id),
    };
  },
  create: ({ user, body }) => {
    const client = store.insert("clients", {
      name: str(body.name) || "New Client",
      company: str(body.company) ?? null,
      email: str(body.email) ?? null,
      phone: str(body.phone) ?? null,
      address: str(body.address) ?? null,
      notes: str(body.notes) ?? null,
      updatedAt: new Date().toISOString(),
    });
    logActivity(user.id, "client.create", "Client", client.id);
    return client;
  },
  update: (id, { user, body }) => {
    const client = store.update("clients", id, {
      name: str(body.name),
      company: str(body.company),
      email: str(body.email),
      phone: str(body.phone),
      address: str(body.address),
      notes: str(body.notes),
    });
    logActivity(user.id, "client.update", "Client", id);
    return client;
  },
  remove: (id) => {
    store.remove("clients", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                 DOCUMENTS                                  */
/* ========================================================================== */

const documents: ResourceHandlers = {
  list: ({ user }) => {
    let items = store.all("documents");
    const ids = accessibleProjectIds(user);
    if (ids) items = items.filter((d) => !d.projectId || ids.has(d.projectId));
    return items.map((d) => ({
      ...d,
      project: (() => { const p = store.get<Project>("projects", d.projectId || ""); return p ? { id: p.id, name: p.name } : null; })(),
    }));
  },
  get: (id) => store.get("documents", id) ?? null,
  create: ({ user, body }) => {
    const doc = store.insert("documents", {
      name: str(body.name) || "Document",
      category: str(body.category) || "General",
      projectId: str(body.projectId) ?? null,
      jobCardId: str(body.jobCardId) ?? null,
      clientId: str(body.clientId) ?? null,
      purpose: str(body.purpose) || "REFERENCE",
      audience: str(body.audience) || "INTERNAL",
      mimeType: str(body.mimeType) ?? null,
      size: toNumber(body.size),
      path: str(body.path) || "",
      version: 1,
      uploadedBy: user.id,
    });
    logActivity(user.id, "document.create", "Document", doc.id);
    return doc;
  },
  update: (id, { body }) =>
    store.update("documents", id, {
      name: str(body.name),
      category: str(body.category),
      purpose: str(body.purpose),
      projectId: body.projectId === "" ? null : str(body.projectId),
    }),
  remove: (id) => {
    store.remove("documents", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                INSPECTIONS                                 */
/* ========================================================================== */

const inspections: ResourceHandlers = {
  list: ({ user }) => {
    const ids = accessibleProjectIds(user);
    let items = store.all("inspections");
    if (ids) items = items.filter((i) => ids.has(i.projectId));
    return items.map(decorateInspection);
  },
  get: (id) => {
    const insp = store.get("inspections", id);
    return insp ? decorateInspection(insp) : null;
  },
  create: ({ user, body }) => {
    const projectId = str(body.projectId);
    if (!projectId) throw new Error("projectId is required");
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const insp = store.insert("inspections", {
      projectId,
      title: str(body.title) || "Site Inspection",
      date: iso(body.date) || new Date().toISOString(),
      inspectorId: str(body.inspectorId) || user.id,
      location: str(body.location) ?? null,
      latitude: body.latitude !== undefined && body.latitude !== "" ? toNumber(body.latitude) : null,
      longitude: body.longitude !== undefined && body.longitude !== "" ? toNumber(body.longitude) : null,
      weather: str(body.weather) ?? null,
      summary: str(body.summary) ?? null,
      status: str(body.status) || "DRAFT",
      updatedAt: new Date().toISOString(),
    });
    const items = rawItems.map((it) => {
      const o = it as Record<string, unknown>;
      return {
        inspectionId: insp.id,
        category: String(o.category || "General"),
        description: String(o.description || ""),
        status: String(o.status || "OK"),
        photoPaths: o.photoPaths ? JSON.stringify(o.photoPaths) : null,
      };
    });
    if (items.length) store.insertMany("inspectionItems", items);
    logActivity(user.id, "inspection.create", "Inspection", insp.id);
    addActivity(user, projectId, "INSPECTION", `Inspection: ${insp.title}`);
    return decorateInspection(insp);
  },
  update: (id, { body }) => {
    const patch: Record<string, unknown> = {
      title: str(body.title),
      location: str(body.location),
      weather: str(body.weather),
      summary: str(body.summary),
      status: str(body.status),
    };
    if (body.items !== undefined) {
      store.removeWhere("inspectionItems", (it) => it.inspectionId === id);
      const rawItems = Array.isArray(body.items) ? body.items : [];
      if (rawItems.length) {
        store.insertMany("inspectionItems", rawItems.map((it) => {
          const o = it as Record<string, unknown>;
          return {
            inspectionId: id,
            category: String(o.category || "General"),
            description: String(o.description || ""),
            status: String(o.status || "OK"),
            photoPaths: o.photoPaths ? JSON.stringify(o.photoPaths) : null,
          };
        }));
      }
    }
    const insp = store.update("inspections", id, patch);
    return insp ? decorateInspection(insp) : null;
  },
  remove: (id) => {
    store.remove("inspections", id);
    store.removeWhere("inspectionItems", (it) => it.inspectionId === id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                   USERS                                    */
/* ========================================================================== */

function stripPassword(u: User) {
  const { passwordHash: _p, ...safe } = u;
  return safe;
}

const users: ResourceHandlers = {
  list: async () => {
    await requireAdmin();
    return store.all<User>("users").map((u) => ({
      ...stripPassword(u),
      _count: {
        projects: store.count("projects", (p) => p.managerId === u.id),
        tasks: store.count("tasks", (t) => t.assigneeId === u.id),
      },
    }));
  },
  create: async ({ body }) => {
    await requireAdmin();
    const email = String(body.email || "").toLowerCase().trim();
    if (!email) throw new Error("Email is required");
    if (store.findOne("users", (u) => u.email === email)) throw new Error("A user with that email already exists");
    const password = String(body.password || "changeme123");
    const user = store.insert<User>("users", {
      email,
      name: String(body.name || email.split("@")[0]),
      role: String(body.role || "STAFF"),
      phone: str(body.phone) ?? null,
      clientId: str(body.clientId) ?? null,
      specialties: str(body.specialties) ?? null,
      permissions: (body.permissions as any) ?? null,
      active: true,
      passwordHash: hashPassword(password),
    });
    return stripPassword(user);
  },
  update: async (id, { body }) => {
    await requireAdmin();
    const patch: Record<string, unknown> = {
      name: str(body.name),
      role: str(body.role),
      phone: str(body.phone),
      specialties: str(body.specialties),
    };
    if (body.active !== undefined) patch.active = toBool(body.active);
    if (body.permissions !== undefined) patch.permissions = body.permissions;
    if (body.password) patch.passwordHash = hashPassword(String(body.password));
    const user = store.update<User>("users", id, patch);
    return user ? stripPassword(user) : null;
  },
  remove: async (id) => {
    await requireAdmin();
    store.remove("users", id);
    store.removeWhere("sessions", (s) => s.userId === id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                               NOTIFICATIONS                                */
/* ========================================================================== */

const notifications: ResourceHandlers = {
  list: ({ user, params }) => {
    const unreadOnly = params.get("unread") === "true";
    return store
      .find("notifications", (n) => n.userId === user.id && (!unreadOnly || !n.read))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 50);
  },
  update: (id) => {
    store.update("notifications", id, { read: true });
    return { ok: true };
  },
  remove: (id) => {
    store.remove("notifications", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                  SETTINGS                                  */
/* ========================================================================== */

const settings: ResourceHandlers = {
  list: async () => {
    await requireAdmin();
    return Object.fromEntries(store.all("settings").map((s) => [s.key, s.value]));
  },
  update: async (id, { body }) => {
    await requireAdmin();
    const key = id || String(body.key || "");
    const value = String(body.value ?? "");
    const existing = store.findOne("settings", (s) => s.key === key);
    if (existing) store.update("settings", existing.id, { value });
    else store.insert("settings", { key, value, id: key });
    return { ok: true, key, value };
  },
};

/* ========================================================================== */
/*                               SHARE LINKS                                  */
/* ========================================================================== */

const shareLinks: ResourceHandlers = {
  list: () => {
    const items = store.all<ShareLink>("shareLinks");
    return items.map((sl) => {
      const p = store.get<Project>("projects", sl.projectId);
      const jc = store.get<JobCard>("jobCards", sl.jobCardId || "");
      return { ...sl, project: p ? { id: p.id, name: p.name } : null, jobCard: jc ? { id: jc.id, title: jc.title } : null };
    });
  },
  get: (id) => store.get<ShareLink>("shareLinks", id) ?? null,
  create: ({ body, user }) => {
    const projectId = str(body.projectId);
    if (!projectId) throw new Error("projectId is required");
    const sections = Array.isArray(body.sections) ? body.sections.map(String) : ["overview", "progress"];
    const token = randomUUID().replace(/-/g, "").slice(0, 24);
    const sl = store.insert<ShareLink>("shareLinks", {
      projectId,
      jobCardId: str(body.jobCardId) ?? null,
      token,
      audience: str(body.audience) || "CLIENT",
      role: str(body.role) ?? null,
      sections: JSON.stringify(sections),
      canSubmit: body.canSubmit !== undefined ? toBool(body.canSubmit) : str(body.audience) === "BUILDER",
      canApprove: toBool(body.canApprove),
      drawingIds: Array.isArray(body.drawingIds) ? JSON.stringify(body.drawingIds.map(String)) : null,
      label: str(body.label) ?? null,
      active: true,
      createdBy: user.id,
      updatedAt: new Date().toISOString(),
    });
    logActivity(user.id, "share.create", "ShareLink", sl.id);
    return { ...sl, url: `/share/${token}` };
  },
  update: (id, { body }) =>
    store.update<ShareLink>("shareLinks", id, {
      active: body.active !== undefined ? toBool(body.active) : undefined,
      sections: body.sections !== undefined ? JSON.stringify(Array.isArray(body.sections) ? body.sections.map(String) : []) : undefined,
      canSubmit: body.canSubmit !== undefined ? toBool(body.canSubmit) : undefined,
      canApprove: body.canApprove !== undefined ? toBool(body.canApprove) : undefined,
      label: str(body.label),
    }),
  remove: (id) => {
    store.remove("shareLinks", id);
    store.removeWhere("shareRequests", (r) => r.shareId === id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                              SHARE REQUESTS                                */
/* ========================================================================== */

const shareRequests: ResourceHandlers = {
  list: () =>
    store.all("shareRequests").map((r) => {
      const p = store.get<Project>("projects", r.projectId);
      return { ...r, project: p ? { id: p.id, name: p.name } : null };
    }),
  get: (id) => store.get("shareRequests", id) ?? null,
  create: ({ body }) => {
    const shareId = str(body.shareId);
    const sl = shareId ? store.get<ShareLink>("shareLinks", shareId) : undefined;
    if (!sl) throw new Error("Invalid share link");
    const req = store.insert("shareRequests", {
      shareId: sl.id,
      projectId: sl.projectId,
      jobCardId: sl.jobCardId ?? null,
      name: str(body.name) || "Guest",
      role: str(body.role) ?? null,
      type: str(body.type) || "REQUEST",
      message: str(body.message) || "",
      status: "OPEN",
    });
    const p = store.get<Project>("projects", sl.projectId);
    notifyProjectManager(p?.managerId, "New share request", `${req.name}: ${req.type}`, "INFO", `/dashboard/projects/${sl.projectId}`);
    notifyAdmins("New share request", `${req.name} (${sl.audience}) on ${p?.name || "project"}`, "INFO", `/dashboard/projects/${sl.projectId}`);
    return req;
  },
  update: (id, { body }) => store.update("shareRequests", id, { status: str(body.status) }),
  remove: (id) => {
    store.remove("shareRequests", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                  DRAWINGS                                  */
/* ========================================================================== */

const drawings: ResourceHandlers = {
  list: ({ user }) => {
    const ids = accessibleProjectIds(user);
    let items = store.all<Drawing>("drawings");
    if (ids) items = items.filter((d) => ids.has(d.projectId));
    return items.map((d) => {
      let revs: any[] = [];
      try { revs = JSON.parse(d.revisions || "[]"); } catch {}
      return { ...d, revisions: revs };
    });
  },
  get: (id) => {
    const d = store.get<Drawing>("drawings", id);
    if (!d) return null;
    let revs: any[] = [];
    try { revs = JSON.parse(d.revisions || "[]"); } catch {}
    return { ...d, revisions: revs };
  },
  create: ({ body, user }) => {
    const jobCardId = str(body.jobCardId);
    if (!jobCardId) throw new Error("jobCardId is required");
    const jc = store.get<JobCard>("jobCards", jobCardId);
    const rev = { version: 1, path: str(body.path) || "", note: str(body.note) ?? null, uploadedBy: user.id, uploadedAt: new Date().toISOString() };
    const d = store.insert<Drawing>("drawings", {
      jobCardId,
      projectId: jc?.projectId || str(body.projectId) || "",
      number: str(body.number) || "D-001",
      title: str(body.title) || "Drawing",
      discipline: str(body.discipline) || "Structural",
      currentRevision: 1,
      status: str(body.status) || "FOR_REVIEW",
      revisions: JSON.stringify([rev]),
      createdBy: user.id,
      updatedAt: new Date().toISOString(),
    });
    if (jc) addActivity(user, jc.projectId, "DRAWING", `Drawing ${d.number} uploaded`, jobCardId);
    logActivity(user.id, "drawing.create", "Drawing", d.id);
    return { ...d, revisions: [rev] };
  },
  update: (id, { body, user }) => {
    const d = store.get<Drawing>("drawings", id);
    if (!d) return null;
    let revs: any[] = [];
    try { revs = JSON.parse(d.revisions || "[]"); } catch {}
    const patch: Record<string, unknown> = {
      title: str(body.title),
      number: str(body.number),
      discipline: str(body.discipline),
      status: str(body.status),
    };
    // New revision upload
    if (body.path) {
      const version = (d.currentRevision || 0) + 1;
      revs.push({ version, path: str(body.path), note: str(body.note) ?? null, uploadedBy: user.id, uploadedAt: new Date().toISOString() });
      patch.currentRevision = version;
      patch.revisions = JSON.stringify(revs);
      patch.status = "FOR_REVIEW";
    }
    const updated = store.update<Drawing>("drawings", id, patch);
    if (body.status && ["APPROVED", "ISSUED", "NHBRC_APPROVED"].includes(String(body.status)) && d.projectId) {
      addActivity(user, d.projectId, "DRAWING", `Drawing ${d.number} → ${body.status}`, id);
    }
    logActivity(user.id, "drawing.update", "Drawing", id);
    if (!updated) return null;
    let outRevs: any[] = [];
    try { outRevs = JSON.parse(updated.revisions || "[]"); } catch {}
    return { ...updated, revisions: outRevs };
  },
  remove: (id) => {
    store.remove("drawings", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                TRANSMITTALS                                */
/* ========================================================================== */

const transmittals: ResourceHandlers = {
  list: ({ user }) => {
    const ids = accessibleProjectIds(user);
    let items = store.all("transmittals");
    if (ids) items = items.filter((t) => ids.has(t.projectId));
    return items.map((t) => {
      let drawingIds: string[] = [];
      try { drawingIds = JSON.parse(t.drawingIds || "[]"); } catch {}
      return { ...t, drawings: drawingIds.map((id) => store.get<Drawing>("drawings", id)).filter(Boolean) };
    });
  },
  create: ({ body, user }) => {
    const projectId = str(body.projectId);
    if (!projectId) throw new Error("projectId is required");
    const t = store.insert("transmittals", {
      projectId,
      jobCardId: str(body.jobCardId) ?? null,
      drawingIds: JSON.stringify(Array.isArray(body.drawingIds) ? body.drawingIds.map(String) : []),
      sentToName: str(body.sentToName) || "Recipient",
      sentToRole: str(body.sentToRole) ?? null,
      method: str(body.method) || "LINK",
      shareLinkId: str(body.shareLinkId) ?? null,
      sentBy: user.id,
      sentAt: new Date().toISOString(),
      note: str(body.note) ?? null,
    });
    addActivity(user, projectId, "TRANSMITTAL", `Transmittal sent to ${t.sentToName}`, t.jobCardId);
    logActivity(user.id, "transmittal.create", "Transmittal", t.id);
    return t;
  },
  remove: (id) => {
    store.remove("transmittals", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                               CHANGE ORDERS                                */
/* ========================================================================== */

const changeOrders: ResourceHandlers = {
  list: ({ user }) => {
    const ids = accessibleProjectIds(user);
    let items = store.all<ChangeOrder>("changeOrders");
    if (ids) items = items.filter((c) => ids.has(c.projectId));
    return items;
  },
  create: ({ body, user }) => {
    const jobCardId = str(body.jobCardId);
    if (!jobCardId) throw new Error("jobCardId is required");
    const jc = store.get<JobCard>("jobCards", jobCardId);
    const year = new Date().getFullYear();
    const re = new RegExp(`^CO-${year}-(\\d+)$`);
    let max = 0;
    for (const c of store.all<ChangeOrder>("changeOrders")) { const m = c.number.match(re); if (m) max = Math.max(max, parseInt(m[1], 10)); }
    const co = store.insert<ChangeOrder>("changeOrders", {
      jobCardId,
      projectId: jc?.projectId || "",
      number: `CO-${year}-${String(max + 1).padStart(4, "0")}`,
      title: str(body.title) || "Change Order",
      scope: str(body.scope) ?? null,
      amount: toNumber(body.amount),
      status: "REQUESTED",
      requestedBy: user.id,
      updatedAt: new Date().toISOString(),
    });
    if (jc) addActivity(user, jc.projectId, "CHANGE_ORDER", `Change order ${co.number} requested`, jobCardId);
    logActivity(user.id, "changeorder.create", "ChangeOrder", co.id);
    return co;
  },
  update: (id, { body, user }) => {
    const co = store.update<ChangeOrder>("changeOrders", id, {
      title: str(body.title),
      scope: str(body.scope),
      amount: body.amount !== undefined ? toNumber(body.amount) : undefined,
      status: str(body.status),
      approvedBy: str(body.status) === "APPROVED" ? user.id : undefined,
      approvedAt: str(body.status) === "APPROVED" ? new Date().toISOString() : undefined,
    });
    if (co && str(body.status) === "APPROVED") {
      const jc = store.get<JobCard>("jobCards", co.jobCardId);
      if (jc) {
        store.update<JobCard>("jobCards", jc.id, { contractPrice: (jc.contractPrice || 0) + (co.amount || 0) });
        addActivity(user, jc.projectId, "CHANGE_ORDER", `Change order ${co.number} approved (+${co.amount})`, jc.id);
      }
    }
    logActivity(user.id, "changeorder.update", "ChangeOrder", id);
    return co;
  },
  remove: (id) => {
    store.remove("changeOrders", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                    RFIS                                    */
/* ========================================================================== */

const rfis: ResourceHandlers = {
  list: ({ user }) => {
    const ids = accessibleProjectIds(user);
    let items = store.all<RFI>("rfis");
    if (ids) items = items.filter((r) => ids.has(r.projectId));
    return items;
  },
  create: ({ body, user }) => {
    const projectId = str(body.projectId);
    if (!projectId) throw new Error("projectId is required");
    const rfi = store.insert<RFI>("rfis", {
      projectId,
      jobCardId: str(body.jobCardId) ?? null,
      drawingId: str(body.drawingId) ?? null,
      question: str(body.question) || "",
      status: "OPEN",
      askedBy: user.id,
      updatedAt: new Date().toISOString(),
    });
    logActivity(user.id, "rfi.create", "RFI", rfi.id);
    return rfi;
  },
  update: (id, { body, user }) => {
    const rfi = store.update<RFI>("rfis", id, {
      answer: str(body.answer),
      status: str(body.status) || (str(body.answer) ? "ANSWERED" : undefined),
      answeredBy: str(body.answer) ? user.id : undefined,
    });
    logActivity(user.id, "rfi.update", "RFI", id);
    return rfi;
  },
  remove: (id) => {
    store.remove("rfis", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                              PROJECT ACTIVITY                              */
/* ========================================================================== */

const projectActivity: ResourceHandlers = {
  list: ({ user }) => {
    const ids = accessibleProjectIds(user);
    let items = store.all("projectActivity");
    if (ids) items = items.filter((a) => ids.has(a.projectId));
    return items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 100);
  },
};

/* ========================================================================== */
/*                              STAGE TEMPLATES                               */
/* ========================================================================== */

const stageTemplates: ResourceHandlers = {
  list: async () => {
    const rows = store.all("stageTemplates");
    if (rows.length === 0) {
      // lazy seed from built-in templates
      const { STAGE_TEMPLATES } = await import("@/lib/templates");
      const seeded = STAGE_TEMPLATES.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        type: t.type,
        stages: JSON.stringify(t.stages),
        isDefault: t.id === "nhbrc_housing",
      }));
      store.insertMany("stageTemplates", seeded);
      return seeded;
    }
    return rows.map((t) => {
      let stages: any[] = [];
      try { stages = JSON.parse(t.stages || "[]"); } catch {}
      return { ...t, stages };
    });
  },
  create: async ({ body }) => {
    await requireAdmin();
    const t = store.insert("stageTemplates", {
      name: str(body.name) || "Template",
      description: str(body.description) ?? null,
      type: str(body.type) || "OTHER",
      stages: JSON.stringify(Array.isArray(body.stages) ? body.stages : []),
      isDefault: toBool(body.isDefault),
    });
    return t;
  },
  update: async (id, { body }) => {
    await requireAdmin();
    return store.update("stageTemplates", id, {
      name: str(body.name),
      description: str(body.description),
      type: str(body.type),
      stages: body.stages !== undefined ? JSON.stringify(Array.isArray(body.stages) ? body.stages : []) : undefined,
      isDefault: body.isDefault !== undefined ? toBool(body.isDefault) : undefined,
    });
  },
  remove: async (id) => {
    await requireAdmin();
    store.remove("stageTemplates", id);
    return { ok: true };
  },
};

/* ========================================================================== */
/*                                  REGISTRY                                  */
/* ========================================================================== */

function nextNumberSync(prefix: string, existing: string[]): string {
  const year = new Date().getFullYear();
  const re = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  let max = 0;
  for (const ref of existing) {
    const m = ref.match(re);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${prefix}-${year}-${String(max + 1).padStart(4, "0")}`;
}

export const resources: Record<string, ResourceHandlers> = {
  leads,
  projects,
  jobCards,
  tasks,
  quotes,
  invoices,
  payments,
  clients,
  documents,
  inspections,
  users,
  notifications,
  settings,
  shareLinks,
  shareRequests,
  drawings,
  transmittals,
  changeOrders,
  rfis,
  projectActivity,
  stageTemplates,
};

export type { AnyUser, Ctx, Role };
export { requireUser, store };