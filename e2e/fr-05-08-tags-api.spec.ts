import { expect, test, type APIRequestContext, type APIResponse } from "@playwright/test";

/**
 * FR-05 to FR-08 through the HTTP API (TECH-SPEC §14.5; TD-15 A, TD-16 A).
 * All tests share one server and store: names and titles get a random suffix,
 * and order is asserted relative to this test's own records only.
 * Tasks are PENDING here: completing over HTTP is FR-02's (the D-15 journey is PR-04's).
 */

const unique = (label: string) => `${label} ${crypto.randomUUID().slice(0, 8)}`;

/** TD-07: every error is an RFC 9457 Problem with the `code` extension. */
async function expectProblem(response: APIResponse, status: number, code: string) {
  expect(response.status()).toBe(status);
  expect(response.headers()["content-type"]).toContain("application/problem+json");
  const problem = await response.json();
  expect(problem).toMatchObject({ type: "about:blank", title: expect.any(String), status, code });
  return problem;
}

async function createTag(request: APIRequestContext, name: string): Promise<{ id: string; name: string }> {
  const response = await request.post("/api/tags", { data: { name } });
  expect(response.status()).toBe(201);
  return response.json();
}

async function createTask(request: APIRequestContext, title: string, extra: { priority?: string; dueDate?: string } = {}) {
  const response = await request.post("/api/tasks", { data: { title, priority: "LOW", ...extra } });
  expect(response.status()).toBe(201);
}

const tagTask = (request: APIRequestContext, tagId: string, data: unknown) =>
  request.post(`/api/tags/${encodeURIComponent(tagId)}/tasks`, { data: data as Record<string, unknown> });

async function tasksByTag(request: APIRequestContext, tagId: string): Promise<{ title: string; status: string }[]> {
  const response = await request.get(`/api/tags/${encodeURIComponent(tagId)}/tasks`);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(Object.keys(body)).toEqual(["data"]);
  return body.data;
}

/** Sends the bytes as-is; Playwright would JSON-encode a string body. */
const raw = (body: string) => ({ headers: { "content-type": "application/json" }, data: Buffer.from(body) });

