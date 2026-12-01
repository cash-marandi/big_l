# Select Group Platform — Build Plan
**Theme:** Make every Project / Job Card the connected "hub" — with role-based access, configurable workflows, and a single source of truth.

Status: Draft for approval · No code yet · Prepared for Select Group (Pty) Ltd

---

## 1. Goals & guiding principles

1. **One job = one record.** A Job Card is the umbrella; the Project is its execution. Quotes, deposit, drawings, reviews, NHBRC, change orders, invoices, inspections, requests and share links all attach to that job.
2. **No double entry.** Accepting a quote / taking a deposit should *create* the job and the deposit invoice automatically.
3. **Least privilege by default.** Every user only sees the modules and the projects they are assigned to. Admins tick exactly what a new user may access.
4. **Every project is different.** The workflow steps are configurable per project (add / remove / reorder), driven by templates.
5. **Drawings flow to the right person.** The director uploads the client's plans/reference drawings; the assigned draftsman opens the project and sees exactly what to draft from.
6. **Status is derived from real activity**, not set blindly — a per-project timeline is the system of record.

---

## 2. Your 3 new requirements (explicit)

- **R1 — Director uploads reference plans into the project.** A director/admin uploads the design/plan/drawing (client plans, survey, brief) to the project. The assigned draftsman opens the project → Documents and sees the files they must use to create the structural drawings.
- **R2 — Granular role-based access.** When creating a user the admin selects allowed modules + data scope. Example: an **Engineer** does **not** see Quotations or Invoices — only Projects, Inspections, Reports, Documents and Tasks for projects they are assigned to.
- **R3 — Configurable project steps.** On creating a project/job card the admin can add/remove/reorder the workflow steps that apply to that specific project (e.g. skip "NHBRC" for a private structural job).

---

## 3. Data model (new & changed)

> SQLite/Mongo-style collections. IDs are strings. Dates ISO. Status fields are strings (validated in app).

### New collections
| Collection | Purpose | Key fields |
|---|---|---|
| **jobCards** | Umbrella record per job (the hub) | id, number `JC-YYYY-0001`, projectId, clientId, quoteId, status (DRAFT/ACTIVE/ON_HOLD/CLOSED), contractPrice, depositInvoiceId, directorId, draftsmanId, engineerId, nhbrcReference, nhbrcSubmittedAt, nhbrcApprovedAt, startDate, dueDate |
| **drawings** | Drawing register with revisions | id, jobCardId, projectId, number `S-100`, title, discipline (Structural/Civil/Arch), currentRevision, status (DRAFT/FOR_REVIEW/APPROVED/ISSUED/PRINTED/SUBMITTED_NHBRC/NHBRC_APPROVED/REJECTED), revisions[] {version, path, note, uploadedBy, uploadedAt}, createdAt |
| **transmittals** | Who received which drawing revision | id, projectId, drawingIds[], sentToName, sentToRole, method (LINK/EMAIL/HAND), shareLinkId?, sentBy, sentAt, acknowledgedAt |
| **changeOrders** | Scope/price changes | id, jobCardId, projectId, number `CO-YYYY-0001`, title, scope, amount, status (REQUESTED/APPROVED/DECLINED/INVOICED), requestedBy, approvedBy, approvedAt, invoiceId? |
| **rfis** | Drawing/site queries | id, projectId, drawingId?, question, answer, status (OPEN/ANSWERED), askedBy, answeredBy |
| **projectActivity** | Per-project timeline (system of record) | id, projectId, userId, type, message, meta, createdAt |
| **stageTemplates** | Reusable workflow templates | id, name (e.g. "NHBRC Housing", "Commercial", "Infrastructure"), stages[] {key, label, defaultAssigneeRole} |

### Changed collections
| Collection | Additions |
|---|---|
| **projects** | `type`, `stages[]` {key,label,order,status(PENDING/ACTIVE/DONE/SKIPPED),assigneeId?,dueDate?}, `jobCardId`, `contractPrice`, `templateId` |
| **users** | `permissions` { modules[], scope: ALL\|ASSIGNED, viewFinancials: bool }, `specialties` (e.g. Structural/Civil), `active` |
| **invoices** | `jobCardId`, `milestone` (Deposit/Drafting/Review/NHBRC/Approved/Progress), `changeOrderId?` |
| **documents** | `purpose` (REFERENCE/FOR_DRAFTING/FOR_REVIEW/ISSUED), `audience` (INTERNAL/SHARE), `stageKey?` |
| **shareLinks** | `role` (CLIENT/BUILDER/DRAFTSMAN), `canSubmit`, `drawingIds[]` (limit to specific drawings), `canApprove` |
| **settings** | `stageTemplates` default, `defaultPermissions` per role |

