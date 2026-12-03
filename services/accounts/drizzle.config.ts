import { defineConfig } from "drizzle-kit";
import "./src/config.js";

// drizzle-kit resolves these against the working directory: run it from services/accounts
// (`npm run api:generate` at the root does).
export default defineConfig({
  dialect: "mysql",
  schema: "./src/schema.ts",
  out: "./migrations",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
