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

describe("ADR-002: composition/ may not import frameworks", () => {
  it.each(["next/cache", "react"])("rejects an import of %s", async (specifier) => {
    const code = `import * as framework from "${specifier}";\nexport { framework };`;
    const errors = await messagesFor(code, "src/composition/planted.ts", "no-restricted-imports");

    expect(errors).toHaveLength(1);
    expect(errors[0].severity).toBe(2);
  }, 30_000);
});
