import { config as loadEnv } from "dotenv";
import { defineConfig } from "drizzle-kit";

// drizzle-kit resolves every path here against the working directory, and `npm run api:generate`
// runs it from services/accounts. `.env` is shared at the repo root, so it is loaded from there.
loadEnv({ path: "../../.env", quiet: true });

export default defineConfig({
  dialect: "mysql",
  schema: "./src/schema.ts",
  out: "./migrations",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
