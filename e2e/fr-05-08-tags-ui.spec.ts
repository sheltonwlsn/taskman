import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

/**
 * FR-05 to FR-08 through the UI on `/` (TECH-SPEC §14.6, TD-17 A).
 * All tests share one server and store: names and titles get a random suffix,
 * and order is asserted relative to this test's own records only. Other tests
 * create tags too, so "no tags exist" can't be set up here.
 * New accessible names ("Tag name", "Create tag", "Tag task", "Tag", "Apply tag")
 * are located with `exact: true`.
 */

const unique = (label: string) => `${label} ${crypto.randomUUID().slice(0, 8)}`;

async function createTag(request: APIRequestContext, name: string): Promise<{ id: string; name: string }> {
  const response = await request.post("/api/tags", { data: { name } });
  expect(response.status()).toBe(201);
  return response.json();
}

async function createTask(request: APIRequestContext, title: string, extra: { priority?: string; dueDate?: string } = {}) {
  const response = await request.post("/api/tasks", { data: { title, priority: "LOW", ...extra } });
  expect(response.status()).toBe(201);
}

async function storedTags(request: APIRequestContext): Promise<{ id: string; name: string }[]> {
  const response = await request.get("/api/tags");
  expect(response.status()).toBe(200);
  return (await response.json()).data;
}

const tagList = (page: Page) => page.getByRole("list", { name: "Tags", exact: true });
const tagLink = (page: Page, name: string) => tagList(page).getByRole("link", { name, exact: true });
const taskList = (page: Page) => page.getByRole("list", { name: "Tasks" });
const taskRow = (page: Page, title: string) => taskList(page).getByRole("listitem").filter({ hasText: title });
const viewLink = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Task views" }).getByRole("link", { name, exact: true });
const tagPicker = (page: Page) => page.getByRole("navigation", { name: "Choose a tag", exact: true });

/** Opens the row's tag control, picks the tag and applies it. */
async function tagFromRow(page: Page, title: string, tagName: string) {
  const row = taskRow(page, title);
  await row.getByRole("button", { name: "Tag task", exact: true }).click();
  await row.getByLabel("Tag", { exact: true }).selectOption({ label: tagName });
  await row.getByRole("button", { name: "Apply tag", exact: true }).click();
}

