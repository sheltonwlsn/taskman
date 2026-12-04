import { expect, test, type APIRequestContext, type APIResponse, type Page } from "@playwright/test";

// Every test in a run shares one server and its store: unique titles, relative assertions only.
const uniqueTitle = (label: string) => `${label} ${crypto.randomUUID().slice(0, 8)}`;

const taskUrl = (title: string) => `/api/tasks/${encodeURIComponent(title)}`;

/** TD-07: every error is an RFC 9457 Problem with the `code` extension. */
async function expectProblem(response: APIResponse, status: number, code: string) {
  expect(response.status()).toBe(status);
  expect(response.headers()["content-type"]).toContain("application/problem+json");
  const problem = await response.json();
  expect(problem).toMatchObject({ type: "about:blank", title: expect.any(String), status, code });
  return problem;
}

async function createTask(request: APIRequestContext, title: string, priority = "MEDIUM") {
  const response = await request.post("/api/tasks", { data: { title, priority } });
  expect(response.status()).toBe(201);
}

async function storedTask(request: APIRequestContext, title: string) {
  const response = await request.get("/api/tasks");
  expect(response.status()).toBe(200);
  const tasks: { title: string; status: string }[] = (await response.json()).data;
  return tasks.find((task) => task.title === title);
}

async function statusOf(request: APIRequestContext, title: string) {
  return (await storedTask(request, title))?.status;
}

const complete = (request: APIRequestContext, title: string) =>
  request.patch(taskUrl(title), { data: { status: "COMPLETE" } });

