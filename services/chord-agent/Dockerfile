# Chord agent (services/chord-agent): a local service that drives Chromium to read Ultimate Guitar charts.
# Build context: the repo root (compose.yaml sets it), where the one lockfile lives.
#
# Two stages: the build stage bundles the TypeScript with esbuild (build-services.ts); the
# runtime image gets the bundle plus playwright, which can't be bundled (it ships its own driver).
# Debian, not Alpine: Playwright's Chromium does not support musl.

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json build-services.ts ./
COPY apps/web/package.json apps/web/
COPY services/accounts/package.json services/accounts/
COPY packages/contracts ./packages/contracts
COPY services/chord-agent/package.json services/chord-agent/
RUN --mount=type=cache,target=/root/.npm npm ci -w services/chord-agent --include-workspace-root
COPY services/chord-agent ./services/chord-agent
RUN node --import tsx build-services.ts chord-agent

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    UG_HEADLESS=true
COPY --from=build /app/node_modules/playwright ./node_modules/playwright
COPY --from=build /app/node_modules/playwright-core ./node_modules/playwright-core
# Only the headless shell: the container always runs headless (UG_HEADLESS=true), and a headless
# launch with no `channel` uses chromium-headless-shell, not the full browser.
RUN node node_modules/playwright/cli.js install --with-deps --only-shell chromium \
  && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/services/chord-agent/dist ./services/chord-agent/dist
# The login profile and imported charts live here (cwd-relative); compose mounts a volume over it.
RUN mkdir -p /app/.ug-agent && chown node:node /app/.ug-agent
USER node
EXPOSE 4318
CMD ["node", "--enable-source-maps", "services/chord-agent/dist/server.mjs"]
