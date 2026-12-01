// Client-safe role/permission catalog & helpers (no server imports).

export interface UserPermissions {
  modules: string[];
  scope: string; // ALL | ASSIGNED
  viewFinancials: boolean;
}

export const MODULES = [
  { key: "overview", label: "Overview" },
  { key: "leads", label: "Leads & CRM" },
  { key: "projects", label: "Projects" },
  { key: "quotes", label: "Quotations" },
  { key: "invoices", label: "Invoices" },
  { key: "clients", label: "Clients" },
  { key: "inspections", label: "Inspections" },
  { key: "documents", label: "Documents" },
  { key: "drawings", label: "Drawings" },
  { key: "reports", label: "Reports" },
  { key: "team", label: "Team" },
  { key: "settings", label: "Settings" },
  { key: "ai", label: "AI Studio" },
] as const;

export const ROLE_PRESETS: Record<string, UserPermissions> = {
  ADMIN: { modules: MODULES.map((m) => m.key), scope: "ALL", viewFinancials: true },
  ENGINEER: { modules: ["overview", "projects", "drawings", "inspections", "documents", "reports"], scope: "ASSIGNED", viewFinancials: false },
  DRAFTSMAN: { modules: ["overview", "projects", "drawings", "documents"], scope: "ASSIGNED", viewFinancials: false },
  STAFF: { modules: ["overview", "leads", "projects", "clients", "inspections", "documents"], scope: "ASSIGNED", viewFinancials: false },
  CLIENT: { modules: ["overview"], scope: "ASSIGNED", viewFinancials: false },
};

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin / Director",
  ENGINEER: "Engineer",
  DRAFTSMAN: "Draftsman",
  STAFF: "Staff / Coordinator",
  CLIENT: "Client",
};

interface PermUser {
  role: string;
  permissions?: unknown;
}

export function normalizePermissions(user: PermUser): UserPermissions {
  const p = user.permissions;
  if (p && typeof p === "object") {
    const obj = p as Partial<UserPermissions>;
    return {
      modules: Array.isArray(obj.modules) ? obj.modules : [],
      scope: obj.scope === "ASSIGNED" ? "ASSIGNED" : "ALL",
      viewFinancials: Boolean(obj.viewFinancials),
    };
  }
  if (typeof p === "string" && p) {
    try {
      return normalizePermissions({ role: user.role, permissions: JSON.parse(p) });
    } catch {
      /* fall through */
    }
  }
  return ROLE_PRESETS[user.role] || ROLE_PRESETS.STAFF;
}

export function can(user: PermUser | null | undefined, module: string): boolean {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  if (module === "overview") return true;
  return normalizePermissions(user).modules.includes(module);
}

export function canViewFinancials(user: PermUser | null | undefined): boolean {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  return normalizePermissions(user).viewFinancials;
}

export function dataScope(user: PermUser | null | undefined): string {
  if (!user) return "ALL";
  if (user.role === "ADMIN") return "ALL";
  return normalizePermissions(user).scope || "ALL";
}