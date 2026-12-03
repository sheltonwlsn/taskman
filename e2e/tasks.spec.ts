import { expect, test } from "@playwright/test";

const uniqueTitle = (label: string) => `${label} ${crypto.randomUUID().slice(0, 8)}`;

test.describe("Tasks", () => {
  test("a created task appears in the list and survives a reload", async ({ page }) => {
    const title = uniqueTitle("Write the spec");
    await page.goto("/");

    await page.getByLabel("Task title").fill(title);
    await page.getByRole("button", { name: "Add task" }).click();

    const list = page.getByRole("list", { name: "Tasks" });
    await expect(list.getByText(title)).toBeVisible();
    await expect(page.getByLabel("Task title")).toHaveValue("");

    await page.reload();
    await expect(page.getByRole("list", { name: "Tasks" }).getByText(title)).toBeVisible();
  });

  test("a blank title is rejected with a message and keeps nothing", async ({ page }) => {
    await page.goto("/");
    const items = page.getByRole("listitem");
    const before = await items.count();

    await page.getByLabel("Task title").fill("   ");
    await page.getByRole("button", { name: "Add task" }).click();

    // Asserting via the input (not getByRole("alert")) also proves the error is
    // wired to the field for screen readers. Next.js renders its own role="alert".
    const input = page.getByLabel("Task title");
    await expect(input).toHaveAccessibleDescription("Title is required.");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(items).toHaveCount(before);
  });

  // Regression: the page and the route handler are separate bundles sharing one
  // in-memory store. Errors must still map to 4xx (not 500) and data must be shared.
  test("the HTTP API shares data and error semantics with the UI", async ({ page, request }) => {
    await page.goto("/"); // render the page first so its bundle initialises the store

    const invalid = await request.post("/api/tasks", { data: { title: "  " } });
    expect(invalid.status()).toBe(400);
    expect((await invalid.json()).error.code).toBe("VALIDATION_ERROR");

    const title = uniqueTitle("Created via API");
    const created = await request.post("/api/tasks", { data: { title } });
    expect(created.status()).toBe(201);

    await page.reload();
    await expect(page.getByRole("list", { name: "Tasks" }).getByText(title)).toBeVisible();
  });
});
