import { page } from './page';
import { post, postAuthor, postBodyTypes, postCategory } from './post';
import { siteSettings } from './siteSettings';
import { layoutNodes } from './layout/nodes';

// The `form` and `formSubmission` types come from @aphexcms/plugin-forms.
// The layout nodes are registered object types, so a container can name them,
// itself included (schemaTypes/layout/nodes.ts).
export const schemaTypes = [
	page,
	post,
	postCategory,
	postAuthor,
	siteSettings,
	...postBodyTypes,
	...layoutNodes
];
