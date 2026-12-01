"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CalendarDays, FileText, CheckCircle2, Circle, ClipboardCheck } from "lucide-react";
import { Card, Badge, ProgressBar, PageLoader, EmptyState } from "@/components/dashboard/ui";
import { api } from "@/lib/client";
import { formatDate } from "@/lib/utils";

interface Detail {
  id: string;
  name: string;
  reference: string;
  status: string;
  progress: number;
  description?: string;
  location?: string;
  dueDate?: string;
  manager?: { name: string };
  tasks: { id: string; title: string; status: string }[];
  documents: { id: string; name: string; category: string; path: string }[];
  inspections: { id: string; title: string; date: string; status: string; summary?: string }[];
}

export default function PortalProjectPage() {
  const params = useParams();
  const id = params.id as string;
  const [project, setProject] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Detail>(`/api/projects/${id}`).then(setProject).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageLoader />;
  if (!project) return <div className="p-8">Project not found.</div>;

  return (
    <div>
      <Link href="/portal" className="inline-flex items-center gap-2 text-sm text-[var(--stone-gray)] hover:text-[var(--clay-brown)] mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to portal
      </Link>

      <Card className="p-6 mb-5">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-xs font-mono text-[var(--stone-gray)]">{project.reference}</span>
          <Badge status={project.status} />
        </div>
        <h1 className="text-2xl font-bold text-[var(--earth-dark)]">{project.name}</h1>
        <div className="flex flex-wrap gap-4 mt-2 text-sm text-[var(--stone-gray)]">
          <span className="flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" /> Due {formatDate(project.dueDate)}</span>
          {project.location && <span>📍 {project.location}</span>}
          {project.manager && <span>Manager: {project.manager.name}</span>}
        </div>
        <div className="mt-5">
          <div className="flex justify-between text-xs text-[var(--stone-gray)] mb-1"><span>Progress</span><span className="font-semibold text-[var(--earth-dark)]">{project.progress}%</span></div>
          <ProgressBar value={project.progress} />
        </div>
        {project.description && <p className="text-sm text-[var(--stone-gray)] mt-4 whitespace-pre-wrap">{project.description}</p>}
      </Card>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <div className="px-6 py-4 border-b border-black/5"><h2 className="font-bold text-[var(--earth-dark)]">Project tasks</h2></div>
          {project.tasks.length === 0 ? <div className="px-6 py-10 text-center text-sm text-[var(--stone-gray)]">No tasks</div> : (
            <div className="divide-y divide-black/5">
              {project.tasks.map((t) => (
                <div key={t.id} className="flex items-center gap-3 px-6 py-3">
                  {t.status === "DONE" ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Circle className="w-4 h-4 text-[var(--stone-gray)]" />}
                  <span className={`text-sm flex-1 ${t.status === "DONE" ? "line-through text-[var(--stone-gray)]" : "text-[var(--earth-dark)]"}`}>{t.title}</span>
                  <Badge status={t.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="px-6 py-4 border-b border-black/5"><h2 className="font-bold text-[var(--earth-dark)]">Documents</h2></div>
          {project.documents.length === 0 ? <div className="px-6 py-10 text-center text-sm text-[var(--stone-gray)]">No documents</div> : (
            <div className="divide-y divide-black/5">
              {project.documents.map((d) => (
                <a key={d.id} href={d.path} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-6 py-3 hover:bg-black/[0.02]">
                  <FileText className="w-4 h-4 text-[var(--clay-brown)]" />
                  <div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{d.name}</p><p className="text-xs text-[var(--stone-gray)]">{d.category}</p></div>
                </a>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-5">
        <div className="px-6 py-4 border-b border-black/5 flex items-center gap-2"><ClipboardCheck className="w-4 h-4 text-[var(--clay-brown)]" /><h2 className="font-bold text-[var(--earth-dark)]">Site inspections</h2></div>
        {project.inspections.length === 0 ? (
          <EmptyState icon={<ClipboardCheck className="w-7 h-7" />} title="No inspections" />
        ) : (
          <div className="divide-y divide-black/5">
            {project.inspections.map((insp) => (
              <div key={insp.id} className="px-6 py-3">
                <div className="flex items-center justify-between"><p className="font-medium text-sm">{insp.title}</p><Badge status={insp.status} /></div>
                <p className="text-xs text-[var(--stone-gray)]">{formatDate(insp.date)}</p>
                {insp.summary && <p className="text-sm text-[var(--stone-gray)] mt-1 line-clamp-2">{insp.summary}</p>}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}