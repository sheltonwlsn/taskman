import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Architecture boundaries (see docs/ARCHITECTURE.md). Dependencies point inward:
 *   app -> presentation -> composition -> infrastructure -> application -> domain
 * Each layer lists what it may NOT import. Both "@/x" aliases and relative
 * paths are matched, so the rule can't be bypassed with "../../".
 */
const layer = (name) => [`@/${name}`, `@/${name}/**`, `**/${name}/**`];
const FRAMEWORKS = ["next", "next/**", "react", "react/**", "react-dom", "react-dom/**", "server-only"];

const boundary = (files, forbiddenLayers, extra = [], why, extraPatterns = []) => ({
  files,
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          { group: forbiddenLayers.flatMap(layer), message: why },
          ...(extra.length ? [{ group: extra, message: why }] : []),
          ...extraPatterns,
        ],
      },
    ],
  },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  {
    // `_`-prefixed params are intentionally unused, e.g. the RequestContext
    // auth seam that every use case accepts before anything reads it.
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
    },
  },

  boundary(
    ["src/domain/**"],
    ["application", "infrastructure", "composition", "presentation", "app"],
    [...FRAMEWORKS, "zod"],
    "domain/ is pure TypeScript: no other layers, no frameworks, no libraries.",
    // Any import that isn't relative or @/domain/ is a package (or another layer).
    // `vitest` is allowed for domain unit tests.
    [{ regex: "^(?!\\.{1,2}/|@/domain/|vitest$)", message: "domain/ may only import relative paths or @/domain/*: no npm packages." }],
  ),
  boundary(
    ["src/application/**"],
    ["infrastructure", "composition", "presentation", "app"],
    FRAMEWORKS,
    "application/ may only depend on domain/ and framework-agnostic libraries. Define a port instead.",
  ),
  {
    // TD-08 / NFR-01: the core never reads the clock; time arrives through the
    // injected Clock port. `new Date(value)` stays allowed.
    files: ["src/domain/**", "src/application/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...[
          ["CallExpression[callee.object.name='Date'][callee.property.name='now']", "Date.now()"],
          ["CallExpression[callee.name='Date']", "Date()"],
          ["NewExpression[callee.name='Date'][arguments.length=0]", "new Date() with no arguments"],
          ["CallExpression[callee.object.name='performance'][callee.property.name='now']", "performance.now()"],
        ].map(([selector, what]) => ({
          selector,
          message: `NFR-01: ${what} reads the clock. In domain/ and application/, take the injected Clock port and call clock.now().`,
        })),
      ],
    },
  },
  boundary(
    ["src/infrastructure/**"],
    ["composition", "presentation", "app"],
    FRAMEWORKS,
    "infrastructure/ implements application ports; it must not know about Next.js or the UI.",
  ),
  boundary(
    ["src/composition/**"],
    ["presentation", "app"],
    FRAMEWORKS,
    "composition/ wires adapters to use cases; it must not depend on the UI or routes.",
  ),
  boundary(
    ["src/presentation/**", "src/app/**"],
    ["infrastructure"],
    [],
    "UI code gets use cases from @/composition/container, never from infrastructure directly.",
  ),

  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
