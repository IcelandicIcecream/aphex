import type { AccountSupportAction } from '@aphexcms/cms-core/server';

/**
 * What a super admin did to an account (God Mode), told to its owner. No "This wasn't
 * me" link: the change came from the people who run the site, and the email about a
 * changed address goes to the new one, so a link there could hand a recovered account
 * back to whoever took it.
 */
const COPY: Record<AccountSupportAction, { subject: string; body: string }> = {
	'signed-out': {
		subject: 'You were signed out of every device',
		body: 'An administrator signed your account out of every device. You can sign in again as usual.'
	},
	locked: {
		subject: 'Your account was secured',
		body: 'An administrator secured your account: every device was signed out, and your password, API keys and connected apps no longer work. If you sign in with a password, a separate email has a link to choose a new one.'
	},
	'two-factor-disabled': {
		subject: 'Two-factor sign-in was turned off',
		body: 'An administrator turned off two-factor sign-in for your account, so you can sign in with your password alone. Turn it back on in Account settings once you’re in.'
	},
	'email-changed': {
		subject: 'Your sign-in address was changed',
		body: 'An administrator changed the address you sign in with to this one.'
	},
	blocked: {
		subject: 'Your account was blocked',
		body: 'An administrator blocked your account, so it can’t sign in for now.'
	},
	unblocked: {
		subject: 'Your account was unblocked',
		body: 'An administrator lifted the block on your account. You can sign in again.'
	}
};

const NOTE = 'If you didn’t ask for this, contact the people who run this site.';

function escapeHtml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

export function renderSupportEmail(
	action: AccountSupportAction,
	userName: string
): { subject: string; html: string; text: string } {
	const { subject, body } = COPY[action];
	const greeting = `Hi ${userName},`;
	return {
		subject,
		text: [greeting, '', body, '', NOTE].join('\n'),
		html: `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#374151;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;">
      <h1 style="margin:0 0 16px;font-size:24px;color:#1f2937;">${escapeHtml(subject)}</h1>
      <p style="margin:0 0 16px;font-size:16px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 24px;font-size:16px;">${escapeHtml(body)}</p>
      <p style="margin:0;font-size:14px;color:#6b7280;">${escapeHtml(NOTE)}</p>
    </div>
  </body>
</html>`
	};
}
