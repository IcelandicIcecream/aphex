# syntax=docker/dockerfile:1
#
# One container: the website, its page builder and admin, and the job loop
# (scheduled publishes, form emails). Everything it keeps is under /data: the
# SQLite database and the uploads. Mount a volume there and the container can be
# replaced at any time.
#
#   docker build -t my-site .
#   docker run -p 3000:3000 -v site-data:/data \
#     -e AUTH_SECRET="$(openssl rand -base64 48)" -e AUTH_URL=http://localhost:3000 my-site
#
# Then open the address: the first account made owns the site, and "Start from…"
# makes its first pages.

# Node 24, not 22: on Node 22 the `undici` package Aphex loads takes over the built-in
# fetch and refuses the S3 client's Content-Length, so uploads to a bucket fail.
FROM node:24-alpine AS base
RUN corepack enable
WORKDIR /app

# ---- Build ----
FROM base AS builder
COPY package.json pnpm-lock.yaml* .npmrc* svelte.config.js vite.config.ts tsconfig.json ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
	pnpm config set store-dir /pnpm/store && \
	if [ -f pnpm-lock.yaml ]; then pnpm install --frozen-lockfile; else pnpm install; fi
COPY . .
# The build needs no real environment: the CMS sees `building` and opens nothing.
RUN pnpm build

# ---- Production dependencies ----
FROM base AS prod-deps
COPY package.json pnpm-lock.yaml* .npmrc* ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
	pnpm config set store-dir /pnpm/store && \
	if [ -f pnpm-lock.yaml ]; then pnpm install --prod --frozen-lockfile; else pnpm install --prod; fi && \
	# Build-time only, but kept by pnpm as peers of runtime packages. Node can't import a
	# .svelte file, so the Svelte component packages (icons) are bundled and never read
	# from here. Sharp ships glibc and musl builds; Alpine only loads musl (the trailing
	# dash keeps `sharp-libvips-linuxmusl-*`). @sveltejs/kit stays: cms-core imports it.
	cd node_modules/.pnpm && rm -rf \
		typescript@* vite@* rolldown@* @rolldown+binding-* \
		@sveltejs+vite-plugin-svelte@* @sveltejs+adapter-* \
		@img+sharp-libvips-linux-* @img+sharp-linux-* \
		@lucide+svelte@* || true

# ---- Runtime ----
FROM node:24-alpine AS runner
WORKDIR /app
# su-exec: the entrypoint fixes the volume's ownership as root, then runs the server
# as the unprivileged `node` user.
RUN apk add --no-cache su-exec

ENV NODE_ENV=production \
	PORT=3000 \
	APHEX_SQLITE_URL=file:/data/site.db \
	APHEX_UPLOADS_DIR=/data/uploads \
	# adapter-node reads the visitor's address from this header; the proxy in front
	# sets it. Trusted for sign-in rate limits only when AUTH_IP_ADDRESS_HEADERS names it.
	ADDRESS_HEADER=x-forwarded-for \
	XFF_DEPTH=1 \
	BODY_SIZE_LIMIT=50M

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/build ./build
COPY --from=builder /app/package.json ./package.json
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh && mkdir -p /data && chown node:node /data

VOLUME /data
EXPOSE 3000

# `fetch` is built into Node; neither curl nor https-wget is in node:alpine. The start
# period covers a first boot, which creates the database.
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
	CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/app/docker-entrypoint.sh"]
