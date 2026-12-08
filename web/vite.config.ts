import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/play-with-abs/",
  plugins: [react()],
  optimizeDeps: {
    // Dev prebundling splits Mol*'s circular imports. Its CommonJS dependency still needs optimization.
    exclude: ["molstar"],
    include: ["molstar > mutative/dist/index.js"],
  },
  server: {
    fs: { allow: [fileURLToPath(new URL("..", import.meta.url))] },
  },
  test: {
    include: ["src/**/*.test.{js,ts,tsx}"],
  },
});
