"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Ruler, Inbox } from "lucide-react";
import { Card, CardHeader, Badge, PageLoader, EmptyState } from "@/components/dashboard/ui";
import { api } from "@/lib/client";

interface JobCard { id: string; number: string; title: string; projectId: string; draftsmanId?: string }
interface Drawing { id: string; number: string; title: string; discipline: string; currentRevision: number; status: string; jobCardId: string; projectId: string; revisions: { version: number; path: string }[] }
interface Doc { id: string; name: string; purpose?: string; path: string; projectId?: string; jobCardId?: string }

export default function DrawingsPage() {
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<string>("");
  const [jobCards, setJobCards] = useState<JobCard[]>([]);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<{ user: { id: string } }>("/api/auth/me").catch(() => null),
      api.get<JobCard[]>("/api/jobCards").catch(() => []),
      api.get<Drawing[]>("/api/drawings").catch(() => []),
      api.get<Doc[]>("/api/documents").catch(() => []),
    ]).then((r) => {
      setMe(r[0]?.user?.id || "");
      setJobCards(r[1]);
      setDrawings(r[2]);
      setDocs(r[3]);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  const myCards = jobCards.filter((j) => j.draftsmanId === me);
  const referenceDocs = docs.filter((d) => (d.purpose || "REFERENCE") === "REFERENCE");

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-bold text-[var(--earth-dark)]">Drawings</h1>
        <p className="text-sm text-[var(--stone-gray)] mt-1">Drawing register and your drafting queue.</p>
      </div>

      <Card className="mb-6">
        <CardHeader title={<span className="flex items-center gap-2"><Inbox className="w-4 h-4 text-[var(--clay-brown)]" /> My drafting queue</span>} subtitle="Job cards assigned to you — open one to see the reference plans to draft from" />
        {myCards.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-[var(--stone-gray)]">No job cards assigned to you as draftsman.</div>
        ) : (
          <div className="divide-y divide-black/5">
            {myCards.map((j) => {
              const refDocs = referenceDocs.filter((d) => d.jobCardId === j.id || d.projectId === j.projectId);
              return (
                <Link key={j.id} href={`/dashboard/projects/${j.projectId}/jobcards/${j.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-black/[0.02]">
                  <div className="w-10 h-10 rounded-lg bg-[var(--sand-light)] flex items-center justify-center flex-shrink-0">
                    <Ruler className="w-5 h-5 text-[var(--clay-brown)]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[var(--earth-dark)] truncate">{j.title}</p>
                    <p className="text-xs text-[var(--stone-gray)]">{j.number} · {refDocs.length} reference file(s)</p>
                  </div>
                  <span className="text-xs font-semibold text-[var(--clay-brown)]">Open →</span>
                </Link>
              );
            })}
          </div>
        )}
      </Card>

      <Card>
        <CardHeader title="Drawing register" subtitle={`${drawings.length} drawings`} />
        {drawings.length === 0 ? (
          <EmptyState icon={<Ruler className="w-7 h-7" />} title="No drawings yet" description="Drawings added on a job card appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-black/[0.02] text-left text-xs uppercase text-[var(--stone-gray)]">
                <tr><th className="px-4 py-3">Number</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Discipline</th><th className="px-4 py-3">Rev</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Job card</th></tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {drawings.map((d) => (
                  <tr key={d.id} className="hover:bg-black/[0.02]">
                    <td className="px-4 py-3 font-mono text-xs">{d.number}</td>
                    <td className="px-4 py-3">
                      {d.title}
                      {d.revisions && d.revisions.length > 0 && (
                        <a href={d.revisions[d.revisions.length - 1].path} target="_blank" rel="noreferrer" className="ml-2 text-xs text-[var(--clay-brown)]">latest</a>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--stone-gray)]">{d.discipline}</td>
                    <td className="px-4 py-3">{d.currentRevision}</td>
                    <td className="px-4 py-3"><Badge status={d.status} /></td>
                    <td className="px-4 py-3"><Link href={`/dashboard/projects/${d.projectId}/jobcards/${d.jobCardId}`} className="text-xs font-semibold text-[var(--clay-brown)]">Open →</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}