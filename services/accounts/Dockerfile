# Accounts backend (services/accounts). Also runs the migrations and the make-admin command.
# Build context: the repo root (compose.yaml sets it), where the one lockfile lives.
#
# Two stages: the build stage installs everything and bundles the TypeScript with esbuild
# (build-services.ts); the runtime image gets only the bundle, the SQL migrations and the one
# package that can't be bundled, @node-rs/argon2 (a native binary).

FROM node:22-alpine AS build
WORKDIR /app
# Every workspace manifest, so `npm ci` accepts the lockfile; only accounts and the root
# (esbuild, tsx) are installed.
COPY package.json package-lock.json tsconfig.base.json build-services.ts ./
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY services/chord-agent/package.json services/chord-agent/
COPY services/accounts/package.json services/accounts/
RUN --mount=type=cache,target=/root/.npm npm ci -w services/accounts --include-workspace-root
COPY services/accounts ./services/accounts
RUN node --import tsx build-services.ts accounts

# Alpine (musl): the same stage above installed argon2's musl binary, which is what gets copied.
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules/@node-rs ./node_modules/@node-rs
COPY --from=build /app/services/accounts/dist ./services/accounts/dist
# Read at runtime by migrate.mjs, relative to its own file.
COPY services/accounts/migrations ./services/accounts/migrations
USER node
EXPOSE 4319
HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:4319/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "--enable-source-maps", "services/accounts/dist/server.mjs"]
