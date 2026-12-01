"use client";

import { Plus, Trash2 } from "lucide-react";
import { Input, Button } from "@/components/dashboard/ui";
import { formatMoney } from "@/lib/utils";

export interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export function LineItemsEditor({
  items,
  onChange,
  taxRate,
  onTaxRateChange,
}: {
  items: LineItem[];
  onChange: (items: LineItem[]) => void;
  taxRate: number;
  onTaxRateChange: (rate: number) => void;
}) {
  const update = (i: number, patch: Partial<LineItem>) => {
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  };
  const add = () => onChange([...items, { description: "", quantity: 1, unitPrice: 0 }]);
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));

  const subtotal = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
  const tax = Math.round(subtotal * taxRate) / 100;
  const total = subtotal + tax;

  return (
    <div>
      <div className="hidden sm:grid grid-cols-[1fr_90px_120px_100px_40px] gap-2 text-xs font-semibold text-[var(--stone-gray)] mb-2 px-1">
        <span>Description</span>
        <span>Qty</span>
        <span>Unit price (R)</span>
        <span className="text-right">Amount</span>
        <span />
      </div>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_90px_120px_100px_40px] gap-2 items-center">
            <Input
              placeholder="Item description"
              value={it.description}
              onChange={(e) => update(i, { description: e.target.value })}
            />
            <Input
              type="number"
              min={0}
              value={it.quantity}
              onChange={(e) => update(i, { quantity: Number(e.target.value) })}
            />
            <Input
              type="number"
              min={0}
              value={it.unitPrice}
              onChange={(e) => update(i, { unitPrice: Number(e.target.value) })}
            />
            <span className="text-sm font-semibold text-right text-[var(--earth-dark)]">
              {formatMoney(it.quantity * it.unitPrice)}
            </span>
            <button
              onClick={() => remove(i)}
              className="p-2 rounded-lg hover:bg-red-50 text-red-500 justify-self-end"
              aria-label="Remove line"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <Button variant="outline" onClick={add} className="mt-3 !py-2">
        <Plus className="w-4 h-4" /> Add line item
      </Button>

      <div className="mt-5 ml-auto max-w-xs space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-[var(--stone-gray)]">Subtotal</span>
          <span className="font-semibold">{formatMoney(subtotal)}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--stone-gray)] flex items-center gap-2">
            VAT
            <input
              type="number"
              value={taxRate}
              onChange={(e) => onTaxRateChange(Number(e.target.value))}
              className="w-16 px-2 py-1 rounded-lg border border-black/10 text-sm text-right"
            />
            %
          </span>
          <span className="font-semibold">{formatMoney(tax)}</span>
        </div>
        <div className="flex justify-between pt-2 border-t border-black/10 text-base">
          <span className="font-bold text-[var(--earth-dark)]">Total</span>
          <span className="font-bold text-[var(--clay-brown)]">{formatMoney(total)}</span>
        </div>
      </div>
    </div>
  );
}