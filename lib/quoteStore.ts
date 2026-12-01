// Server-side quote & invoice logic with hierarchical (grouped) items.
import { store, type Quote, type Invoice, type Client, type Project } from "@/lib/db";
import { toNumber, toDate, str, nextNumber } from "@/lib/utils";
import { computeTotals, normalizeItems, autoNumber, type QItem } from "@/lib/quoteTemplate";
import { notifyAdmins } from "@/lib/notify";

type AnyUser = { id: string; role: string };

function parseItems(raw: unknown): QItem[] {
  if (!Array.isArray(raw)) return [];
  const items: QItem[] = raw.map((it) => {
    const o = it as Record<string, unknown>;
    return {
      id: (o.id as string) || undefined,
      parentId: (o.parentId as string) ?? null,
      kind: o.kind === "GROUP" ? "GROUP" : "LINE",
      number: (o.number as string) || undefined,
      description: String(o.description ?? ""),
      unit: (o.unit as string) || "ea",
      quantity: toNumber(o.quantity, 1),
      unitPrice: toNumber(o.unitPrice, 0),
      rateOnly: Boolean(o.rateOnly),
      includes: Array.isArray(o.includes) ? (o.includes as string[]) : [],
    };
  });
  return autoNumber(normalizeItems(items));
}

function lineTotal(it: QItem): number {
  return Math.round((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0) * 100) / 100;
}

function clientRef(id?: string | null): Client | null {
  return id ? store.get<Client>("clients", id) ?? null : null;
}

function decorateQuote(q: any) {
  return { ...q, client: clientRef(q.clientId), items: store.find("quoteItems", (it) => it.quoteId === q.id) };
}
function decorateInvoice(i: any) {
  return { ...i, client: clientRef(i.clientId), items: store.find("invoiceItems", (it) => it.invoiceId === i.id), payments: store.find("payments", (p) => p.invoiceId === i.id) };
}

function iso(value: unknown): string | undefined {
  const d = toDate(value);
  return d ? d.toISOString() : undefined;
}

function headerFields(body: Record<string, unknown>) {
  return {
    projectName: str(body.projectName) ?? null,
    services: str(body.services) ?? null,
    regNumber: str(body.regNumber) ?? null,
    clientAddress: str(body.clientAddress) ?? null,
    indemnity: str(body.indemnity) ?? null,
    paymentTerms: str(body.paymentTerms) ?? null,
    exclusions: str(body.exclusions) ?? null,
    signature: str(body.signature) ?? null,
  };
}

/* --------------------------------- Quotes --------------------------------- */

export function listQuotes() { return store.all<Quote>("quotes").map(decorateQuote); }

export function getQuote(id: string) {
  const q = store.get<Quote>("quotes", id);
  if (!q) return null;
  const p = store.get<Project>("projects", q.projectId || "");
  return { ...decorateQuote(q), project: p ?? null };
}

export function createQuote(body: Record<string, unknown>, user: AnyUser) {
  const items = parseItems(body.items);
  const taxRate = toNumber(body.taxRate, 15);
  const t = computeTotals(items, taxRate);
  const existing = store.all("quotes").map((q) => q.number);
  const number = str(body.number) || nextNumber("QT", existing);
  const quote = store.insert<Quote>("quotes", {
    number,
    title: str(body.title) || "Quotation",
    clientId: str(body.clientId) ?? null,
    projectId: str(body.projectId) ?? null,
    status: str(body.status) || "DRAFT",
    subtotal: t.subtotal, tax: t.tax, total: t.total,
    notes: str(body.notes) ?? null,
    validUntil: iso(body.validUntil) ?? null,
    ...headerFields(body),
    updatedAt: new Date().toISOString(),
  } as any);
  if (items.length) store.insertMany("quoteItems", items.map((i) => ({ ...i, quoteId: quote.id, total: lineTotal(i) })));
  return decorateQuote(quote);
}

