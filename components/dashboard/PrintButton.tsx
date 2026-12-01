"use client";

import { Printer } from "lucide-react";

export default function PrintButton({ label = "Print / Save PDF" }: { label?: string }) {
  return (
    <button
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--clay-brown)] text-white font-semibold text-sm hover:bg-[var(--clay-brown-dark)] print:hidden"
    >
      <Printer className="w-4 h-4" /> {label}
    </button>
  );
}