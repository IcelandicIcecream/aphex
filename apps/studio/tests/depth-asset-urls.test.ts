/**
 * A read with `depth` 1 or more gives images their URLs, as Payload's upload
 * fields do: `image.asset.url`, `srcset`, `width` and `height` are there without
 * the caller's own `injectAssetUrls`. At depth 0 the stored value comes back as is.
 *
 * Run: pnpm -F @aphexcms/studio test depth-asset-urls
 */
import { afterAll, describe, expect, it } from 'vitest';
import type { SchemaType } from '@aphexcms/cms-core';
import { createLocalAPI, InMemoryCacheAdapter } from '@aphexcms/cms-core/server';
import { db } from './helpers/db';
import cmsConfig from './fixtures/config';
import { TEST_ORG_ID } from './helpers/test-constants';

const author: SchemaType = {
	type: 'document',
	name: 'duAuthor',
	title: 'Author',
	fields: [
		{ name: 'name', type: 'string', title: 'Name' },
		{ name: 'photo', type: 'image', title: 'Photo' }
	]
};

const post: SchemaType = {
	type: 'document',
	name: 'duPost',
	title: 'Post',
	fields: [
		{ name: 'title', type: 'string', title: 'Title' },
		{ name: 'cover', type: 'image', title: 'Cover' },
		{ name: 'author', type: 'reference', title: 'Author', to: [{ type: 'duAuthor' }] }
	]
};

const cache = new InMemoryCacheAdapter({ maxSize: 100 });
const api = createLocalAPI({ ...cmsConfig, schemaTypes: [author, post], plugins: [], cache }, db);
const ctx = { organizationId: TEST_ORG_ID, overrideAccess: true };
const created: Array<[string, string]> = [];

afterAll(async () => {
	for (const [type, id] of created.reverse()) {
		await api
			.getCollection(type)!
			.delete(ctx, id, { force: true } as never)
			.catch(() => {});
	}
});

async function mkAsset(name: string) {
	const asset = await db.createAsset({
		organizationId: TEST_ORG_ID,
		assetType: 'image',
		filename: name,
		originalFilename: name,
		mimeType: 'image/png',
		size: 10,
		url: `/media/${name}`,
		path: `assets/${name}`,
		storageAdapter: 'local',
		width: 2000,
		height: 1000,
		alt: `Alt for ${name}`,
		createdBy: 'user-1'
	});
	return asset.id;
}

const image = (id: string) => ({ _type: 'image', asset: { _type: 'reference', _ref: id } });

async function make(type: string, data: Record<string, unknown>) {
	const result = await api.getCollection(type)!.create(ctx, data, { publish: true });
	const id = (result.document as { id: string }).id;
	created.push([type, id]);
	return id;
}

type Img = { asset: { _ref: string; url?: string; srcset?: string; width?: number; alt?: string } };

describe('depth gives images their URLs', async () => {
	const coverId = await mkAsset('du-cover.png');
	const photoId = await mkAsset('du-photo.png');
	const authorId = await make('duAuthor', { name: 'Ada', photo: image(photoId) });
	const postId = await make('duPost', {
		title: 'Hello',
		cover: image(coverId),
		author: { _type: 'reference', _ref: authorId }
	});
	const posts = api.getCollection<{ cover: Img; author: { photo: Img } }>('duPost')!;

	it('leaves depth 0 as stored', async () => {
		const doc = await posts.findByID(ctx, postId, { perspective: 'published' });
		expect(doc!.cover.asset.url).toBeUndefined();
	});

	it('fills the document and the documents it follows at depth 1', async () => {
		const { docs } = await posts.find(ctx, {
			where: { id: { equals: postId } },
			perspective: 'published',
			depth: 1
		});
		const doc = docs[0]!;
		expect(doc.cover.asset).toMatchObject({
			_ref: coverId,
			url: '/media/du-cover.png',
			width: 2000,
			alt: 'Alt for du-cover.png'
		});
		expect(doc.cover.asset.srcset).toContain('w');
		expect(doc.author.photo.asset.url).toBe('/media/du-photo.png');
	});

	it("doesn't write the URLs into the cache's copy", async () => {
		await posts.findByID(ctx, postId, { perspective: 'published', depth: 1 });
		const plain = await posts.findByID(ctx, postId, { perspective: 'published' });
		expect(plain!.cover.asset.url).toBeUndefined();
	});
});
