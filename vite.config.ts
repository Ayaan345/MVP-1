import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  worker: { format: "es" },
  build: {
    target: "es2022",
    sourcemap: true,
    rollupOptions: { output: { manualChunks: { react: ["react", "react-dom"] } } },
  },
  test: {
    environment: "node",
    include: ["tests/domain/**/*.test.ts"],
    coverage: { provider: "v8", reporter: ["text", "html"], include: ["src/domain/**/*.ts"] },
  },
});