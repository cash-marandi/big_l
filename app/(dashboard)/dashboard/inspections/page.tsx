"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  MapPin,
  Sparkles,
  ClipboardCheck,
  LocateFixed,
  ImagePlus,
  X,
} from "lucide-react";
import {
  Card,
  Button,
  Badge,
  Modal,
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

interface Observation {
  id?: string;
  category: string;
  description: string;
  status: string;
  photoPaths?: string;
}
interface Inspection {
  id: string;
  title: string;
  date: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  weather?: string;
  summary?: string;
  status: string;
  project?: { id: string; name: string };
  inspector?: { name: string };
  items: Observation[];
}
interface Project { id: string; name: string }

const blankObs = (): Observation => ({ category: "General", description: "", status: "OK" });
const blank = { projectId: "", title: "", date: "", location: "", weather: "", summary: "" };

export default function InspectionsPage() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [items, setItems] = useState<Observation[]>([blankObs()]);
  const [coords, setCoords] = useState<{ latitude?: number; longitude?: number }>({});
  const [saving, setSaving] = useState(false);

  const [viewing, setViewing] = useState<Inspection | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);

  const load = async () => {
    try {
      const [i, p] = await Promise.all([
        api.get<Inspection[]>("/api/inspections"),
        api.get<Project[]>("/api/projects").catch(() => []),
      ]);
      setInspections(i);
      setProjects(p);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setForm({ ...blank, date: new Date().toISOString().slice(0, 10) });
    setItems([blankObs()]);
    setCoords({});
    setOpen(true);
  };

  const locate = () => {
    if (!navigator.geolocation) return toast("Geolocation not supported", "error");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        toast("Location captured");
      },
      () => toast("Could not get location", "error")
    );
  };

  const uploadPhoto = async (
    file: File,
    index: number
  ): Promise<string | null> => {
    try {
      const fd = new FormData();
      fd.append("file", file);
      const up = await api.post<{ path: string }>("/api/upload", fd);
      const name = up.path.split("/").pop()!;
      const next = [...items];
      const existing = next[index].photoPaths ? JSON.parse(next[index].photoPaths!) : [];
      next[index] = { ...next[index], photoPaths: JSON.stringify([...existing, up.path]) };
      setItems(next);
      return name;
    } catch {
      toast("Photo upload failed", "error");
      return null;
    }
  };

  const save = async () => {
    if (!form.projectId) return toast("Select a project", "error");
    setSaving(true);
    try {
      await api.post("/api/inspections", {
        ...form,
        ...coords,
        status: "COMPLETE",
        items,
      });
      toast("Inspection saved");
      setOpen(false);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const generateReport = async (insp: Inspection) => {
    setAiBusy(true);
    setAiReport(null);
    try {
      const observations = insp.items
        .map((o) => `- [${o.status}] (${o.category}) ${o.description}`)
        .join("\n");
      const res = await runAI("site_report", {
        projectName: insp.project?.name,
        location: insp.location,
        date: insp.date,
        inspector: insp.inspector?.name,
        weather: insp.weather,
        notes: insp.summary,
        observations,
      });
      setAiReport(res.result);
    } catch (e) {
      toast(e instanceof Error ? e.message : "AI failed", "error");
    } finally {
      setAiBusy(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div>
      <PageHeader
        title="Site inspections"
        subtitle={`${inspections.length} inspections logged`}
        action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New inspection</Button>}
      />

      {inspections.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ClipboardCheck className="w-7 h-7" />}
            title="No inspections yet"
            description="Capture site visits with geo-tagged photos, observations and AI-written reports."
            action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New inspection</Button>}
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {inspections.map((insp) => {
            const issues = insp.items.filter((i) => i.status === "ISSUE").length;
            return (
              <Card key={insp.id} className="p-5 flex flex-col">
                <div className="flex items-start justify-between mb-2">
                  <Badge status={issues > 0 ? "ISSUE" : insp.status} />
                  <span className="text-xs text-[var(--stone-gray)]">{formatDate(insp.date)}</span>
                </div>
                <h3 className="font-bold text-[var(--earth-dark)]">{insp.title}</h3>
                <p className="text-xs text-[var(--stone-gray)] mt-1">{insp.project?.name || "No project"}</p>
                {insp.location && (
                  <p className="text-xs text-[var(--stone-gray)] mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {insp.location}
                  </p>
                )}
                <div className="mt-3 flex items-center gap-3 text-xs text-[var(--stone-gray)]">
                  <span>{insp.items.length} observations</span>
                  {issues > 0 && <span className="text-red-600 font-semibold">{issues} issues</span>}
                  {insp.latitude != null && <span>📍 geo-tagged</span>}
                </div>
                <div className="mt-4 pt-3 border-t border-black/5 flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 !py-2"
                    onClick={() => {
                      setViewing(insp);
                      setAiReport(null);
                    }}
                  >
                    View
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex-1 !py-2"
                    onClick={() => {
                      setViewing(insp);
                      setAiReport(null);
                      generateReport(insp);
                    }}
                  >
                    <Sparkles className="w-4 h-4" /> AI report
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New site inspection"
        size="xl"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} loading={saving}>Save inspection</Button></>}
      >
        <div className="grid sm:grid-cols-2 gap-4 mb-5">
          <Field label="Project" required>
            <Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
              <option value="">Select project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
          <Field label="Title" required>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Date">
            <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <Field label="Weather">
            <Input value={form.weather} onChange={(e) => setForm({ ...form, weather: e.target.value })} placeholder="e.g. Sunny, 28°C" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Location">
              <div className="flex gap-2">
                <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Site address" />
                <Button variant="outline" onClick={locate} className="whitespace-nowrap"><LocateFixed className="w-4 h-4" /> GPS</Button>
              </div>
              {coords.latitude != null && (
                <p className="text-xs text-green-600 mt-1">📍 {coords.latitude.toFixed(5)}, {coords.longitude?.toFixed(5)}</p>
              )}
            </Field>
          </div>
        </div>

        <h4 className="font-semibold text-sm text-[var(--earth-dark)] mb-2">Observations</h4>
        <div className="space-y-3">
          {items.map((o, i) => (
            <div key={i} className="rounded-xl border border-black/10 p-3">
              <div className="grid sm:grid-cols-[1fr_130px_120px_40px] gap-2 mb-2">
                <Input placeholder="Observation" value={o.description} onChange={(e) => setItems(items.map((x, idx) => idx === i ? { ...x, description: e.target.value } : x))} />
                <Select value={o.category} onChange={(e) => setItems(items.map((x, idx) => idx === i ? { ...x, category: e.target.value } : x))}>
                  {["General", "Structural", "Civil", "Safety", "Finishes", "Services"].map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
                <Select value={o.status} onChange={(e) => setItems(items.map((x, idx) => idx === i ? { ...x, status: e.target.value } : x))}>
                  <option value="OK">OK</option>
                  <option value="ISSUE">Issue</option>
                  <option value="N/A">N/A</option>
                </Select>
                <button onClick={() => setItems(items.filter((_, idx) => idx !== i))} className="p-2 rounded-lg hover:bg-red-50 text-red-500 justify-self-end"><Trash2 className="w-4 h-4" /></button>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/10 text-xs font-medium cursor-pointer hover:bg-black/5">
                  <ImagePlus className="w-3.5 h-3.5" /> Add photo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadPhoto(f, i); e.target.value = ""; }} />
                </label>
                {o.photoPaths && JSON.parse(o.photoPaths).map((p: string) => {
                  const name = p.split("/").pop();
                  return (
                    <div key={p} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/files/${name}`} alt="site" className="w-14 h-14 rounded-lg object-cover" />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <Button variant="outline" onClick={() => setItems([...items, blankObs()])} className="mt-3"><Plus className="w-4 h-4" /> Add observation</Button>

        <div className="mt-5">
          <Field label="Summary">
            <Textarea rows={3} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </Field>
        </div>
      </Modal>

      {/* View modal */}
      <Modal
        open={!!viewing}
        onClose={() => { setViewing(null); setAiReport(null); }}
        title={viewing?.title}
        size="lg"
      >
        {viewing && (
          <div>
            <div className="flex flex-wrap gap-4 text-sm text-[var(--stone-gray)] mb-4">
              <span>{viewing.project?.name}</span>
              <span>{formatDate(viewing.date)}</span>
              {viewing.location && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {viewing.location}</span>}
              {viewing.latitude != null && <span>📍 {viewing.latitude.toFixed(4)}, {viewing.longitude?.toFixed(4)}</span>}
            </div>
            {viewing.summary && <p className="text-sm text-[var(--earth-dark)] mb-4 whitespace-pre-wrap">{viewing.summary}</p>}
            <div className="space-y-2">
              {viewing.items.map((o, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 rounded-xl border border-black/5">
                  <Badge status={o.status} />
                  <div className="flex-1">
                    <p className="text-sm text-[var(--earth-dark)]">{o.description}</p>
                    <p className="text-xs text-[var(--stone-gray)]">{o.category}</p>
                    {o.photoPaths && (
                      <div className="flex gap-2 mt-2">
                        {JSON.parse(o.photoPaths).map((p: string) => {
                          const name = p.split("/").pop();
                          return (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={p} src={`/api/files/${name}`} alt="site" className="w-16 h-16 rounded-lg object-cover" />
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {aiReport && (
              <div className="mt-5">
                <h4 className="font-semibold text-sm flex items-center gap-2 mb-2"><Sparkles className="w-4 h-4 text-[var(--clay-brown)]" /> AI-generated report</h4>
                <pre className="whitespace-pre-wrap text-xs bg-[var(--sand-light)]/40 rounded-xl p-4 max-h-96 overflow-y-auto">{aiReport}</pre>
              </div>
            )}
            <div className="mt-5 flex gap-2">
              <Button variant="secondary" onClick={() => generateReport(viewing)} loading={aiBusy}><Sparkles className="w-4 h-4" /> Generate AI report</Button>
              <Button variant="ghost" onClick={() => { setViewing(null); setAiReport(null); }}><X className="w-4 h-4" /> Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}