test.describe("FR-05 to FR-08: tags UI", () => {
  test("FR-05 / FR-06: create a tag and see it listed; a duplicate shows the D-12 message", { tag: ["@FR-05", "@FR-06", "@D-12", "@new"] }, async ({ page, request }) => {
    const name = unique("Errands");
    await page.goto("/");

    const input = page.getByLabel("Tag name", { exact: true });
    await input.fill(`  ${name} `);
    await page.getByRole("button", { name: "Create tag", exact: true }).click();

    await expect(tagLink(page, name)).toBeVisible();
    await expect(input).toHaveValue("");
    const created = (await storedTags(request)).find((tag) => tag.name === name);
    expect(created).toBeDefined();
    await expect(tagLink(page, name)).toHaveAttribute("href", `/?view=tag&tag=${encodeURIComponent(created!.id)}`);

    // D-12: the same name ignoring case and whitespace is rejected; the message is linked to the field.
    await input.fill(` ${name.toUpperCase()}  `);
    await page.getByRole("button", { name: "Create tag", exact: true }).click();
    await expect(input).toHaveAccessibleDescription(/already exists/i);
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(tagLink(page, name)).toHaveCount(1);
    expect((await storedTags(request)).filter((tag) => tag.name.toLowerCase() === name.toLowerCase())).toEqual([created]);

    // A blank name is a field error, also linked to the field.
    await input.fill("   ");
    await page.getByRole("button", { name: "Create tag", exact: true }).click();
    await expect(input).toHaveAccessibleDescription("Name is required.");
  });

  test("FR-07 / FR-08: tag tasks from their rows; view=tag lists them, PENDING before COMPLETE", { tag: ["@FR-07", "@FR-08", "@D-14", "@D-16", "@new"] }, async ({ page, request }) => {
    const tag = await createTag(request, unique("Home"));
    const pending = unique("Tag me pending");
    const completed = unique("Tag me complete");
    const untagged = unique("Leave me untagged");
    await createTask(request, completed, { priority: "HIGH", dueDate: "2000-01-01T00:00:00Z" });
    await createTask(request, pending, { dueDate: "2100-01-01T00:00:00Z" });
    await createTask(request, untagged);
    const done = await request.patch(`/api/tasks/${encodeURIComponent(completed)}`, { data: { status: "COMPLETE" } });
    expect(done.status()).toBe(200);

    await page.goto("/");

    // The control opens on demand, for that row only.
    const row = taskRow(page, pending);
    await expect(row.getByLabel("Tag", { exact: true })).toHaveCount(0);
    await row.getByRole("button", { name: "Tag task", exact: true }).click();
    await expect(row.getByLabel("Tag", { exact: true })).toBeVisible();
    await expect(taskRow(page, untagged).getByLabel("Tag", { exact: true })).toHaveCount(0);
    await row.getByLabel("Tag", { exact: true }).selectOption({ label: tag.name });
    await row.getByRole("button", { name: "Apply tag", exact: true }).click();
    // On success the control closes; rows don't show their tags (OQ-09).
    await expect(row.getByLabel("Tag", { exact: true })).toHaveCount(0);
    await expect(row).not.toContainText(tag.name);

    // D-14: COMPLETE tasks can be tagged too.
    await tagFromRow(page, completed, tag.name);
    await expect(taskRow(page, completed).getByLabel("Tag", { exact: true })).toHaveCount(0);

    await tagLink(page, tag.name).click();

    await expect(page).toHaveURL(new RegExp(`[?&]tag=${tag.id}`));
    await expect(viewLink(page, "By tag")).toHaveAttribute("aria-current", "page");
    await expect(tagPicker(page).getByRole("link", { name: tag.name, exact: true })).toHaveAttribute("aria-current", "page");
    await expect(taskRow(page, pending)).toContainText("PENDING");
    await expect(taskRow(page, completed)).toContainText("COMPLETE");
    await expect(taskRow(page, untagged)).toHaveCount(0);

    // D-16: PENDING before COMPLETE, although the COMPLETE task is due earlier.
    const rows = await taskList(page).getByRole("listitem").allTextContents();
    const positions = [pending, completed].map((title) => rows.findIndex((text) => text.includes(title)));
    expect(positions[0]).toBeGreaterThanOrEqual(0);
    expect(positions[0]).toBeLessThan(positions[1]);
  });

  test("FR-07 / OQ-06: tagging a task twice shows the conflict message on that row", { tag: ["@FR-07", "@OQ-06", "@new"] }, async ({ page, request }) => {
    const tag = await createTag(request, unique("Twice"));
    const title = unique("Already tagged");
    const other = unique("Not involved");
    await createTask(request, title);
    await createTask(request, other);
    const tagged = await request.post(`/api/tags/${encodeURIComponent(tag.id)}/tasks`, { data: { title } });
    expect(tagged.status()).toBe(201);

    await page.goto("/");
    await tagFromRow(page, title, tag.name);

    const apply = taskRow(page, title).getByRole("button", { name: "Apply tag", exact: true });
    await expect(apply).toHaveAccessibleDescription(/already has this tag/i);
    await expect(taskRow(page, title)).toContainText(/already has this tag/i);
    await expect(taskRow(page, other)).not.toContainText(/already has this tag/i);
  });

  test("FR-08 / TD-09: no tag shows the picker only; an unknown tag shows the picker, no list and a message", { tag: ["@FR-08", "@TD-09", "@new"] }, async ({ page, request }) => {
    const tag = await createTag(request, unique("Picker"));

    await page.goto("/");
    await viewLink(page, "By tag").click();
    await expect(page).toHaveURL(/[?&]view=tag/);
    await expect(viewLink(page, "By tag")).toHaveAttribute("aria-current", "page");
    await expect(tagPicker(page).getByRole("link", { name: tag.name, exact: true })).toBeVisible();
    await expect(taskList(page)).toHaveCount(0);
    await expect(page.getByText(/no tag with id/i)).toHaveCount(0);

    const unknown = `unknown-${crypto.randomUUID()}`;
    await page.goto(`/?view=tag&tag=${unknown}`);
    await expect(tagPicker(page).getByRole("link", { name: tag.name, exact: true })).toBeVisible();
    await expect(page.getByText(/no tag with id/i)).toBeVisible();
    await expect(taskList(page)).toHaveCount(0);

    // A known tag with no tasks shows an empty list with neutral copy: tasks exist, so not "No tasks yet."
    await tagPicker(page).getByRole("link", { name: tag.name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`[?&]tag=${tag.id}`));
    await expect(taskList(page)).toHaveCount(1);
    await expect(taskList(page).getByRole("listitem")).toHaveCount(0);
    await expect(page.getByText("No tasks to show.", { exact: true })).toBeVisible();
    await expect(page.getByText("No tasks yet.")).toHaveCount(0);
    await expect(page.getByText(/no tag with id/i)).toHaveCount(0);
  });
});
