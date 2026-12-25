# syntax=docker/dockerfile:1

# Build from the repo root: docker build -f infra/Dockerfile .
# BuildKit reads infra/Dockerfile.dockerignore for this file.

# Debian slim, not Alpine: better-sqlite3 ships prebuilt glibc binaries.
FROM node:26-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
# Node 25 and later come without Corepack. It reads the pnpm version from
# package.json.
RUN npm install -g corepack@0.37.0 && corepack enable

FROM base AS deps
# Fallback toolchain in case no prebuilt better-sqlite3 binary matches.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# LEFTHOOK=0: the git hooks installer has no repository to hook here.
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  LEFTHOOK=0 pnpm install --frozen-lockfile

FROM base AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

FROM node:26-bookworm-slim AS run
# Memory: a small heap is enough for one home. By default glibc keeps freed
# photo and ZIP buffers: one minute after a restore 117 MB was still in use.
# With these limits it returns them, and the same steps end at 75 MB.
WORKDIR /app
ENV NODE_ENV=production \
  NEXT_TELEMETRY_DISABLED=1 \
  PORT=4600 \
  HOSTNAME=0.0.0.0 \
  DATA_DIR=/data \
  NODE_OPTIONS="--max-old-space-size=192 --max-semi-space-size=2" \
  MALLOC_ARENA_MAX=2 \
  MALLOC_MMAP_THRESHOLD_=65536 \
  MALLOC_TRIM_THRESHOLD_=65536
# The server needs only node: no package manager for an attacker to use.
RUN mkdir -p /data && chown node:node /data \
  && rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx

# Owned by root, so the app cannot change its own code.
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# Migrations run at start-up.
COPY --from=build /app/drizzle ./drizzle

USER node
VOLUME ["/data"]
EXPOSE 4600
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:4600/manifest.webmanifest').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
