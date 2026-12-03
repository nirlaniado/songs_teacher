# Accounts backend (services/accounts). Also runs the migrations and the make-admin command.
# Build context: the repo root (compose.yaml sets it), where the one lockfile lives.
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
# Every workspace manifest, so `npm ci` sees the lockfile's workspaces; only this one is installed.
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY services/chord-agent/package.json services/chord-agent/
COPY services/accounts/package.json services/accounts/
# tsx runs the server, so it is a runtime dependency of this workspace: no dev dependencies needed.
RUN npm ci -w services/accounts --omit=dev && npm cache clean --force
COPY services/accounts ./services/accounts
USER node
EXPOSE 4319
HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:4319/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "--import", "tsx", "services/accounts/src/server.ts"]
