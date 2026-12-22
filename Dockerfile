# Clotheshorse. One process, one image, any 64-bit Linux server (amd64 or arm64).
#   docker compose up -d --build
# The version of Node stands here twice and nowhere else: once for the CPU the image is for, once for the machine that builds it.
FROM node:24-bookworm-slim AS target
FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS builder

# 1. The web app. Its output is the same for every CPU, so it always builds on the machine's own platform.
FROM builder AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,id=clotheshorse-npm,target=/root/.npm npm ci --ignore-scripts --no-audit --no-fund
COPY tsconfig.json vite.config.ts ./
COPY shared ./shared
COPY web ./web
RUN npx vite build

# 2. What the server needs at run time, with native modules fetched for the target CPU.
FROM target AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# No install scripts: every native module ships its Linux binary in the package, and onnxruntime's script would only fetch several hundred MB of GPU libraries.
RUN --mount=type=cache,id=clotheshorse-npm,target=/root/.npm npm ci --omit=dev --ignore-scripts --no-audit --no-fund
# Leave out what never runs here: other platforms' binaries, C sources, browser copies of the OCR engine, the web app's own libraries (already in dist), typings and source maps.
RUN set -eu; cd node_modules; arch=$(node -p process.arch); \
  find onnxruntime-node/bin -mindepth 2 -maxdepth 3 -type d \( -path '*/darwin' -o -path '*/win32' \) -prune -exec rm -rf {} +; \
  find onnxruntime-node/bin -mindepth 3 -maxdepth 3 -type d ! -name "$arch" -exec rm -rf {} +; \
  find better-sqlite3/prebuilds -type f ! -name "linux-$arch.node" -delete; \
  rm -rf better-sqlite3/deps better-sqlite3/src @img/*linuxmusl* react react-dom scheduler radix-ui @radix-ui @floating-ui lucide-react tailwind-merge class-variance-authority clsx @fontsource @fontsource-variable; \
  rm -rf drizzle-kit vite vitest @vitest rolldown @rolldown esbuild @esbuild @esbuild-kit lightningcss lightningcss-*; `# build tools that Better Auth names as peers` \
  rm -rf @cantoo/pdf-lib/src @cantoo/pdf-lib/ts3.4 @cantoo/pdf-lib/cjs; rm -f tesseract.js-core/*.wasm.js @cantoo/pdf-lib/dist/pdf-lib*; \
  find . -type f \( -name '*.map' -o -name '*.d.ts' -o -name '*.d.mts' -o -name '*.d.cts' \) -delete; \
  cd ..; node -e "new (require('better-sqlite3'))(':memory:').prepare('select 1').get(); require('sharp'); require('onnxruntime-node'); Promise.all(['better-auth', 'better-auth/adapters/drizzle', 'better-auth/plugins/magic-link', 'drizzle-orm/better-sqlite3', 'ai'].map(m => import(m))).catch(e => { console.error(e); process.exit(1); })"

# 3. Models that run on the server (background removal, reading labels). Their own stage, so they are downloaded once and not on every change. Each file is checked against a known hash.
FROM builder AS models
WORKDIR /app
ENV MODELS_DIR=/app/models
COPY scripts/fetch-models.ts ./scripts/
RUN node scripts/fetch-models.ts

# 4. The image that runs.
FROM target
ARG VERSION=dev
LABEL org.opencontainers.image.title="Clotheshorse" \
  org.opencontainers.image.description="Self-hosted wardrobe and laundry app: what you own, what is clean, what to wear today and how to wash it" \
  org.opencontainers.image.source="https://github.com/Wiz1991/clotheshorse" \
  org.opencontainers.image.licenses="AGPL-3.0-only" \
  org.opencontainers.image.version=$VERSION
WORKDIR /app
ENV NODE_ENV=production PORT=8080 DATA_DIR=/data MODELS_DIR=/app/models HOME=/tmp ORT_DISABLE_TELEMETRY=1
# A backup that is being restored lies in the temp folder for a moment and can have several GB, so that folder is on the disk and not in the memory behind /tmp.
ENV TMPDIR=/data/tmp
RUN mkdir -p /data && chown node:node /data
COPY --from=models /app/models ./models
COPY --from=deps /app/node_modules ./node_modules
COPY package.json LICENSE ./
COPY --from=web /app/dist ./dist
COPY shared ./shared
COPY server ./server
USER node
VOLUME /data
EXPOSE 8080
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --start-interval=1s --retries=3 \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/healthz`).then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server/index.ts"]
