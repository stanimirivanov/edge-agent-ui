import tailwind from "@tailwindcss/vite";
import solid from "vite-plugin-solid";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => ({
  plugins: [solid({ hot: mode !== "test" }), tailwind()],
  build: {
    outDir: mode === "research-fixtures" ? "dist-research-preview" : "dist",
  },
  resolve:
    mode === "test" ? { conditions: ["development", "browser"] } : undefined,
  test: { environment: "jsdom" },
}));