export function updateQuote(id: string, body: Record<string, unknown>, user: AnyUser) {
  const patch: Record<string, unknown> = {
    title: str(body.title),
    clientId: body.clientId === "" ? null : str(body.clientId),
    status: str(body.status),
    notes: str(body.notes),
  };
  if (body.validUntil !== undefined) patch.validUntil = iso(body.validUntil) ?? null;
  Object.assign(patch, headerFields(body));
  if (body.items !== undefined) {
    const items = parseItems(body.items);
    const t = computeTotals(items, toNumber(body.taxRate, 15));
    Object.assign(patch, { subtotal: t.subtotal, tax: t.tax, total: t.total });
    store.removeWhere("quoteItems", (it) => it.quoteId === id);
    if (items.length) store.insertMany("quoteItems", items.map((i) => ({ ...i, quoteId: id, total: lineTotal(i) })));
  }
  const q = store.update("quotes", id, patch);
  return q ? decorateQuote(q) : null;
}

export function removeQuote(id: string) {
  store.remove("quotes", id);
  store.removeWhere("quoteItems", (it) => it.quoteId === id);
  return { ok: true };
}

/* -------------------------------- Invoices -------------------------------- */

function recomputeInvoice(invoiceId: string) {
  const inv = store.get<Invoice>("invoices", invoiceId);
  if (!inv) return;
  const payments = store.find("payments", (p) => p.invoiceId === invoiceId);
  const paid = payments.reduce((s, p) => s + p.amount, 0);
  let status = inv.status;
  if (paid >= inv.total && inv.total > 0) status = "PAID";
  else if (inv.status !== "DRAFT" && inv.status !== "VOID") status = inv.dueDate && new Date(inv.dueDate).getTime() < Date.now() ? "OVERDUE" : "SENT";
  store.update("invoices", invoiceId, { paid, status });
}

export function listInvoices() { return store.all<Invoice>("invoices").map(decorateInvoice); }

export function getInvoice(id: string) {
  const inv = store.get<Invoice>("invoices", id);
  if (!inv) return null;
  const p = store.get<Project>("projects", inv.projectId || "");
  return { ...decorateInvoice(inv), project: p ?? null };
}

export function createInvoice(body: Record<string, unknown>, user: AnyUser) {
  const items = parseItems(body.items);
  const taxRate = toNumber(body.taxRate, 15);
  const t = computeTotals(items, taxRate);
  const existing = store.all("invoices").map((i) => i.number);
  const number = str(body.number) || nextNumber("INV", existing);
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
    subtotal: t.subtotal, tax: t.tax, total: t.total, paid: 0,
    notes: str(body.notes) ?? null,
    ...headerFields(body),
    updatedAt: new Date().toISOString(),
  } as any);
  if (items.length) store.insertMany("invoiceItems", items.map((i) => ({ ...i, invoiceId: invoice.id, total: lineTotal(i) })));
  if (invoice.status === "SENT") {
    const c = clientRef(invoice.clientId);
    notifyAdmins("Invoice issued", `${invoice.number} - ${c?.name || ""}`, "INVOICE", "/dashboard/invoices");
  }
  return decorateInvoice(invoice);
}

export function updateInvoice(id: string, body: Record<string, unknown>, user: AnyUser) {
  const patch: Record<string, unknown> = {
    title: str(body.title),
    clientId: body.clientId === "" ? null : str(body.clientId),
    status: str(body.status),
    notes: str(body.notes),
    milestone: str(body.milestone),
  };
  if (body.dueDate !== undefined) patch.dueDate = iso(body.dueDate) ?? null;
  Object.assign(patch, headerFields(body));
  if (body.items !== undefined) {
    const items = parseItems(body.items);
    const t = computeTotals(items, toNumber(body.taxRate, 15));
    Object.assign(patch, { subtotal: t.subtotal, tax: t.tax, total: t.total });
    store.removeWhere("invoiceItems", (it) => it.invoiceId === id);
    if (items.length) store.insertMany("invoiceItems", items.map((i) => ({ ...i, invoiceId: id, total: lineTotal(i) })));
  }
  store.update("invoices", id, patch);
  recomputeInvoice(id);
  const fresh = store.get<Invoice>("invoices", id);
  return fresh ? decorateInvoice(fresh) : null;
}

export function removeInvoice(id: string) {
  store.remove("invoices", id);
  store.removeWhere("invoiceItems", (it) => it.invoiceId === id);
  store.removeWhere("payments", (p) => p.invoiceId === id);
  return { ok: true };
}

export function createPayment(body: Record<string, unknown>) {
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
  return payment;
}