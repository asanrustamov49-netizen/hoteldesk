import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const noApp = {
  group: ["@/app/**", "**/../app/**"],
  message: "Маршруты из src/app никто не импортирует.",
};
const noModules = {
  group: ["@/modules/**", "**/../modules/**"],
  message: "Общий код не должен зависеть от бизнес-модулей.",
};
const noDatabase = {
  group: ["@/lib/db", "@/lib/db/**", "**/lib/db", "**/lib/db/**"],
  message: "К базе обращаются только бизнес-модули.",
};

const restrictImports = (files, patterns) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Направление зависимостей из ARCHITECTURE.md, раздел 4.
  restrictImports(["src/app/**"], [noDatabase]),
  restrictImports(["src/modules/**"], [noApp]),
  restrictImports(["src/components/layout/**"], [noApp, noDatabase]),
  restrictImports(
    ["src/components/{ui,shared}/**"],
    [noApp, noModules, noDatabase],
  ),
  restrictImports(["src/lib/**", "src/config/**"], [noApp, noModules]),
  // Override default ignores of eslint-config-next.
  globalIgnores(["test-results/**", "playwright-report/**", 
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