test.describe("FR-05 to FR-08: tags API", () => {
  test("FR-05 / D-12: create returns 201 with a bare Tag; a duplicate name ignoring case returns 409 and changes nothing", { tag: ["@FR-05", "@FR-06", "@D-12", "@regression"] }, async ({ request }) => {
    const name = unique("Urgent");

    const created = await request.post("/api/tags", { data: { name: `  ${name} ` } });
    expect(created.status()).toBe(201);
    const tag = await created.json();
    expect(Object.keys(tag).sort()).toEqual(["id", "name"]);
    expect(tag).toEqual({ id: expect.any(String), name });
    expect(tag.id.length).toBeGreaterThan(0);

    const duplicate = await request.post("/api/tags", { data: { name: ` ${name.toUpperCase()}  ` } });
    await expectProblem(duplicate, 409, "CONFLICT");

    const listed = await request.get("/api/tags");
    const matching = (await listed.json()).data.filter((t: { name: string }) => t.name.toLowerCase() === name.toLowerCase());
    expect(matching).toEqual([tag]);
  });

  test("FR-05 / NFR-02: malformed JSON, missing, blank and unknown fields return 400", { tag: ["@FR-05", "@NFR-02", "@regression"] }, async ({ request }) => {
    for (const body of ['{"name": "Broken', "not json", ""]) {
      const problem = await expectProblem(await request.post("/api/tags", raw(body)), 400, "VALIDATION_ERROR");
      expect(problem.detail).toBe("Request body must be valid JSON.");
    }

    const missing = await expectProblem(await request.post("/api/tags", { data: {} }), 400, "VALIDATION_ERROR");
    expect(missing.errors).toEqual({ name: ["Name is required."] });

    const blank = await expectProblem(await request.post("/api/tags", { data: { name: "   " } }), 400, "VALIDATION_ERROR");
    expect(blank.errors).toEqual({ name: ["Name is required."] });

    const name = unique("Unknown field");
    const extra = await expectProblem(await request.post("/api/tags", { data: { name, id: "mine" } }), 400, "VALIDATION_ERROR");
    expect(extra.errors).toEqual({ id: ["Unknown field."] });

    // Nothing was stored: the same name can still be created.
    await createTag(request, name);
  });

  test("FR-06: GET /api/tags returns { data } in creation order", { tag: ["@FR-06", "@regression"] }, async ({ request }) => {
    const first = await createTag(request, unique("Zeta"));
    const second = await createTag(request, unique("Alpha"));

    const response = await request.get("/api/tags");

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Object.keys(body)).toEqual(["data"]);
    const ours = body.data.filter((tag: { id: string }) => tag.id === first.id || tag.id === second.id);
    expect(ours).toEqual([first, second]);
  });

  test("FR-07: tagging returns 201 with the task; 404 for an unknown tag or task; 409 when repeated", { tag: ["@FR-07", "@D-01", "@regression"] }, async ({ request }) => {
    const title = unique("Buy milk");
    await createTask(request, title, { priority: "HIGH", dueDate: "2100-01-01T00:00:00Z" });
    const tag = await createTag(request, unique("Errands"));

    // D-01: the title is matched by identity (case-insensitive after trimming).
    const tagged = await tagTask(request, tag.id, { title: `  ${title.toUpperCase()} ` });
    expect(tagged.status()).toBe(201);
    expect(await tagged.json()).toEqual({ title, priority: "HIGH", dueDate: "2100-01-01T00:00:00.000Z", status: "PENDING" });

    // OQ-06: tagging twice is a conflict and changes nothing.
    await expectProblem(await tagTask(request, tag.id, { title }), 409, "CONFLICT");
    expect((await tasksByTag(request, tag.id)).map((task) => task.title)).toEqual([title]);

    // An unknown task: 404, no link.
    await expectProblem(await tagTask(request, tag.id, { title: unique("No such task") }), 404, "NOT_FOUND");
    expect((await tasksByTag(request, tag.id)).map((task) => task.title)).toEqual([title]);

    // An unknown tag: 404. Tag ids are opaque, so any non-matching id is 404, never 400.
    for (const tagId of [unique("no-such-tag"), "%2F", "a b"]) {
      await expectProblem(await tagTask(request, tagId, { title }), 404, "NOT_FOUND");
    }
  });

  test("FR-07 / NFR-02: a bad body, a blank title or a body carrying tagId returns 400 (TD-15)", { tag: ["@FR-07", "@NFR-02", "@TD-15", "@regression"] }, async ({ request }) => {
    const title = unique("Body checks");
    await createTask(request, title);
    const tag = await createTag(request, unique("Path tag"));
    const otherTag = await createTag(request, unique("Body tag"));
    const path = `/api/tags/${encodeURIComponent(tag.id)}/tasks`;

    for (const body of ['{"title": "Broken', "not json", ""]) {
      await expectProblem(await request.post(path, raw(body)), 400, "VALIDATION_ERROR");
    }
    await expectProblem(await request.post(path, raw(JSON.stringify(title))), 400, "VALIDATION_ERROR");

    const missing = await expectProblem(await tagTask(request, tag.id, {}), 400, "VALIDATION_ERROR");
    expect(missing.errors).toEqual({ title: ["Title is required."] });

    // Blank is a validation error, never a lookup (not 404).
    for (const blank of ["", "   "]) {
      const problem = await expectProblem(await tagTask(request, tag.id, { title: blank }), 400, "VALIDATION_ERROR");
      expect(problem.errors).toEqual({ title: ["Title is required."] });
    }

    const extra = await expectProblem(await tagTask(request, tag.id, { title, note: "x" }), 400, "VALIDATION_ERROR");
    expect(extra.errors).toEqual({ note: ["Unknown field."] });

    // The tag comes only from the path: a body tagId is rejected, never used.
    const override = await expectProblem(await tagTask(request, tag.id, { title, tagId: otherTag.id }), 400, "VALIDATION_ERROR");
    expect(override.errors).toEqual({ tagId: ["Unknown field."] });
    expect(await tasksByTag(request, tag.id)).toEqual([]);
    expect(await tasksByTag(request, otherTag.id)).toEqual([]);

    // The path's tag is the one used.
    expect((await tagTask(request, tag.id, { title })).status()).toBe(201);
    expect((await tasksByTag(request, tag.id)).map((task) => task.title)).toEqual([title]);
    expect(await tasksByTag(request, otherTag.id)).toEqual([]);
  });

  test("FR-07 / TD-15: titles with /, %, spaces, and the titles . and .. can be tagged", { tag: ["@FR-07", "@TD-15", "@regression"] }, async ({ request }) => {
    const tag = await createTag(request, unique("Awkward titles"));
    const suffix = crypto.randomUUID().slice(0, 8);
    const titles = [`a/b ${suffix}`, `100% done ${suffix}`, `two  spaces ${suffix}`];
    for (const title of titles) await createTask(request, title);
    // "." and ".." can exist only once per store; another test or slice may already have created them.
    for (const title of [".", ".."]) {
      const response = await request.post("/api/tasks", { data: { title, priority: "LOW" } });
      expect([201, 409]).toContain(response.status());
    }

    for (const title of [...titles, ".", ".."]) {
      const response = await tagTask(request, tag.id, { title });
      expect(response.status(), title).toBe(201);
      expect((await response.json()).title).toBe(title);
    }

    expect((await tasksByTag(request, tag.id)).map((task) => task.title).sort()).toEqual([...titles, ".", ".."].sort());
  });

  test("FR-08 / OQ-07: by-tag returns only tagged tasks in D-04 relative order; 404 for an unknown tag", { tag: ["@FR-08", "@OQ-07", "@regression"] }, async ({ request }) => {
    const tag = await createTag(request, unique("Project"));
    const suffix = crypto.randomUUID().slice(0, 8);
    const late = `late ${suffix}`;
    const noDate = `no date ${suffix}`;
    const earlyB = `early b ${suffix}`;
    const earlyA = `Early a ${suffix}`;
    const untagged = `untagged ${suffix}`;

    await createTask(request, late, { dueDate: "2100-03-01T00:00:00Z" });
    await createTask(request, noDate, { priority: "HIGH" });
    await createTask(request, earlyB, { dueDate: "2100-01-01T00:00:00Z" });
    await createTask(request, earlyA, { dueDate: "2100-01-01T00:00:00Z" });
    await createTask(request, untagged, { dueDate: "2000-01-01T00:00:00Z" });
    for (const title of [late, noDate, earlyB, earlyA]) {
      expect((await tagTask(request, tag.id, { title })).status()).toBe(201);
    }

    const listed = await tasksByTag(request, tag.id);

    expect(listed.map((task) => task.title)).toEqual([earlyA, earlyB, late, noDate]);
    expect(listed.every((task) => task.status === "PENDING")).toBe(true);

    await expectProblem(await request.get(`/api/tags/${encodeURIComponent(unique("no-such-tag"))}/tasks`), 404, "NOT_FOUND");
  });

  test("FR-06 / FR-08: any query parameter on the tag GETs returns 400 (TD-06 rule)", { tag: ["@FR-06", "@FR-08", "@NFR-02", "@regression"] }, async ({ request }) => {
    const tag = await createTag(request, unique("Query"));

    for (const query of ["sort=name", "name=Query", "x=", "status=PENDING"]) {
      await expectProblem(await request.get(`/api/tags?${query}`), 400, "VALIDATION_ERROR");
      await expectProblem(await request.get(`/api/tags/${encodeURIComponent(tag.id)}/tasks?${query}`), 400, "VALIDATION_ERROR");
    }
  });

  test("D-14: POST /api/tasks with a tags field returns 400 (no tagging at creation)", { tag: ["@D-14", "@FR-07", "@NFR-02", "@regression"] }, async ({ request }) => {
    const tag = await createTag(request, unique("At creation"));
    const title = unique("Tagged at creation");

    const response = await request.post("/api/tasks", { data: { title, priority: "LOW", tags: [tag.id] } });

    const problem = await expectProblem(response, 400, "VALIDATION_ERROR");
    expect(problem.errors).toEqual({ tags: ["Unknown field."] });
    expect(await tasksByTag(request, tag.id)).toEqual([]);
  });
});
