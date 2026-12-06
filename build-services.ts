// Bundles the Node services into plain JavaScript for their Docker images, so the runtime image
// needs neither tsx nor most of node_modules. Packages that can't be bundled stay external and
// are copied into the image by its Dockerfile:
//   - @node-rs/argon2 loads a native .node binary picked per platform at runtime;
//   - playwright ships its own driver and browser launcher.
//
//   node --import tsx build-services.ts [accounts|chord-agent ...]   (default: both)
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

export const services = {
  accounts: { entries: ["server", "migrate", "make-admin"], external: ["@node-rs/argon2"] },
  "chord-agent": { entries: ["server"], external: ["playwright", "playwright-core"] },
} as const;
export type Service = keyof typeof services;

/** Bundles one service into `outdir` (default: services/<name>/dist), one `<entry>.mjs` per entry point. */
export async function buildService(name: Service, outdir = `${root}services/${name}/dist`) {
  const { entries, external } = services[name];
  await build({
    entryPoints: entries.map((e) => `${root}services/${name}/src/${e}.ts`),
    outdir,
    bundle: true,
    platform: "node",
    target: "node22",
    format: "esm",
    // The entry points share most of their code (Fastify, Drizzle, mysql2): one shared chunk
    // instead of a full copy in each.
    splitting: true,
    chunkNames: "chunks/[name]-[hash]",
    // .mjs: the runtime images copy no package.json, so the extension is what tells Node these
    // are ES modules.
    outExtension: { ".js": ".mjs" },
    // Maps without the sources embedded: stack traces still name the .ts file and line
    // (`node --enable-source-maps`), at a fraction of the size.
    sourcemap: true,
    sourcesContent: false,
    external: [...external],
    logLevel: "warning",
    // CommonJS dependencies bundled into ESM still call require() for Node built-ins.
    banner: { js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);' },
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const names = (process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(services)) as Service[];
  for (const name of names) {
    if (!(name in services)) throw new Error(`Unknown service "${name}". Known: ${Object.keys(services).join(", ")}`);
    await buildService(name);
    console.log(`Built services/${name}/dist`);
  }
}