---

## 4. Role-based access control (R2)

### Permission catalog (what the admin ticks)
- **Modules:** Overview, Leads, Projects, Quotes, Invoices, Clients, Inspections, Documents, Drawings, Reports, Team, Settings, AI.
- **Data scope:** `ALL` (everything) or `ASSIGNED` (only projects/tasks/drawings where the user is the manager, draftsman, engineer, or assignee).
- **Flags:** `viewFinancials` (quotes/invoices/budgets/profit), `manageTeam`, `createShareLinks`, `approveDrawings`, `uploadDrawings`.

### Role presets (admin can override per user)
| Role | Modules | Scope | Financials |
|---|---|---|---|
| **Admin/Director** | All | ALL | Yes |
| **Engineer** | Projects, Drawings, Inspections, Documents, Reports, Tasks | ASSIGNED | **No** |
| **Draftsman** | Projects, Drawings, Documents, Tasks | ASSIGNED | No |
| **Staff/Coordinator** | Projects, Clients, Inspections, Documents, Leads | ASSIGNED | No |
| **Client** | Client Portal only | own | own invoices |

### Enforcement (3 layers)
1. **Navigation/UI** — hide modules the user can't access; hide financial tabs/budgets when `viewFinancials=false`.
2. **API/data layer** — every request checks module permission; `ASSIGNED` scope filters queries to the user's projects.
3. **Mutations** — create/edit/delete gated by module + flags.

### Files/screens affected
- Team page: "Add member" gets a **permissions matrix** (tick modules, choose scope, financial toggle) + specialty.
- `lib/auth.ts` + `lib/resources.ts`: permission checks + scope filters.
- Sidebar/Topbar: render only permitted modules.
- Project detail: hide Finance tab unless permitted.

---

## 5. Configurable project workflow (R3)

- On **New Project / Job Card**, admin selects a **template** (from `stageTemplates`) or "Custom".
- The step list is editable: **add**, **remove**, **rename**, **reorder**, and **assign a role/person** per step.
- The project stores its own `stages[]`; the pipeline UI and progress % render from **that** list (not a global constant).
- Skipped steps are marked `SKIPPED` and excluded from progress.
- Templates can be edited in Settings and reused.

### Screens
- New Project wizard: Details → Template → **Steps editor** → Assign team → Create.
- Project detail pipeline renders `project.stages`.

---

## 6. Document flow — director → draftsman (R1)

- **Upload** with a **purpose** tag: `REFERENCE` (client plans/brief), `FOR_DRAFTING`, `FOR_REVIEW`, `ISSUED`.
- **Draftsman "My queue"**: a view listing projects assigned to them with their `REFERENCE`/`FOR_DRAFTING` documents front and centre — click in, see what to draft from.
- **Drawings register**: draftsman uploads the structural drawing as a new **Drawing** (number + revision); it goes to `FOR_REVIEW`.
- **Engineer/Director review**: approve (→ `APPROVED`/`ISSUED`) or reject with comment (→ new revision).
- **Transmittal**: when issued, log who received which revision (share link / email / hand) — closes the loop to NHBRC/builder/client.

---

## 7. The 7 connection features → build items

### F1. Job Card hub (one record)
- **Data:** `jobCards` + links on projects/invoices/drawings/documents.
- **Screens:** Job Card page (summary of commercial + execution + files + timeline).
- **API:** `jobCards` resource (list/get/create/update).
- **Phase:** 0–1.

### F2. Auto lifecycle: Quote → Job Card → Project → Deposit invoice
- **Logic:** Quote `ACCEPTED` (or deposit recorded) → create Job Card + Project (from template) + draft Deposit invoice; deposit `PAID` → job `ACTIVE`, project stage → first execution step.
- **Screens:** "Convert to job" button on accepted quotes; deposit prompt.
- **API:** quote update triggers; `jobCards.create`.
- **Phase:** 1.

### F3. Drawing register + revisions + transmittals
- **Data:** `drawings`, `transmittals`.
- **Screens:** Drawings tab (register table, upload new revision, status chips), Transmittal modal, Draftsman queue.
- **API:** `drawings`, `transmittals` resources; file upload reused.
- **Phase:** 2.

### F4. Approvals, RFIs & Change Orders → budget + invoice
- **Data:** `changeOrders`, `rfis`.
- **Logic:** CO approved → add to contract price/budget → optional invoice on approval; client approves via share link.
- **Screens:** Change Orders tab, RFI list, approval actions in share page.
- **API:** `changeOrders`, `rfis`.
- **Phase:** 3.

