import { describe, expect, it } from 'vitest';
import { analyticsTags, ga4Id, matomoBase, matomoSiteId, readTrackers } from './analytics';

describe('ga4Id', () => {
	it('reads the ID alone or out of the pasted tag', () => {
		expect(ga4Id('G-AB12CD34EF')).toBe('G-AB12CD34EF');
		expect(ga4Id(' g-ab12cd34ef ')).toBe('G-AB12CD34EF');
		expect(
			ga4Id(
				`<script async src="https://www.googletagmanager.com/gtag/js?id=G-AB12CD34EF"></script>`
			)
		).toBe('G-AB12CD34EF');
	});
	it('refuses anything else', () => {
		expect(ga4Id('UA-12345-1')).toBeNull();
		expect(ga4Id('"><script>alert(1)</script>')).toBeNull();
		expect(ga4Id(undefined)).toBeNull();
	});
});

describe('matomoBase', () => {
	it('finds the install from an address, the tracker file or a bare host', () => {
		expect(matomoBase('https://stats.example.com')).toBe('https://stats.example.com/');
		expect(matomoBase('stats.example.com/matomo/')).toBe('https://stats.example.com/matomo/');
		expect(matomoBase('https://acme.matomo.cloud/matomo.js')).toBe('https://acme.matomo.cloud/');
		expect(matomoBase('https://stats.example.com/index.php?module=CoreHome')).toBe(
			'https://stats.example.com/'
		);
	});
	it('refuses http, credentials and junk', () => {
		expect(matomoBase('http://stats.example.com')).toBeNull();
		expect(matomoBase('https://user:pass@stats.example.com')).toBeNull();
		expect(matomoBase('javascript:alert(1)')).toBeNull();
		expect(matomoBase('')).toBeNull();
	});
});

describe('matomoSiteId', () => {
	it('takes whole numbers only', () => {
		expect(matomoSiteId('3')).toBe('3');
		expect(matomoSiteId(12)).toBe('12');
		expect(matomoSiteId('3; alert(1)')).toBeNull();
	});
});

describe('analyticsTags', () => {
	it('is empty with nothing set up, or Matomo half set up', () => {
		expect(analyticsTags({})).toBe('');
		expect(analyticsTags({ matomoUrl: 'https://stats.example.com' })).toBe('');
	});
	it('draws the standard snippets', () => {
		const tags = analyticsTags({
			ga4: 'G-AB12CD34EF',
			matomoUrl: 'https://stats.example.com',
			matomoSiteId: '3'
		});
		expect(tags).toContain('gtag/js?id=G-AB12CD34EF');
		expect(tags).toContain(`gtag('config',"G-AB12CD34EF")`);
		expect(tags).toContain(`var u="https://stats.example.com/"`);
		expect(tags).toContain(`['setSiteId',"3"]`);
	});
});

describe('readTrackers', () => {
	const ga = `<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-AB12CD34EF"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-AB12CD34EF');
</script>`;
	const matomo = `<script>
  var _paq = window._paq = window._paq || [];
  _paq.push(['trackPageView']);
  (function() {
    var u="//stats.example.com/";
    _paq.push(['setTrackerUrl', u+'matomo.php']);
    _paq.push(['setSiteId', '3']);
  })();
</script>`;

	it('reads each tool’s own code, once', () => {
		expect(readTrackers(ga)).toEqual([{ kind: 'ga4', id: 'G-AB12CD34EF' }]);
		expect(readTrackers(matomo)).toEqual([
			{ kind: 'matomo', base: 'https://stats.example.com/', siteId: '3' }
		]);
		expect(
			readTrackers(
				'<script defer data-domain="lilys.bakery" src="https://plausible.io/js/script.outbound-links.js"></script>'
			)
		).toEqual([
			{
				kind: 'plausible',
				src: 'https://plausible.io/js/script.outbound-links.js',
				domain: 'lilys.bakery'
			}
		]);
		expect(
			readTrackers('<script async src="https://plausible.io/js/pa-AbC123.js"></script>')
		).toEqual([{ kind: 'plausible', src: 'https://plausible.io/js/pa-AbC123.js', domain: null }]);
		expect(
			readTrackers(
				'<script defer src="https://cloud.umami.is/script.js" data-website-id="94db1cb1-74f4-4a40-ad6c-962362670409"></script>'
			)
		).toEqual([
			{
				kind: 'umami',
				src: 'https://cloud.umami.is/script.js',
				websiteId: '94db1cb1-74f4-4a40-ad6c-962362670409'
			}
		]);
		expect(
			readTrackers(
				'<script src="https://cdn.usefathom.com/script.js" data-site="ABCDEFG" defer></script>'
			)
		).toEqual([{ kind: 'fathom', siteId: 'ABCDEFG' }]);
		expect(
			readTrackers(
				`<script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "0123456789abcdef0123456789abcdef"}'></script>`
			)
		).toEqual([{ kind: 'cloudflare', token: '0123456789abcdef0123456789abcdef' }]);
	});

	it('reads several pasted one under the other', () => {
		expect(readTrackers(`${ga}\n${matomo}`).map((t) => t.kind)).toEqual(['ga4', 'matomo']);
	});

	it('refuses http, odd IDs and code it doesn’t know', () => {
		expect(
			readTrackers(
				'<script defer data-domain="x.com" src="http://plausible.io/js/script.js"></script>'
			)
		).toEqual([]);
		expect(
			readTrackers(
				'<script defer src="https://cloud.umami.is/script.js" data-website-id="not-a-uuid"></script>'
			)
		).toEqual([]);
		expect(
			readTrackers(
				'<script defer data-domain="x.com\"><script>alert(1)" src="https://plausible.io/js/script.js"></script>'
			)
		).toEqual([]);
		expect(readTrackers('<script src="https://evil.example/x.js"></script>')).toEqual([]);
	});
});

describe('analyticsTags with the tracking code', () => {
	it('draws its own tags, never the pasted script, and keeps the older fields working', () => {
		const tags = analyticsTags({
			trackingCode:
				'<script>alert(1)</script><script async src="https://plausible.io/js/pa-AbC123.js"></script>',
			ga4: 'G-AB12CD34EF'
		});
		expect(tags).not.toContain('alert(1)');
		expect(tags).toContain('src="https://plausible.io/js/pa-AbC123.js"');
		expect(tags).toContain('gtag/js?id=G-AB12CD34EF');
	});
	it('draws a tool once when it is in both places', () => {
		const tags = analyticsTags({ trackingCode: 'G-AB12CD34EF', ga4: 'G-AB12CD34EF' });
		expect(tags.match(/gtag\/js/g)).toHaveLength(1);
	});
});
