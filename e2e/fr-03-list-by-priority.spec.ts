import { expect, test, type APIRequestContext, type APIResponse, type Page } from "@playwright/test";

// Every test in a run shares one server and its store: unique titles, relative assertions only.
// COMPLETE exclusion is covered by the wired test here and end to end in PR-04 (it needs FR-02).
const uniqueSuffix = () => crypto.randomUUID().slice(0, 8);

const D05_MESSAGE = "Priority must be one of HIGH, MEDIUM, LOW.";

async function createTask(request: APIRequestContext, data: { title: string; priority: string; dueDate?: string }) {
  const response = await request.post("/api/tasks", { data });
  expect(response.status(), data.title).toBe(201);
}

/**
 * A fixture for one test: HIGH tasks with mixed due dates (including none and a
 * shared date for the title tie-break), inserted out of D-04 order, plus a
 * MEDIUM task that must never appear. Returns the HIGH titles in D-04 order.
 */
async function seedFixture(request: APIRequestContext, suffix: string) {
  const title = (label: string) => `${label} ${suffix}`;
  await createTask(request, { title: title("No due date"), priority: "HIGH" });
  await createTask(request, { title: title("Later"), priority: "HIGH", dueDate: "2100-01-01T00:00:00Z" });
  await createTask(request, { title: title("Same time b"), priority: "HIGH", dueDate: "2030-01-01T00:00:00Z" });
  await createTask(request, { title: title("Earliest"), priority: "HIGH", dueDate: "2000-01-01T00:00:00Z" });
  await createTask(request, { title: title("same time A"), priority: "HIGH", dueDate: "2030-01-01T00:00:00Z" });
  await createTask(request, { title: title("Other priority"), priority: "MEDIUM", dueDate: "2000-01-01T00:00:00Z" });
  return {
    expected: ["Earliest", "same time A", "Same time b", "Later", "No due date"].map(title),
    otherPriority: title("Other priority"),
  };
}

/** TD-07: every error is an RFC 9457 Problem with the `code` extension. */
async function expectProblem(response: APIResponse, status: number, code: string) {
  expect(response.status()).toBe(status);
  expect(response.headers()["content-type"]).toContain("application/problem+json");
  const problem = await response.json();
  expect(problem).toMatchObject({ type: "about:blank", title: expect.any(String), status, code });
  return problem;
}

const priorityLink = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Priorities" }).getByRole("link", { name, exact: true });

const taskList = (page: Page) => page.getByRole("list", { name: "Tasks" });

test.describe("FR-03: list by priority", () => {
  test("API: returns only PENDING tasks of that priority, in D-04 order", { tag: ["@FR-03", "@D-04", "@regression"] }, async ({ request }) => {
    const suffix = uniqueSuffix();
    const { expected, otherPriority } = await seedFixture(request, suffix);

    const response = await request.get("/api/tasks?status=PENDING&priority=HIGH");

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Object.keys(body)).toEqual(["data"]);
    const data: { title: string; priority: string; status: string }[] = body.data;
    expect(data.every((task) => task.priority === "HIGH" && task.status === "PENDING")).toBe(true);
    const mine = data.map((task) => task.title).filter((title) => title.endsWith(suffix));
    expect(mine).toEqual(expected);
    expect(mine).not.toContain(otherPriority);
  });

  test("API: an invalid priority returns 400 naming HIGH, MEDIUM and LOW", { tag: ["@FR-03", "@D-05", "@NFR-02", "@regression"] }, async ({ request }) => {
    for (const priority of ["high", "URGENT", ""]) {
      const response = await request.get(`/api/tasks?status=PENDING&priority=${priority}`);
      const problem = await expectProblem(response, 400, "VALIDATION_ERROR");
      expect(problem.errors?.priority, priority).toEqual([D05_MESSAGE]);
      expect(problem.detail, priority).toContain("Supported combinations:");
    }
  });

  test("UI: the priority view lists the server-filtered tasks in D-04 order", { tag: ["@FR-03", "@D-04", "@TD-09", "@regression"] }, async ({ page, request }) => {
    const suffix = uniqueSuffix();
    const { expected, otherPriority } = await seedFixture(request, suffix);

    await page.goto("/");
    await page.getByRole("navigation", { name: "Task views" }).getByRole("link", { name: "By priority" }).click();
    await priorityLink(page, "HIGH").click();

    await expect(page).toHaveURL(/[?&]view=priority/);
    await expect(page).toHaveURL(/[?&]priority=HIGH/);
    await expect(priorityLink(page, "HIGH")).toHaveAttribute("aria-current", "page");
    await expect(taskList(page).getByRole("listitem").filter({ hasText: expected[0] })).toContainText("HIGH");

    const rows = await taskList(page).getByRole("listitem").allTextContents();
    const mine = expected.map((title) => rows.findIndex((row) => row.includes(title)));
    expect(mine.every((index) => index >= 0)).toBe(true);
    expect(mine).toEqual([...mine].sort((a, b) => a - b));
    expect(rows.some((row) => row.includes(otherPriority))).toBe(false);
  });

  test("UI: an invalid priority shows the selector, no list and the D-05 message", { tag: ["@FR-03", "@D-05", "@TD-09", "@regression"] }, async ({ page }) => {
    await page.goto("/?view=priority&priority=high");

    for (const name of ["HIGH", "MEDIUM", "LOW"]) await expect(priorityLink(page, name)).toBeVisible();
    await expect(page.getByText(D05_MESSAGE)).toBeVisible();
    await expect(taskList(page)).toHaveCount(0);
    // No list means no empty-state copy either: "no list" stays distinguishable from "an empty result".
    await expect(page.getByText("No tasks to show.")).toHaveCount(0);

    // A missing priority shows the selector only: no list and no message (§9.1).
    await page.goto("/?view=priority");
    await expect(priorityLink(page, "HIGH")).toBeVisible();
    await expect(page.getByText(D05_MESSAGE)).toHaveCount(0);
    await expect(taskList(page)).toHaveCount(0);
  });
});