### F5. Milestone / progress billing + profitability
- **Data:** invoice `milestone` + `jobCardId`; pull line items from quote/CO.
- **Screens:** "New invoice from job" (choose milestone/stage), per-job profitability card (budget vs actual vs invoiced vs paid).
- **API:** invoices create with milestone; reports.
- **Phase:** 3.

### F6. Unified project timeline + derived status
- **Data:** `projectActivity`.
- **Logic:** every mutation writes an activity; pipeline suggests next stage from activity.
- **Screens:** Timeline tab / right rail on project.
- **API:** `projectActivity` list.
- **Phase:** 0–1 (foundational), enriched later.

### F7. External collaboration that syncs back
- **Data:** shareLinks `role`/`canSubmit`/`drawingIds`; shareRequests → tasks.
- **Screens:** Share tab (role + permissions + drawing selection), builder/client/draftsman shared page with tasks/approvals, "Requests" tab.
- **API:** shareLinks, shareRequests, share request endpoint.
- **Phase:** 4.

### Bonus — AI connective tissue
- **Missing-link checker** (e.g. "quote accepted, no job card", "NHBRC approved, no completion invoice", "issued rev B but client has rev A").
- **Auto daily job summary** for the director.
- **Phase:** 5.

---

## 8. Screen inventory

**New:** Job Card detail · Drawings register · Transmittals · Change Orders · RFIs · Draftsman "My queue" · Project timeline · Per-job profitability · New-Project wizard (steps editor) · Team permissions matrix.

**Changed:** Project detail (tabs: Overview, Drawings, Tasks, Inspections, Change Orders, Invoices, Share, Requests, Timeline, AI) · Quotes (Convert to job) · Invoices (from job/milestone) · Share page (approvals/tasks) · Sidebar/Topbar (permission-aware).

---

## 9. API surface (REST resources)

`jobCards`, `drawings`, `transmittals`, `changeOrders`, `rfis`, `projectActivity`, `stageTemplates` + existing `projects`, `quotes`, `invoices`, `documents`, `shareLinks`, `shareRequests`, `users` (with permissions). All behind the RBAC checks in §4.

---

## 10. Phased delivery plan

| Phase | Deliverables | Outcome |
|---|---|---|
| **0 — Foundations** | RBAC (permissions model + enforcement + Team matrix), custom project stages + templates, Job Card entity, project timeline, director-upload purpose tags | Users see only what they should; projects have configurable steps; job hub exists |
| **1 — Connect the lifecycle** | Quote→Job→Project→Deposit auto-flow, status sync, "Convert to job", Job Card page | No double entry; accepted work becomes an active job instantly |
| **2 — Drawings** | Drawings register + revisions, transmittals, draftsman queue, engineer review actions | Director→draftsman→engineer→issue loop digitised |
| **3 — Changes & billing** | Change orders, RFIs, milestone/progress invoices, per-job profitability | Scope changes priced & billed; cash flow visible |
| **4 — External** | Role-based share links (view/submit/approve), builder/client/draftsman tasks syncing back | Site & clients work in the system, not WhatsApp |
| **5 — AI & polish** | Missing-link checker, daily summaries, performance/UX pass | Proactive "what's stuck" intelligence |

Each phase is shippable and independently testable.

---

## 11. Testing & acceptance
- **RBAC tests:** log in as Engineer/Draftsman/Staff/Client and confirm modules, projects and financials are correctly hidden/scoped.
- **Lifecycle test:** accept a quote → job + project + deposit invoice created; pay deposit → job active, stage advanced.
- **Drawing test:** director uploads reference plan → draftsman sees it in queue → uploads rev A → engineer approves → transmittal logged → share link shows latest rev.
- **Change order test:** CO approved → budget updates → invoice on approval.
- **Custom steps test:** create a project skipping NHBRC → progress and pipeline reflect only included steps.

---

## 12. Risks & decisions needed
- **Scope:** 5 phases is large — approve phase by phase.
- **RBAC complexity:** start module-level + scope; add field-level later.
- **Drawings storage:** local disk now; move to **Cloudinary** (keys already provided) before production.
- **Accounting:** invoices are internal; optional QuickBooks/Xero export later.

### Decisions I need from you
1. Approve the **Job Card ↔ Project** split (commercial vs execution) or prefer a single combined record?
2. Should **Engineers** see project **budgets** (not full invoices)? (Recommended: no.)
3. Which **project templates** to seed first (e.g. NHBRC Housing, Commercial, Infrastructure, Private Structural)?
4. Start with **Phase 0** now?

---

## 13. Suggested first step
Approve Phase 0. It delivers the three things you asked for most — **role-based access, configurable project steps, and the director→draftsman document flow + Job Card hub** — and is the foundation everything else plugs into.