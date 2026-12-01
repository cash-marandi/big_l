# Select Group — Civil Engineering Platform

A complete operating platform for **Select Group (Pty) Ltd**, a consulting civil &
structural engineering firm in Nelspruit, Mpumalanga. It combines the public
marketing website with a full **staff dashboard**, a **client portal**, and an
**AI copilot** — all built to help the company **save time, save money, and make
more money** by attending to clients quickly and easily.

Built with **Next.js 16 (App Router) + React 19 + Tailwind CSS 4**, backed by
**MongoDB** (MongoDB Atlas or a local MongoDB instance). The data layer keeps an
in-memory cache for speed and writes through to MongoDB in the background.

---

## Features

### Staff dashboard (the 10 core features)
1. **Overview dashboard** — revenue, outstanding, active projects, pipeline, revenue chart, lead pipeline, active projects, overdue invoices, AI banner.
2. **Leads & CRM** — kanban pipeline (New → Contacted → Proposal → Won/Lost), list view, lead capture, assignment, values, **convert lead → project**, AI triage.
3. **Project management** — stages (Inquiry → Design → Approval → Construction → Handover → Complete), progress, budget, tasks, documents, inspections, finance, AI cost estimate.
4. **Quotations** — line-item builder with VAT, statuses, print/PDF, **convert quote → invoice**.
5. **Invoicing & payments** — invoices with line items, record payments (EFT/Card/Cash/PayFast/Ozow/Yoco), automatic PAID/OVERDUE status, printable invoices.
6. **Clients** — client records linked to projects, quotes and invoices.
7. **Site inspections** — geo-tagged (GPS) observations with photos and status, plus **AI site-report writing**.
8. **Document management** — upload drawings/reports/certificates, link to projects, AI document assistant.
9. **Team management** — staff & engineer accounts with roles (Admin/Engineer/Staff) and active/inactive control.
10. **Reports & analytics** — revenue trend, invoice/project breakdowns, top clients, KPIs, and **AI business insights**.

Plus: **notifications** (in-app bell), **activity log**, **company settings**, **auth** with secure sessions.

### AI features (10 tools, powered by OpenRouter)
1. Proposal generator · 2. Enquiry triage · 3. Site-report writer · 4. Document assistant ·
5. Cost & risk estimator · 6. Meeting minutes · 7. Assistant chatbot · 8. Business intelligence ·
9. Compliance watchdog · 10. Marketing engine.

> ⚠️ AI output is a **draft**. A registered engineer must verify all technical and
> commercial content before use.

### Public website
Marketing site (Home, About, Services, Portfolio, News, Contact) with a **real,
working contact form** that captures leads into the CRM (no more lost enquiries).

### Client portal
Clients log in to see **their** projects, invoices, documents and inspections —
scoped strictly to their own records.

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Create your local env file
copy .env.example .env.local      # Windows: copy .env.example .env.local
#    then set MONGODB_URL (and OPENROUTER_API_KEY) in .env.local

# 3. Create the first admin login (stored in MongoDB)
node scripts/create-admin.mjs     # or: npm run db:create-admin

# 4. Run
npm run dev                       # http://localhost:3000
```

Open **http://localhost:3000**, click **Staff Login** (top of the website) or go
to **/login**.

### First login (created by the script)
| Role  | Email                   | Password    | Notes                          |
|-------|-------------------------|-------------|--------------------------------|
| Admin | admin@selectgroup.co.za | admin@1234  | Create more users in **Team**  |

> After logging in, go to **Dashboard → Team → Add member** to create engineer,
> staff and client accounts. Change the admin password before deploying.

---

## AI configuration (OpenRouter)

1. Create a key at https://openrouter.ai/keys
2. Add it to `.env.local`:
   ```
   OPENROUTER_API_KEY="sk-or-..."
   # optional:
   OPENROUTER_MODEL="google/gemini-2.0-flash-exp:free"
   ```
3. Restart the dev server. The **AI Studio** (`/dashboard/ai`) and all AI buttons
   come to life. Without a key, AI features show a friendly "not configured"
   message and everything else keeps working.

## Email (optional)

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` in `.env.local`
to receive email notifications (e.g. new website enquiries). If unset, emails are
only logged to the server console.

---

## Scripts

| Command              | Description                          |
|----------------------|--------------------------------------|
| `npm run dev`        | Start dev server                     |
| `npm run build`      | Production build                     |
| `npm run start`      | Serve production build               |
| `npm run db:create-admin` | Create/update the admin login     |
| `npm run lint`       | Lint                                 |

> `npm run db:seed` / `db:reset` are legacy JSON-store seeders and are not used
> with MongoDB. Use `db:create-admin` to create the first login, then add users
> from the dashboard.

---

## Project structure

```
app/
  (dashboard)/        # protected staff area (own layout + sidebar)
    dashboard/        # overview, leads, projects, quotes, invoices,
                      # clients, inspections, documents, team, reports,
                      # ai, settings
  portal/             # client portal
  login/              # staff login
  quote/[id]/print    # printable quotation
  invoice/[id]/print  # printable invoice
  api/                # REST API (auth, ai, contact, upload, files,
                      # + generic [resource] CRUD)
components/
  dashboard/          # dashboard UI kit, sidebar, topbar, charts
  portal/             # client portal shell
  sections/ ui/       # public marketing site
lib/
  db.ts               # MongoDB data store (in-memory cache + write-through)
  auth.ts             # sessions, password hashing, roles
  resources.ts        # domain logic for every resource
  ai.ts               # OpenRouter client + prompts for all 10 AI tools
  pdf.ts              # server-side PDF generation (pdf-lib)
  notify.ts email.ts settings.ts utils.ts server.ts client.ts
instrumentation.ts    # connects to MongoDB at server startup
scripts/create-admin.mjs  # create the first admin login
scripts/seed.mjs      # legacy JSON demo seeder (not used with MongoDB)
storage/              # db.json + uploaded files (git-ignored)
```

## Data & security notes

- **Database:** MongoDB — connection via `MONGODB_URL` (database name via
  `MONGODB_DB`, default `selectgroup`). The server connects and preloads the
  cache at startup (`instrumentation.ts`); writes persist to MongoDB in the
  background. Uploaded files live in `storage/uploads` (or Cloudinary if
  configured — see `.env.example`).
- **Passwords** are hashed with scrypt; **sessions** are opaque random tokens in a
  `HttpOnly`, `SameSite=Lax` cookie (`Secure` automatically on HTTPS).
- **Authorisation** is enforced in the data layer and every API route, not just the UI.
- AI keys stay server-side; never exposed to the browser.

---

Built for Select Group (Pty) Ltd — ECSA & NHBRC registered consulting engineers.