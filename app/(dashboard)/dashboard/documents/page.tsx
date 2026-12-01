"use client";

import { useEffect, useRef, useState } from "react";
import { Upload, FileText, Trash2, Sparkles, FolderOpen } from "lucide-react";
import {
  Card,
  CardHeader,
  Button,
  Badge,
  Field,
  Input,
  Select,
  Textarea,
  PageHeader,
  PageLoader,
  EmptyState,
} from "@/components/dashboard/ui";
import { api, toast, runAI } from "@/lib/client";
import { formatDate } from "@/lib/utils";

interface Doc {
  id: string;
  name: string;
  category: string;
  path: string;
  size: number;
  createdAt: string;
  project?: { id: string; name: string };
}
interface Project { id: string; name: string }

const CATEGORIES = ["General", "Drawing", "Report", "Certificate", "Contract", "Other"];

export default function DocumentsPage() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState("General");
  const [projectId, setProjectId] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // AI assistant
  const [docText, setDocText] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);

  const load = async () => {
    try {
      const [d, p] = await Promise.all([
        api.get<Doc[]>("/api/documents"),
        api.get<Project[]>("/api/projects").catch(() => []),
      ]);
      setDocs(d);
      setProjects(p);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const up = await api.post<{ path: string; name: string; size: number; mimeType: string }>("/api/upload", fd);
      await api.post("/api/documents", {
        name: file.name,
        category,
        projectId: projectId || null,
        path: up.path,
        size: up.size,
        mimeType: up.mimeType,
      });
      toast("Document uploaded");
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const remove = async (id: string) => {
    await api.del(`/api/documents/${id}`).catch(() => {});
    toast("Document removed");
    load();
  };

  const runDocAI = async () => {
    if (!docText.trim()) return toast("Paste some document text first", "info");
    setAiBusy(true);
    setAiResult(null);
    try {
      const res = await runAI("doc_assistant", { name: "Pasted document", text: docText });
      setAiResult(res.result);
    } catch (e) {
      toast(e instanceof Error ? e.message : "AI failed", "error");
    } finally {
      setAiBusy(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div>
      <PageHeader title="Documents" subtitle={`${docs.length} files · drawings, reports, certificates & contracts`} />

      <Card className="mb-6">
        <div className="p-5 flex flex-col lg:flex-row gap-4 lg:items-end">
          <div className="flex-1">
            <Field label="Upload document">
              <label
                className={`flex items-center justify-center gap-2 w-full py-8 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
                  uploading ? "border-black/10 bg-black/5" : "border-[var(--sand-beige)] hover:bg-[var(--sand-light)]/50"
                }`}
              >
                <Upload className="w-6 h-6 text-[var(--clay-brown)]" />
                <span className="text-sm font-medium text-[var(--earth-dark)]">
                  {uploading ? "Uploading…" : "Click to choose a file (PDF, DWG, images, docs)"}
                </span>
                <input ref={fileRef} type="file" className="hidden" onChange={upload} disabled={uploading} />
              </label>
            </Field>
          </div>
          <div className="w-full lg:w-48">
            <Field label="Category">
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
          </div>
          <div className="w-full lg:w-56">
            <Field label="Link to project">
              <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">No project</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
          </div>
        </div>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="overflow-hidden">
            <CardHeader title="All documents" />
            {docs.length === 0 ? (
              <EmptyState icon={<FolderOpen className="w-7 h-7" />} title="No documents" description="Upload your first drawing, report or certificate above." />
            ) : (
              <div className="divide-y divide-black/5">
                {docs.map((d) => (
                  <div key={d.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="w-10 h-10 rounded-lg bg-[var(--sand-light)] flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-[var(--clay-brown)]" />
                    </div>
                    <a href={d.path} target="_blank" rel="noreferrer" className="flex-1 min-w-0 hover:underline">
                      <p className="text-sm font-medium text-[var(--earth-dark)] truncate">{d.name}</p>
                      <p className="text-xs text-[var(--stone-gray)]">
                        {d.category}{d.project ? ` · ${d.project.name}` : ""} · {formatDate(d.createdAt)} · {Math.round(d.size / 1024)} KB
                      </p>
                    </a>
                    <Badge>{d.category}</Badge>
                    <button onClick={() => remove(d.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* AI doc assistant */}
        <Card>
          <CardHeader
            title={<span className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-[var(--clay-brown)]" /> AI document assistant</span>}
            subtitle="Summarise & extract key facts"
          />
          <div className="p-5 space-y-3">
            <Textarea rows={6} placeholder="Paste a specification, contract or report text here…" value={docText} onChange={(e) => setDocText(e.target.value)} />
            <Button onClick={runDocAI} loading={aiBusy} className="w-full"><Sparkles className="w-4 h-4" /> Analyse document</Button>
            {aiResult && (
              <pre className="whitespace-pre-wrap text-xs bg-[var(--sand-light)]/40 rounded-xl p-3 max-h-72 overflow-y-auto">{aiResult}</pre>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}