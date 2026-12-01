// Backfill: give every lead a matching Client record (deduplicated by email).
// Usage: node scripts/backfill-clients.mjs
import { MongoClient } from "mongodb";
import { randomUUID } from "crypto";

try { process.loadEnvFile(".env.local"); } catch {}
try { process.loadEnvFile(".env"); } catch {}

const url = process.env.MONGODB_URL;
if (!url) { console.error("MONGODB_URL not set"); process.exit(1); }

const client = new MongoClient(url, { serverSelectionTimeoutMS: 15000 });
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "selectgroup");
  const leads = db.collection("leads");
  const clients = db.collection("clients");

  const existingClients = await clients.find({}).toArray();
  const byEmail = new Map(
    existingClients.filter((c) => c.email).map((c) => [String(c.email).toLowerCase(), c])
  );

  let created = 0;
  let linked = 0;
  const allLeads = await leads.find({}).toArray();
  for (const l of allLeads) {
    if (l.clientId && existingClients.some((c) => c.id === l.clientId)) continue;

    let client = l.email ? byEmail.get(String(l.email).toLowerCase()) : undefined;
    if (!client) {
      const ts = new Date().toISOString();
      client = {
        id: randomUUID(),
        name: l.name,
        company: l.company ?? null,
        email: l.email ?? null,
        phone: l.phone ?? null,
        address: null,
        notes: l.notes ?? null,
        createdAt: ts,
        updatedAt: ts,
      };
      await clients.insertOne(client);
      if (client.email) byEmail.set(String(client.email).toLowerCase(), client);
      created++;
    }
    await leads.updateOne({ id: l.id }, { $set: { clientId: client.id } });
    linked++;
  }
  console.log(`✅ Backfill complete — ${created} new client(s), ${linked} lead(s) linked.`);
} catch (e) {
  console.error("❌", e instanceof Error ? e.message : e);
  process.exit(1);
} finally {
  await client.close();
}