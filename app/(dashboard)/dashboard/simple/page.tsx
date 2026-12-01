"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles, Plus, Users, FileText, Receipt, FolderKanban, CheckSquare, ArrowRight, Clock,
} from "lucide-react";
import { Card, Button, PageLoader, Badge } from "@/components/dashboard/ui";
import { api } from "@/lib/client";
import { formatMoney } from "@/lib/utils";

interface Lead { id: string; status: string }
interface Quote { id: string; status: string; total: number }
interface Invoice { id: string; status: string; total: number; paid: number; dueDate?: string }
interface JobCard { id: string; title: string; status: string; number: string }
interface Task { id: string; title: string; status: string; assigneeId?: string }
interface Me { user: { name: string; role: string; id: string } }

export default function SimpleTodayPage() {
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<Me | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [jobs, setJobs] = useState<JobCard[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<Me>("/api/auth/me").catch(() => null),
      api.get<Lead[]>("/api/leads").catch(() => []),
      api.get<Quote[]>("/api/quotes").catch(() => []),
      api.get<Invoice[]>("/api/invoices").catch(() => []),
      api.get<JobCard[]>("/api/jobCards").catch(() => []),
      api.get<Task[]>("/api/tasks").catch(() => []),
    ]).then(([m, l, q, i, j, t]) => {
      setMe(m); setLeads(l); setQuotes(q); setInvoices(i); setJobs(j); setTasks(t);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  const myId = me?.user.id;
  const name = me?.user.name?.split(" ")[0] || "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const newLeads = leads.filter((l) => l.status === "NEW");
  const quotesDraft = quotes.filter((q) => q.status === "DRAFT");
  const quotesAwaiting = quotes.filter((q) => ["SENT", "VIEWED"].includes(q.status));
  const overdue = invoices.filter((i) => i.status === "OVERDUE" || (i.status !== "PAID" && i.status !== "VOID" && i.dueDate && new Date(i.dueDate) < new Date()));
  const activeJobs = jobs.filter((j) => j.status === "ACTIVE" || j.status === "PLANNED");
  const myTasks = tasks.filter((t) => t.assigneeId === myId && t.status !== "DONE");

  const actions = [
    { show: newLeads.length > 0, icon: Users, color: "blue", title: `${newLeads.length} new enquir${newLeads.length > 1 ? "ies" : "y"}`, desc: "Respond quickly to win the work", href: "/dashboard/leads", cta: "View enquiries" },
    { show: quotesDraft.length > 0, icon: FileText, color: "amber", title: `${quotesDraft.length} quote${quotesDraft.length > 1 ? "s" : ""} to send`, desc: "Finish and send to the client", href: "/dashboard/quotes", cta: "Open quotes" },
    { show: quotesAwaiting.length > 0, icon: Clock, color: "amber", title: `${quotesAwaiting.length} quote${quotesAwaiting.length > 1 ? "s" : ""} awaiting reply`, desc: "Follow up to close the deal", href: "/dashboard/quotes", cta: "Follow up" },
    { show: overdue.length > 0, icon: Receipt, color: "red", title: `${overdue.length} overdue invoice${overdue.length > 1 ? "s" : ""}`, desc: `${formatMoney(overdue.reduce((s, i) => s + (i.total - i.paid), 0))} outstanding`, href: "/dashboard/invoices", cta: "Send reminders" },
    { show: activeJobs.length > 0, icon: FolderKanban, color: "green", title: `${activeJobs.length} active job${activeJobs.length > 1 ? "s" : ""}`, desc: "Keep work moving", href: "/dashboard/simple/jobs", cta: "Open jobs" },
    { show: myTasks.length > 0, icon: CheckSquare, color: "green", title: `${myTasks.length} task${myTasks.length > 1 ? "s" : ""} for you`, desc: "Your to-do list", href: "/dashboard/projects", cta: "View tasks" },
  ].filter((a) => a.show);

  const tones: Record<string, string> = {
    blue: "bg-blue-100 text-blue-700",
    amber: "bg-amber-100 text-amber-700",
    red: "bg-red-100 text-red-700",
    green: "bg-green-100 text-green-700",
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Greeting */}
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-bold text-[var(--earth-dark)]">{greeting}, {name} 👋</h1>
        <p className="text-sm text-[var(--stone-gray)] mt-1">Here&apos;s what to do next. Tap a card to get started.</p>
      </div>

      {/* Big New Job button */}
      <Link href="/dashboard/simple/new" className="block mb-6">
        <div className="rounded-2xl bg-[var(--clay-brown)] text-white p-6 flex items-center justify-between shadow-lg hover:bg-[var(--clay-brown-dark)] transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center"><Plus className="w-7 h-7" /></div>
            <div>
              <p className="font-bold text-lg">Start a new job</p>
              <p className="text-white/80 text-sm">3 easy steps — we&apos;ll do the rest</p>
            </div>
          </div>
          <ArrowRight className="w-6 h-6" />
        </div>
      </Link>

      {/* Next actions */}
      <h2 className="font-bold text-[var(--earth-dark)] mb-3">Do these next</h2>
      {actions.length === 0 ? (
        <Card className="p-10 text-center text-[var(--stone-gray)]">You&apos;re all caught up 🎉</Card>
      ) : (
        <div className="space-y-3">
          {actions.map((a, i) => (
            <Link key={i} href={a.href}>
              <Card className="p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${tones[a.color]}`}>
                  <a.icon className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[var(--earth-dark)]">{a.title}</p>
                  <p className="text-sm text-[var(--stone-gray)]">{a.desc}</p>
                </div>
                <span className="text-sm font-semibold text-[var(--clay-brown)] whitespace-nowrap">{a.cta} →</span>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Quick links */}
      <h2 className="font-bold text-[var(--earth-dark)] mt-8 mb-3">Quick links</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { href: "/dashboard/simple/jobs", label: "Jobs", icon: FolderKanban },
          { href: "/dashboard/leads", label: "Enquiries", icon: Users },
          { href: "/dashboard/quotes", label: "Quotes", icon: FileText },
          { href: "/dashboard/invoices", label: "Invoices", icon: Receipt },
          { href: "/dashboard/documents", label: "Files", icon: FolderOpenIcon },
          { href: "/dashboard/ai", label: "AI Helper", icon: Sparkles },
        ].map((q) => (
          <Link key={q.href} href={q.href}>
            <Card className="p-4 flex flex-col items-center gap-2 hover:shadow-md transition-shadow">
              <q.icon className="w-6 h-6 text-[var(--clay-brown)]" />
              <span className="text-sm font-medium text-[var(--earth-dark)]">{q.label}</span>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

// small inline icon to avoid extra import churn
function FolderOpenIcon(props: any) {
  return <svg xmlns="http://www.w3.org/2000/svg" width={props.className} height={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 0Z" /></svg>;
}