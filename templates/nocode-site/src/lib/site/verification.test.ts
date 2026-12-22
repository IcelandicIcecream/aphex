import { describe, expect, it } from 'vitest';
import { verificationCode } from './verification';

describe('verificationCode', () => {
	it('takes the code, or the whole tag it came in', () => {
		expect(verificationCode('aBc123_-XyZ987aBc123_-XyZ987aBc123_-XyZ98')).toBe(
			'aBc123_-XyZ987aBc123_-XyZ987aBc123_-XyZ98'
		);
		expect(
			verificationCode('<meta name="google-site-verification" content="Xy12abCD34efGH" />')
		).toBe('Xy12abCD34efGH');
		expect(verificationCode("<meta name='msvalidate.01' content='1234ABCD5678EFAB' />")).toBe(
			'1234ABCD5678EFAB'
		);
		expect(verificationCode('  Xy12abCD34efGH  ')).toBe('Xy12abCD34efGH');
	});
	it('refuses anything that could break out of the tag', () => {
		expect(verificationCode('"><script>alert(1)</script>')).toBeNull();
		expect(verificationCode('<meta content="a b c">')).toBeNull();
		expect(verificationCode('')).toBeNull();
		expect(verificationCode(undefined)).toBeNull();
	});
});
