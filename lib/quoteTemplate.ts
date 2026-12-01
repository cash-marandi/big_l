// Shared quotation/invoice item model + helpers (client & server safe).
// Items are hierarchical: GROUP (stage, no price) -> LINE (sub-item, priced).

export interface QItem {
  id?: string;
  parentId?: string | null; // null = group
  kind: "GROUP" | "LINE";
  number?: string; // manual override; otherwise auto
  description: string;
  unit?: string;
  quantity?: number;
  unitPrice?: number;
  rateOnly?: boolean;
  includes?: string[];
}

export const DEFAULT_INDEMNITY = `1  Select Group (Pty) Ltd liability will be limited to the amount twice (x2) the total fees earned for a period limited to three (3) years from date of completion of the appointment. The professional indemnity will only apply subject to an official order for the work to be performed and subject to all fees being paid up to Select Group (Pty) Ltd. Failure of the client to comply with the aforementioned provisions shall render Select Group (Pty) Ltd not liable for any loss or damage sustained by the client.
2  It is required that Select Group (Pty) Ltd conduct pre-concrete inspection of and during foundation, slab, and roof construction. Failure of the client to comply with the aforementioned provisions shall render Select Group (Pty) Ltd not liable for any loss or damage sustained by the client.`;

export const DEFAULT_PAYMENT_TERMS = `1  80% Deposit of Item 1 fee shall be paid by the client upon appointment in order for SGE Specialists to begin with the design work outlined in the scope of work.
2  Final Payment will be payable upon completion of designs and submission to the council/client.
3  Site Inspection/Project Meeting fees will be paid during each site visit.
4  Any additional work requests will be charged at the given rates.`;

export const DEFAULT_EXCLUSIONS = `1  Geotechnical Investigation Report.
2  Survey for the levels, contours, and any existing services.`;

export const DEFAULT_SIGNATURE = "Kind Regards, Kwinda Lucky, Pr Tech Eng Member Of:";

export const UNIT_OPTIONS = ["ea", "m²", "m", "m³", "item", "LS", "sum", "hr", "day"];

/** Sum of priced lines (excludes rate-only lines and groups). */
export function computeTotals(items: QItem[], taxRate = 15) {
  const subtotal = items
    .filter((i) => i.kind === "LINE" && !i.rateOnly)
    .reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const tax = Math.round(subtotal * taxRate) / 100;
  return { subtotal, tax, total: Math.round((subtotal + tax) * 100) / 100 };
}

/** Assign auto numbers (1, 1,1, 1,2, 2, ...) unless a manual number is set. */
export function autoNumber(items: QItem[]): QItem[] {
  let groupIdx = 0;
  let lineIdx = 0;
  let lastParent: string | null = null;
  return items.map((it) => {
    if (it.kind === "GROUP") {
      groupIdx += 1;
      lineIdx = 0;
      lastParent = it.id || null;
      return { ...it, number: it.number || String(groupIdx) };
    }
    if (lastParent !== (it.parentId ?? null)) {
      lineIdx = 0;
      lastParent = it.parentId ?? null;
      // if a line appears with no preceding group, count it under group 1
      if (groupIdx === 0) groupIdx = 1;
    }
    lineIdx += 1;
    return { ...it, number: it.number || `${groupIdx},${lineIdx}` };
  });
}

/** Ensure a flat list (no groups) is wrapped so it still renders correctly. */
export function normalizeItems(items: QItem[]): QItem[] {
  if (!items || items.length === 0) return [];
  const hasGroup = items.some((i) => i.kind === "GROUP");
  if (hasGroup) return items;
  return [{ id: "g-default", kind: "GROUP", parentId: null, description: "Items", number: "1" }, ...items.map((i) => ({ ...i, kind: "LINE" as const, parentId: "g-default" }))];
}