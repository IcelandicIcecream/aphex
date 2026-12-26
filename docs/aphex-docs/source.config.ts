import { defineConfig, defineDocs, frontmatterSchema, metaSchema } from 'fumadocs-mdx/config';
import { remarkNextChannel } from './src/lib/remark-next-channel';

// You can customise Zod schemas for frontmatter and `meta.json` here
// see https://fumadocs.dev/docs/mdx/collections
export const docs = defineDocs({
	docs: {
		schema: frontmatterSchema,
		postprocess: {
			includeProcessedMarkdown: true
		}
	},
	meta: {
		schema: metaSchema
	}
});

export default defineConfig({
	lastModifiedTime: 'git',
	mdxOptions: {
		remarkPlugins: [remarkNextChannel]
	}
});
