"use client";

import { useEffect, useState } from "react";
import { Save, Building2, Sparkles, Mail } from "lucide-react";
import {
  Card,
  CardHeader,
  Button,
  Field,
  Input,
  Textarea,
  PageHeader,
  PageLoader,
  Badge,
} from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";

const FIELDS = [
  { key: "companyName", label: "Company name" },
  { key: "companyEmail", label: "Company email" },
  { key: "companyPhone", label: "Company phone" },
  { key: "companyAddress", label: "Physical address", type: "textarea" },
  { key: "vatNumber", label: "VAT number" },
  { key: "regNumber", label: "Company registration number" },
  { key: "bankName", label: "Bank name" },
  { key: "bankAccount", label: "Bank account number" },
  { key: "bankBranch", label: "Branch code" },
  { key: "defaultTaxRate", label: "Default VAT % (e.g. 15)" },
  { key: "paymentTerms", label: "Payment terms (days, e.g. 30)" },
  { key: "contactEmail", label: "Enquiries go to (email)", type: "textarea" },
];

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const data = await api.get<Record<string, string>>("/api/settings");
      const initial: Record<string, string> = {};
      for (const f of FIELDS) initial[f.key] = data[f.key] || "";
      setValues(initial);
    } catch {
      toast("Admin access required", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    setSaving(true);
    try {
      await Promise.all(
        Object.entries(values).map(([key, value]) =>
          api.put(`/api/settings/${key}`, { value })
        )
      );
      toast("Settings saved");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Company details, banking & platform configuration"
        action={<Button onClick={save} loading={saving}><Save className="w-4 h-4" /> Save changes</Button>}
      />

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader title={<span className="flex items-center gap-2"><Building2 className="w-4 h-4 text-[var(--clay-brown)]" /> Company details</span>} subtitle="Appears on quotes, invoices and the website" />
          <div className="p-6 grid sm:grid-cols-2 gap-4">
            {FIELDS.map((f) => (
              <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                <Field label={f.label}>
                  {f.type === "textarea" ? (
                    <Textarea rows={2} value={values[f.key] || ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
                  ) : (
                    <Input value={values[f.key] || ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
                  )}
                </Field>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title={<span className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-[var(--clay-brown)]" /> AI configuration</span>} />
            <div className="p-6 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[var(--stone-gray)]">Provider</span>
                <span className="font-semibold">OpenRouter</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--stone-gray)]">API key</span>
                <Badge status="SENT">From .env.local</Badge>
              </div>
              <p className="text-xs text-[var(--stone-gray)] leading-relaxed">
                Add <code className="bg-black/5 px-1 rounded">OPENROUTER_API_KEY</code> to your
                <code className="bg-black/5 px-1 rounded">.env.local</code> to enable all AI tools.
                Optionally set <code className="bg-black/5 px-1 rounded">OPENROUTER_MODEL</code> to override the default model.
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader title={<span className="flex items-center gap-2"><Mail className="w-4 h-4 text-[var(--clay-brown)]" /> Notifications</span>} />
            <div className="p-6 text-sm space-y-2">
              <p className="text-[var(--stone-gray)]">In-app notifications are always on.</p>
              <p className="text-[var(--stone-gray)]">Email notifications work when SMTP is configured:</p>
              <ul className="text-xs text-[var(--stone-gray)] space-y-1">
                <li>· <code className="bg-black/5 px-1 rounded">SMTP_HOST</code></li>
                <li>· <code className="bg-black/5 px-1 rounded">SMTP_PORT</code></li>
                <li>· <code className="bg-black/5 px-1 rounded">SMTP_USER</code></li>
                <li>· <code className="bg-black/5 px-1 rounded">SMTP_PASS</code></li>
                <li>· <code className="bg-black/5 px-1 rounded">SMTP_FROM</code></li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}