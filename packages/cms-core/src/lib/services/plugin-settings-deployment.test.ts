import { describe, expect, it } from 'vitest';
import { PluginSettingsService } from './plugin-settings-service';
import { encryptSecret } from '../security/secret-crypto';
import type { SettingsPart } from '../plugins/types';

const KEY = 'a-long-test-encryption-key-of-enough-length';
const stripe: SettingsPart = {
	implements: 'aphex/settings',
	pluginId: 'stripe',
	title: 'Stripe',
	fields: [
		{ name: 'secretKey', type: 'secret', title: 'Secret key' },
		{ name: 'currency', type: 'string', title: 'Currency' }
	]
} as SettingsPart;

function service(stored: Record<string, unknown> | null, deployment = {}) {
	const db = {
		getPluginSettings: async () => stored,
		setPluginSettings: async () => {}
	};
	const resolver = { settingsDeclaration: (id: string) => (id === 'stripe' ? stripe : undefined) };
	return new PluginSettingsService(db as never, resolver as never, KEY, deployment);
}

describe('config.pluginSettings', () => {
	it("gives server code the deployment's secret when the organization saved none", async () => {
		const settings = service(null, { stripe: { secretKey: 'sk_from_env', currency: 'aud' } });
		expect(await settings.get('org', 'stripe')).toEqual({
			secretKey: 'sk_from_env',
			currency: 'aud'
		});
	});

	it('shows the admin that it is set, never what it is', async () => {
		const settings = service(null, { stripe: { secretKey: 'sk_from_env' } });
		expect((await settings.getMasked('org', 'stripe')).secretKey).toBe('••••••');
	});

	it("lets an organization's own saved values win", async () => {
		const settings = service(
			{ secretKey: encryptSecret('sk_own', KEY), currency: 'usd' },
			{ stripe: { secretKey: 'sk_from_env', currency: 'aud' } }
		);
		expect(await settings.get('org', 'stripe')).toEqual({ secretKey: 'sk_own', currency: 'usd' });
	});

	it('leaves an unset secret unset', async () => {
		const settings = service(null);
		expect(await settings.get('org', 'stripe')).toEqual({});
		expect((await settings.getMasked('org', 'stripe')).secretKey).toBe('');
	});
});
