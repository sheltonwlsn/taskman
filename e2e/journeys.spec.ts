import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

/**
 * Cross-feature journeys (PR-04): FR-02 completion seen through the FR-03,
 * FR-04 and FR-08 queries, through the API and the UI.
 * All tests share one server and store: titles and tag names get a random
 * suffix, and order is asserted relative to this test's own records only.
 */

const unique = (label: string) => `${label} ${crypto.randomUUID().slice(0, 8)}`;

// Fixed dates (TECH-SPEC §10.1): 2000 is always overdue, 2100 never is (OQ-02 allows past dates).
const PAST = "2000-01-01T00:00:00Z";
const FUTURE = "2100-01-01T00:00:00Z";

type ListedTask = { title: string; priority: string; status: string };

async function createTask(request: APIRequestContext, data: { title: string; priority: string; dueDate?: string }) {
  const response = await request.post("/api/tasks", { data });
  expect(response.status(), data.title).toBe(201);
}

async function completeOverHttp(request: APIRequestContext, title: string) {
  const response = await request.patch(`/api/tasks/${encodeURIComponent(title)}`, { data: { status: "COMPLETE" } });
  expect(response.status(), title).toBe(200);
}

async function listTasks(request: APIRequestContext, query: string): Promise<ListedTask[]> {
  const response = await request.get(`/api/tasks${query}`);
  expect(response.status()).toBe(200);
  return (await response.json()).data;
}

const titlesOf = (tasks: ListedTask[]) => tasks.map((task) => task.title);

const taskRow = (page: Page, title: string) =>
  page.getByRole("list", { name: "Tasks" }).getByRole("listitem").filter({ hasText: title });

const completeButton = (page: Page, title: string) =>
  taskRow(page, title).getByRole("button", { name: "Complete", exact: true });

test.describe("FR-03 / FR-02: a COMPLETE task never appears in the priority view", () => {
  test("API: completing a task removes it from GET ?status=PENDING&priority=", { tag: ["@FR-03", "@FR-02", "@regression"] }, async ({ request }) => {
    const stays = unique("Priority stays");
    const done = unique("Priority done");
    await createTask(request, { title: stays, priority: "MEDIUM", dueDate: FUTURE });
    await createTask(request, { title: done, priority: "MEDIUM", dueDate: PAST });
    expect(titlesOf(await listTasks(request, "?status=PENDING&priority=MEDIUM"))).toEqual(expect.arrayContaining([stays, done]));

    await completeOverHttp(request, done);

    const listed = await listTasks(request, "?status=PENDING&priority=MEDIUM");
    expect(titlesOf(listed)).toContain(stays);
    expect(titlesOf(listed)).not.toContain(done);
    expect(listed.every((task) => task.status === "PENDING")).toBe(true);
  });

  test("UI: a task completed elsewhere is not listed, and completing a row removes it from the view", { tag: ["@FR-03", "@FR-02", "@TD-09", "@regression"] }, async ({ page, request }) => {
    const stays = unique("UI priority stays");
    const completedOverHttp = unique("UI priority done over HTTP");
    const completedInView = unique("UI priority done in view");
    await createTask(request, { title: stays, priority: "LOW", dueDate: FUTURE });
    await createTask(request, { title: completedOverHttp, priority: "LOW", dueDate: PAST });
    await createTask(request, { title: completedInView, priority: "LOW" });
    await completeOverHttp(request, completedOverHttp);

    await page.goto("/?view=priority&priority=LOW");

    await expect(taskRow(page, stays)).toContainText("PENDING");
    await expect(taskRow(page, completedInView)).toContainText("PENDING");
    await expect(taskRow(page, completedOverHttp)).toHaveCount(0);

    await completeButton(page, completedInView).click();

    await expect(taskRow(page, completedInView)).toHaveCount(0);
    await expect(taskRow(page, stays)).toContainText("PENDING");
    await page.reload();
    await expect(taskRow(page, stays)).toContainText("LOW");
    await expect(taskRow(page, completedInView)).toHaveCount(0);
    await expect(taskRow(page, completedOverHttp)).toHaveCount(0);
  });
});

