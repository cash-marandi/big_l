// ============================================================================
// MongoDB-backed data store (synchronous API, in-memory cache + write-through).
// ============================================================================
import { MongoClient, type Db, type Collection as MongoCollection, type Document } from "mongodb";
import { randomUUID } from "crypto";

/* -------------------------------- Entities -------------------------------- */
export interface Permissions { modules: string[]; scope: string; viewFinancials: boolean; }
export interface User {
  id: string; email: string; passwordHash: string; name: string; role: string;
  phone?: string | null; avatar?: string | null; active: boolean; clientId?: string | null;
  permissions?: Permissions | null; specialties?: string | null; createdAt: string; updatedAt: string;
}
export interface Session { id: string; userId: string; token: string; expiresAt: string; createdAt: string }
export interface Client {
  id: string; name: string; company?: string | null; email?: string | null; phone?: string | null;
  address?: string | null; notes?: string | null; createdAt: string; updatedAt: string;
}
export interface Lead {
  id: string; name: string; company?: string | null; email?: string | null; phone?: string | null;
  service?: string | null; message?: string | null; status: string; source: string; value: number;
  assignedTo?: string | null; clientId?: string | null; notes?: string | null; createdAt: string; updatedAt: string;
}
export interface Project {
  id: string; name: string; reference: string; clientId?: string | null; description?: string | null;
  type?: string | null; status: string; budget: number; location?: string | null; startDate?: string | null;
  dueDate?: string | null; progress: number; managerId?: string | null; createdAt: string; updatedAt: string;
}
export interface Task {
  id: string; projectId: string; jobCardId?: string | null; title: string; description?: string | null;
  status: string; priority: string; assigneeId?: string | null; dueDate?: string | null; createdAt: string; updatedAt: string;
}
export interface QuoteItem { id: string; quoteId: string; description: string; quantity: number; unitPrice: number; total: number }
export interface Quote {
  id: string; number: string; title: string; clientId?: string | null; projectId?: string | null; status: string;
  subtotal: number; tax: number; total: number; notes?: string | null; validUntil?: string | null; createdAt: string; updatedAt: string;
}
export interface InvoiceItem { id: string; invoiceId: string; description: string; quantity: number; unitPrice: number; total: number }
export interface Payment { id: string; invoiceId: string; amount: number; method: string; reference?: string | null; note?: string | null; paidAt: string }
export interface Invoice {
  id: string; number: string; title: string; clientId?: string | null; projectId?: string | null; jobCardId?: string | null;
  quoteId?: string | null; milestone?: string | null; status: string; issueDate: string; dueDate?: string | null;
  subtotal: number; tax: number; total: number; paid: number; notes?: string | null; createdAt: string; updatedAt: string;
}
export interface DocumentRec {
  id: string; name: string; category: string; projectId?: string | null; jobCardId?: string | null; clientId?: string | null;
  purpose?: string | null; audience?: string | null; mimeType?: string | null; size: number; path: string; version: number;
  uploadedBy?: string | null; createdAt: string;
}
export interface InspectionItem { id: string; inspectionId: string; category: string; description: string; status: string; photoPaths?: string | null; createdAt: string }
export interface Inspection {
  id: string; projectId: string; title: string; date: string; inspectorId?: string | null; location?: string | null;
  latitude?: number | null; longitude?: number | null; weather?: string | null; summary?: string | null; status: string;
  createdAt: string; updatedAt: string;
}
export interface Notification { id: string; userId: string; title: string; message?: string | null; type: string; link?: string | null; read: boolean; createdAt: string }
export interface ActivityLog { id: string; userId?: string | null; action: string; entity?: string | null; entityId?: string | null; meta?: string | null; createdAt: string }
export interface Setting { id: string; key: string; value: string; updatedAt: string }
export interface ShareLink {
  id: string; projectId: string; jobCardId?: string | null; token: string; audience: string; sections: string;
  role?: string | null; canSubmit?: boolean; canApprove?: boolean; drawingIds?: string | null; label?: string | null;
  active: boolean; createdBy?: string | null; createdAt: string; updatedAt: string;
}
export interface ShareRequest {
  id: string; shareId: string; projectId: string; jobCardId?: string | null; name: string; role?: string | null;
  type: string; message: string; status: string; createdAt: string;
}
export interface JobCard {
  id: string; number: string; projectId: string; clientId?: string | null; quoteId?: string | null; title: string;
  type: string; status: string; stages: string; contractPrice: number; depositInvoiceId?: string | null;
  draftsmanId?: string | null; engineerId?: string | null; managerId?: string | null; nhbrcReference?: string | null;
  nhbrcSubmittedAt?: string | null; nhbrcApprovedAt?: string | null; startDate?: string | null; dueDate?: string | null;
  progress: number; createdAt: string; updatedAt: string;
}
export interface Drawing {
  id: string; jobCardId: string; projectId: string; number: string; title: string; discipline: string;
  currentRevision: number; status: string; revisions: string; createdBy?: string | null; createdAt: string; updatedAt: string;
}
export interface Transmittal {
  id: string; projectId: string; jobCardId?: string | null; drawingIds: string; sentToName: string; sentToRole?: string | null;
  method: string; shareLinkId?: string | null; sentBy?: string | null; sentAt: string; acknowledgedAt?: string | null; note?: string | null;
}
export interface ChangeOrder {
  id: string; jobCardId: string; projectId: string; number: string; title: string; scope?: string | null; amount: number;
  status: string; requestedBy?: string | null; approvedBy?: string | null; approvedAt?: string | null; invoiceId?: string | null;
  createdAt: string; updatedAt: string;
}
export interface RFI {
  id: string; projectId: string; jobCardId?: string | null; drawingId?: string | null; question: string; answer?: string | null;
  status: string; askedBy?: string | null; answeredBy?: string | null; createdAt: string; updatedAt: string;
}
export interface ProjectActivity {
  id: string; projectId: string; jobCardId?: string | null; userId?: string | null; type: string; message: string; meta?: string | null; createdAt: string;
}
export interface StageTemplate {
  id: string; name: string; description?: string | null; type: string; stages: string; isDefault: boolean; createdAt: string;
}

