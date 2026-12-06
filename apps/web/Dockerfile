# Frontend (apps/web): the production build, served by nginx, which also proxies /api to the services.
# Build context: the repo root (compose.yaml sets it), where the one lockfile lives.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY services/accounts/package.json services/accounts/
COPY services/chord-agent/package.json services/chord-agent/
COPY packages/contracts ./packages/contracts
COPY apps/web/package.json apps/web/
# Root dev dependencies (vite's peers, typescript) are part of the web build, so the root is included.
RUN --mount=type=cache,target=/root/.npm npm ci -w apps/web --include-workspace-root
COPY apps/web ./apps/web
# Optional model URL overrides; Vite inlines VITE_* into the bundle, so never pass a secret here.
ARG VITE_DEMUCS_MODEL_URL
ARG VITE_ALIGN_MODEL_URL
ENV VITE_DEMUCS_MODEL_URL=${VITE_DEMUCS_MODEL_URL} \
    VITE_ALIGN_MODEL_URL=${VITE_ALIGN_MODEL_URL}
# Type checking is the gate's job (`npm run typecheck` over every workspace); the image only bundles.
RUN npx vite build --config apps/web/vite.config.ts

FROM nginxinc/nginx-unprivileged:1.27-alpine
# Rendered into /etc/nginx/conf.d/default.conf at startup, replacing the stock one.
COPY apps/web/nginx.conf.template /etc/nginx/templates/default.conf.template
# Defaults for running the image on its own; compose points them at the api and agent services.
ENV API_UPSTREAM=127.0.0.1:4319 \
    AGENT_UPSTREAM=127.0.0.1:4318 \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
