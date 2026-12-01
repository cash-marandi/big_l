"use client";

import { useState } from "react";
import { Send, CheckCircle2 } from "lucide-react";

export default function ShareRequestForm({
  token,
  audience,
}: {
  token: string;
  audience: string;
}) {
  const [name, setName] = useState("");
  const [role, setRole] = useState(audience === "BUILDER" ? "Builder" : "Client");
  const [type, setType] = useState("REQUEST");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/share/${token}/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, role, type, message }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to send");
      }
      setSent(true);
      setMessage("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send");
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-2xl bg-green-50 border border-green-200 p-6 text-center">
        <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto mb-2" />
        <p className="font-semibold text-green-800">Request sent</p>
        <p className="text-sm text-green-700 mt-1">
          The Select Group team has been notified and will get back to you.
        </p>
        <button
          onClick={() => setSent(false)}
          className="mt-3 text-sm font-semibold text-[var(--clay-brown)] hover:underline"
        >
          Send another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-[var(--earth-dark)] mb-1">
            Your name
          </label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[var(--clay-brown)]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[var(--earth-dark)] mb-1">
            I am a
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 text-sm bg-white focus:outline-none focus:border-[var(--clay-brown)]"
          >
            <option>Builder</option>
            <option>Client</option>
            <option>Draftsman</option>
            <option>Engineer</option>
            <option>Other</option>
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-[var(--earth-dark)] mb-1">
          Type
        </label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 text-sm bg-white focus:outline-none focus:border-[var(--clay-brown)]"
        >
          <option value="REQUEST">Request / question</option>
          <option value="REPORT">Site report</option>
          <option value="DRAWING_REQUEST">Drawing request</option>
          <option value="INFO">Information</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-[var(--earth-dark)] mb-1">
          Message
        </label>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your request or report…"
          className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 text-sm resize-none focus:outline-none focus:border-[var(--clay-brown)]"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={sending}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--clay-brown)] text-white font-semibold text-sm hover:bg-[var(--clay-brown-dark)] disabled:opacity-60"
      >
        <Send className="w-4 h-4" /> {sending ? "Sending…" : "Send to Select Group"}
      </button>
    </form>
  );
}