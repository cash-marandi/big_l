import { notFound } from "next/navigation";
import { HardHat, MapPin, CalendarDays, FileText, ClipboardCheck, Ruler } from "lucide-react";
import { store, type ShareLink, type Project } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { stageLabel, stageIndex, PIPELINE } from "@/lib/pipeline";
import ShareRequestForm from "@/components/share/ShareRequestForm";

export const dynamic = "force-dynamic";

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sl = store.findOne<ShareLink>("shareLinks", (s) => s.token === token && s.active);
  if (!sl) notFound();
  const project = store.get<Project>("projects", sl.projectId);
  if (!project) notFound();

  let sections: string[] = [];
  try { sections = JSON.parse(sl.sections); } catch {}
  const has = (s: string) => sections.includes(s);
  const isBuilder = sl.audience === "BUILDER";

  const fileHref = (p: string) =>
    p.startsWith("http") ? p : `/share/${token}/file/${p.split("/").pop()}`;

  const manager = project.managerId ? store.get("users", project.managerId) : null;
  const documents = has("documents") ? store.find("documents", (d) => d.projectId === project.id || d.jobCardId === sl.jobCardId) : [];
  const drawings = has("drawings") ? store.find("drawings", (d) => d.projectId === project.id || d.jobCardId === sl.jobCardId) : [];
  const inspections = has("inspections") ? store.find("inspections", (i) => i.projectId === project.id) : [];
  const tasks = store.find("tasks", (t) => t.projectId === project.id);
  const doneTasks = tasks.filter((t) => t.status === "DONE").length;
  const currentIdx = stageIndex(project.status);

  return (
    <div className="min-h-screen bg-[#f7f5f5]">
      <div className="bg-[var(--earth-dark)] text-white">
        <div className="max-w-4xl mx-auto px-4 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--clay-brown)] flex items-center justify-center"><HardHat className="w-6 h-6" /></div>
            <div><p className="font-bold leading-tight">Select Group</p><p className="text-xs text-white/60">Shared with {isBuilder ? "Builder / Site Team" : sl.audience === "DRAFTSMAN" ? "Draftsman" : "Client"}</p></div>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-white/10 border border-white/20">{sl.audience}</span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div className="bg-white rounded-2xl border border-black/5 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-mono text-[var(--stone-gray)]">{project.reference}</span>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold" style={{ background: "rgba(178,34,34,0.1)", color: "var(--clay-brown)" }}>{stageLabel(project.status)}</span>
          </div>
          <h1 className="text-2xl font-bold text-[var(--earth-dark)]">{project.name}</h1>
          <div className="flex flex-wrap gap-4 mt-3 text-sm text-[var(--stone-gray)]">
            {project.location && <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> {project.location}</span>}
            {project.dueDate && <span className="flex items-center gap-1.5"><CalendarDays className="w-4 h-4" /> Due {formatDate(project.dueDate)}</span>}
            {manager && <span>Engineer: {manager.name}</span>}
          </div>
        </div>

        {has("overview") && project.description && (
          <div className="bg-white rounded-2xl border border-black/5 shadow-sm p-6">
            <h2 className="font-bold text-[var(--earth-dark)] mb-2">Overview</h2>
            <p className="text-sm text-[var(--stone-gray)] whitespace-pre-wrap">{project.description}</p>
          </div>
        )}

        {has("progress") && (
          <div className="bg-white rounded-2xl border border-black/5 shadow-sm p-6">
            <h2 className="font-bold text-[var(--earth-dark)] mb-4">Progress</h2>
            <div className="flex items-center gap-2 mb-4">
              <div className="flex-1 h-2.5 bg-black/5 rounded-full overflow-hidden"><div className="h-full bg-[var(--clay-brown)]" style={{ width: `${project.progress}%` }} /></div>
              <span className="text-sm font-bold">{project.progress}%</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PIPELINE.map((stage, i) => {
                const done = currentIdx > i || project.status === "COMPLETE";
                const current = currentIdx === i && project.status !== "COMPLETE";
                return <div key={stage.key} className="px-2.5 py-1 rounded-lg text-[11px] font-medium" style={{ background: current ? "var(--clay-brown)" : done ? "rgba(34,197,94,0.15)" : "rgba(0,0,0,0.04)", color: current ? "#fff" : done ? "#15803d" : "var(--stone-gray)" }}>{stage.short}</div>;
              })}
            </div>
            <p className="text-xs text-[var(--stone-gray)] mt-3">{doneTasks} of {tasks.length} tasks completed</p>
          </div>
        )}

        {has("drawings") && (
          <div className="bg-white rounded-2xl border border-black/5 shadow-sm p-6">
            <h2 className="font-bold text-[var(--earth-dark)] mb-3 flex items-center gap-2"><Ruler className="w-4 h-4 text-[var(--clay-brown)]" /> Drawings</h2>
            {drawings.length === 0 ? <p className="text-sm text-[var(--stone-gray)]">No drawings shared.</p> : (
              <div className="divide-y divide-black/5">
                {drawings.map((d) => {
                  let revs: { version: number; path: string }[] = [];
                  try { revs = JSON.parse(d.revisions || "[]"); } catch {}
                  const latest = revs[revs.length - 1];
                  return (
                    <div key={d.id} className="flex items-center justify-between py-2.5">
                      <div><p className="text-sm font-medium text-[var(--earth-dark)]">{d.number} — {d.title}</p><p className="text-xs text-[var(--stone-gray)]">{d.discipline} · Rev {d.currentRevision}</p></div>
                      {latest && <a href={fileHref(latest.path)} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[var(--clay-brown)]">Download</a>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {has("documents") && (
          <div className="bg-white rounded-2xl border border-black/5 shadow-sm p-6">
            <h2 className="font-bold text-[var(--earth-dark)] mb-3 flex items-center gap-2"><FileText className="w-4 h-4 text-[var(--clay-brown)]" /> Documents</h2>
            {documents.length === 0 ? <p className="text-sm text-[var(--stone-gray)]">No documents.</p> : (
              <div className="divide-y divide-black/5">
                {documents.map((d) => <a key={d.id} href={fileHref(d.path)} target="_blank" rel="noreferrer" className="flex items-center gap-3 py-2.5 hover:bg-black/[0.02]"><FileText className="w-4 h-4 text-[var(--clay-brown)]" /><div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{d.name}</p><p className="text-xs text-[var(--stone-gray)]">{d.category}</p></div><span className="text-xs font-semibold text-[var(--clay-brown)]">Download</span></a>)}
              </div>
            )}
          </div>
        )}

        {has("inspections") && inspections.length > 0 && (
          <div className="bg-white rounded-2xl border border-black/5 shadow-sm p-6">
            <h2 className="font-bold text-[var(--earth-dark)] mb-3 flex items-center gap-2"><ClipboardCheck className="w-4 h-4 text-[var(--clay-brown)]" /> Site inspections</h2>
            <div className="space-y-2">
              {inspections.map((i) => <div key={i.id} className="rounded-xl border border-black/5 p-3"><p className="font-medium text-sm">{i.title}</p><p className="text-xs text-[var(--stone-gray)]">{formatDate(i.date)}</p></div>)}
            </div>
          </div>
        )}

        {sl.canSubmit !== false && (
          <div className="bg-white rounded-2xl border border-black/5 shadow-sm p-6">
            <h2 className="font-bold text-[var(--earth-dark)] mb-1">{isBuilder ? "Submit a request or site report" : "Send a message"}</h2>
            <p className="text-sm text-[var(--stone-gray)] mb-4">Goes straight to the Select Group team.</p>
            <ShareRequestForm token={token} audience={sl.audience} />
          </div>
        )}

        <p className="text-center text-xs text-[var(--stone-gray)] py-4">Shared securely by Select Group (Pty) Ltd</p>
      </div>
    </div>
  );
}