"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Users, Shield } from "lucide-react";
import {
  Card,
  Button,
  Badge,
  Modal,
  Field,
  Input,
  Select,
  PageHeader,
  PageLoader,
  EmptyState,
  ConfirmDialog,
  Avatar,
} from "@/components/dashboard/ui";
import { api, toast } from "@/lib/client";
import { formatDate } from "@/lib/utils";
import {
  MODULES,
  ROLE_PRESETS,
  ROLE_LABELS,
  normalizePermissions,
  type UserPermissions,
} from "@/lib/permissions";

interface TeamUser {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  active: boolean;
  permissions?: UserPermissions | string | null;
  specialties?: string | null;
  createdAt: string;
  _count?: { projects: number; tasks: number };
}

const ROLES = ["ADMIN", "ENGINEER", "DRAFTSMAN", "STAFF"];

const blank = {
  name: "",
  email: "",
  role: "STAFF",
  phone: "",
  specialties: "",
  password: "",
  active: true,
  permissions: ROLE_PRESETS.STAFF as UserPermissions,
};

export default function TeamPage() {
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TeamUser | null>(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = async () => {
    try {
      setUsers(await api.get<TeamUser[]>("/api/users"));
    } catch {
      toast("Admin access required", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...blank, permissions: { ...ROLE_PRESETS.STAFF } });
    setOpen(true);
  };
  const openEdit = (u: TeamUser) => {
    setEditing(u);
    setForm({
      name: u.name,
      email: u.email,
      role: u.role,
      phone: u.phone || "",
      specialties: u.specialties || "",
      password: "",
      active: u.active,
      permissions: normalizePermissions(u),
    });
    setOpen(true);
  };

  const setRole = (role: string) => {
    setForm({ ...form, role, permissions: { ...ROLE_PRESETS[role] } });
  };

  const toggleModule = (key: string) => {
    const mods = form.permissions.modules.includes(key)
      ? form.permissions.modules.filter((m) => m !== key)
      : [...form.permissions.modules, key];
    setForm({ ...form, permissions: { ...form.permissions, modules: mods } });
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) {
        const { password, ...rest } = form;
        await api.put(`/api/users/${editing.id}`, { ...rest, ...(password ? { password } : {}) });
        toast("User updated");
      } else {
        await api.post("/api/users", form);
        toast("User created");
      }
      setOpen(false);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteId) return;
    await api.del(`/api/users/${deleteId}`).catch(() => {});
    toast("User removed");
    setDeleteId(null);
    load();
  };

  if (loading) return <PageLoader />;

  return (
    <div>
      <PageHeader
        title="Team"
        subtitle={`${users.length} members · manage roles & granular access`}
        action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> Add member</Button>}
      />

      {users.length === 0 ? (
        <Card><EmptyState icon={<Users className="w-7 h-7" />} title="No team members" /></Card>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {users.map((u) => {
            const perms = normalizePermissions(u);
            return (
              <Card key={u.id} className="p-5">
                <div className="flex items-start gap-3">
                  <Avatar name={u.name} size={44} />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-[var(--earth-dark)] truncate">{u.name}</h3>
                    <p className="text-xs text-[var(--stone-gray)] truncate">{u.email}</p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <Badge status={u.role} />
                      {!u.active && <span className="text-xs text-red-600 font-semibold">Inactive</span>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(u)} className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--stone-gray)]"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => setDeleteId(u.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-black/5 text-xs text-[var(--stone-gray)] space-y-1">
                  <p className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> {perms.modules.length} modules · {perms.scope === "ALL" ? "All projects" : "Assigned only"}{perms.viewFinancials ? " · Financials" : ""}</p>
                  <p>{u._count?.projects ?? 0} projects · {u._count?.tasks ?? 0} tasks · Joined {formatDate(u.createdAt)}</p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit member" : "Add team member"}
        size="lg"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} loading={saving}>{editing ? "Save" : "Add member"}</Button></>}
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Full name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Email" required>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={!!editing} />
          </Field>
          <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Specialty (e.g. Structural, Civil)"><Input value={form.specialties} onChange={(e) => setForm({ ...form, specialties: e.target.value })} /></Field>
          <Field label="Role">
            <Select value={form.role} onChange={(e) => setRole(e.target.value)}>
              {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r] || r}</option>)}
            </Select>
          </Field>
          <Field label={editing ? "New password (blank = keep)" : "Temporary password"}>
            <Input type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editing ? "••••••••" : "min 6 characters"} />
          </Field>
        </div>

        {/* Permissions matrix */}
        <div className="mt-6 pt-5 border-t border-black/5">
          <h4 className="font-semibold text-sm text-[var(--earth-dark)] mb-1">Access permissions</h4>
          <p className="text-xs text-[var(--stone-gray)] mb-3">Choose exactly what this user can see. Changes apply immediately.</p>
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2 mb-4">
            {MODULES.filter((m) => m.key !== "overview").map((m) => (
              <label key={m.key} className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.permissions.modules.includes(m.key)} onChange={() => toggleModule(m.key)} className="w-4 h-4 accent-[var(--clay-brown)]" />
                <span className="text-[var(--earth-dark)]">{m.label}</span>
              </label>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Project data scope">
              <Select
                value={form.permissions.scope}
                onChange={(e) => setForm({ ...form, permissions: { ...form.permissions, scope: e.target.value } })}
              >
                <option value="ALL">All projects</option>
                <option value="ASSIGNED">Only assigned projects</option>
              </Select>
            </Field>
            <Field label="Financial data">
              <Select
                value={String(form.permissions.viewFinancials)}
                onChange={(e) => setForm({ ...form, permissions: { ...form.permissions, viewFinancials: e.target.value === "true" } })}
              >
                <option value="false">Hide budgets & financials</option>
                <option value="true">Show budgets & financials</option>
              </Select>
            </Field>
          </div>
          {editing && (
            <div className="mt-4">
              <Field label="Account active">
                <Select value={String(form.active)} onChange={(e) => setForm({ ...form, active: e.target.value === "true" })}>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </Select>
              </Field>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={remove} message="Remove this team member? Their assigned items become unassigned." />
    </div>
  );
}