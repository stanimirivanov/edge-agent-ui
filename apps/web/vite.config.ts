import tailwind from "@tailwindcss/vite";
import solid from "vite-plugin-solid";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => ({
  plugins: [solid({ hot: mode !== "test" }), tailwind()],
  resolve:
    mode === "test" ? { conditions: ["development", "browser"] } : undefined,
  test: { environment: "jsdom" },
}));
