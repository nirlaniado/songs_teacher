import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildService } from "../../../build-services";

// The Docker image runs these bundles, not the TypeScript the other tests import, so a bundling
// mistake (a missing external, a require() esbuild can't see) would pass every other test. Each
// entry point is run until its first startup check: getting there means every import loaded,
// the native argon2 binary included. Built under node_modules so externals resolve as in the image.
const outdir = fileURLToPath(new URL("../../../node_modules/.cache/bundle-test/accounts", import.meta.url));
const run = (entry: string, env: Record<string, string>) =>
  spawnSync(process.execPath, [`${outdir}/${entry}.mjs`], {
    cwd: outdir, // no .env here, so the repo's own settings can't leak in
    env: { ...process.env, DATABASE_URL: "", ...env },
    encoding: "utf8",
    timeout: 20_000,
  });

describe("the accounts bundle the image runs", () => {
  beforeAll(async () => {
    rmSync(outdir, { recursive: true, force: true });
    mkdirSync(outdir, { recursive: true });
    await buildService("accounts", outdir);
  }, 60_000);
  afterAll(() => rmSync(outdir, { recursive: true, force: true }));

  it("loads the server and reaches its proxy-trust check", () => {
    const r = run("server", { TRUST_PROXY: "true" });
    expect(r.stderr).toContain('TRUST_PROXY: "true"');
    expect(r.status).toBe(1);
  });

  it.each(["migrate", "make-admin"])("loads %s and reaches its DATABASE_URL check", (entry) => {
    const r = run(entry, {});
    expect(r.stderr).toContain("DATABASE_URL is not set");
    expect(r.status).toBe(1);
  });
});
