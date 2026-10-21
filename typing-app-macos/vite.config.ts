import { defineConfig } from "vite";
import preact from "@preact/preset-vite";

export default defineConfig({
  root: __dirname,
  envDir: "..",
  plugins: [preact()],
  clearScreen: false,
  server: {
    port: 5174,
    strictPort: true,
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
