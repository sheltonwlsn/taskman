import { expect, test, type Page } from "@playwright/test";

const uniqueTitle = (label: string) => `${label} ${crypto.randomUUID().slice(0, 8)}`;

async function addTask(page: Page, { title, priority }: { title: string; priority: string }) {
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Priority").selectOption(priority);
  await page.getByRole("button", { name: "Add task" }).click();
}

const taskRow = (page: Page, title: string) =>
  page.getByRole("list", { name: "Tasks" }).getByRole("listitem").filter({ hasText: title });

test.describe("Tasks entry points", () => {
  test("FR-01: a created task appears with its priority and survives a reload", { tag: ["@FR-01", "@regression"] }, async ({ page }) => {
    const title = uniqueTitle("Write the spec");
    await page.goto("/");

    await addTask(page, { title, priority: "HIGH" });

    await expect(taskRow(page, title)).toContainText("HIGH");
    await expect(taskRow(page, title)).toContainText("PENDING");
    await expect(page.getByLabel("Title")).toHaveValue("");

    await page.reload();
    await expect(taskRow(page, title)).toContainText("No due date");
  });

  test("FR-01 / NFR-02: a blank title is rejected with a message and stores nothing", { tag: ["@FR-01", "@NFR-02", "@regression"] }, async ({ page }) => {
    await page.goto("/");
    const items = page.getByRole("listitem");
    const before = await items.count();

    await addTask(page, { title: "   ", priority: "LOW" });

    // Asserting via the input (not getByRole("alert")) also proves the error is
    // wired to the field for screen readers. Next.js renders its own role="alert".
    const input = page.getByLabel("Title");
    await expect(input).toHaveAccessibleDescription("Title is required.");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(items).toHaveCount(before);
  });

  // Regression: the page and the route handler are separate bundles sharing one
  // in-memory store. Errors must still map to 4xx (not 500) and data must be shared.
  test("the HTTP API shares data and error semantics with the UI", { tag: ["@FR-01", "@D-01", "@D-08", "@regression"] }, async ({ page, request }) => {
    await page.goto("/"); // render the page first so its bundle initialises the store
    const title = uniqueTitle("Created via API");

    const invalid = await request.post("/api/tasks", { data: { title: "  ", priority: "HIGH" } });
    expect(invalid.status()).toBe(400);
    expect((await invalid.json()).error.code).toBe("VALIDATION_ERROR");

    const created = await request.post("/api/tasks", {
      data: { title, priority: "MEDIUM", dueDate: "2030-01-01T09:00:00Z" },
    });
    expect(created.status()).toBe(201);

    // FR-01: duplicate title (provisional identity rule D-01: case-insensitive) -> 409, original unchanged
    const duplicate = await request.post("/api/tasks", {
      data: { title: title.toUpperCase(), priority: "LOW" },
    });
    expect(duplicate.status()).toBe(409);
    expect((await duplicate.json()).error.code).toBe("CONFLICT");

    await page.reload();
    await expect(taskRow(page, title)).toHaveCount(1);
    await expect(taskRow(page, title)).toContainText("MEDIUM");
  });
});
