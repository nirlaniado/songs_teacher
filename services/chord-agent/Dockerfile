# Chord agent (services/chord-agent): a local service that drives Chromium to read Ultimate Guitar charts.
# Build context: the repo root (compose.yaml sets it), where the one lockfile lives.
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    UG_HEADLESS=true
# Every workspace manifest, so `npm ci` sees the lockfile's workspaces; only this one is installed.
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/web/package.json apps/web/
COPY services/accounts/package.json services/accounts/
COPY packages/contracts ./packages/contracts
COPY services/chord-agent/package.json services/chord-agent/
RUN npm ci -w services/chord-agent --omit=dev && npm cache clean --force
# The Chromium build that matches the installed playwright version, plus its system libraries.
RUN npx playwright install --with-deps chromium && rm -rf /var/lib/apt/lists/*
COPY services/chord-agent ./services/chord-agent
# The login profile and imported charts live here (cwd-relative); compose mounts a volume over it.
RUN mkdir -p /app/.ug-agent && chown node:node /app/.ug-agent
USER node
EXPOSE 4318
CMD ["node", "--import", "tsx", "services/chord-agent/src/server.ts"]