test.describe("FR-02: complete a task over HTTP (PATCH /api/tasks/{title})", () => {
  test("FR-02: completing a task returns 200 with the bare completed task, and the change is stored", { tag: ["@FR-02", "@D-11", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("Complete me");
    await createTask(request, title, "HIGH");

    const response = await complete(request, title);

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ title, priority: "HIGH", dueDate: null, status: "COMPLETE" });
    expect(await statusOf(request, title)).toBe("COMPLETE");
  });

  test("FR-02 / D-01: the path title is matched by task identity, ignoring case", { tag: ["@FR-02", "@D-01", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("Buy milk");
    await createTask(request, title);

    const response = await complete(request, title.toUpperCase());

    expect(response.status()).toBe(200);
    expect((await response.json()).title).toBe(title);
    expect(await statusOf(request, title)).toBe("COMPLETE");
  });

  test("FR-02 / NFR-02: an unknown title returns 404 and changes nothing", { tag: ["@FR-02", "@NFR-02", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("Never created");

    await expectProblem(await complete(request, title), 404, "NOT_FOUND");

    expect(await storedTask(request, title)).toBeUndefined();
  });

  test("FR-02 / D-02: completing an already COMPLETE task returns 409 and changes nothing", { tag: ["@FR-02", "@D-02", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("Twice");
    await createTask(request, title, "LOW");
    expect((await complete(request, title)).status()).toBe(200);

    await expectProblem(await complete(request, title), 409, "CONFLICT");

    expect(await storedTask(request, title)).toEqual({ title, priority: "LOW", dueDate: null, status: "COMPLETE" });
  });

  test("FR-02 / NFR-02: a field other than status returns 400 keyed by its name, and the body never overrides the path", { tag: ["@FR-02", "@NFR-02", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("Extra field");
    const other = uniqueTitle("Other task");
    await createTask(request, title);
    await createTask(request, other);

    const edit = await request.patch(taskUrl(title), { data: { status: "COMPLETE", priority: "LOW" } });
    expect((await expectProblem(edit, 400, "VALIDATION_ERROR")).errors).toEqual({ priority: ["Unknown field."] });

    const retarget = await request.patch(taskUrl(title), { data: { status: "COMPLETE", title: other } });
    expect((await expectProblem(retarget, 400, "VALIDATION_ERROR")).errors).toEqual({ title: ["Unknown field."] });

    expect(await statusOf(request, title)).toBe("PENDING");
    expect(await statusOf(request, other)).toBe("PENDING");
  });

  test("FR-02 / NFR-02: a status other than COMPLETE, or none, returns 400 and changes nothing", { tag: ["@FR-02", "@NFR-02", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("Reopen");
    await createTask(request, title);

    for (const data of [{ status: "PENDING" }, { status: "complete" }, { status: null }, {}]) {
      const response = await request.patch(taskUrl(title), { data });
      const problem = await expectProblem(response, 400, "VALIDATION_ERROR");
      expect(Object.keys(problem.errors), JSON.stringify(data)).toEqual(["status"]);
    }

    expect(await statusOf(request, title)).toBe("PENDING");
  });

  test("FR-02 / D-11: a PATCH with no body, or malformed JSON, returns 400 and changes nothing", { tag: ["@FR-02", "@D-11", "@NFR-02", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("No body");
    await createTask(request, title);

    await expectProblem(await request.patch(taskUrl(title)), 400, "VALIDATION_ERROR");
    // A Buffer is sent as-is; Playwright would JSON-encode a string body.
    for (const body of ["", '{"status": "COMPLETE"', "COMPLETE"]) {
      const response = await request.patch(taskUrl(title), {
        headers: { "content-type": "application/merge-patch+json" },
        data: Buffer.from(body),
      });
      await expectProblem(response, 400, "VALIDATION_ERROR");
    }

    expect(await statusOf(request, title)).toBe("PENDING");
  });

  test("FR-02: application/merge-patch+json is accepted (TD-12)", { tag: ["@FR-02", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("Merge patch");
    await createTask(request, title);

    const response = await request.patch(taskUrl(title), {
      headers: { "content-type": "application/merge-patch+json" },
      data: Buffer.from(JSON.stringify({ status: "COMPLETE" })),
    });

    expect(response.status()).toBe(200);
    expect(await statusOf(request, title)).toBe("COMPLETE");
  });
});

test.describe("FR-02 / TD-05: titles in the path", () => {
  test("a title containing /, % and spaces can be completed when percent-encoded", { tag: ["@FR-02", "@TD-05", "@regression"] }, async ({ request }) => {
    const title = uniqueTitle("50% of a/b done");
    await createTask(request, title);

    const response = await complete(request, title);

    expect(response.status()).toBe(200);
    expect((await response.json()).title).toBe(title);
    expect(await statusOf(request, title)).toBe("COMPLETE");
  });

});

/**
 * Documented limits of TD-05 B (TECH-SPEC §8.1, openapi.yaml `/api/tasks/{title}`).
 * These tests pin today's behaviour so a change is noticed; they are not requirements.
 */
test.describe("FR-02 / TD-05: documented limits of addressing a task by URL", () => {
  test("OQ-05: titles \".\" and \"..\" are accepted at creation but can't be completed over HTTP (accepted limitation)", { tag: ["@FR-02", "@TD-05", "@OQ-05", "@regression"] }, async ({ request }) => {
    // URL normalisation resolves "." and ".." (even encoded as %2E) away before the request is sent:
    // "/api/tasks/." becomes "/api/tasks/" (redirected to the collection, which has no PATCH: 405) and
    // "/api/tasks/.." becomes "/api/" (no route: the framework's 404). The UI is unaffected (Server Action).
    const expectedStatus = { ".": 405, "..": 404 };

    for (const [title, status] of Object.entries(expectedStatus)) {
      // Not rejected at creation. Other tests (tags) may have created it already in this run: 409 means it exists.
      const created = await request.post("/api/tasks", { data: { title, priority: "LOW" } });
      expect([201, 409], title).toContain(created.status());
      const before = await statusOf(request, title);
      expect(before, title).toBeDefined();

      const response = await complete(request, title);

      expect(response.status(), title).toBe(status);
      expect(await statusOf(request, title), title).toBe(before);
    }
  });

  test("a malformed percent-escape is rejected by the framework with 500 (documented limit)", { tag: ["@FR-02", "@TD-05", "@NFR-02", "@regression"] }, async ({ request }) => {
    // A client that forgets to encode a title containing "%" sends a malformed escape. Next.js fails while
    // preparing the route, before any handler runs, with a plain-text 500 (product owner, Dec 4).
    const title = `%E0%A4%A-${crypto.randomUUID().slice(0, 8)}`;
    await createTask(request, title);

    const response = await request.patch(`/api/tasks/${title}`, { data: { status: "COMPLETE" } });

    expect(response.status()).toBe(500);
    expect(response.headers()["content-type"]).not.toContain("application/problem+json");
    expect(await statusOf(request, title)).toBe("PENDING");
  });

  test("OQ-04: a title too long for the request line returns 431 and changes nothing (no title limit)", { tag: ["@FR-02", "@TD-05", "@OQ-04", "@regression"] }, async ({ request }) => {
    // No maximum title length (OQ-04), so creating works: the title travels in the body.
    const title = uniqueTitle("x".repeat(20_000));
    await createTask(request, title);

    // Node rejects a request line and headers over ~16 KiB before any handler runs.
    const response = await complete(request, title);

    expect(response.status()).toBe(431);
    expect(await statusOf(request, title)).toBe("PENDING");
  });
});

const taskRow = (page: Page, title: string) =>
  page.getByRole("list", { name: "Tasks" }).getByRole("listitem").filter({ hasText: title });

const completeButton = (page: Page, title: string) =>
  taskRow(page, title).getByRole("button", { name: "Complete", exact: true });

test.describe("FR-02: complete a task from the UI", () => {
  test("the Complete button flips the row to COMPLETE, and COMPLETE rows have no button", { tag: ["@FR-02", "@regression"] }, async ({ page, request }) => {
    const title = uniqueTitle("Complete from UI");
    await createTask(request, title, "HIGH");
    await page.goto("/");
    await expect(taskRow(page, title)).toContainText("PENDING");

    await completeButton(page, title).click();

    await expect(taskRow(page, title)).toContainText("COMPLETE");
    await expect(completeButton(page, title)).toHaveCount(0);
    expect(await statusOf(request, title)).toBe("COMPLETE");

    await page.reload();
    await expect(taskRow(page, title)).toContainText("COMPLETE");
    await expect(taskRow(page, title)).toContainText("HIGH");
    await expect(completeButton(page, title)).toHaveCount(0);
  });

  test("FR-02 / D-02: if the task was completed elsewhere, the row reverts and shows the message", { tag: ["@FR-02", "@D-02", "@regression"] }, async ({ page, request }) => {
    const title = uniqueTitle("Completed elsewhere");
    await createTask(request, title);
    await page.goto("/");
    await expect(completeButton(page, title)).toBeVisible();

    // Completed through the API while the page still shows it as PENDING.
    expect((await complete(request, title)).status()).toBe(200);
    await completeButton(page, title).click();

    await expect(completeButton(page, title)).toHaveAccessibleDescription(/already complete/i);
    await expect(taskRow(page, title)).toContainText("PENDING");
  });
});
