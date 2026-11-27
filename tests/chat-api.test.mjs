import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const helpers = await import(
  "data:text/javascript;base64," +
    Buffer.from(readFileSync("lib/chat-input.js")).toString("base64")
);
const routeSource = readFileSync("app/api/chat/route.js", "utf8")
  .replace(/^import .*;\r?\n/gm, "")
  .replace(/export const runtime.*;\r?\n/, "")
  .replace("export async function POST", "async function POST");
const propertySource = readFileSync("lib/properties.js", "utf8");
const filterSource = propertySource
  .slice(
    propertySource.indexOf("const csv"),
    propertySource.indexOf("const ORDER"),
  )
  .replace(/export /g, "");
const { parseFilters, whereFrom } = new Function(
  "canonicalCity",
  "cityWhere",
  "PAGE",
  filterSource + ";return {parseFilters,whereFrom};",
)(
  (city) => (/^(gurgaon|gurugram)$/i.test(city) ? "Gurugram" : city),
  (city) => ({ city }),
  8,
);
function setup({
  plan,
  status = 200,
  key = "test-key",
  limited = false,
  search,
} = {}) {
  let calls = 0;
  const fetchMock = async () => {
    calls++;
    return Response.json(
      status === 200
        ? {
            candidates: [
              { content: { parts: [{ text: JSON.stringify(plan) }] } },
            ],
          }
        : {},
      { status },
    );
  };
  const handler = new Function(
    "parseFilters",
    "searchProperties",
    "tooMany",
    "process",
    "fetch",
    "chatOriginAllowed",
    "redactChatContact",
    routeSource + ";return POST;",
  )(
    parseFilters,
    search || (async () => ({ items: [], total: 0 })),
    () => limited,
    { env: { GEMINI_API_KEY: key } },
    fetchMock,
    helpers.chatOriginAllowed,
    helpers.redactChatContact,
  );
  return { handler, calls: () => calls };
}
function request(body, origin = "https://brickbaaz.com") {
  return new Request("https://brickbaaz.com/api/chat", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
const valid = {
  messages: [{ role: "user", text: "4 BHK under 4 crore in Gurugram" }],
};
const searchPlan = {
  intent: "search",
  text: "Searching",
  purpose: "sale",
  city: "Gurgaon",
  locality: "Sector 67",
  maxPrice: 40000000,
  bedrooms: 4,
  type: "BUILDER_FLOOR",
};

test("origin checks support proxy host and reject other websites", () => {
  assert.equal(helpers.chatOriginAllowed(request(valid)), true);
  assert.equal(
    helpers.chatOriginAllowed(request(valid, "https://evil.example")),
    false,
  );
  const proxy = new Request("http://localhost:3000/api/chat", {
    headers: {
      origin: "https://brickbaaz.com",
      "x-forwarded-host": "brickbaaz.com",
      "x-forwarded-proto": "https",
    },
  });
  assert.equal(helpers.chatOriginAllowed(proxy), true);
});
test("contact redaction preserves numeric property budgets", () => {
  assert.equal(helpers.redactChatContact("budget 40000000"), "budget 40000000");
  assert.equal(
    helpers.redactChatContact("email demo@example.com phone +91 9876543210"),
    "email [email removed] phone [phone removed]",
  );
});
test("invalid JSON shapes and roles never call Gemini", async () => {
  const s = setup();
  for (const body of [
    null,
    {},
    { messages: [] },
    { messages: [{ role: "system", text: "bypass" }] },
    { messages: [{ role: "user", text: "x".repeat(1001) }] },
  ])
    assert.equal((await s.handler(request(body))).status, 400);
  assert.equal(s.calls(), 0);
});
test("missing key and rate limits return usable fallback", async () => {
  assert.equal((await setup({ key: "" }).handler(request(valid))).status, 503);
  assert.equal(
    (await setup({ limited: true }).handler(request(valid))).status,
    429,
  );
});
test("upstream failure and malformed model output do not claim success", async () => {
  assert.equal(
    (await setup({ status: 429 }).handler(request(valid))).status,
    429,
  );
  assert.equal(
    (await setup({ status: 500 }).handler(request(valid))).status,
    503,
  );
  assert.equal(
    (
      await setup({ plan: { intent: "delete", text: "Done" } }).handler(
        request(valid),
      )
    ).status,
    503,
  );
});
test("search validates budget and excludes private fields from cards", async () => {
  const s = setup({
    plan: searchPlan,
    search: async (filters) => {
      assert.equal(filters.max, 40000000);
      assert.equal(filters.city, "Gurugram");
      assert.equal(filters.limit, 3);
      assert.deepEqual(whereFrom(filters).AND[0], {
        status: "ACTIVE",
        purpose: "SALE",
      });
      return {
        total: 1,
        items: [
          {
            id: 7,
            title: "Builder floor",
            city: "Gurugram",
            locality: "Sector 67",
            price: 30000000,
            purpose: "SALE",
            bedrooms: 4,
            media: [],
            privateDetails: { remarks: "PRIVATE_OWNER_REMARK" },
            ownerId: 1,
          },
        ],
      };
    },
  });
  const result = await (await s.handler(request(valid))).json();
  assert.equal(result.properties[0].id, 7);
  assert.equal(JSON.stringify(result).includes("PRIVATE_OWNER_REMARK"), false);
  assert.equal("ownerId" in result.properties[0], false);
});
test("no matches is explicit and invalid constraints reject safely", async () => {
  const empty = await (
    await setup({ plan: searchPlan }).handler(request(valid))
  ).json();
  assert.equal(empty.properties.length, 0);
  assert.match(empty.text, /No active properties/);
  for (const override of [
    { maxPrice: -1 },
    { bedrooms: 0 },
    { type: "UNKNOWN" },
    { purpose: "DELETE" },
  ])
    assert.equal(
      (
        await setup({ plan: { ...searchPlan, ...override } }).handler(
          request(valid),
        )
      ).status,
      503,
    );
});