/* --------------------------- Website content ------------------------------ */
export interface BlogPost {
  id: string; title: string; slug: string; excerpt: string; body: string; category: string;
  coverImage?: string | null; published: boolean; author?: string | null; createdAt: string; updatedAt: string;
}
export interface PortfolioItem {
  id: string; title: string; category: string; location?: string | null; description: string;
  year?: string | null; client?: string | null; image?: string | null; featured: boolean; createdAt: string; updatedAt: string;
}
export interface WebTeamMember {
  id: string; name: string; title: string; bio?: string | null; photo?: string | null;
  order: number; active: boolean; createdAt: string; updatedAt: string;
}

export const COLLECTIONS = [
  "users", "sessions", "clients", "leads", "projects", "tasks", "quotes", "quoteItems",
  "invoices", "invoiceItems", "payments", "documents", "inspections", "inspectionItems",
  "notifications", "activityLogs", "settings", "shareLinks", "shareRequests", "jobCards",
  "drawings", "transmittals", "changeOrders", "rfis", "projectActivity", "stageTemplates",
  "blogPosts", "portfolioItems", "webTeam",
] as const;

export type Collection = (typeof COLLECTIONS)[number];

/* ------------------------------ Connection -------------------------------- */
interface MongoState { client: MongoClient; db: Db; cache: Map<string, Document[]>; loaded: Set<string> }
const GLOBAL_KEY = "__sg_mongo_store__";
function state(): MongoState | undefined {
  return (globalThis as unknown as Record<string, MongoState | undefined>)[GLOBAL_KEY];
}
export function isConnected(): boolean { return Boolean(state()); }

export async function connectDB(): Promise<void> {
  if (state()) return;
  const url = process.env.MONGODB_URL;
  if (!url) throw new Error("MONGODB_URL is not set. Add it to .env.local.");
  const client = new MongoClient(url, { serverSelectionTimeoutMS: 15000 });
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "selectgroup");
  const cache = new Map<string, Document[]>();
  const loaded = new Set<string>();
  await Promise.all(COLLECTIONS.map(async (c) => {
    const docs = await db.collection(c).find({}).toArray();
    const arr = docs.map(stripId).sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    cache.set(c, arr); loaded.add(c);
  }));
  (globalThis as unknown as Record<string, MongoState>)[GLOBAL_KEY] = { client, db, cache, loaded };
}

