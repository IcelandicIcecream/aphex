/**
 * Publishing a document whose references aren't published is the caller's to fix
 * (publish those first), so `POST /api/documents/:id/publish` answers 409 with the
 * documents, not 500. Exercises the real Hono route against a fake Local API.
 *
 * Run: pnpm -F @aphexcms/cms-core test
 */
import { describe, it, expect, vi } from 'vitest';
import { createAphexApi } from '../src/lib/server/api/index';
import { documentsPublishRouter } from '../src/lib/server/api/routes/documents-publish';
import { UnpublishedReferencesError } from '../src/lib/local-api/collection-api';
import type { CMSInstances } from '../src/lib/hooks';
import type { Auth } from '../src/lib/types/auth';

function fakeCMS(publish: ReturnType<typeof vi.fn>) {
	return {
		config: {},
		localAPI: {
			findDocumentById: vi.fn().mockResolvedValue({ id: 'post-1', type: 'post' }),
			getCollection: vi.fn().mockReturnValue({ publish })
		}
	} as unknown as CMSInstances;
}

const auth = {
	type: 'session',
	organizationId: 'org-1',
	user: { id: 'user-1', email: 'a@b.com', name: 'A' }
} as unknown as Auth;

function publishRequest() {
	return new Request('http://localhost/api/documents/post-1/publish', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: '{}'
	});
}

describe('POST /api/documents/:id/publish with unpublished references', () => {
	it('409s and names the documents to publish first', async () => {
		const unpublished = [{ id: 'author-1', type: 'author', title: 'Ana' }];
		const publish = vi
			.fn()
			.mockRejectedValue(
				new UnpublishedReferencesError(
					'Cannot publish — 1 referenced document(s) are not published: "Ana" (author)',
					unpublished
				)
			);
		const app = createAphexApi();
		app.route('/documents', documentsPublishRouter);

		const res = await app.fetch(publishRequest(), { aphexCMS: fakeCMS(publish), auth });

		expect(res.status).toBe(409);
		const body = await res.json();
		expect(body).toMatchObject({ success: false, code: 'unpublished_references', unpublished });
	});

	it('still 500s on an unexpected failure', async () => {
		const publish = vi.fn().mockRejectedValue(new Error('database down'));
		const app = createAphexApi();
		app.route('/documents', documentsPublishRouter);

		const res = await app.fetch(publishRequest(), { aphexCMS: fakeCMS(publish), auth });

		expect(res.status).toBe(500);
	});
});
