import { defineConfig } from "vitest/config";
import preact from "@preact/preset-vite";

export default defineConfig({
  plugins: [preact()],
  test: {
    globals: true,
    environment: "node",
    exclude: ["**/node_modules/**", "e2e/**"],
    coverage: {
      include: ["src/lib/**", "scripts/parse-poem.ts"],
    },
  },
});
