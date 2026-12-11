# thruflo.com on Railway (or any container host): build with Deno, serve with Caddy.
# Build from the repo root:  docker build -f deploy/railway/Dockerfile .
# Railway: set the service's Dockerfile path to deploy/railway/Dockerfile.

# --- Stage 1: build the static site (_site) with Lume -----------------------
# Pinned to the Deno used for development (deno --version).
FROM denoland/deno:2.6.10 AS build
WORKDIR /app
# Config + lockfile first so the dependency cache layer survives content edits.
# Lume (deno.land/x) and its deps are fetched here and checked against deno.lock.
COPY deno.json deno.lock _config.ts ./
RUN echo "import 'lume/cli.ts';" > .warm.ts \
 && deno cache .warm.ts _config.ts \
 && rm .warm.ts
COPY src ./src
RUN deno task build \
 && test -f _site/index.html \
 && test -f _site/_caddy/redirects.caddy

# --- Stage 2: serve _site with Caddy ----------------------------------------
FROM caddy:2
ENV SITE_ROOT=/srv/_site \
    CADDY_REDIRECTS=/srv/_site/_caddy/redirects.caddy \
    PORT=8080
COPY deploy/railway/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/_site /srv/_site
# Railway injects $PORT at runtime (overrides the default above).
EXPOSE 8080
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
