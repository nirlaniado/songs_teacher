import { spawn } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildService } from "../../../build-services";

// The Docker image runs this bundle, not the TypeScript the other tests import. The server
// listens as soon as its imports have loaded, so either its ready line or "address in use"
// (a dev agent already on 4318) proves the bundle and its playwright external load.
const outdir = fileURLToPath(new URL("../../../node_modules/.cache/bundle-test/chord-agent", import.meta.url));

describe("the chord agent bundle the image runs", () => {
  beforeAll(async () => {
    rmSync(outdir, { recursive: true, force: true });
    mkdirSync(outdir, { recursive: true });
    await buildService("chord-agent", outdir);
  }, 60_000);
  afterAll(() => rmSync(outdir, { recursive: true, force: true }));

  it("loads every import and starts listening", async () => {
    const child = spawn(process.execPath, [`${outdir}/server.mjs`], { cwd: outdir });
    let output = "";
    const result = await new Promise<string>((resolve) => {
      const check = () => {
        if (output.includes("Ultimate Guitar agent:")) resolve("listening");
        else if (output.includes("EADDRINUSE")) resolve("port taken");
      };
      child.stdout.on("data", (d) => { output += d; check(); });
      child.stderr.on("data", (d) => { output += d; check(); });
      child.on("exit", () => resolve(`exited: ${output}`));
    });
    child.kill();
    expect(["listening", "port taken"]).toContain(result);
  }, 30_000);
});
