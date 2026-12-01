"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, ArrowRight, Check } from "lucide-react";
import { Card, Badge, ProgressBar, PageLoader, EmptyState } from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";

interface Stage { key: string; label: string; status: string }
interface JobCard { id: string; number: string; title: string; status: string; progress: number; projectId: string; stages: Stage[] }

export default function SimpleJobsPage() {
  const [jobs, setJobs] = useState<JobCard[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try { setJobs(await api.get<JobCard[]>("/api/jobCards")); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const advance = async (job: JobCard, index: number) => {
    const stages = job.stages.map((s, i) => ({ ...s, status: i < index ? "DONE" : i === index ? "ACTIVE" : "PENDING" }));
    const done = stages.filter((s) => s.status === "DONE").length;
    const progress = Math.round((done / Math.max(1, stages.length)) * 100);
    const status = progress === 100 ? "COMPLETE" : "ACTIVE";
    try {
      await api.put(`/api/jobCards/${job.id}`, { stages, progress, status });
      setJobs((prev) => prev.map((j) => j.id === job.id ? { ...j, stages, progress, status } : j));
      toast(`Moved to ${stages[index].label}`);
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  if (loading) return <PageLoader />;

  const active = jobs.filter((j) => j.status !== "COMPLETE");
  const done = jobs.filter((j) => j.status === "COMPLETE");

  const renderCard = (job: JobCard) => {
    const current = job.stages.findIndex((s) => s.status === "ACTIVE");
    return (
      <Card key={job.id} className="p-5">
        <div className="flex items-start justify-between mb-1">
          <span className="text-xs font-mono text-[var(--stone-gray)]">{job.number}</span>
          <Badge status={job.status} />
        </div>
        <Link href={`/dashboard/projects/${job.projectId}/jobcards/${job.id}`} className="block">
          <h3 className="font-bold text-[var(--earth-dark)] hover:text-[var(--clay-brown)]">{job.title}</h3>
        </Link>
        <div className="mt-3">
          <div className="flex justify-between text-xs text-[var(--stone-gray)] mb-1"><span>Progress</span><span className="font-semibold text-[var(--earth-dark)]">{job.progress}%</span></div>
          <ProgressBar value={job.progress} />
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {job.stages.map((s, i) => {
            const isCurrent = i === current && job.status !== "COMPLETE";
            const isDone = s.status === "DONE" || job.status === "COMPLETE";
            return (
              <button key={i} onClick={() => advance(job, i)} title="Tap to move here"
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1"
                style={{ background: isCurrent ? "var(--clay-brown)" : isDone ? "rgba(34,197,94,0.15)" : "rgba(0,0,0,0.04)", color: isCurrent ? "#fff" : isDone ? "#15803d" : "var(--stone-gray)" }}>
                {isDone && <Check className="w-3 h-3" />}{s.label}
              </button>
            );
          })}
        </div>
      </Card>
    );
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-[var(--earth-dark)]">Jobs</h1>
          <p className="text-sm text-[var(--stone-gray)] mt-1">Tap a stage to move the job forward.</p>
        </div>
        <Link href="/dashboard/simple/new" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--clay-brown)] text-white text-sm font-semibold hover:bg-[var(--clay-brown-dark)]">
          <Plus className="w-4 h-4" /> New job
        </Link>
      </div>

      {jobs.length === 0 ? (
        <Card><EmptyState icon={<FolderIcon />} title="No jobs yet" description="Start your first job in 3 easy steps." action={<Link href="/dashboard/simple/new" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--clay-brown)] text-white text-sm font-semibold"><Plus className="w-4 h-4" /> New job</Link>} /></Card>
      ) : (
        <div className="space-y-6">
          {active.length > 0 && <div className="grid md:grid-cols-2 gap-4">{active.map(renderCard)}</div>}
          {done.length > 0 && (
            <>
              <h2 className="font-bold text-[var(--earth-dark)] mt-4">Completed</h2>
              <div className="grid md:grid-cols-2 gap-4">{done.map(renderCard)}</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function FolderIcon() { return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 0Z" /></svg>; }