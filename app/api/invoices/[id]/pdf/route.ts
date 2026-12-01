import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { store, type Invoice } from "@/lib/db";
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
    const base = store.get<Invoice>("invoices", id) as (Invoice & Record<string, any>) | undefined;
    if (!base) return new Response("Not found", { status: 404 });
    if (user.role === "CLIENT" && base.clientId !== user.clientId) return new Response("Not found", { status: 404 });

    const items = store.find("invoiceItems", (it) => it.invoiceId === id).map((it: any) => ({
      ...it,
      kind: it.kind || "LINE",
      parentId: it.parentId ?? null,
      includes: Array.isArray(it.includes) ? it.includes : it.includes ? JSON.parse(it.includes) : [],
    })) as QItem[];
    const s = await getSettings();
    const client = base.clientId ? (store.get("clients", base.clientId) as any) : null;

    const bytes = await buildDocumentPdf({
      type: "INVOICE", number: base.number, title: base.title, dateLabel: "Issued", date: base.issueDate,
      extraLabel: "Due", extraDate: base.dueDate,
      client: client ? { name: client.name, company: client.company, email: client.email, phone: client.phone, address: client.address } : null,
      projectName: base.projectName, services: base.services, regNumber: base.regNumber || s.regNumber,
      items, subtotal: base.subtotal, tax: base.tax, total: base.total, paid: base.paid, notes: base.notes,
      exclusions: base.exclusions || DEFAULT_EXCLUSIONS, indemnity: base.indemnity || DEFAULT_INDEMNITY,
      paymentTerms: base.paymentTerms || DEFAULT_PAYMENT_TERMS, signature: base.signature || DEFAULT_SIGNATURE,
      company: { name: s.companyName, email: s.companyEmail, phone: s.companyPhone, address: s.companyAddress, vatNumber: s.vatNumber, bankName: s.bankName, bankAccount: s.bankAccount, bankBranch: s.bankBranch },
    });

    return new Response(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${base.number}.pdf"`, "Cache-Control": "private, no-store" } });
  } catch (e) {
    console.error("[invoice-pdf]", e);
    return new Response("Failed to generate PDF", { status: 500 });
  }
}