import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { authToContext } from '../../../local-api/auth-helpers';
import { PermissionError } from '../../../local-api/permissions';
import {
	PublishValidationError,
	UnpublishedReferencesError
} from '../../../local-api/collection-api';
import {
	SingletonOperationError,
	DocumentValidationError,
	ReferencedDocumentError
} from '../../../local-api/collection-api';
import { isRevisionConflictError } from '../../../db/interfaces/index';
import { cmsLogger } from '../../../utils/logger';
import { updateDocumentRequest } from '../../../api/schemas/documents';
import type { AphexEnv } from '../index';

export const documentsByIdRouter: Hono<AphexEnv> = new Hono<AphexEnv>()
	.get('/:id', async (c) => {
		try {
			const { localAPI } = c.var.aphexCMS;
			const context = authToContext(c.var.auth);
			const id = c.req.param('id');

			if (!id) {
				return c.json({ success: false, error: 'Document ID is required' }, 400);
			}

			const depthParam = c.req.query('depth');
			const depth = depthParam ? Math.max(0, Math.min(parseInt(depthParam), 5)) : 0;
			const perspective = (c.req.query('perspective') as 'draft' | 'published') || 'draft';

			const result = await localAPI.findDocumentById(context, id);
			if (!result) {
				return c.json({ success: false, error: 'Document not found' }, 404);
			}

			const collection = localAPI.getCollection(result.type);
			if (!collection) {
				return c.json(
					{
						success: false,
						error: 'Invalid document type',
						message: `Collection '${result.type}' not found`
					},
					400
				);
			}

			const document = await collection.findByID(context, id, { depth, perspective });
			if (!document) {
				return c.json({ success: false, error: 'Document not found' }, 404);
			}

			// `?meta=1`: only its id and _meta (the revision, when and by whom it last
			// changed), for an open editor checking whether someone else saved it.
			if (c.req.query('meta') === '1') {
				const { id: docId, _meta } = document as { id: string; _meta?: unknown };
				return c.json({ success: true, data: { id: docId, _meta } });
			}

			return c.json({ success: true, data: document });
		} catch (error) {
			cmsLogger.error('Failed to fetch document:', error);
			if (error instanceof PermissionError) {
				return c.json({ success: false, error: 'Forbidden', message: error.message }, 403);
			}
			return c.json(
				{
					success: false,
					error: 'Failed to fetch document',
					message: error instanceof Error ? error.message : 'Unknown error'
				},
				500
			);
		}
	})
	.put(
		'/:id',
		zValidator('json', updateDocumentRequest, (result, c) => {
			if (!result.success) {
				return c.json(
					{
						success: false,
						error: 'Invalid request body',
						issues: result.error.issues
					},
					400
				);
			}
		}),
		async (c) => {
			try {
				const { localAPI } = c.var.aphexCMS;
				const context = authToContext(c.var.auth);
				const id = c.req.param('id');

				if (!id) {
					return c.json({ success: false, error: 'Document ID is required' }, 400);
				}

				const parsed = c.req.valid('json');
				const documentData = parsed.draftData ?? parsed.data;
				if (!documentData) {
					return c.json({ success: false, error: 'Document data is required' }, 400);
				}
				const shouldPublish = parsed.publish ?? false;

				const found = await localAPI.findDocumentById(context, id);
				if (!found) {
					return c.json({ success: false, error: 'Document not found' }, 404);
				}

				const collection = localAPI.getCollection(found.type);
				if (!collection) {
					return c.json(
						{
							success: false,
							error: 'Invalid document type',
							message: `Collection '${found.type}' not found`
						},
						400
					);
				}

				const result = await collection.update(context, id, documentData, {
					publish: shouldPublish,
					expectedRevision: parsed.expectedRevision
				});

				if (!result) {
					return c.json({ success: false, error: 'Document not found' }, 404);
				}

				return c.json({
					success: true,
					data: result.document,
					validation: result.validation
				});
			} catch (error) {
				cmsLogger.error('Failed to update document:', error);
				if (error instanceof PermissionError) {
					return c.json({ success: false, error: 'Forbidden', message: error.message }, 403);
				}
				if (isRevisionConflictError(error)) {
					return c.json(
						{
							success: false,
							error: 'Conflict',
							message: error.message,
							currentRevision: error.currentRevision
						},
						409
					);
				}
				// A malformed payload is the caller's fault, not the server's.
				if (error instanceof DocumentValidationError) {
					return c.json(
						{
							success: false,
							error: 'Validation failed',
							message: error.message,
							issues: error.errors
						},
						400
					);
				}
				// Something it references isn't live yet: publish that first. Not a server fault.
				if (error instanceof UnpublishedReferencesError) {
					return c.json(
						{
							success: false,
							error: 'Unpublished references',
							code: 'unpublished_references',
							message: error.message,
							unpublished: error.unpublished
						},
						409
					);
				}
				if (error instanceof PublishValidationError) {
					return c.json(
						{
							success: false,
							error: 'Validation failed',
							message: error.message,
							issues: error.issues
						},
						400
					);
				}
				// The same refusal from something that isn't the Local API (a plugin, an
				// older adapter) still carries only a message.
				if (error instanceof Error && error.message.includes('validation errors')) {
					return c.json(
						{
							success: false,
							error: 'Validation failed',
							message: error.message
						},
						400
					);
				}
				return c.json(
					{
						success: false,
						error: 'Failed to update document',
						message: error instanceof Error ? error.message : 'Unknown error'
					},
					500
				);
			}
		}
	)
	.delete('/:id', async (c) => {
		try {
			const { localAPI } = c.var.aphexCMS;
			const context = authToContext(c.var.auth);
			const id = c.req.param('id');

			if (!id) {
				return c.json({ success: false, error: 'Document ID is required' }, 400);
			}

			const result = await localAPI.findDocumentById(context, id);
			if (!result) {
				return c.json({ success: false, error: 'Document not found' }, 404);
			}

			const collection = localAPI.getCollection(result.type);
			if (!collection) {
				return c.json(
					{
						success: false,
						error: 'Invalid document type',
						message: `Collection '${result.type}' not found`
					},
					400
				);
			}

			const force = c.req.query('force') === 'true';
			const success = await collection.delete(context, id, { force });
			if (!success) {
				return c.json({ success: false, error: 'Document not found' }, 404);
			}

			return c.json({ success: true, message: 'Document deleted successfully' });
		} catch (error) {
			// Expected, not a failure: the caller is told what still points here.
			if (error instanceof ReferencedDocumentError) {
				return c.json(
					{
						success: false,
						error: 'Document is referenced',
						message: error.message,
						referencedBy: error.referencedBy
					},
					409
				);
			}
			cmsLogger.error('Failed to delete document:', error);
			if (error instanceof PermissionError) {
				return c.json({ success: false, error: 'Forbidden', message: error.message }, 403);
			}
			if (error instanceof SingletonOperationError) {
				return c.json({ success: false, error: 'Singleton document', message: error.message }, 400);
			}
			return c.json(
				{
					success: false,
					error: 'Failed to delete document',
					message: error instanceof Error ? error.message : 'Unknown error'
				},
				500
			);
		}
	})
	.get('/:id/back-references', async (c) => {
		try {
			const { localAPI } = c.var.aphexCMS;
			const context = authToContext(c.var.auth);
			const id = c.req.param('id');

			if (!id) {
				return c.json({ success: false, error: 'Document ID is required' }, 400);
			}

			const refs = await localAPI.getBackReferences(context, id);
			return c.json({ success: true, data: refs });
		} catch (error) {
			cmsLogger.error('Failed to fetch back-references:', error);
			if (error instanceof PermissionError) {
				return c.json({ success: false, error: 'Forbidden', message: error.message }, 403);
			}
			return c.json(
				{
					success: false,
					error: 'Failed to fetch back-references',
					message: error instanceof Error ? error.message : 'Unknown error'
				},
				500
			);
		}
	});
