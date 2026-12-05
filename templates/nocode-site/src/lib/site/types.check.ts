// Compile-time only: the derived block types narrow and carry the resolved extras.
import type { Block, HeroBlock, Link, SiteFrame } from './types';
declare const block: Block;
if (block._type === 'hero') {
	const hero: HeroBlock = block;
	const heading: string | undefined = hero.heading;
	const href: string | undefined = hero.links?.[0]?._href;
	const formId: string | undefined = hero._form?.id;
	void heading;
	void href;
	void formId;
}
declare const link: Link;
const label: string | undefined = link._label;
declare const site: SiteFrame;
const firstChild = site.navItems?.[0]?.children?.[0];
const childHref: string | undefined =
	firstChild && firstChild._type !== 'navHeading' ? firstChild._href : undefined;
void label;
void childHref;
