import "dotenv/config";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const schema = `bb_chat_test_${Date.now()}`;
const database = new URL(process.env.DATABASE_URL);
assert(
  ["localhost", "127.0.0.1", "::1"].includes(database.hostname),
  "Local database required",
);
database.searchParams.set("schema", schema);
const prisma = new PrismaClient({
  datasources: { db: { url: database.toString() } },
});
const migration = spawnSync(
  process.execPath,
  ["node_modules/prisma/build/index.js", "migrate", "deploy"],
  {
    env: { ...process.env, DATABASE_URL: database.toString() },
    encoding: "utf8",
  },
);
assert.equal(migration.status, 0, "Isolated test migrations failed");
const crmSource = readFileSync("app/actions/crm.js", "utf8")
  .replace(/^import [\s\S]*?;\r?\n/gm, "")
  .replace(/export /g, "");
const notifySource = readFileSync("lib/crm.js", "utf8")
  .slice(
    readFileSync("lib/crm.js", "utf8").indexOf(
      "export async function ownerLeadNotification",
    ),
  )
  .replace("export ", "");
const notify = new Function(
  "prisma",
  notifySource + ";return ownerLeadNotification;",
)(prisma);
let failNotification = false;
const submit = new Function(
  "prisma",
  "headers",
  "normalizePhone",
  "tooMany",
  "revalidatePath",
  "ownerLeadNotification",
  crmSource + ";return submitInterest;",
)(
  prisma,
  async () => new Headers({ "x-forwarded-for": "local-test" }),
  (v) => (/^[6-9]\d{9}$/.test(String(v)) ? String(v) : null),
  () => false,
  () => {},
  async (lead, db) => {
    if (failNotification) throw Error("simulated notification failure");
    return notify(lead, db);
  },
);
function form(propertyId, phone = "9000000011", consent = "on") {
  const f = new FormData();
  for (const [key, value] of Object.entries({
    name: "Chatbot QA",
    phone,
    type: "PROPERTY",
    referenceId: String(propertyId),
    consent,
    source: "chatbot",
    message: "Chat preferences: 4 BHK under 4 crore",
  }))
    f.set(key, value);
  return f;
}
try {
  const owner = await prisma.user.create({
    data: {
      name: "Chat QA owner",
      email: "chat-owner@example.test",
      role: "OWNER",
    },
  });
  const property = await prisma.property.create({
    data: {
      ownerId: owner.id,
      title: "Chat QA property",
      purpose: "SALE",
      type: "BUILDER_FLOOR",
      city: "Gurugram",
      locality: "Sector 67",
      price: 30000000,
      status: "ACTIVE",
    },
  });
  assert((await submit({}, form(property.id, "9000000011", ""))).error);
  const results = await Promise.all(
    Array.from({ length: 3 }, () => submit({}, form(property.id))),
  );
  assert(results.every((r) => r.ok));
  assert.equal(await prisma.crmLead.count(), 1);
  assert.equal(await prisma.notification.count(), 1);
  const lead = await prisma.crmLead.findFirst();
  assert.equal(lead.source, "chatbot");
  assert(lead.consentAt);
  assert.equal(lead.propertyId, property.id);
  assert.match(lead.message, /4 BHK/);
  failNotification = true;
  assert((await submit({}, form(property.id, "9000000012"))).error);
  assert.equal(await prisma.crmLead.count(), 1);
  failNotification = false;
  await prisma.property.update({
    where: { id: property.id },
    data: { status: "SOLD" },
  });
  assert((await submit({}, form(property.id, "9000000013"))).error);
  const callback = form(property.id, "9000000014");
  callback.set("type", "OTHER");
  assert((await submit({}, callback)).ok);
  assert.equal(await prisma.crmLead.count(), 2);
  console.log(
    "PASS: consent, CRM attribution, preferences, owner notification, concurrent deduplication, atomic rollback, sold rejection, callback",
  );
} finally {
  if (/^bb_chat_test_\d+$/.test(schema))
    await prisma.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
  await prisma.$disconnect();
}
