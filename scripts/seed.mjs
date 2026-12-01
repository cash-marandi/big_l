// Seed the platform with a demo admin account and sample data.
// Writes directly to storage/db.json (the zero-dependency JSON store).
// Run with:  node scripts/seed.mjs
import { randomBytes, scryptSync, randomUUID } from "crypto";
import { mkdirSync, writeFileSync } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "storage");
const DB_FILE = path.join(DATA_DIR, "db.json");

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

const now = () => new Date().toISOString();
const days = (n) => new Date(Date.now() + n * 86400000).toISOString();
const id = () => randomUUID();
const year = new Date().getFullYear();

function emptyDB() {
  return {
    users: [], sessions: [], clients: [], leads: [], projects: [], tasks: [],
    quotes: [], quoteItems: [], invoices: [], invoiceItems: [], payments: [],
    documents: [], inspections: [], inspectionItems: [], notifications: [],
    activityLogs: [], settings: [],
  };
}

function build() {
  const db = emptyDB();
  const ts = now();

  const mkUser = (data) => ({
    id: id(), active: true, phone: null, avatar: null, clientId: null,
    createdAt: ts, updatedAt: ts, ...data,
  });

  const admin = mkUser({ name: "Lucky Kwinda", email: "admin@selectgroup.co.za", passwordHash: hashPassword("admin123"), role: "ADMIN", phone: "+27 13 347 0200" });
  const engineer = mkUser({ name: "Thabo Nkosi", email: "engineer@selectgroup.co.za", passwordHash: hashPassword("engineer123"), role: "ENGINEER", phone: "+27 82 000 0001" });
  const staff = mkUser({ name: "Naledi Dlamini", email: "staff@selectgroup.co.za", passwordHash: hashPassword("staff123"), role: "STAFF", phone: "+27 82 000 0002" });

  const mkClient = (data) => ({ id: id(), company: null, email: null, phone: null, address: null, notes: null, createdAt: ts, updatedAt: ts, ...data });
  const client1 = mkClient({ name: "Sipho Ndlovu", company: "Greenfield Developments", email: "sipho@greenfield.co.za", phone: "+27 83 111 1111", address: "Nelspruit, Mpumalanga" });
  const client2 = mkClient({ name: "Mbombela Municipality", company: "Mbombela Local Municipality", email: "projects@mbombela.gov.za", phone: "+27 13 100 0000", address: "Mbombela, Mpumalanga" });

  const portalUser = mkUser({ name: "Sipho Ndlovu", email: "sipho@greenfield.co.za", passwordHash: hashPassword("client123"), role: "CLIENT", clientId: client1.id });

  db.users.push(admin, engineer, staff, portalUser);
  db.clients.push(client1, client2);

  const mkLead = (data) => ({ id: id(), company: null, email: null, phone: null, service: null, message: null, source: "Manual", status: "NEW", value: 0, assignedTo: null, clientId: null, notes: null, createdAt: ts, updatedAt: ts, ...data });
  db.leads.push(
    mkLead({ name: "Anna van der Merwe", company: "White River Estates", email: "anna@wrice.co.za", phone: "+27 84 222 2222", service: "Structural Engineering", message: "We need structural design for 12 new townhouses in White River. Timeline is urgent.", status: "NEW", source: "Website", value: 180000, assignedTo: engineer.id }),
    mkLead({ name: "John Mthembu", email: "john@example.co.za", phone: "+27 84 333 3333", service: "Civil Engineering", message: "Looking for stormwater and road design for a smallholding development.", status: "CONTACTED", source: "Referral", value: 95000, assignedTo: staff.id }),
    mkLead({ name: "Precious Mabuza", company: "Kruger Properties", email: "precious@krugerprop.co.za", service: "Project Management", message: "Need a PM for a commercial complex construction.", status: "PROPOSAL", source: "Website", value: 320000, assignedTo: admin.id }),
  );

  const mkProject = (data) => ({ id: id(), clientId: null, description: null, location: null, startDate: null, dueDate: null, managerId: null, progress: 0, createdAt: ts, updatedAt: ts, ...data });
  const project1 = mkProject({ name: "Riverside Estate — Structural Design", reference: `PRJ-${year}-0001`, clientId: client1.id, description: "Structural design for 24 residential units including foundations and roof structures.", status: "DESIGN", budget: 240000, location: "Nelspruit", startDate: days(-30), dueDate: days(60), progress: 45, managerId: engineer.id });
  const project2 = mkProject({ name: "Mbombela Road Rehabilitation", reference: `PRJ-${year}-0002`, clientId: client2.id, description: "Road rehabilitation and stormwater upgrade for municipal road network.", status: "CONSTRUCTION", budget: 1850000, location: "Mbombela", startDate: days(-90), dueDate: days(30), progress: 70, managerId: admin.id });
  db.projects.push(project1, project2);

  const mkTask = (data) => ({ id: id(), description: null, status: "TODO", priority: "MEDIUM", assigneeId: null, dueDate: null, createdAt: ts, updatedAt: ts, ...data });
  db.tasks.push(
    mkTask({ projectId: project1.id, title: "Complete foundation design calculations", status: "IN_PROGRESS", priority: "HIGH", assigneeId: engineer.id, dueDate: days(5) }),
    mkTask({ projectId: project1.id, title: "Site visit & soil assessment", status: "DONE", priority: "MEDIUM", assigneeId: engineer.id, dueDate: days(-2) }),
    mkTask({ projectId: project1.id, title: "Draft structural report", status: "TODO", priority: "MEDIUM", assigneeId: engineer.id, dueDate: days(14) }),
    mkTask({ projectId: project2.id, title: "Weekly site inspection", status: "TODO", priority: "HIGH", assigneeId: admin.id, dueDate: days(2) }),
    mkTask({ projectId: project2.id, title: "Review contractor progress claim", status: "IN_PROGRESS", priority: "HIGH", assigneeId: admin.id, dueDate: days(1) }),
  );

  const mkQuote = (data, items) => {
    const q = { id: id(), clientId: null, projectId: null, notes: null, validUntil: null, createdAt: ts, updatedAt: ts, ...data };
    db.quotes.push(q);
    for (const it of items) db.quoteItems.push({ id: id(), quoteId: q.id, ...it });
    return q;
  };
  mkQuote({ number: `QT-${year}-0001`, title: "Structural design — Riverside Estate", clientId: client1.id, projectId: project1.id, status: "SENT", subtotal: 208695.65, tax: 31304.35, total: 240000, validUntil: days(30), notes: "50% deposit on acceptance, balance on delivery of final design." }, [
    { description: "Structural analysis & design (24 units)", quantity: 24, unitPrice: 6500, total: 156000 },
    { description: "Foundation design", quantity: 1, unitPrice: 35000, total: 35000 },
    { description: "Report & drawings", quantity: 1, unitPrice: 17695.65, total: 17695.65 },
  ]);
  mkQuote({ number: `QT-${year}-0002`, title: "Project management — Commercial complex", clientId: client1.id, status: "ACCEPTED", subtotal: 278260.87, tax: 41739.13, total: 320000, validUntil: days(21) }, [
    { description: "Project management services (6 months)", quantity: 6, unitPrice: 53333.33, total: 320000 },
  ]);

  const mkInvoice = (data, items) => {
    const inv = { id: id(), projectId: null, quoteId: null, notes: null, createdAt: ts, updatedAt: ts, ...data };
    db.invoices.push(inv);
    for (const it of items) db.invoiceItems.push({ id: id(), invoiceId: inv.id, ...it });
    return inv;
  };
  const inv1 = mkInvoice({ number: `INV-${year}-0001`, title: "Deposit — Riverside Estate structural design", clientId: client1.id, projectId: project1.id, status: "PAID", issueDate: days(-20), dueDate: days(-5), subtotal: 104347.83, tax: 15652.17, total: 120000, paid: 120000 }, [
    { description: "50% deposit — structural design", quantity: 1, unitPrice: 120000, total: 120000 },
  ]);
  db.payments.push({ id: id(), invoiceId: inv1.id, amount: 120000, method: "EFT", reference: "DEP-RIV-001", note: "Deposit received", paidAt: days(-18) });

  const inv2 = mkInvoice({ number: `INV-${year}-0002`, title: "Progress payment 2 — Mbombela Road Rehabilitation", clientId: client2.id, projectId: project2.id, status: "SENT", issueDate: days(-10), dueDate: days(20), subtotal: 460869.57, tax: 69130.43, total: 530000, paid: 150000 }, [
    { description: "Progress payment — road rehabilitation (30%)", quantity: 1, unitPrice: 530000, total: 530000 },
  ]);
  db.payments.push({ id: id(), invoiceId: inv2.id, amount: 150000, method: "EFT", reference: "PP2-PART", paidAt: days(-5) });

  mkInvoice({ number: `INV-${year}-0003`, title: "Professional fees — Geotechnical investigation", clientId: client1.id, status: "OVERDUE", issueDate: days(-60), dueDate: days(-30), subtotal: 43478.26, tax: 6521.74, total: 50000, paid: 0 }, [
    { description: "Geotechnical investigation & report", quantity: 1, unitPrice: 50000, total: 50000 },
  ]);

  const insp = { id: id(), projectId: project2.id, title: "Weekly site progress inspection", inspectorId: admin.id, location: "Mbombela Road, Section 4", latitude: -25.4753, longitude: 30.9694, weather: "Sunny, 27°C", summary: "Overall progress good. Minor drainage issues noted near chainage 2+300.", status: "COMPLETE", date: days(-3), createdAt: ts, updatedAt: ts };
  db.inspections.push(insp);
  db.inspectionItems.push(
    { id: id(), inspectionId: insp.id, category: "Civil", description: "Road subbase compaction meets spec", status: "OK", photoPaths: null, createdAt: ts },
    { id: id(), inspectionId: insp.id, category: "Civil", description: "Stormwater drain partially blocked near 2+300", status: "ISSUE", photoPaths: null, createdAt: ts },
    { id: id(), inspectionId: insp.id, category: "Safety", description: "Site signage and barricades in place", status: "OK", photoPaths: null, createdAt: ts },
  );

  const mkNotif = (data) => ({ id: id(), message: null, link: null, read: false, createdAt: ts, ...data });
  db.notifications.push(
    mkNotif({ userId: admin.id, title: "New website enquiry", message: "Anna van der Merwe — Structural Engineering", type: "LEAD", link: "/dashboard/leads" }),
    mkNotif({ userId: admin.id, title: "Invoice overdue", message: `INV-${year}-0003 is 30 days overdue`, type: "INVOICE", link: "/dashboard/invoices" }),
    mkNotif({ userId: admin.id, title: "Task due tomorrow", message: "Review contractor progress claim", type: "TASK", link: `/dashboard/projects/${project2.id}` }),
  );

  const mkSetting = (key, value) => ({ id: key, key, value, updatedAt: ts });
  db.settings.push(
    mkSetting("companyName", "Select Group (Pty) Ltd"),
    mkSetting("companyEmail", "info@selectgroup.co.za"),
    mkSetting("companyPhone", "+27 13 347 0200"),
    mkSetting("companyAddress", "Suite 108, Nelmed Building, Nelspruit, Mpumalanga, South Africa"),
    mkSetting("defaultTaxRate", "15"),
    mkSetting("paymentTerms", "30"),
    mkSetting("bankName", "FNB"),
    mkSetting("bankAccount", "62000000000"),
    mkSetting("bankBranch", "250655"),
    mkSetting("contactEmail", "info@selectgroup.co.za"),
  );

  return db;
}

mkdirSync(DATA_DIR, { recursive: true });
writeFileSync(DB_FILE, JSON.stringify(build(), null, 2));

console.log("✅ Seed complete → storage/db.json");
console.log("   Admin:    admin@selectgroup.co.za / admin123");
console.log("   Engineer: engineer@selectgroup.co.za / engineer123");
console.log("   Staff:    staff@selectgroup.co.za / staff123");
console.log("   Client:   sipho@greenfield.co.za / client123  (client portal)");