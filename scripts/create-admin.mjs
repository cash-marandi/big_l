// Create (or update) an admin user in MongoDB.
// Usage:  node scripts/create-admin.mjs [email] [password] [name]
// Defaults: admin@selectgroup.co.za / admin@1234 / Administrator
import { MongoClient } from "mongodb";
import { randomBytes, scryptSync, randomUUID } from "crypto";

// Load env from .env.local then .env (Node 20.12+/22).
try { process.loadEnvFile(".env.local"); } catch {}
try { process.loadEnvFile(".env"); } catch {}

const url = process.env.MONGODB_URL;
if (!url) {
  console.error("❌ MONGODB_URL is not set (add it to .env.local).");
  process.exit(1);
}

const email = (process.argv[2] || "admin@selectgroup.co.za").toLowerCase().trim();
const password = process.argv[3] || "admin@1234";
const name = process.argv[4] || "Administrator";

function hashPassword(pw) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

const client = new MongoClient(url, { serverSelectionTimeoutMS: 15000 });

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "selectgroup");
  const users = db.collection("users");
  const ts = new Date().toISOString();

  const existing = await users.findOne({ email });
  if (existing) {
    await users.updateOne(
      { email },
      {
        $set: {
          passwordHash: hashPassword(password),
          name,
          role: "ADMIN",
          active: true,
          updatedAt: ts,
        },
      }
    );
    console.log(`✅ Updated admin user: ${email}`);
  } else {
    await users.insertOne({
      id: randomUUID(),
      email,
      name,
      role: "ADMIN",
      phone: null,
      avatar: null,
      active: true,
      clientId: null,
      passwordHash: hashPassword(password),
      createdAt: ts,
      updatedAt: ts,
    });
    console.log(`✅ Created admin user: ${email}`);
  }
  console.log(`   Password: ${password}`);
  console.log("   You can now log in at /login");
} catch (e) {
  console.error("❌ Failed:", e instanceof Error ? e.message : e);
  process.exit(1);
} finally {
  await client.close();
}