import assert from "node:assert/strict";
import test from "node:test";
import { submitBuildBrief } from "../lib/contact-client.ts";

const payload = { name: "Example tester", email: "test@example.invalid", need: "Build an MVP", brief: "Synthetic brief", timestamp: "2026-12-23T00:00:00.000Z" };

test("submits the intact brief and accepts only an explicit successful response", async () => {
  let calls = 0;
  await submitBuildBrief(payload, async (url, init) => {
    calls++;
    assert.equal(url, "/api/contact");
    assert.equal(init.method, "POST");
    assert.equal(init.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(init.body), payload);
    return Response.json({ ok: true });
  });
  assert.equal(calls, 1);
});

for (const status of [400, 429, 500]) {
  test(`rejects HTTP ${status} even with an apparently successful body`, async () => {
    await assert.rejects(submitBuildBrief(payload, async () => Response.json({ ok: true }, { status })));
  });
}

test("rejects a successful HTTP response without acknowledgement", async () => {
  await assert.rejects(submitBuildBrief(payload, async () => Response.json({ ok: false })));
});

test("rejects unexpected HTML responses", async () => {
  await assert.rejects(submitBuildBrief(payload, async () => new Response("<html>unexpected</html>")));
});

test("propagates a network exception instead of reporting success", async () => {
  await assert.rejects(submitBuildBrief(payload, async () => { throw new TypeError("Network failure"); }));
});
