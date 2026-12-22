// One website, its page builder and its admin, in one app.
//
// Everything is read from environment variables, so the same build runs on a laptop
// and in the Docker image. The defaults need nothing set: a SQLite file, uploads on
// disk, no email. See .env.example for each one.
import { env } from '$env/dynamic/private';
import { building, dev } from '$app/environment';
import {
	claimCode,
	allowlistEmail,
	createCMSConfig,
	createStorageAdapter,
	InMemoryCacheAdapter,
	openFirstUser,
	type BootstrapPolicy,
	type StorageAdapter
} from '@aphexcms/cms-core/server';
import { aphexAuth } from '@aphexcms/auth';
import { sqliteAdapter } from '@aphexcms/sqlite-adapter';
import { pgConnectionUrl, postgresAdapter } from '@aphexcms/postgresql-adapter';
import { s3Storage } from '@aphexcms/storage-s3';
import { resendAdapter } from '@aphexcms/resend-adapter';
import { createMailpitAdapter } from '@aphexcms/nodemailer-adapter';
// Schemas and plugins are listed once, in the client config: the admin needs them in
// the browser, and the server reads them from there.
import { aphexClient } from './src/lib/aphex.client';
import { siteInstructions } from './src/lib/agent/instructions';
import { siteGuides } from './src/lib/agent/guides';

/** `true`/`1`/`yes`/`on` (any case). Anything else, unset included, is false. */
function isTruthy(value: string | undefined): boolean {
	return ['true', '1', 'yes', 'on'].includes((value ?? '').toLowerCase());
}

/** A comma-separated variable as a list. */
function csv(value: string | undefined): string[] {
	return (value ?? '')
		.split(',')
		.map((item) => item.trim())
		.filter(Boolean);
}

/**
 * SQLite by default: one file, nothing else to run. Postgres when DATABASE_URL is set
 * (or APHEX_DATABASE=postgres), which is what a platform adds when you attach one.
 */
function selectDatabase() {
	const autoMigrate = !['false', '0', 'no', 'off'].includes(
		(env.APHEX_DB_AUTO_MIGRATE ?? '').toLowerCase()
	);
	const driver = env.APHEX_DATABASE?.toLowerCase() ?? (env.DATABASE_URL ? 'postgres' : 'sqlite');
	if (driver === 'postgres' || driver === 'postgresql') {
		return postgresAdapter({
			autoMigrate,
			connectionString: building ? undefined : pgConnectionUrl(env)
		});
	}
	return sqliteAdapter({
		autoMigrate,
		url: env.APHEX_SQLITE_URL || 'file:.aphex/site.db',
		authToken: env.DATABASE_AUTH_TOKEN
	});
}

/** An S3-compatible bucket (R2, S3, MinIO) when one is set, else a folder on disk. */
function selectStorage(): StorageAdapter {
	const {
		S3_BUCKET: bucket,
		S3_ENDPOINT: endpoint,
		S3_ACCESS_KEY_ID: accessKeyId,
		S3_SECRET_ACCESS_KEY: secretAccessKey
	} = env;
	if (bucket && endpoint && accessKeyId && secretAccessKey) {
		return s3Storage({ bucket, endpoint, accessKeyId, secretAccessKey, region: env.S3_REGION });
	}
	if (bucket || endpoint || accessKeyId || secretAccessKey) {
		console.warn(
			'[aphex] Object storage is only partly set, so uploads go to local disk. Set S3_BUCKET, ' +
				'S3_ENDPOINT, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY to use the bucket.'
		);
	}
	return createStorageAdapter('local', {
		// Outside `static/`, which is public by URL and would skip the private-file check.
		// In the container this is the /data volume.
		basePath: env.APHEX_UPLOADS_DIR || './uploads',
		// Unused: every file is served at /media/:id/:filename, which checks private files.
		baseUrl: '/uploads'
	});
}

/**
 * Who may make the first account, which owns the site:
 * - APHEX_BOOTSTRAP_EMAIL: only that address.
 * - APHEX_BOOTSTRAP_CLAIM_CODE=true: whoever has the code printed in the server log.
 * - neither: the first person to sign up. Fine on a laptop; on a public server, set one.
 * After that, sign-up is by invitation only.
 */
export const bootstrapPolicy: BootstrapPolicy = env.APHEX_BOOTSTRAP_EMAIL
	? allowlistEmail(env.APHEX_BOOTSTRAP_EMAIL)
	: isTruthy(env.APHEX_BOOTSTRAP_CLAIM_CODE)
		? claimCode()
		: openFirstUser();

const emailFrom = env.EMAIL_FROM || 'Website <hello@localhost>';
// Resend when there's a key, Mailpit while developing (inbox at localhost:8025),
// otherwise no email: invitations say they weren't sent, and forms are still stored.
const email = env.RESEND_API_KEY
	? resendAdapter({ apiKey: env.RESEND_API_KEY, from: emailFrom })
	: dev || building
		? createMailpitAdapter({ from: emailFrom })
		: null;

const authUrl = env.AUTH_URL || env.ORIGIN;

export default createCMSConfig({
	client: aphexClient,
	database: selectDatabase(),
	storage: selectStorage(),
	email,
	cache: new InMemoryCacheAdapter({ maxSize: 5000 }),

	// One site, one organization: the first sign-up's. No one can add another, so the
	// admin has no "Create organization" (core's siteContext serves the first).
	allowOrganizationCreation: false,

	auth: aphexAuth({
		secret: env.AUTH_SECRET,
		baseURL: authUrl,
		trustedOrigins: csv(env.AUTH_TRUSTED_ORIGINS || authUrl),
		// Only name a header your proxy overwrites (x-forwarded-for, cf-connecting-ip),
		// or a caller can choose their own IP and skip sign-in rate limits.
		ipAddressHeaders: csv(env.AUTH_IP_ADDRESS_HEADERS).map((header) => header.toLowerCase()),
		bootstrap: bootstrapPolicy,
		socialProviders:
			env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
				? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
				: undefined,
		options: {
			inviteOnly: true,
			requireEmailVerification: isTruthy(env.AUTH_REQUIRE_EMAIL_VERIFICATION),
			twoFactorMethods: ['totp']
		},
		// Lets Claude or ChatGPT connect to /mcp by signing in (drafts only). Off unless
		// AUTH_OAUTH=true, since it needs the site on a public address.
		oauth: { enabled: isTruthy(env.AUTH_OAUTH) }
	}),

	// One container runs its own job loop: scheduled publishes and form emails.
	jobs: {
		embedded: !isTruthy(env.APHEX_JOBS_EXTERNAL),
		workerSecret: env.APHEX_WORKER_SECRET || undefined
	},

	// Encrypts plugin settings' secrets. Without it they can't be saved.
	security: { secretEncryptionKey: env.APHEX_SECRET_ENCRYPTION_KEY || undefined },

	customization: { branding: { title: env.APHEX_ADMIN_TITLE || 'Website' } },

	// Drafts only for someone signed in, and only when the page asks for them (the
	// editor's preview adds ?aphex-preview). Visitors always get the published site.
	preview: {
		resolvePerspective: ({ auth, url }) =>
			auth?.type === 'session' && url.searchParams.has('aphex-preview') ? 'draft' : 'published'
	},

	// What an AI assistant connected at /mcp is told, and the guides it reads.
	mcp: { instructions: siteInstructions, guides: siteGuides }
});
