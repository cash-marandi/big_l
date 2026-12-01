"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { HardHat, ArrowLeft, LogIn } from "lucide-react";
import { api } from "@/lib/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/api/auth/login", { email, password });
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[var(--warm-cream)]">
      {/* Left brand panel */}
      <div className="relative hidden lg:flex flex-col justify-between p-12 bg-[var(--earth-dark)] overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: "url('/images/hero_after.png')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[var(--earth-dark)] via-[var(--earth-dark)]/90 to-[var(--clay-brown-dark)]/80" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--clay-brown)] flex items-center justify-center">
              <HardHat className="w-7 h-7 text-white" />
            </div>
            <div>
              <p className="font-bold text-white text-lg leading-tight">Select Group</p>
              <p className="text-white/60 text-sm">Engineering Platform</p>
            </div>
          </div>
        </div>
        <div className="relative z-10">
          <h1 className="text-4xl font-bold text-white leading-tight">
            Engineering excellence,
            <br />
            <span className="text-[var(--sand-beige)]">managed in one place.</span>
          </h1>
          <p className="text-white/60 mt-4 max-w-md">
            Projects, clients, quotes, invoices, site inspections and AI tools — built
            to save time, save money, and win more work.
          </p>
        </div>
        <p className="relative z-10 text-white/40 text-sm">
          © {new Date().getFullYear()} Select Group (Pty) Ltd
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col justify-center px-6 sm:px-12 lg:px-20 py-12">
        <div className="w-full max-w-sm mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[var(--stone-gray)] hover:text-[var(--clay-brown)] mb-8"
          >
            <ArrowLeft className="w-4 h-4" /> Back to website
          </Link>

          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-[var(--clay-brown)] flex items-center justify-center">
              <HardHat className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="font-bold text-[var(--earth-dark)] leading-tight">Select Group</p>
              <p className="text-xs text-[var(--stone-gray)]">Engineering Platform</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-[var(--earth-dark)]">Welcome back</h2>
          <p className="text-sm text-[var(--stone-gray)] mt-1 mb-8">
            Sign in to your staff account.
          </p>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>
          )}

          <form onSubmit={submit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-[var(--earth-dark)] mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@selectgroup.co.za"
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-white text-sm focus:outline-none focus:border-[var(--clay-brown)] focus:ring-2 focus:ring-[var(--clay-brown)]/10"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--earth-dark)] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-white text-sm focus:outline-none focus:border-[var(--clay-brown)] focus:ring-2 focus:ring-[var(--clay-brown)]/10"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--clay-brown)] text-white font-semibold hover:bg-[var(--clay-brown-dark)] transition-all disabled:opacity-50"
            >
              {loading ? "Signing in…" : "Sign in"}
              {!loading && <LogIn className="w-4 h-4" />}
            </button>
          </form>

          <div className="mt-8 p-4 rounded-xl bg-[var(--sand-light)]/60 text-xs text-[var(--stone-gray)]">
            <p className="font-semibold text-[var(--earth-dark)] mb-1">Demo admin</p>
            admin@selectgroup.co.za / admin123
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--warm-cream)]" />}>
      <LoginForm />
    </Suspense>
  );
}