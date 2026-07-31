import request from "supertest";
import assert from "node:assert/strict";
import { createApp } from "../src/index.js";

const app = createApp();

type TestCase = {
  name: string;
  run: () => Promise<void>;
};

const tests: TestCase[] = [];

function describe(_name: string, register: () => void): void {
  register();
}

function it(name: string, run: () => Promise<void>): void {
  tests.push({ name, run });
}

describe("GET /api/services", () => {
  it("returns the seeded services", async () => {
    const res = await request(app).get("/api/services");
    assert.equal(res.status, 200);
    assert.ok(res.body.services.length > 0);
    assert.ok("status" in res.body.services[0]);
  });
});

describe("GET /api/flags", () => {
  it("returns seeded flags", async () => {
    const res = await request(app).get("/api/flags");
    assert.equal(res.status, 200);
    assert.equal(Array.isArray(res.body.flags), true);
    assert.ok(res.body.flags.length > 0);
  });

  it("filters by environment", async () => {
    const res = await request(app).get("/api/flags?environment=production");
    assert.equal(res.status, 200);
    for (const flag of res.body.flags) {
      assert.equal(flag.environment, "production");
    }
  });

  it("rejects an invalid environment filter", async () => {
    const res = await request(app).get("/api/flags?environment=nowhere");
    assert.equal(res.status, 400);
    assert.equal(res.body.error.message, "validation failed");
  });
});

describe("POST /api/flags", () => {
  it("creates a flag with valid input", async () => {
    const res = await request(app).post("/api/flags").send({
      key: "dark-mode",
      name: "Dark mode",
      description: "Site-wide dark theme.",
      environment: "development",
      enabled: false,
      serviceId: null,
      owner: "design-team",
      updatedBy: "test-suite",
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.flag.key, "dark-mode");
    assert.ok(res.body.flag.id);
  });

  it("rejects a malformed key", async () => {
    const res = await request(app).post("/api/flags").send({
      key: "Not A Valid Key!",
      name: "Bad key",
      environment: "development",
      owner: "test",
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.details.some((detail: { path: string }) => detail.path === "key"), true);
  });

  it("rejects a duplicate key+environment combination", async () => {
    await request(app).post("/api/flags").send({
      key: "duplicate-flag",
      name: "Duplicate flag",
      environment: "staging",
      owner: "test",
    });
    const res = await request(app).post("/api/flags").send({
      key: "duplicate-flag",
      name: "Duplicate flag again",
      environment: "staging",
      owner: "test",
    });
    assert.equal(res.status, 409);
  });

  it("rejects an unknown serviceId", async () => {
    const res = await request(app).post("/api/flags").send({
      key: "orphan-flag",
      name: "Orphan flag",
      environment: "development",
      owner: "test",
      serviceId: "does-not-exist",
    });
    assert.equal(res.status, 404);
  });
});

describe("PATCH /api/flags/:id", () => {
  it("toggles enabled and returns the updated flag", async () => {
    const created = await request(app).post("/api/flags").send({
      key: "toggle-me",
      name: "Toggle me",
      environment: "development",
      owner: "test",
      enabled: false,
    });
    const id = created.body.flag.id;

    const patched = await request(app).patch(`/api/flags/${id}`).send({ enabled: true });
    assert.equal(patched.status, 200);
    assert.equal(patched.body.flag.enabled, true);
  });

  it("returns 404 for an unknown flag id", async () => {
    const res = await request(app).patch("/api/flags/does-not-exist").send({ enabled: true });
    assert.equal(res.status, 404);
  });

  it("rejects an empty patch body", async () => {
    const created = await request(app).post("/api/flags").send({
      key: "empty-patch-target",
      name: "Empty patch target",
      environment: "development",
      owner: "test",
    });
    const res = await request(app).patch(`/api/flags/${created.body.flag.id}`).send({});
    assert.equal(res.status, 400);
  });
});

describe("DELETE /api/flags/:id", () => {
  it("deletes an existing flag", async () => {
    const created = await request(app).post("/api/flags").send({
      key: "delete-me",
      name: "Delete me",
      environment: "development",
      owner: "test",
    });
    const res = await request(app).delete(`/api/flags/${created.body.flag.id}`);
    assert.equal(res.status, 204);

    const list = await request(app).get("/api/flags");
    assert.equal(list.body.flags.find((flag: { id: string }) => flag.id === created.body.flag.id), undefined);
  });
});

describe("request id", () => {
  it("echoes a client-supplied request id", async () => {
    const res = await request(app).get("/api/services").set("x-request-id", "test-trace-123");
    assert.equal(res.headers["x-request-id"], "test-trace-123");
  });

  it("generates a request id when none is supplied", async () => {
    const res = await request(app).get("/api/services");
    assert.ok(res.headers["x-request-id"]);
  });
});
let passed = 0;
for (const test of tests) {
  try {
    await test.run();
    passed += 1;
    console.log(`ok ${passed} - ${test.name}`);
  } catch (err) {
    console.error(`not ok ${passed + 1} - ${test.name}`);
    console.error(err);
    process.exitCode = 1;
    break;
  }
}

if (!process.exitCode) {
  console.log(`${passed} tests passed`);
}