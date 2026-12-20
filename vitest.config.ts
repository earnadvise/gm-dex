import { defineConfig } from "vitest/config";
import path from "node:path";

// Only *.unit.test.ts files run here. The Hardhat contract tests in test/ keep their own runner.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: { include: ["test/**/*.unit.test.ts"], environment: "node" },
});
