import { defineConfig } from "vitest/config";

// One `npm test` for every workspace. The web app's settings live in its own vite.config.ts;
// the services need none beyond a name and a root.
export default defineConfig({
  test: {
    projects: [
      "apps/web/vite.config.ts",
      { test: { name: "accounts", root: "services/accounts" } },
      { test: { name: "chord-agent", root: "services/chord-agent" } },
    ],
  },
});