export async function disconnectDB(): Promise<void> {
  const s = state(); if (!s) return;
  await flush(); await s.client.close();
  delete (globalThis as unknown as Record<string, unknown>)[GLOBAL_KEY];
}

function st(): MongoState {
  const s = state();
  if (!s) throw new Error("Data store not initialised. Ensure connectDB() ran.");
  return s;
}
function coll(c: Collection): MongoCollection { return st().db.collection(c); }
function stripId(doc: Document): Document { if (!doc) return doc; const clone: Document = { ...doc }; delete clone._id; return clone; }
function arr(c: Collection): Document[] { return st().cache.get(c) || []; }

let writeChain: Promise<unknown> = Promise.resolve();
function enqueue(fn: () => Promise<unknown>): void {
  writeChain = writeChain.then(fn).catch((e) => console.error("[mongo write]", e));
}
export function flush(): Promise<unknown> { return writeChain; }
export function id(): string { return randomUUID(); }
export function now(): string { return new Date().toISOString(); }

/* --------------------------------- Store ---------------------------------- */
export const store = {
  all<T = any>(c: Collection): T[] { return arr(c) as unknown as T[]; },
  find<T = any>(c: Collection, pred: (row: T) => boolean): T[] { return (arr(c) as unknown as T[]).filter(pred); },
  findOne<T = any>(c: Collection, pred: (row: T) => boolean): T | undefined { return (arr(c) as unknown as T[]).find(pred); },
  get<T = any>(c: Collection, rowId: string): T | undefined {
    return (arr(c) as unknown as { id: string }[]).find((r) => r.id === rowId) as T | undefined;
  },
  insert<T = any>(c: Collection, data: Partial<T> & Record<string, any>): T & { id: string; createdAt: string } {
    const ts = now();
    const row: Document = { ...data, id: (data.id as string) || id(), createdAt: (data.createdAt as string) || ts };
    arr(c).unshift(row); enqueue(() => coll(c).insertOne({ ...row }));
    return row as T & { id: string; createdAt: string };
  },
  insertMany<T = any>(c: Collection, items: (Partial<T> & Record<string, any>)[]): (T & { id: string; createdAt: string })[] {
    const ts = now();
    const rows: Document[] = items.map((data) => ({ ...data, id: (data.id as string) || id(), createdAt: (data.createdAt as string) || ts }));
    arr(c).unshift(...rows);
    if (rows.length) enqueue(() => coll(c).insertMany(rows.map((r) => ({ ...r }))));
    return rows as (T & { id: string; createdAt: string })[];
  },
  update<T = any>(c: Collection, rowId: string, patch: Partial<T> & Record<string, any>): (T & { id: string }) | undefined {
    const list = arr(c);
    const idx = list.findIndex((r) => r.id === rowId);
    if (idx === -1) return undefined;
    const updatedAt = now();
    list[idx] = { ...list[idx], ...patch, updatedAt } as Document;
    const set: Document = { ...patch, updatedAt }; delete set.id; delete set.createdAt;
    enqueue(() => coll(c).updateOne({ id: rowId } as Document, { $set: set }));
    return list[idx] as T & { id: string };
  },
  remove(c: Collection, rowId: string): boolean {
    const list = arr(c);
    const idx = list.findIndex((r) => r.id === rowId);
    if (idx === -1) return false;
    list.splice(idx, 1);
    enqueue(() => coll(c).deleteOne({ id: rowId } as Document));
    return true;
  },
  removeWhere(c: Collection, pred: (row: any) => boolean): number {
    const list = arr(c);
    let removed = 0;
    const ids: string[] = [];
    for (let i = list.length - 1; i >= 0; i--) { if (pred(list[i])) { ids.push(String(list[i].id)); list.splice(i, 1); removed++; } }
    if (ids.length) enqueue(() => coll(c).deleteMany({ id: { $in: ids } } as Document));
    return removed;
  },
  count(c: Collection, pred?: (row: any) => boolean): number {
    const list = arr(c);
    return pred ? list.filter(pred).length : list.length;
  },
};

export function _resetCache() {
  const s = state();
  if (s) { s.cache.clear(); s.loaded.clear(); }
}