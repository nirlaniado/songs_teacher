import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { apiProxy } from "./dev/proxy";

/**
 * Cross-origin isolation, required by ONNX Runtime's threaded WASM backend
 * (it needs `SharedArrayBuffer`, which browsers gate behind these headers).
 *
 * `credentialless` rather than `require-corp`: the stricter value blocks any
 * cross-origin subresource that doesn't explicitly opt in, which would break
 * loading the Demucs model from Hugging Face. `credentialless` sends such
 * requests without credentials instead of refusing them.
 *
 * These must be reproduced by whatever serves a production build, or stem
 * separation falls back to single-threaded WASM and gets much slower.
 */
const crossOriginIsolation = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "credentialless",
};

const proxy = {
  "/api/ug": "http://127.0.0.1:4318",
  "/api/auth": apiProxy(),
  "/api/admin": apiProxy(),
  "/api/health": apiProxy(),
};

// Resolved from this file, so the root scripts (`vite --config apps/web/vite.config.ts`) and
// `npm run dev -w apps/web` serve the same app. `.env` stays at the repo root, shared with
// the services, which is where VITE_* overrides are read from.
const here = fileURLToPath(new URL(".", import.meta.url));
const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

// Vitest reads this file too, as the "web" project of the root vitest.config.ts. Component
// tests opt into jsdom per file with `// @vitest-environment jsdom`.
export default defineConfig({
  root: here,
  envDir: repoRoot,
  plugins: [react(), tailwindcss()],
  server: { headers: crossOriginIsolation, proxy },
  preview: { headers: crossOriginIsolation, proxy },
  // Pre-bundling the ORT WASM bundle breaks its worker/wasm asset resolution.
  optimizeDeps: { exclude: ["onnxruntime-web"] },
  // The lyric alignment worker imports ONNX Runtime dynamically, and only ES-module workers can split chunks.
  worker: { format: "es" },
  test: { name: "web", exclude: ["**/node_modules/**", "**/dist*/**"] },
});
