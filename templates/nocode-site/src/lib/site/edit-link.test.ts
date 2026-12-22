import { describe, expect, it } from 'vitest';
import { editHref, editTarget } from './edit-link';

describe('edit link', () => {
	it('opens the page or post the route shows', () => {
		expect(editHref(editTarget({ kind: 'page', page: { id: 'p1' } }))).toBe(
			'/admin?docType=page&docId=p1'
		);
		expect(editHref(editTarget({ kind: 'post', post: { id: 'a b' } }))).toBe(
			'/admin?docType=post&docId=a%20b'
		);
	});

	it('opens the admin when the route shows no one document', () => {
		expect(editHref(editTarget({ kind: 'blog' }))).toBe('/admin');
	});
});
