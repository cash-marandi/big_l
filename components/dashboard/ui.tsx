"use client";

import {
  useEffect,
  useState,
  useCallback,
  type ReactNode,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
  type SelectHTMLAttributes,
} from "react";
import { X, Loader2, CheckCircle2, AlertCircle, Info, Inbox } from "lucide-react";
import {
  TOAST_EVENT_NAME,
  type ToastPayload,
  type ToastKind,
} from "@/lib/client";

/* --------------------------------- Toaster --------------------------------- */

export function Toaster() {
  const [toasts, setToasts] = useState<ToastPayload[]>([]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<ToastPayload>).detail;
      setToasts((prev) => [...prev, detail]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== detail.id));
      }, 4000);
    };
    window.addEventListener(TOAST_EVENT_NAME, handler);
    return () => window.removeEventListener(TOAST_EVENT_NAME, handler);
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 w-full max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-3 p-4 rounded-xl shadow-lg text-white animate-[slideIn_.2s_ease] ${
            t.kind === "success"
              ? "bg-green-600"
              : t.kind === "error"
              ? "bg-red-600"
              : "bg-[var(--earth-dark)]"
          }`}
        >
          {t.kind === "success" ? (
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          ) : t.kind === "error" ? (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          ) : (
            <Info className="w-5 h-5 flex-shrink-0" />
          )}
          <span className="text-sm flex-1">{t.message}</span>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- Spinner --------------------------------- */

export function Spinner({ className = "" }: { className?: string }) {
  return <Loader2 className={`w-5 h-5 animate-spin ${className}`} />;
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center py-24">
      <Spinner className="w-8 h-8 text-[var(--clay-brown)]" />
    </div>
  );
}

/* --------------------------------- Button ---------------------------------- */

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline";
const variants: Record<Variant, string> = {
  primary:
    "bg-[var(--clay-brown)] text-white hover:bg-[var(--clay-brown-dark)]",
  secondary:
    "bg-[var(--earth-dark)] text-white hover:bg-black",
  outline:
    "border border-[var(--sand-beige)] text-[var(--earth-dark)] hover:bg-[var(--sand-light)]",
  ghost: "text-[var(--earth-dark)] hover:bg-black/5",
  danger: "bg-red-600 text-white hover:bg-red-700",
};

export function Button({
  variant = "primary",
  loading,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {loading && <Spinner className="w-4 h-4" />}
      {children}
    </button>
  );
}

/* ---------------------------------- Card ----------------------------------- */

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`bg-white rounded-2xl border border-black/5 shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-black/5">
      <div>
        <h3 className="font-bold text-[var(--earth-dark)]">{title}</h3>
        {subtitle && (
          <p className="text-sm text-[var(--stone-gray)] mt-0.5">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}

/* -------------------------------- StatCard --------------------------------- */

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = "clay",
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: ReactNode;
  tone?: "clay" | "green" | "amber" | "blue";
}) {
  const tones = {
    clay: "bg-[var(--clay-brown)]/10 text-[var(--clay-brown)]",
    green: "bg-green-100 text-green-700",
    amber: "bg-amber-100 text-amber-700",
    blue: "bg-blue-100 text-blue-700",
  };
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-[var(--stone-gray)]">{label}</p>
          <p className="text-2xl lg:text-3xl font-bold text-[var(--earth-dark)] mt-1">
            {value}
          </p>
          {hint && <p className="text-xs text-[var(--stone-gray)] mt-1">{hint}</p>}
        </div>
        {icon && (
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${tones[tone]}`}>
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}

/* --------------------------------- Badge ----------------------------------- */

const statusColors: Record<string, string> = {
  // Leads
  NEW: "bg-blue-100 text-blue-700",
  CONTACTED: "bg-indigo-100 text-indigo-700",
  PROPOSAL: "bg-amber-100 text-amber-700",
  WON: "bg-green-100 text-green-700",
  LOST: "bg-red-100 text-red-700",
  // Projects
  INQUIRY: "bg-slate-100 text-slate-700",
  QUOTATION: "bg-amber-100 text-amber-700",
  JOB_CARD: "bg-orange-100 text-orange-700",
  DRAFTING: "bg-blue-100 text-blue-700",
  REVIEW: "bg-purple-100 text-purple-700",
  NHBRC: "bg-indigo-100 text-indigo-700",
  APPROVED: "bg-teal-100 text-teal-700",
  DESIGN: "bg-blue-100 text-blue-700",
  APPROVAL: "bg-purple-100 text-purple-700",
  CONSTRUCTION: "bg-amber-100 text-amber-700",
  HANDOVER: "bg-teal-100 text-teal-700",
  COMPLETE: "bg-green-100 text-green-700",
  ON_HOLD: "bg-red-100 text-red-700",
  // Quotes / Invoices
  DRAFT: "bg-slate-100 text-slate-700",
  SENT: "bg-blue-100 text-blue-700",
  VIEWED: "bg-indigo-100 text-indigo-700",
  ACCEPTED: "bg-green-100 text-green-700",
  DECLINED: "bg-red-100 text-red-700",
  PAID: "bg-green-100 text-green-700",
  OVERDUE: "bg-red-100 text-red-700",
  VOID: "bg-slate-200 text-slate-500",
  // Tasks
  TODO: "bg-slate-100 text-slate-700",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  DONE: "bg-green-100 text-green-700",
  // Misc
  OK: "bg-green-100 text-green-700",
  ISSUE: "bg-red-100 text-red-700",
  "N/A": "bg-slate-100 text-slate-500",
  HIGH: "bg-red-100 text-red-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  LOW: "bg-slate-100 text-slate-600",
  ADMIN: "bg-[var(--clay-brown)] text-white",
  ENGINEER: "bg-blue-100 text-blue-700",
  STAFF: "bg-slate-100 text-slate-700",
  CLIENT: "bg-purple-100 text-purple-700",
};

export function Badge({
  status,
  children,
}: {
  status?: string;
  children?: ReactNode;
}) {
  const key = (status || "").toUpperCase();
  const color = statusColors[key] || "bg-slate-100 text-slate-600";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${color}`}
    >
      {children || key.replace(/_/g, " ")}
    </span>
  );
}

