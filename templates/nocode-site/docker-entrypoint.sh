#!/bin/sh
#
# Container entrypoint: work out the site's public address, check the one required
# secret, and serve as an unprivileged user.
#
# The address matters most. adapter-node doesn't know the hostname it's served on,
# and sign-in refuses a request whose origin doesn't match AUTH_URL, which shows up
# as a 404 from the auth routes and nothing in the log. On a one-click platform the
# hostname is invented at deploy time, so it's read from the platform's own variable;
# an explicit AUTH_URL always wins, so set one when you add your own domain.

set -e

# ── Public address ───────────────────────────────────────────────────────────
if [ -z "$AUTH_URL" ]; then
	if [ -n "$RENDER_EXTERNAL_URL" ]; then
		AUTH_URL="$RENDER_EXTERNAL_URL"
	elif [ -n "$RAILWAY_PUBLIC_DOMAIN" ]; then
		AUTH_URL="https://$RAILWAY_PUBLIC_DOMAIN"
	elif [ -n "$APP_URL" ]; then
		AUTH_URL="$APP_URL"
	elif [ -n "$COOLIFY_URL" ]; then
		AUTH_URL="${COOLIFY_URL%%,*}"
	elif [ -n "$FLY_APP_NAME" ]; then
		AUTH_URL="https://$FLY_APP_NAME.fly.dev"
	fi
	if [ -n "$AUTH_URL" ]; then
		export AUTH_URL
		echo "[aphex] AUTH_URL not set: using $AUTH_URL from the platform."
	fi
fi

# ORIGIN is what adapter-node reads.
if [ -z "$ORIGIN" ] && [ -n "$AUTH_URL" ]; then
	export ORIGIN="$AUTH_URL"
fi

if [ -z "$ORIGIN" ]; then
	echo "[aphex] WARNING: AUTH_URL isn't set, so signing in will fail. Set it to the"
	echo "[aphex]          site's public address, e.g. AUTH_URL=https://example.com"
fi

# ── Required secret ──────────────────────────────────────────────────────────
if [ -z "$AUTH_SECRET" ]; then
	echo "[aphex] AUTH_SECRET is not set. It signs sign-in sessions, so the site won't"
	echo "[aphex] start without one. Make one once and keep it (changing it signs"
	echo "[aphex] everyone out):"
	echo "[aphex]"
	echo "[aphex]     openssl rand -base64 48"
	exit 1
fi

# The database is created or brought up to date as the server starts (SQLite and
# Postgres both), under a lock, so there's no separate migration step.

# ── Drop privileges ──────────────────────────────────────────────────────────
# Platforms mount volumes owned by root, and a plain `USER node` then can't create
# the database or the uploads folder. So: as root, own the paths that are written,
# then hand the server to `node`. Started as non-root already (Kubernetes
# runAsNonRoot, `docker run --user`), the volume's ownership is the orchestrator's.
if [ "$(id -u)" = "0" ]; then
	for dir in "$APHEX_UPLOADS_DIR" "$(dirname "${APHEX_SQLITE_URL#file:}")"; do
		[ -n "$dir" ] || continue
		case "$dir" in .|/) continue ;; esac
		if [ ! -d "$dir" ]; then
			mkdir -p "$dir" && chown -R node:node "$dir"
		else
			chown node:node "$dir" 2>/dev/null || true
		fi
	done
	# exec, so node is PID 1 and gets SIGTERM directly.
	exec su-exec node node build
fi

exec node build
