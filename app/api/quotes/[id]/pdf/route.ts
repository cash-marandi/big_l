import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { store, type Quote } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { buildDocumentPdf } from "@/lib/pdf";
import { DEFAULT_INDEMNITY, DEFAULT_PAYMENT_TERMS, DEFAULT_EXCLUSIONS, DEFAULT_SIGNATURE, type QItem } from "@/lib/quoteTemplate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const user = await getSessionUser();
    if (!user) return new Response("Unauthorized", { status: 401 });
    const { id } = await ctx.params;
    const q = store.get<Quote>("quotes", id) as (Quote & Record<string, any>) | undefined;
    if (!q) return new Response("Not found", { status: 404 });

    const items = store.find("quoteItems", (it) => it.quoteId === id).map((it: any) => ({
      ...it,
      kind: it.kind || "LINE",
      parentId: it.parentId ?? null,
      includes: Array.isArray(it.includes) ? it.includes : it.includes ? JSON.parse(it.includes) : [],
    })) as QItem[];
    const s = await getSettings();
    const client = q.clientId ? (store.get("clients", q.clientId) as any) : null;

    const bytes = await buildDocumentPdf({
      type: "QUOTATION", number: q.number, title: q.title, dateLabel: "Date", date: q.createdAt,
      extraLabel: "Valid until", extraDate: q.validUntil,
      client: client ? { name: client.name, company: client.company, email: client.email, phone: client.phone, address: client.address } : null,
      projectName: q.projectName, services: q.services, regNumber: q.regNumber || s.regNumber,
      items, subtotal: q.subtotal, tax: q.tax, total: q.total, notes: q.notes,
      exclusions: q.exclusions || DEFAULT_EXCLUSIONS, indemnity: q.indemnity || DEFAULT_INDEMNITY,
      paymentTerms: q.paymentTerms || DEFAULT_PAYMENT_TERMS, signature: q.signature || DEFAULT_SIGNATURE,
      company: { name: s.companyName, email: s.companyEmail, phone: s.companyPhone, address: s.companyAddress, vatNumber: s.vatNumber, bankName: s.bankName, bankAccount: s.bankAccount, bankBranch: s.bankBranch },
    });

    return new Response(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${q.number}.pdf"`, "Cache-Control": "private, no-store" } });
  } catch (e) {
    console.error("[quote-pdf]", e);
    return new Response("Failed to generate PDF", { status: 500 });
  }
}