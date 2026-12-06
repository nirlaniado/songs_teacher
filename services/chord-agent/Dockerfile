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

# Plain Debian plus the node binary from the build stage (the same node:22-bookworm-slim, so the
# same Node version): the node image also carries npm, yarn and corepack (~24 MB) that the
# agent never runs.
FROM debian:bookworm-slim
COPY --from=build /usr/local/bin/node /usr/local/bin/node
RUN groupadd --gid 1000 node && useradd --uid 1000 --gid node --shell /bin/bash --create-home node
WORKDIR /app
ENV NODE_ENV=production \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    UG_HEADLESS=true
COPY --from=build /app/node_modules/playwright ./node_modules/playwright
COPY --from=build /app/node_modules/playwright-core ./node_modules/playwright-core
# Only the headless shell: the container always runs headless (UG_HEADLESS=true), and a headless
# launch with no `channel` uses chromium-headless-shell, not the full browser.
#
# Not `--with-deps`: on top of the browser's libraries, that also installs Playwright's "tools"
# set (Xvfb, which pulls in Mesa and LLVM, plus CJK, emoji and unifont fonts), ~230 MB that a
# headless shell reading page text never uses. Instead: Playwright's own "chromium" list for
# debian12 (playwright-core's nativeDeps), plus fontconfig, one small font family, and
# libstdc++ for node itself.
# Chromium's locales/*.pak translate the browser's own UI, which a headless shell never shows;
# only en-US is kept (~47 MB). Pages in any language are unaffected.
# After a Playwright upgrade, compare that list again. The launch below fails the build if a
# library is missing, so a gap shows up here rather than at the first chord search.
RUN apt-get update && apt-get install -y --no-install-recommends \
      libasound2 libatk-bridge2.0-0 libatk1.0-0 libatspi2.0-0 libcairo2 libcups2 libdbus-1-3 \
      libdrm2 libgbm1 libglib2.0-0 libnspr4 libnss3 libpango-1.0-0 libx11-6 libxcb1 \
      libxcomposite1 libxdamage1 libxext6 libxfixes3 libxkbcommon0 libxrandr2 \
      libfontconfig1 libfreetype6 fonts-liberation \
      libstdc++6 \
  && rm -rf /var/lib/apt/lists/* \
  && node node_modules/playwright/cli.js install --only-shell chromium \
  && find /ms-playwright -path '*/locales/*.pak' ! -name 'en-US.pak' -delete \
  && node -e "require('playwright').chromium.launch().then(async (b) => { const p = await b.newPage(); await p.setContent('<p>ok</p>'); if (await p.innerText('p') !== 'ok') process.exit(1); await b.close(); })"
COPY --from=build /app/services/chord-agent/dist ./services/chord-agent/dist
# The login profile and imported charts live here (cwd-relative); compose mounts a volume over it.
RUN mkdir -p /app/.ug-agent && chown node:node /app/.ug-agent
USER node
EXPOSE 4318
CMD ["node", "--enable-source-maps", "services/chord-agent/dist/server.mjs"]