test.describe("FR-04 / FR-02: completing an overdue task removes it from the overdue view", () => {
  test("API: after PATCH, ?overdue=true no longer lists the task", { tag: ["@FR-04", "@FR-02", "@regression"] }, async ({ request }) => {
    const stays = unique("Overdue stays");
    const done = unique("Overdue done");
    await createTask(request, { title: stays, priority: "HIGH", dueDate: PAST });
    await createTask(request, { title: done, priority: "HIGH", dueDate: PAST });
    expect(titlesOf(await listTasks(request, "?overdue=true"))).toEqual(expect.arrayContaining([stays, done]));

    await completeOverHttp(request, done);

    const listed = titlesOf(await listTasks(request, "?overdue=true"));
    expect(listed).toContain(stays);
    expect(listed).not.toContain(done);
    // Still stored, now COMPLETE: it left the view, not the store.
    expect(await listTasks(request, "")).toContainEqual(expect.objectContaining({ title: done, status: "COMPLETE" }));
  });

  test("UI: the Complete button in view=overdue removes the row, and the API agrees", { tag: ["@FR-04", "@FR-02", "@TD-09", "@regression"] }, async ({ page, request }) => {
    const stays = unique("UI overdue stays");
    const done = unique("UI overdue done");
    await createTask(request, { title: stays, priority: "MEDIUM", dueDate: PAST });
    await createTask(request, { title: done, priority: "MEDIUM", dueDate: PAST });

    await page.goto("/?view=overdue");
    await expect(taskRow(page, done)).toContainText("PENDING");

    await completeButton(page, done).click();

    await expect(taskRow(page, done)).toHaveCount(0);
    await expect(taskRow(page, stays)).toContainText("PENDING");
    const listed = titlesOf(await listTasks(request, "?overdue=true"));
    expect(listed).toContain(stays);
    expect(listed).not.toContain(done);

    await page.reload();
    await expect(taskRow(page, stays)).toContainText("MEDIUM");
    await expect(taskRow(page, done)).toHaveCount(0);
  });
});

test.describe("FR-08 / D-15 / D-16: completing a tagged task keeps the link", () => {
  test("API: after PATCH, the task is still listed by its tag, now in the COMPLETE group after the PENDING ones", { tag: ["@FR-08", "@D-15", "@D-16", "@regression"] }, async ({ request }) => {
    const created = await request.post("/api/tags", { data: { name: unique("Journey") } });
    expect(created.status()).toBe(201);
    const tag: { id: string } = await created.json();
    const tagUrl = `/api/tags/${encodeURIComponent(tag.id)}/tasks`;
    const listByTag = async (): Promise<ListedTask[]> => {
      const response = await request.get(tagUrl);
      expect(response.status()).toBe(200);
      return (await response.json()).data;
    };

    // The task to complete is due earliest, so only the status grouping can put it last.
    const done = unique("Tagged done");
    const first = unique("Tagged pending first");
    const second = unique("Tagged pending second");
    await createTask(request, { title: done, priority: "HIGH", dueDate: PAST });
    await createTask(request, { title: first, priority: "LOW", dueDate: FUTURE });
    await createTask(request, { title: second, priority: "LOW", dueDate: "2100-02-01T00:00:00Z" });
    for (const title of [done, first, second]) {
      expect((await request.post(tagUrl, { data: { title } })).status(), title).toBe(201);
    }
    expect(titlesOf(await listByTag())).toEqual([done, first, second]);

    await completeOverHttp(request, done);

    const listed = await listByTag();
    expect(titlesOf(listed)).toEqual([first, second, done]);
    expect(listed.map((task) => task.status)).toEqual(["PENDING", "PENDING", "COMPLETE"]);
  });
});
