import { expect, test, type Page } from "@playwright/test";

// Every test in a run shares one server and its store: unique titles, relative assertions only.
const uniqueTitle = (label: string) => `${label} ${crypto.randomUUID().slice(0, 8)}`;

/** Creates a task through the UI. `dueLocal` is a datetime-local value in the browser's timezone. */
async function addTask(page: Page, { title, priority, dueLocal }: { title: string; priority: string; dueLocal?: string }) {
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Priority").selectOption(priority);
  if (dueLocal) await page.getByLabel("Due date (optional)").fill(dueLocal);
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("");
}

const taskRow = (page: Page, title: string) =>
  page.getByRole("list", { name: "Tasks" }).getByRole("listitem").filter({ hasText: title });

const viewLink = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Task views" }).getByRole("link", { name });

test.describe("Entry points / TD-09: view selection", () => {
  test("an unknown or missing view falls back to all tasks", { tag: ["@TD-09", "@regression"] }, async ({ page }) => {
    const title = uniqueTitle("Fallback view");
    await page.goto("/");
    await addTask(page, { title, priority: "LOW" });

    for (const url of ["/?view=nope", "/?view=all&view=nope", "/"]) {
      await page.goto(url);
      await expect(taskRow(page, title)).toContainText("LOW");
      await expect(viewLink(page, "All tasks")).toHaveAttribute("aria-current", "page");
    }
  });
});

test.describe("Entry points / TD-11: local dates", () => {
  // Differs from the server's timezone and locale, so server-side formatting would not match.
  test.use({ timezoneId: "Pacific/Auckland", locale: "ja-JP" });

  const DUE_LOCAL = "2030-01-01T22:00"; // Auckland is UTC+13 in January
  const DUE_ISO = "2030-01-01T09:00:00.000Z";
  const localText = (page: Page) => page.evaluate((iso) => new Date(iso).toLocaleString(), DUE_ISO);

  test("a due date shows local time and the console has no hydration errors", { tag: ["@TD-11", "@regression"] }, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" || message.type() === "warning") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    const title = uniqueTitle("Local time");
    await page.goto("/");
    await addTask(page, { title, priority: "MEDIUM", dueLocal: DUE_LOCAL });

    // A hard load renders on the server, where the timezone and locale differ from the browser's.
    await page.reload();
    await page.waitForLoadState("networkidle");

    const expected = await localText(page);
    expect(expected).toContain("22:00");
    const time = taskRow(page, title).locator("time");
    await expect(time).toHaveText(expected);
    await expect(time).toHaveAttribute("datetime", DUE_ISO);
    // Production React reports hydration mismatches as minified errors #418, #423 and #425.
    expect(errors.filter((text) => /hydrat|#418|#423|#425/i.test(text))).toEqual([]);
  });

  test("local time is in place before React loads, so it never flashes", { tag: ["@TD-11", "@regression"] }, async ({ page }) => {
    const title = uniqueTitle("No flash");
    await page.goto("/");
    await addTask(page, { title, priority: "HIGH", dueLocal: DUE_LOCAL });

    // Block the app's JavaScript: only the server HTML and its inline scripts run.
    await page.route(/\/_next\/static\/.+\.js(\?.*)?$/, (route) => route.abort());
    await page.goto("/");

    await expect(taskRow(page, title).locator("time")).toHaveText(await localText(page));
  });
});
