import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// Every test in a run shares one server and its store: other tests' overdue tasks
// show up too, so assert only this test's unique tasks and their relative order.
const uniqueTitle = (label: string) => `${label} ${crypto.randomUUID().slice(0, 8)}`;

// Fixed dates (TECH-SPEC §10.1): 2000 is always overdue, 2100 never is. Creating a
// past-due task relies on OQ-02's provisional "allowed" (R-1).
const PAST = "2000-01-01T00:00:00Z";
const FUTURE = "2100-01-01T00:00:00Z";

async function createTask(
  request: APIRequestContext,
  data: { title: string; priority: string; dueDate?: string },
) {
  const response = await request.post("/api/tasks", { data });
  expect(response.status()).toBe(201);
}

const taskRow = (page: Page, title: string) =>
  page.getByRole("list", { name: "Tasks" }).getByRole("listitem").filter({ hasText: title });

const viewLink = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Task views" }).getByRole("link", { name });

/** Positions of `titles` in `listed`, in the order given; -1 when absent. */
const positions = (listed: string[], titles: string[]) =>
  titles.map((title) => listed.findIndex((text) => text.includes(title)));

const isAscending = (indexes: number[]) => indexes.every((index, i) => index >= 0 && (i === 0 || index > indexes[i - 1]));

test.describe("FR-04: get overdue tasks", () => {
  test("API: overdue=true lists a task due in 2000, not one due in 2100 or one with no due date, by severity", { tag: ["@FR-04", "@NFR-04", "@D-03", "@regression"] }, async ({ request }) => {
    const low = uniqueTitle("Overdue low");
    const medium = uniqueTitle("Overdue medium");
    const high = uniqueTitle("Overdue high");
    const future = uniqueTitle("Due in 2100");
    const undated = uniqueTitle("No due date");
    // Inserted LOW first and with the latest due date for HIGH, so only severity explains the order.
    await createTask(request, { title: low, priority: "LOW", dueDate: PAST });
    await createTask(request, { title: medium, priority: "MEDIUM", dueDate: "2000-01-02T00:00:00Z" });
    await createTask(request, { title: high, priority: "HIGH", dueDate: "2000-01-03T00:00:00Z" });
    await createTask(request, { title: future, priority: "HIGH", dueDate: FUTURE });
    await createTask(request, { title: undated, priority: "HIGH" });

    const response = await request.get("/api/tasks?overdue=true");

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Object.keys(body)).toEqual(["data"]);
    const data: { title: string }[] = body.data;
    expect(data).toContainEqual({ title: low, priority: "LOW", dueDate: "2000-01-01T00:00:00.000Z", status: "PENDING" });
    const listed = data.map((task) => task.title);
    expect(listed).not.toContain(future);
    expect(listed).not.toContain(undated);
    expect(isAscending(positions(listed, [high, medium, low])), listed.join("\n")).toBe(true);
  });

  test("UI: view=overdue shows a task due in 2000 and not one due in 2100, by severity", { tag: ["@FR-04", "@NFR-04", "@TD-09", "@regression"] }, async ({ page, request }) => {
    const low = uniqueTitle("UI overdue low");
    const high = uniqueTitle("UI overdue high");
    const future = uniqueTitle("UI due in 2100");
    await createTask(request, { title: low, priority: "LOW", dueDate: PAST });
    await createTask(request, { title: high, priority: "HIGH", dueDate: "2000-01-02T00:00:00Z" });
    await createTask(request, { title: future, priority: "HIGH", dueDate: FUTURE });

    await page.goto("/?view=overdue");

    await expect(viewLink(page, "Overdue")).toHaveAttribute("aria-current", "page");
    await expect(taskRow(page, low)).toContainText("LOW");
    await expect(taskRow(page, low)).toContainText("PENDING");
    await expect(taskRow(page, high)).toContainText("HIGH");
    await expect(taskRow(page, future)).toHaveCount(0);

    const listed = await page.getByRole("list", { name: "Tasks" }).getByRole("listitem").allTextContents();
    expect(isAscending(positions(listed, [high, low])), listed.join("\n")).toBe(true);

    // The selector reaches the view too, and "All tasks" still lists the 2100 task.
    await viewLink(page, "All tasks").click();
    await expect(taskRow(page, future)).toContainText("HIGH");
    await viewLink(page, "Overdue").click();
    await expect(viewLink(page, "Overdue")).toHaveAttribute("aria-current", "page");
    await expect(taskRow(page, low)).toContainText("LOW");
    await expect(taskRow(page, future)).toHaveCount(0);
  });
});
