import { expect, test, type APIResponse } from "@playwright/test";

const uniqueTitle = (label: string) => `${label} ${crypto.randomUUID().slice(0, 8)}`;

/** TD-07: every error is an RFC 9457 Problem with the `code` extension. */
async function expectProblem(response: APIResponse, status: number, code: string) {
  expect(response.status()).toBe(status);
  expect(response.headers()["content-type"]).toContain("application/problem+json");
  const problem = await response.json();
  expect(problem).toMatchObject({ type: "about:blank", title: expect.any(String), status, code });
  return problem;
}

test.describe("API conventions (D-11, TD-06, TD-07, TD-12)", () => {
  test("NFR-02: malformed JSON returns 400 problem+json, not 500", { tag: ["@NFR-02", "@D-08", "@regression"] }, async ({ request }) => {
    // A Buffer is sent as-is; Playwright would JSON-encode a string body.
    for (const body of ['{"title": "Broken', "not json", ""]) {
      const response = await request.post("/api/tasks", {
        headers: { "content-type": "application/json" },
        data: Buffer.from(body),
      });
      const problem = await expectProblem(response, 400, "VALIDATION_ERROR");
      expect(problem.detail).toBe("Request body must be valid JSON.");
    }
  });

  test("FR-01 / NFR-02: an unknown field returns 400 keyed by its name and stores nothing", { tag: ["@FR-01", "@NFR-02", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("Unknown field");

    const rejected = await request.post("/api/tasks", { data: { title, priority: "LOW", extra: 1 } });
    const problem = await expectProblem(rejected, 400, "VALIDATION_ERROR");
    expect(problem.errors).toEqual({ extra: ["Unknown field."] });

    // Nothing was stored: the same title can still be created.
    const created = await request.post("/api/tasks", { data: { title, priority: "LOW" } });
    expect(created.status()).toBe(201);
  });

  test("FR-01: a JSON body is parsed whatever its Content-Type (TD-12)", { tag: ["@FR-01", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("Plain text body");

    const created = await request.post("/api/tasks", {
      headers: { "content-type": "text/plain" },
      data: JSON.stringify({ title, priority: "HIGH" }),
    });

    expect(created.status()).toBe(201);
    expect((await created.json()).title).toBe(title);
  });

  test("FR-03 / NFR-02: unsupported query combinations return 400 listing the supported ones (TD-06)", { tag: ["@FR-03", "@NFR-02", "@regression"] }, async ({ request }) => {
    const unsupported = [
      "priority=HIGH", // partial combination
      "status=PENDING&priority=HIGH&priority=LOW", // repeated parameter
      "overdue=", // empty value
      "overdue=TRUE", // case variant (value)
      "status=pending&priority=HIGH", // case variant (value)
      "OVERDUE=true", // case variant (name)
      "overdue=true&priority=LOW", // partial combination
      "sort=title", // unknown parameter
    ];

    for (const query of unsupported) {
      const response = await request.get(`/api/tasks?${query}`);
      const problem = await expectProblem(response, 400, "VALIDATION_ERROR");
      expect(problem.detail, query).toContain("Supported combinations:");
      expect(problem.detail, query).toContain("(no parameters)");
    }
  });

  test("Entry point: GET /api/tasks with no parameters returns the collection (TD-06)", { tag: ["@D-11", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("Listed");
    expect((await request.post("/api/tasks", { data: { title, priority: "LOW" } })).status()).toBe(201);

    const response = await request.get("/api/tasks");

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Object.keys(body)).toEqual(["data"]);
    expect(body.data).toContainEqual({ title, priority: "LOW", dueDate: null, status: "PENDING" });
  });
});