/* ------------------------------- ProgressBar ------------------------------- */

export function ProgressBar({ value }: { value: number }) {
  const v = Math.min(100, Math.max(0, value));
  return (
    <div className="w-full h-2 bg-black/5 rounded-full overflow-hidden">
      <div
        className="h-full bg-[var(--clay-brown)] rounded-full transition-all"
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

/* --------------------------------- Fields ---------------------------------- */

export function Field({
  label,
  error,
  required,
  children,
}: {
  label?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      {label && (
        <label className="block text-sm font-medium text-[var(--earth-dark)] mb-1.5">
          {label} {required && <span className="text-[var(--clay-brown)]">*</span>}
        </label>
      )}
      {children}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}

const fieldClass =
  "w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-white focus:outline-none focus:border-[var(--clay-brown)] focus:ring-2 focus:ring-[var(--clay-brown)]/10 transition";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`text-sm ${fieldClass} ${props.className || ""}`} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`text-sm resize-none ${fieldClass} ${props.className || ""}`}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`text-sm ${fieldClass} ${props.className || ""}`} />
  );
}

/* ---------------------------------- Modal ---------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizes = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className={`relative bg-white rounded-2xl shadow-2xl w-full ${sizes[size]} max-h-[90vh] flex flex-col animate-[popIn_.15s_ease]`}
      >
        {title && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-black/5">
            <h3 className="font-bold text-lg text-[var(--earth-dark)]">{title}</h3>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
        {footer && (
          <div className="flex justify-end gap-3 px-6 py-4 border-t border-black/5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ ConfirmDialog ------------------------------ */

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Are you sure?",
  message,
  confirmLabel = "Delete",
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmLabel?: string;
  loading?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-[var(--stone-gray)]">{message || "This action cannot be undone."}</p>
    </Modal>
  );
}

/* -------------------------------- EmptyState ------------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      <div className="w-16 h-16 rounded-2xl bg-[var(--sand-light)] flex items-center justify-center text-[var(--clay-brown)] mb-4">
        {icon || <Inbox className="w-7 h-7" />}
      </div>
      <h3 className="font-bold text-[var(--earth-dark)]">{title}</h3>
      {description && (
        <p className="text-sm text-[var(--stone-gray)] mt-1 max-w-sm">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ---------------------------------- Tabs ----------------------------------- */

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: string; label: ReactNode }[];
  active: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="flex gap-1 border-b border-black/5 overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
            active === t.key
              ? "border-[var(--clay-brown)] text-[var(--clay-brown)]"
              : "border-transparent text-[var(--stone-gray)] hover:text-[var(--earth-dark)]"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------- SectionTitle ----------------------------- */

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-[var(--earth-dark)]">{title}</h1>
        {subtitle && (
          <p className="text-sm text-[var(--stone-gray)] mt-1">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex gap-3">{action}</div>}
    </div>
  );
}

/* --------------------------------- Avatar ---------------------------------- */

export function Avatar({
  name,
  size = 36,
}: {
  name: string;
  size?: number;
}) {
  const init = name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div
      className="rounded-full bg-[var(--clay-brown)] text-white flex items-center justify-center font-bold flex-shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {init}
    </div>
  );
}

/* ------------------------------- useFetch hook ----------------------------- */

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(() => {
    setLoading(true);
    setError(null);
    fn()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Error"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { data, loading, error, reload: run, setData };
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 p-4 rounded-xl bg-red-50 text-red-700 text-sm">
      <AlertCircle className="w-5 h-5 flex-shrink-0" />
      {message}
    </div>
  );
}