import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

/**
 * Lints planted source with the project's own eslint.config.mjs, so the rules
 * that guard the architecture are themselves under test.
 */
const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

let eslint: ESLint;
beforeAll(() => {
  eslint = new ESLint({ cwd: repoRoot });
});

async function messagesFor(code: string, filePath: string, ruleId: string) {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((message) => message.ruleId === ruleId);
}

const CORE_FILES = ["src/domain/task/planted.ts", "src/application/task/planted.ts"];

describe("NFR-01 / TD-08: reading the clock in the core fails lint", () => {
  describe.each(CORE_FILES)("in %s", (filePath) => {
    it.each([
      ["Date.now()", "export const now = Date.now();"],
      ["Date() without new", "export const now = Date();"],
      ["new Date() with no arguments", "export const now = new Date();"],
      ["new Date without parentheses", "export const now = new Date;"],
      ["performance.now()", "export const now = performance.now();"],
    ])("rejects %s", async (_, code) => {
      const errors = await messagesFor(code, filePath, "no-restricted-syntax");

      expect(errors).toHaveLength(1);
      expect(errors[0].severity).toBe(2);
      expect(errors[0].message).toMatch(/NFR-01/);
    }, 30_000);

    it("allows new Date(x)", async () => {
      const code = "export const toDate = (x: string) => new Date(x);";

      expect(await messagesFor(code, filePath, "no-restricted-syntax")).toEqual([]);
    }, 30_000);
  });
});

describe("TD-14 / NFR-01: generating random ids in the core fails lint", () => {
  describe.each(CORE_FILES)("in %s", (filePath) => {
    it.each([
      ["crypto.randomUUID()", "export const id = crypto.randomUUID();"],
      ["crypto.getRandomValues()", "export const bytes = crypto.getRandomValues(new Uint8Array(16));"],
      ["Math.random()", "export const n = Math.random();"],
    ])("rejects a call to %s", async (_, code) => {
      const errors = await messagesFor(code, filePath, "no-restricted-syntax");

      expect(errors).toHaveLength(1);
      expect(errors[0].severity).toBe(2);
      expect(errors[0].message).toMatch(/TD-14/);
    }, 30_000);

    it.each(["crypto", "node:crypto", "uuid", "nanoid"])("rejects an import of %s", async (specifier) => {
      const code = `import * as ids from "${specifier}";\nexport { ids };`;
      const errors = await messagesFor(code, filePath, "no-restricted-imports");

      expect(errors).toHaveLength(1);
      expect(errors[0].severity).toBe(2);
    }, 30_000);
  });

  it.each(["crypto", "node:crypto", "uuid", "nanoid"])(
    "names TD-14 when application/ imports %s",
    async (specifier) => {
      const code = `import * as ids from "${specifier}";\nexport { ids };`;
      const [error] = await messagesFor(code, "src/application/tag/planted.ts", "no-restricted-imports");

      expect(error.message).toMatch(/TD-14/);
    },
    30_000,
  );

  it.each([
    ["an @/ alias", "@/infrastructure/persistence/in-memory/in-memory-task-repository"],
    ["a relative path", "../../infrastructure/persistence/in-memory/in-memory-task-repository"],
    ["the composition root", "@/composition/container"],
    ["a framework", "next/cache"],
  ])("still rejects an application/ layer-boundary import through %s", async (_, specifier) => {
    const code = `import * as forbidden from "${specifier}";\nexport { forbidden };`;
    const errors = await messagesFor(code, "src/application/tag/planted.ts", "no-restricted-imports");

    expect(errors).toHaveLength(1);
    expect(errors[0].severity).toBe(2);
    expect(errors[0].message).toMatch(/application\/ may only depend on domain\//);
  }, 30_000);
});

describe("ADR-002: composition/ may not import frameworks", () => {
  it.each(["next/cache", "react"])("rejects an import of %s", async (specifier) => {
    const code = `import * as framework from "${specifier}";\nexport { framework };`;
    const errors = await messagesFor(code, "src/composition/planted.ts", "no-restricted-imports");

    expect(errors).toHaveLength(1);
    expect(errors[0].severity).toBe(2);
  }, 30_000);
});
