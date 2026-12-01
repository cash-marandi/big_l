"use client";

import { Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Input, Button, Select } from "@/components/dashboard/ui";
import { computeTotals, UNIT_OPTIONS, type QItem } from "@/lib/quoteTemplate";
import { formatMoney } from "@/lib/utils";

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export function ItemsEditor({
  items,
  onChange,
  taxRate,
  onTaxRateChange,
}: {
  items: QItem[];
  onChange: (items: QItem[]) => void;
  taxRate: number;
  onTaxRateChange: (rate: number) => void;
}) {
  const [openIncludes, setOpenIncludes] = useState<Record<string, boolean>>({});

  const update = (id: string, patch: Partial<QItem>) =>
    onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const addGroup = () =>
    onChange([...items, { id: uid(), kind: "GROUP", parentId: null, description: "New stage", number: "" }]);

  const addLine = (parentId: string | null) =>
    onChange([...items, { id: uid(), kind: "LINE", parentId, description: "", unit: "ea", quantity: 1, unitPrice: 0, rateOnly: false, includes: [] }]);

  const remove = (id: string) => {
    const toRemove = new Set<string>([id]);
    items.filter((i) => i.parentId === id).forEach((c) => c.id && toRemove.add(c.id));
    onChange(items.filter((i) => !i.id || !toRemove.has(i.id)));
  };

  const groups = items.filter((i) => i.kind === "GROUP");
  const totals = computeTotals(items, taxRate);

  return (
    <div>
      <div className="space-y-4">
        {groups.map((g) => {
          const lines = items.filter((i) => i.kind === "LINE" && (i.parentId || null) === (g.id || null));
          return (
            <div key={g.id} className="rounded-xl border border-black/10 overflow-hidden">
              {/* Group header */}
              <div className="flex items-center gap-2 bg-[var(--sand-light)]/60 px-3 py-2">
                <span className="w-6 text-center text-xs font-bold text-[var(--clay-brown)]">{g.number || "—"}</span>
                <Input
                  value={g.description}
                  onChange={(e) => update(g.id!, { description: e.target.value })}
                  placeholder="Stage / group name (e.g. DESIGN DEVELOPMENT)"
                  className="flex-1 !py-1.5 font-semibold"
                />
                <button onClick={() => remove(g.id!)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
              </div>

              {/* Lines */}
              <div className="divide-y divide-black/5">
                {lines.map((ln) => {
                  const amount = (Number(ln.quantity) || 0) * (Number(ln.unitPrice) || 0);
                  const inc = ln.includes || [];
                  const open = openIncludes[ln.id!];
                  return (
                    <div key={ln.id} className="px-3 py-3">
                      <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                        <Input
                          value={ln.number || ""}
                          onChange={(e) => update(ln.id!, { number: e.target.value })}
                          placeholder="auto"
                          className="sm:w-16 !py-1.5 text-center text-xs"
                          title="Item number (blank = auto)"
                        />
                        <Input
                          value={ln.description}
                          onChange={(e) => update(ln.id!, { description: e.target.value })}
                          placeholder="Sub-item description"
                          className="flex-1 !py-1.5"
                        />
                        <Select value={ln.unit || "ea"} onChange={(e) => update(ln.id!, { unit: e.target.value })} className="sm:w-20 !py-1.5 text-xs">
                          {UNIT_OPTIONS.map((u) => <option key={u} value={u}>{u}</option>)}
                        </Select>
                        <Input type="number" min={0} value={ln.quantity ?? 1} onChange={(e) => update(ln.id!, { quantity: Number(e.target.value) })} className="sm:w-16 !py-1.5" />
                        <Input type="number" min={0} value={ln.unitPrice ?? 0} onChange={(e) => update(ln.id!, { unitPrice: Number(e.target.value) })} className="sm:w-24 !py-1.5" />
                        <span className="sm:w-24 text-right text-sm font-semibold text-[var(--earth-dark)]">{ln.rateOnly ? "RATE ONLY" : formatMoney(amount)}</span>
                        <label className="flex items-center gap-1 text-xs cursor-pointer whitespace-nowrap">
                          <input type="checkbox" checked={!!ln.rateOnly} onChange={(e) => update(ln.id!, { rateOnly: e.target.checked })} className="w-3.5 h-3.5 accent-[var(--clay-brown)]" />
                          Rate only
                        </label>
                        <button onClick={() => remove(ln.id!)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>

                      {/* Inclusions */}
                      <div className="mt-1.5 flex items-center gap-2">
                        <button onClick={() => setOpenIncludes({ ...openIncludes, [ln.id!]: !open })} className="text-xs font-medium text-[var(--clay-brown)] flex items-center gap-1">
                          {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          Includes ({inc.length})
                        </button>
                      </div>
                      {open && (
                        <div className="mt-1.5 space-y-1.5 pl-4">
                          {inc.map((text, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span className="text-xs text-[var(--stone-gray)] w-4">{idx + 1}.</span>
                              <Input value={text} onChange={(e) => update(ln.id!, { includes: inc.map((t, j) => (j === idx ? e.target.value : t)) })} className="flex-1 !py-1 text-xs" />
                              <button onClick={() => update(ln.id!, { includes: inc.filter((_, j) => j !== idx) })} className="p-1 rounded hover:bg-red-50 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          ))}
                          <button onClick={() => update(ln.id!, { includes: [...inc, ""] })} className="text-xs font-medium text-[var(--clay-brown)]">+ Add inclusion</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="px-3 py-2 bg-black/[0.02]">
                <button onClick={() => addLine(g.id || null)} className="text-xs font-semibold text-[var(--clay-brown)] flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add sub-item
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Button variant="outline" onClick={addGroup} className="mt-3 !py-2"><Plus className="w-4 h-4" /> Add stage / group</Button>

      {/* Totals */}
      <div className="mt-5 ml-auto max-w-xs space-y-2 text-sm">
        <div className="flex justify-between"><span className="text-[var(--stone-gray)]">Subtotal</span><span className="font-semibold">{formatMoney(totals.subtotal)}</span></div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--stone-gray)] flex items-center gap-2">VAT
            <input type="number" value={taxRate} onChange={(e) => onTaxRateChange(Number(e.target.value))} className="w-16 px-2 py-1 rounded-lg border border-black/10 text-sm text-right" />%
          </span>
          <span className="font-semibold">{formatMoney(totals.tax)}</span>
        </div>
        <div className="flex justify-between pt-2 border-t border-black/10 text-base"><span className="font-bold text-[var(--earth-dark)]">Total</span><span className="font-bold text-[var(--clay-brown)]">{formatMoney(totals.total)}</span></div>
        <p className="text-[10px] text-[var(--stone-gray)] text-right">Rate-only items are excluded from the total.</p>
      </div>
    </div>
  );
}