<script lang="ts">
	import { formatDate } from '../../utils/dates';
	import type { RelatedPreviewData } from './related-preview';
	import { onDestroy, tick, untrack } from 'svelte';
	import type { FieldFocusTarget } from './field-focus';
	import { addedItem, itemKeysOf, type ItemKeys } from './added-item';
	import { Button } from '@aphexcms/ui/shadcn/button';
	import { Badge } from '@aphexcms/ui/shadcn/badge';
	import * as DropdownMenu from '@aphexcms/ui/shadcn/dropdown-menu';
	import { documents } from '../../api/documents';
	import { assets } from '../../api/assets';
	import { ApiError } from '../../api/client';
	import SchemaField from './SchemaField.svelte';
	import { findOrphanedFields, withoutField, type OrphanedField } from '../../schema-utils/cleanup';
	import { isFieldVisible } from '../../schema-utils/visibility';
	import { publishLabelsFor, showsSaveStatusOnly } from '../../schema-utils/publishing';
	import type { Field, SchemaType } from '../../types/schemas.js';
	import { filledCount, layoutFields } from '../../schema-utils/fieldsets';
	import FieldsetSection from './FieldsetSection.svelte';
	import { hasRequiredCapabilities } from '../../schema-utils/required-capabilities';
	import { Rule } from '../../field-validation/rule';
	import {
		humanizeValidationMessage,
		validateDocumentData,
		type FieldErrors
	} from '../../field-validation/utils';
	import { hasUnpublishedChanges } from '../../utils/content-hash';
	import { setSchemaContext } from '../../schema-context.svelte';
	import { setSaveStateContext } from '../../save-state-context.svelte';
	import { setDocumentWriter } from '../../admin/document-writer.svelte';
	import { autosaveIn, classifySaveError, saveRetryDelay, type SaveFailure } from './save-policy';
	import { documentSync, SYNC_EVERY_MS } from './document-sync';
	import { replaceChanged, type RemoteAction } from './document-merge';
	import { usePermissions } from '../../permissions-context.svelte';
	import AdminSlot from './AdminSlot.svelte';
	import ScheduleDialog from './ScheduleDialog.svelte';
	import UsedByDialog from './UsedByDialog.svelte';
	import { createPartResolver } from '../../plugins/resolver';
	import type { CMSPlugin, DocumentActionProps } from '../../plugins/types';
	import { getDefaultValueForFieldType } from '../../utils/field-defaults';
	import { notifyDocumentChanged } from '../../document-refresh.svelte';
	import { collectReferenceIds, collectStrongReferenceIds } from '../../utils/reference-walk';
	import { cmsLogger } from '../../utils/logger';
	import { resolvePreviewTitle } from '../../utils/preview';
	import { toast } from 'svelte-sonner';
	import { confirmDialog } from './confirm-dialog/confirm-dialog.svelte';
	import {
		History,
		Trash2,
		Ellipsis,
		Code,
		Link2,
		Maximize2,
		Minimize2,
		Monitor,
		RefreshCw,
		ExternalLink,
		Tablet,
		Smartphone,
		ZoomIn,
		ZoomOut,
		ArrowLeft,
		CalendarClock,
		X,
		Lock
	} from '@lucide/svelte';
	import { stegaEncodeDocument } from '../../preview/stega.js';
	import { collectAssetRefs, injectAssetData, type ResolvedAsset } from '../../preview/assets.js';
	import { onAssetChange } from '../../preview/asset-changes.js';
	import { DEFAULT_IMAGE_CROPS } from '../../image/crops.js';
	import { setRichtextEditorRegistry } from '../../richtext-context.svelte.js';
	import { documentWorkspaceRegistry } from '../../document-workspace-registry.svelte';
	import type {
		DocumentWorkspace,
		DocumentWorkspaceOperation
	} from '../../types/document-workspace';

	interface Props {
		schemas: SchemaType[];
		documentType: string;
		documentId?: string | null;
		isCreating: boolean;
		onBack: () => void;
		/** When set, the close control renders as a labelled "← {backLabel}" button
		 *  instead of a bare close (✕) icon — used for reference editors so the action
		 *  reads as "go back" rather than "close". */
		backLabel?: string;
		/** In presentation mode, the type in the top bar becomes a "← {type}" button
		 *  calling this: it closes the preview and shows the list again, which
		 *  otherwise only the pressed Preview button did. */
		onExitPreview?: () => void;
		onSaved?: (documentId: string) => void;
		onAutoSaved?: (documentId: string, title: string) => void;
		onDeleted?: () => void;
		onPublished?: (documentId: string) => void;
		onUnpublished?: (documentId: string) => void;
		onRestored?: (documentId: string) => void;
		/** `focus`, when given, is the field to land on once that document opens. */
		onOpenReference?: (documentId: string, documentType: string, focus?: FieldFocusTarget) => void;
		/**
		 * A field to take the editor to once this document has loaded, such as one
		 * clicked in another document's preview. `onFocusTargetUsed` fires after,
		 * so the host can clear it.
		 */
		focusTarget?: FieldFocusTarget | null;
		/**
		 * The field group tab to open on (`?tab=` in the admin URL), so a refresh or a
		 * shared link lands on the same tab. Ignored when the schema has no such group.
		 */
		group?: string | null;
		/** Called with the open tab when it changes; `null` for the schema's default. */
		onGroupChange?: (group: string | null) => void;
		onFocusTargetUsed?: () => void;
		onOpenVersionHistory?: (documentId: string) => void;
		externalVersionPreview?: {
			versionNumber: number;
			data: Record<string, any>;
			eventType: string;
			createdAt?: string;
		} | null;
		isReadOnly?: boolean;
		/** Suppresses the bottom action bar (Publish / Schedule / Unpublish / Delete).
		 *  Set by the host when another editor is stacked on top of this one and owns
		 *  the actions instead — two action bars in the same corner give no clue which
		 *  document each one publishes. This hides the bar only; the document keeps
		 *  auto-saving and its status stays visible in the header. */
		hideActionBar?: boolean;
		/** When true, the host has hidden side panels — show a Minimize toggle. */
		focusMode?: boolean;
		/** Toggle host-driven focus mode. Omit to hide the focus button entirely. */
		onToggleFocus?: () => void;
		/** When true, split the editor with a live preview iframe on the right. */
		presentationMode?: boolean;
		/**
		 * Bump this to ask the preview iframe to re-fetch its server-loaded data
		 * (`aphex:refresh` → `invalidateAll` in the overlay). Used when a *different*
		 * document — e.g. one this page renders in a list — was edited elsewhere.
		 */
		refreshToken?: number;
		/**
		 * Receives this document's live data (asset URLs filled in) 0.1 s after each
		 * edit, saved or not. A stacked editor uses it so the page behind it, whose
		 * preview shows this document, updates as it's typed rather than after a save.
		 */
		onLiveData?: (live: RelatedPreviewData) => void;
		/** Another document's live data for this editor's preview to show (see `onLiveData`). */
		relatedPreview?: RelatedPreviewData | null;
		/** Toggle host-driven presentation mode. Omit to hide the button entirely. */
		onTogglePresentation?: () => void;
		/** Organization ID from the host context — used as fallback for new docs that haven't been saved yet. */
		organizationId?: string | null;
		/** The site's named image crops, carried on images sent to the preview. */
		imageCrops?: Record<string, { width: number; height: number }>;
		/** Build-time plugins; their document-action parts render in the toolbar. */
		plugins?: CMSPlugin[];
	}

	let {
		schemas,
		documentType,
		documentId,
		isCreating,
		onBack,
		backLabel,
		onExitPreview,
		onSaved,
		onAutoSaved,
		onDeleted,
		onPublished,
		onUnpublished,
		onRestored,
		onOpenReference,
		focusTarget = null,
		group = null,
		onGroupChange,
		onFocusTargetUsed,
		onOpenVersionHistory,
		externalVersionPreview = null,
		isReadOnly = false,
		hideActionBar = false,
		focusMode = false,
		onToggleFocus,
		presentationMode = false,
		refreshToken = 0,
		onLiveData,
		relatedPreview = null,
		onTogglePresentation,
		organizationId = null,
		imageCrops,
		plugins = []
	}: Props = $props();

	// Set schema context for child components (ArrayField, etc.)
	// svelte-ignore state_referenced_locally
	setSchemaContext(schemas);

	// Registry for RichtextField editors — allows focusFieldByName to position the cursor
	const richtextEditors = setRichtextEditorRegistry();

	// Read permissions from the AdminApp context for per-action gating.
	// `isReadOnly` prop, when explicitly true, forces everything off — this is
	// the escape hatch for hosts that embed the editor outside the RBAC shell
	// (version preview, public previews, etc).
	const perms = usePermissions();
	const canCreate = $derived(!isReadOnly && perms.can('document.create'));
	const canUpdate = $derived(!isReadOnly && perms.can('document.update'));
	const canDelete = $derived(!isReadOnly && perms.can('document.delete'));
	const canPublishDoc = $derived(!isReadOnly && perms.can('document.publish'));
	const canUnpublishDoc = $derived(!isReadOnly && perms.can('document.unpublish'));
	// Whichever capability matters for the *current* document state:
	// - create mode (no id yet) → document.create
	// - edit mode → document.update
	// Used for field editability + auto-save gating.
	const canWriteCurrentDoc = $derived(isCreating ? canCreate : canUpdate);
	// "Show no mutation UI at all" — when true, render the read-only badge in
	// place of the publish button cluster.
	const isViewingReadOnly = $derived(
		isReadOnly || (!canCreate && !canUpdate && !canDelete && !canPublishDoc && !canUnpublishDoc)
	);

	// Schema and document state
	let schema = $state<SchemaType | null>(null);
	let schemaLoading = $state(false);
	let schemaError = $state<string | null>(null);
	// The schema's publishing words, and whether it opted out of publishing controls
	// (`publishing.controls: 'status'`). Both default to the standard editor.
	const labels = $derived(publishLabelsFor(schema));
	const statusOnly = $derived(showsSaveStatusOnly(schema));

	/** What a save comes back with. `id` is the saved document's, for a save that follows it. */
	type SaveResult = {
		success: boolean;
		id?: string;
		revision?: number;
		conflict?: boolean;
		failure?: SaveFailure;
		error?: string;
	};

	// Document data state
	let documentData = $state<Record<string, any>>({});
	let fullDocument = $state<any>(null); // Store full document with publishedHash
	let saving = $state(false);
	let saveError = $state<string | null>(null);
	let lastSaved = $state<Date | null>(null);
	let publishSuccess = $state<Date | null>(null);

	// Perspective toggle
	let perspective = $state<'draft' | 'published'>('draft');
	let publishedData = $state<Record<string, any> | null>(null);
	const isViewingPublished = $derived(perspective === 'published');

	// The scheduled action follows the active perspective — the tab IS the intent:
	// Draft tab → publish (send this draft live later); Published tab → unpublish (take it
	// down later). No toggle in the dialog. The control is gated on the matching permission.
	const scheduleAction = $derived<'publish' | 'unpublish'>(
		perspective === 'published' ? 'unpublish' : 'publish'
	);
	const canScheduleNow = $derived(scheduleAction === 'publish' ? canPublishDoc : canUnpublishDoc);

	/**
	 * The type this editor is actually editing.
	 *
	 * `documentType` is only what the *caller* asked for — a URL parameter, an
	 * entry on the reference stack, a row in a picker — and any of those can be
	 * stale or simply wrong. The loaded document knows its own type, so once it
	 * has arrived it wins.
	 *
	 * Trusting the caller instead is how a post gets opened with the page schema:
	 * every field the page schema lacks is then reported as orphaned, and the
	 * editor offers to delete the article's entire body. The id check keeps a
	 * previous document's type from leaking in while the next one is in flight.
	 */
	const effectiveType = $derived(
		(fullDocument?.id === documentId
			? (fullDocument?._meta?.type as string | undefined)
			: undefined) ?? documentType
	);

	// Plugin document actions applicable to this type. Capability-gated, with
	// built-in privileged roles bypassing. Cheap to rebuild from the plugin list.
	const pluginDocumentActions = $derived(
		createPartResolver(plugins).documentActions({
			schemaName: effectiveType,
			capabilities: [...perms.capabilities],
			overrideAccess: perms.role === 'super_admin' || perms.role === 'admin',
			organizationOnly: perms.organizationCapabilities
		})
	);

	// Toolbar actions, and the ones that asked for the ⋯ menu.
	const toolbarDocumentActions = $derived(
		pluginDocumentActions.filter((action) => action.placement !== 'menu')
	);
	const menuDocumentActions = $derived(
		pluginDocumentActions.filter((action) => action.placement === 'menu')
	);

	// A minimal, stable context handed to each document-action component —
	// deliberately decoupled from editor internals so plugins never touch them.
	// Each action also gets its `placement`, added where it's drawn.
	const documentActionContext = $derived<Omit<DocumentActionProps, 'placement'> | null>(
		schema
			? {
					documentId: documentId ?? fullDocument?.id ?? null,
					schema,
					data: documentData,
					status: !documentId
						? 'new'
						: fullDocument?._meta?.status === 'published'
							? 'published'
							: fullDocument?._meta?.status === 'unpublished'
								? 'unpublished'
								: 'draft',
					updateData: (patch: Record<string, unknown>) => {
						documentData = { ...documentData, ...patch };
					},
					save: async () => {
						await saveDocument();
					},
					publish: async () => {
						await publishDocument();
					}
				}
			: null
	);

	// A live handle onto this document's editable state — the seam an external caller (today:
	// the agent's content_patch_fields/content_save_draft bridge tools) plugs into instead of
	// reaching into this component's internals directly. See types/document-workspace.ts for
	// why this is shaped generically rather than as an AI-specific bridge.
	const documentWorkspace: DocumentWorkspace = {
		getSnapshot() {
			return {
				documentId: documentId ?? fullDocument?.id ?? null,
				collection: effectiveType,
				data: $state.snapshot(documentData),
				status: !documentId
					? 'new'
					: fullDocument?._meta?.status === 'published'
						? 'published'
						: fullDocument?._meta?.status === 'unpublished'
							? 'unpublished'
							: 'draft',
				revision: (fullDocument?._meta?.revision as number | undefined) ?? null
			};
		},
		getSelection() {
			return { fieldName: focusedFieldName };
		},
		apply(operation: DocumentWorkspaceOperation) {
			if (operation.type === 'patchFields') {
				documentData = { ...documentData, ...operation.fields };
				hasUnsavedChanges = true;
			}
		},
		async validate(data = $state.snapshot(documentData)) {
			if (!schema) return { isValid: true, errors: [], structuralErrors: [] };
			return await validateDocumentData(schema, data);
		},
		async flushSave(_expectedRevision) {
			return await saveDocument(false);
		},
		async publish(_expectedRevision) {
			await publishDocument();
			if (saveError) {
				return { success: false, conflict: saveError.startsWith('Conflict'), error: saveError };
			}
			return {
				success: true,
				revision: (fullDocument?._meta?.revision as number | undefined) ?? undefined
			};
		},
		beginBatch(_source) {
			batchActive = true;
		},
		endBatch() {
			batchActive = false;
		}
	};

	// Registers/clears this document's workspace handle in the shared registry
	// (document-workspace-registry.svelte.ts) whenever the active document id changes —
	// covers create→save (id appears), navigating between two open documents, and unmount.
	$effect(() => {
		const activeId = documentId ?? fullDocument?.id ?? null;
		if (activeId) {
			documentWorkspaceRegistry.register({
				documentId: activeId,
				collection: effectiveType,
				workspace: documentWorkspace
			});
		}
		return () => {
			if (activeId) documentWorkspaceRegistry.clear(activeId);
		};
	});

	// Field-level access: mirrors the server's strip/drop logic so the form
	// only shows fields the user can see and disables fields they can't write.
	function fieldRoleAllowed(list: string[] | undefined): boolean {
		if (!list) return true;
		const role = perms.role;
		return role !== null && list.includes(role);
	}
	// Fields this role can't read, and fields for a feature the organization doesn't
	// have (`requiredCapabilities`). Left out before fieldsets are laid out, so a
	// fieldset holding only those doesn't draw an empty heading.
	const hiddenFieldNames = $derived(
		new Set(
			(schema?.fields ?? [])
				.filter(
					(f) =>
						!fieldRoleAllowed(f.access?.read) ||
						!hasRequiredCapabilities(f, perms.capabilities ?? [])
				)
				.map((f) => f.name)
		)
	);
	function isFieldReadonly(fieldName: string): boolean {
		const field = schema?.fields.find((f) => f.name === fieldName);
		// In create mode, collection-level write ability is document.create;
		// in edit mode it's document.update. Per-field `access.update` still
		// wins as an additional restriction when the user IS able to write.
		if (!field) return !canWriteCurrentDoc;
		if (!fieldRoleAllowed(field.access?.update)) return true;
		return !canWriteCurrentDoc;
	}

	// Inspect modal
	let showInspect = $state(false);
	let showUsedBy = $state(false);

	// Presentation mode — live preview iframe alongside the editor fields
	let iframeRef = $state<HTMLIFrameElement | null>(null);
	let iframeStega = $state(true);
	let previewEditMode = $state(true);

	/** The document whose data has finished loading into the fields, if any. */
	let loadedDocumentId = $state<string | null>(null);
	// Land on `focusTarget` once its document is loaded and its fields are on
	// screen; `focusFieldByName` switches to the field's tab before scrolling.
	$effect(() => {
		const target = focusTarget;
		if (!target || !documentId || loadedDocumentId !== documentId) return;
		const { fieldPath, ...at } = target;
		// Untracked: only the target and the load should re-run this, not the
		// state focusFieldByName reads and writes (schema, the active tab).
		untrack(() => void focusFieldByName(fieldPath, at).then(() => onFocusTargetUsed?.()));
	});
	/**
	 * The page in the preview has the visual-editing overlay (it sent `aphex:ready`),
	 * so click-to-edit can work there. Cleared when the preview loads another URL,
	 * which has to say so again.
	 */
	let previewReady = $state(false);
	$effect(() => {
		void iframeUrl;
		previewReady = false;
	});
	let focusedFieldName = $state<string | null>(null);
	let fieldsWidth = $state(500);
	let isResizing = $state(false);

	// Preview canvas — a viewport width and a zoom level so the preview reads like
	// a real device canvas rather than a cramped pane.
	let previewViewport = $state<'desktop' | 'tablet' | 'mobile'>('desktop');
	let previewZoom = $state(1);
	const VIEWPORT_WIDTH: Record<'desktop' | 'tablet' | 'mobile', number> = {
		desktop: 0, // 0 = fill available width
		tablet: 768,
		mobile: 390
	};
	/**
	 * Fit: draw the page at a fixed size and scale it down to the pane, like a PDF
	 * viewer showing a whole page. On by default only for a schema that declares
	 * `previewFrame` (an invoice), since a website should behave like a browser at
	 * the pane's width. Re-decided when the editor switches schema.
	 */
	let previewFit = $state(false);
	let previewFitSchema: string | undefined;
	$effect(() => {
		const name = schema?.name;
		if (name === previewFitSchema) return;
		previewFitSchema = name;
		previewFit = Boolean(schema?.previewFrame);
	});
	/** The preview pane's size, measured, so Fit can work out its scale. */
	let paneWidth = $state(0);
	let paneHeight = $state(0);
	/** A pane this narrow folds the preview toolbar's sizing controls into a menu. */
	const compactToolbar = $derived(paneWidth > 0 && paneWidth < 640);
	/** A common desktop width for Fit on a schema with no `previewFrame`. */
	const FIT_DEFAULT_WIDTH = 1280;
	const fitting = $derived(previewFit && previewViewport === 'desktop' && paneWidth > 0);
	const fitScale = $derived.by(() => {
		const width = schema?.previewFrame?.width ?? FIT_DEFAULT_WIDTH;
		const height = schema?.previewFrame?.height;
		const byWidth = paneWidth / width;
		const byHeight = height ? paneHeight / height : Infinity;
		// Never enlarge: a page that fits already shows at its real size.
		return Math.min(byWidth, byHeight, 1);
	});
	/** What the zoom readout shows: Fit's scale while fitting. */
	const shownZoom = $derived(fitting ? fitScale : previewZoom);

	function zoomBy(delta: number) {
		// Zooming leaves Fit, starting from the scale Fit was showing.
		const from = shownZoom;
		previewFit = false;
		previewZoom = Math.round(Math.min(1.5, Math.max(0.25, from + delta)) * 100) / 100;
	}
	// Scale-compensated frame sizing: at desktop the iframe fills (up-sized then
	// scaled so content stays crisp); device modes get a fixed centered width.
	// Fit draws the page at its declared width, as tall as the pane allows once
	// scaled, and centers it.
	const frameStyle = $derived.by(() => {
		if (fitting) {
			const width = schema?.previewFrame?.width ?? FIT_DEFAULT_WIDTH;
			const s = fitScale;
			const left = Math.max(0, (paneWidth - width * s) / 2);
			return `position:absolute;top:0;left:${left}px;width:${width}px;height:${paneHeight / s}px;transform:scale(${s});transform-origin:top left;`;
		}
		const z = previewZoom;
		if (previewViewport === 'desktop') {
			if (z === 1) return '';
			return `width:${100 / z}%;height:${100 / z}%;transform:scale(${z});transform-origin:top left;`;
		}
		const w = VIEWPORT_WIDTH[previewViewport];
		const h = z === 1 ? '100%' : `${100 / z}%`;
		return `width:${w}px;height:${h};transform:scale(${z});transform-origin:top center;`;
	});

	function refreshPreview() {
		if (!iframeRef || !iframeUrl) return;
		iframeRef.src = iframeUrl;
	}

	// --- Live-preview asset resolution -------------------------------------------------
	// Asset URLs are normally resolved server-side at page load, so a newly-added/changed
	// image ref has no URL on the frontend until the change is saved + the page reloads
	// (auto-save is debounced, so a reload would race the save and lose). Instead we resolve
	// refs → { url, alt } here and inject them into the pushed document, so the URL travels
	// with the live snapshot — saved or not. (This mirrors how Payload carries upload URLs in
	// its live-preview form state.) The collect/inject walk is shared with the server's
	// `assetService.injectAssetUrls`, so preview and SSR documents come out the same shape.
	// Cached so typing (no new refs) never refetches.
	const previewAssetCache = new Map<string, ResolvedAsset>();

	async function resolvePreviewAssets(refs: Set<string>): Promise<void> {
		const missing = [...refs].filter((ref) => !previewAssetCache.has(ref));
		await Promise.all(
			missing.map(async (ref) => {
				try {
					const res = await assets.getById(ref);
					if (res.success && res.data) {
						previewAssetCache.set(ref, {
							url: res.data.url,
							alt: res.data.alt ?? undefined,
							focalPoint: res.data.focalPoint ?? undefined,
							// A plain copy: props can arrive as state, which postMessage can't copy.
							crops: imageCrops ? $state.snapshot(imageCrops) : DEFAULT_IMAGE_CROPS
						});
					}
				} catch {
					// Leave unresolved — the frontend falls back to its server-loaded map.
				}
			})
		);
	}

	// The document as a preview renders it: a snapshot with asset URLs filled in.
	async function previewSnapshot(): Promise<Record<string, unknown>> {
		const snapshot = $state.snapshot(documentData) as Record<string, unknown>;
		const refs = collectAssetRefs(snapshot);
		await resolvePreviewAssets(refs);
		injectAssetData(snapshot, previewAssetCache);
		return snapshot;
	}

	// Another document shown on this page, open in a stacked editor. Sent without
	// stega: its markers would name fields of that document, and a click on one here
	// would land on this document's field of the same name.
	function postRelatedPreview(win: Window, related: RelatedPreviewData): void {
		// A host may hand it over as reactive state, which postMessage can't copy.
		win.postMessage({ type: 'aphex:related-data', ...$state.snapshot(related) }, '*');
	}

	/**
	 * The item keys the preview was last sent, for the document it was sent: an
	 * item that appears between two sends (a section just added) is scrolled to.
	 */
	let sentItems: { id: string | undefined; keys: ItemKeys } | null = null;

	// Snapshot the document, inject resolved asset URLs, and push it to the preview iframe.
	async function postPreviewData(win: Window): Promise<void> {
		const snapshot = await previewSnapshot();
		const id = fullDocument?.id ?? documentId ?? undefined;
		const keys = itemKeysOf(snapshot);
		const added = sentItems && sentItems.id === id ? addedItem(sentItems.keys, keys) : null;
		sentItems = { id, keys };
		if (relatedPreview) postRelatedPreview(win, relatedPreview);
		win.postMessage(
			{
				type: 'aphex:data',
				documentType: effectiveType,
				documentId: documentId ?? undefined,
				document: iframeStega
					? stegaEncodeDocument(snapshot, schema?.fields ?? [], schemas)
					: snapshot
			},
			'*'
		);
		if (added) {
			win.postMessage(
				{ type: 'aphex:item-focus', fieldPath: added.field, arrayIndex: added.index },
				'*'
			);
		}
	}

	function openPreviewInNewTab() {
		if (iframeUrl) window.open(iframeUrl, '_blank');
	}

	function startResize(e: MouseEvent) {
		e.preventDefault();
		isResizing = true;
		const startX = e.clientX;
		const startWidth = fieldsWidth;
		function onMove(ev: MouseEvent) {
			fieldsWidth = Math.max(500, Math.min(720, startWidth + (ev.clientX - startX)));
		}
		function onUp() {
			isResizing = false;
			window.removeEventListener('mousemove', onMove);
			window.removeEventListener('mouseup', onUp);
		}
		window.addEventListener('mousemove', onMove);
		window.addEventListener('mouseup', onUp);
	}

	// Derived from the already-loaded schema + live documentData — no extra prop needed.
	// orgId comes from _meta so multi-tenant schemas can build org-specific URLs.
	const resolvedPreviewUrl = $derived.by(() => {
		if (!schema?.previewUrl) return null;
		if (typeof schema.previewUrl === 'string') return schema.previewUrl;
		const orgId =
			(fullDocument?._meta?.organizationId as string | null | undefined) ?? organizationId ?? null;
		return (
			schema.previewUrl(documentData as Record<string, unknown>, orgId, documentId ?? null) ?? null
		);
	});

	// Draft = preview URL as-is (with ?aphex-preview=1 + live data push).
	// Published = strip aphex-preview param so the iframe shows the real published page.
	// Relative paths (e.g. '/blog/x') resolve against the studio's own origin;
	// absolute URLs target a separate public site unchanged.
	const iframeUrl = $derived.by(() => {
		if (!resolvedPreviewUrl) return null;
		const base = typeof window !== 'undefined' ? window.location.origin : undefined;
		let u: URL;
		try {
			u = new URL(resolvedPreviewUrl, base);
		} catch {
			return resolvedPreviewUrl;
		}
		if (perspective === 'published') {
			u.searchParams.delete('aphex-preview');
		}
		return u.toString();
	});

	$effect(() => {
		if (!presentationMode) return;
		const handler = (e: MessageEvent) => {
			// Only handle messages from *this* editor's own preview iframe. Presentation
			// editors can be nested (a base editor + a reference modal), and both listen
			// on window — without this guard a click in one preview would also fire the
			// other's handler (and could open a stray reference).
			if (iframeRef?.contentWindow && e.source !== iframeRef.contentWindow) return;
			if (!e.data || typeof e.data !== 'object') return;
			const msg = e.data as {
				type: string;
				fieldPath?: string;
				blockIndex?: number;
				blockKey?: string;
				arrayIndex?: number;
				objectPath?: string;
				linkHref?: string;
				documentId?: string;
				documentType?: string;
			};
			if (msg.type === 'aphex:ready') {
				previewReady = true;
				iframeStega = (msg as any).stega !== false;
				if (iframeRef?.contentWindow) postPreviewData(iframeRef.contentWindow);
				if (!previewEditMode) {
					iframeRef?.contentWindow?.postMessage({ type: 'aphex:edit-mode', enabled: false }, '*');
				}
			} else if (msg.type === 'aphex:field-click' && msg.fieldPath) {
				// Cross-document click: the rendered element belongs to a *different*
				// document than the one being edited (e.g. an app-level "list of posts"
				// block whose cards aren't a stored reference). Open that document rather
				// than trying to resolve the field in the current one.
				// The field goes along, so that document opens at what was clicked.
				// Compared with the id the preview was sent (below: `fullDocument?.id ??
				// documentId`), not the `documentId` prop alone: a singleton opens by its
				// type with no id, so every click in its preview looked like another
				// document and reopened it instead of going to the field.
				const openId = fullDocument?.id ?? documentId;
				if (msg.documentId && msg.documentType && msg.documentId !== openId) {
					onOpenReference?.(msg.documentId, msg.documentType, {
						fieldPath: msg.fieldPath,
						blockIndex: msg.blockIndex,
						blockKey: msg.blockKey,
						arrayIndex: msg.arrayIndex,
						objectPath: msg.objectPath,
						linkHref: msg.linkHref
					});
					return;
				}
				focusFieldByName(msg.fieldPath, {
					blockIndex: msg.blockIndex,
					blockKey: msg.blockKey,
					arrayIndex: msg.arrayIndex,
					objectPath: msg.objectPath,
					linkHref: msg.linkHref
				});
			}
		};
		window.addEventListener('message', handler);
		return () => window.removeEventListener('message', handler);
	});

	$effect(() => {
		if (!presentationMode || perspective === 'published' || !iframeRef?.contentWindow) return;
		// Track documentData so this effect re-runs on every edit; the debounce coalesces.
		void documentData;
		const timer = setTimeout(() => {
			if (iframeRef?.contentWindow) postPreviewData(iframeRef.contentWindow);
		}, 100);
		return () => clearTimeout(timer);
	});

	// An image's alt text or focal point, changed in a field: they live on the image,
	// not the document, so the preview is told here rather than by the edit above.
	$effect(() =>
		onAssetChange((change) => {
			const cached = previewAssetCache.get(change.id);
			if (!cached) return;
			if (change.alt !== undefined) cached.alt = change.alt ?? undefined;
			if (change.focalPoint !== undefined) cached.focalPoint = change.focalPoint ?? undefined;
			if (presentationMode && perspective !== 'published' && iframeRef?.contentWindow) {
				postPreviewData(iframeRef.contentWindow);
			}
		})
	);

	// A stacked editor's live edits, for this preview to show as they're typed.
	$effect(() => {
		const related = relatedPreview;
		if (!related || !presentationMode || perspective === 'published') return;
		if (!previewReady || !iframeRef?.contentWindow) return;
		postRelatedPreview(iframeRef.contentWindow, related);
	});

	// This document's live edits, for a host showing them in another editor's preview.
	$effect(() => {
		if (!onLiveData) return;
		void documentData;
		const id = fullDocument?.id ?? documentId;
		if (!id || !fullDocument) return;
		const type = effectiveType;
		const send = onLiveData;
		const timer = setTimeout(async () => {
			const document = await previewSnapshot();
			send({ documentType: type, documentId: id, document });
		}, 100);
		return () => clearTimeout(timer);
	});

	// Host bumped refreshToken (a different document changed) — ask the preview to
	// re-fetch its server-loaded data. The overlay maps this to `invalidateAll()`.
	$effect(() => {
		if (refreshToken === 0) return; // initial value — nothing to refresh yet
		if (!presentationMode || !iframeRef?.contentWindow) return;
		iframeRef.contentWindow.postMessage({ type: 'aphex:refresh' }, '*');
	});

	/**
	 * Map a portable text array index to the absolute ProseMirror cursor position (end of content)
	 * for that block in the TipTap editor. Accounts for list grouping (multiple PT list-item blocks
	 * collapse into one bulletList/orderedList TipTap node) and blockquote nesting.
	 * Returns null when the block can't be navigated to (nested lists, unknown structure).
	 */
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	function findTiptapCursorForPTBlock(
		ptBlocks: unknown[],
		targetIdx: number,
		doc: any
	): number | null {
		// Absolute start positions of each TipTap top-level child
		const nodePositions: number[] = [];
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		doc.forEach((_: any, offset: number) => nodePositions.push(offset));

		let tiptapIdx = 0;
		let ptIdx = 0;

		while (ptIdx < ptBlocks.length && tiptapIdx < doc.childCount) {
			const block = ptBlocks[ptIdx] as Record<string, unknown>;
			const isListItem = block._type === 'block' && block.listItem != null;

			if (isListItem) {
				// Count ALL consecutive list items — buildListNode consumes them into one TipTap node
				let groupCount = 0;
				let targetOffsetInGroup = -1; // which level-1 listItem the target is
				let level1Count = 0;
				let targetIsNested = false;

				while (ptIdx + groupCount < ptBlocks.length) {
					const b = ptBlocks[ptIdx + groupCount] as Record<string, unknown>;
					if (b._type !== 'block' || b.listItem == null) break;
					const bLevel = (b.level as number | undefined) ?? 1;
					if (ptIdx + groupCount === targetIdx) {
						if (bLevel === 1) targetOffsetInGroup = level1Count;
						else targetIsNested = true;
					}
					if (bLevel === 1) level1Count++;
					groupCount++;
				}

				if (targetIsNested) return null; // nested list items are too complex to navigate

				if (targetOffsetInGroup !== -1) {
					const listNode = doc.child(tiptapIdx);
					const listAbsPos = nodePositions[tiptapIdx] as number;
					let result: number | null = null;
					let itemIdx = 0;
					// eslint-disable-next-line @typescript-eslint/no-explicit-any
					listNode.forEach((listItem: any, liOffset: number) => {
						if (itemIdx++ !== targetOffsetInGroup) return;
						const para = listItem.firstChild;
						if (para?.isTextblock) {
							// listAbsPos + 1 (list open) + liOffset + 1 (listItem open) + 1 (para open) + content
							result = listAbsPos + 1 + liOffset + 2 + para.content.size;
						}
					});
					return result;
				}

				ptIdx += groupCount;
				tiptapIdx++;
			} else {
				if (ptIdx === targetIdx) {
					const node = doc.child(tiptapIdx);
					const nodeAbsPos = nodePositions[tiptapIdx] as number;

					if (node.type.name === 'blockquote') {
						// blockquote > paragraph
						const para = node.firstChild;
						if (para?.isTextblock) {
							return nodeAbsPos + 2 + para.content.size;
						}
					}

					if (node.isTextblock) {
						return nodeAbsPos + 1 + node.content.size;
					}

					return null;
				}
				ptIdx++;
				tiptapIdx++;
			}
		}

		return null;
	}

	const FOCUSABLE =
		'input:not([disabled]):not([readonly]), textarea:not([disabled]):not([readonly]), [contenteditable="true"]';

	/** Flash an outline round `element`, as a clicked row in the preview does. */
	function flash(element: HTMLElement) {
		element.animate(
			[
				{ outline: '2px solid var(--primary)', outlineOffset: '3px', borderRadius: '6px' },
				{ outline: '2px solid transparent', outlineOffset: '8px', borderRadius: '6px' }
			],
			{ duration: 1200, easing: 'ease-out', fill: 'none' }
		);
	}

	/**
	 * Put the cursor in the field's first box. A field with nothing to type in (a
	 * photo, a file, a toggle) flashes instead, so a click in the preview still
	 * shows which field it landed on.
	 */
	function focusOrFlash(field: HTMLElement) {
		// Only one that's shown: a photo field holds a hidden file input, which takes no focus.
		const input = [...field.querySelectorAll<HTMLElement>(FOCUSABLE)].find(
			(el) => el.getClientRects().length > 0
		);
		const shown = input ?? field;
		// Bring it to the middle, where it's easy to read: focus() alone scrolls only as
		// far as it must, which leaves a field low in a modal at its bottom edge. One
		// taller than half the screen (a rich text field) starts at the top instead.
		const tall = shown.getBoundingClientRect().height > window.innerHeight / 2;
		shown.scrollIntoView({ behavior: 'smooth', block: tall ? 'start' : 'center' });
		if (input) input.focus({ preventScroll: true });
		else flash(field);
	}

	/** The innermost open ObjectModal, if any. */
	function topModal(): HTMLElement | null {
		let top: HTMLElement | null = null;
		let depth = 0;
		for (const el of document.querySelectorAll<HTMLElement>('[data-object-modal]')) {
			const d = Number(el.dataset.objectModal);
			if (d >= depth) [top, depth] = [el, d];
		}
		return top;
	}

	/**
	 * Close every open ObjectModal, innermost first (only the topmost answers its
	 * backdrop). A target is given from the document down, so whatever an earlier
	 * click opened would otherwise cover it: a row revealed under a modal can't be
	 * seen, and opening another row only swaps what that modal shows.
	 */
	async function closeModals() {
		for (let open = topModal(), guard = 0; open && guard < 12; open = topModal(), guard++) {
			open.parentElement?.click();
			await tick();
		}
	}

	/** Wait a few frames for a modal deeper than `depth` to open. */
	async function nextModal(depth: number): Promise<HTMLElement | null> {
		for (let attempt = 0; attempt < 20; attempt++) {
			await tick();
			const top = topModal();
			if (top && Number(top.dataset.objectModal) > depth) return top;
			await new Promise((r) => requestAnimationFrame(r));
		}
		return null;
	}

	/**
	 * Walk `objectPath` from a field's container: a `name` narrows to that field
	 * (fields inside a modal carry paths relative to it), an `[n]` opens item n of
	 * the array reached so far. Returns whether any step was taken.
	 */
	async function followObjectPath(container: HTMLElement, objectPath: string): Promise<boolean> {
		type Step = { index: number } | { name: string };
		const steps = [...objectPath.matchAll(/\[(\d+)\]|([^.[\]]+)/g)].map(
			([, index, name]): Step => (index != null ? { index: Number(index) } : { name: name! })
		);
		let scope: HTMLElement = container;
		let field = ''; // dotted path within `scope`, as SchemaField's data-field-path spells it
		let moved = false;
		const at = (path: string) =>
			path ? scope.querySelector<HTMLElement>(`[data-field-path="${CSS.escape(path)}"]`) : scope;

		for (const step of steps) {
			if ('name' in step) {
				field = field ? `${field}.${step.name}` : step.name;
				continue;
			}
			const card = at(field)?.querySelector<HTMLElement>(`[data-array-item-index="${step.index}"]`);
			if (!card) break;
			const depth = Number(topModal()?.dataset.objectModal ?? 0);
			card.click(); // opens the item's ObjectModal
			const modal = await nextModal(depth);
			if (!modal) break;
			[scope, field, moved] = [modal, '', true];
		}

		const target = field ? at(field) : null;
		if (target) {
			unfoldAround(target);
			focusOrFlash(target);
			return true;
		}
		return moved;
	}

	/** Open every folded section `element` is in: a folded field can't be scrolled to or focused. */
	function unfoldAround(element: HTMLElement) {
		let fold = element.closest<HTMLDetailsElement>('details:not([open])');
		while (fold) {
			fold.open = true;
			fold = fold.parentElement?.closest<HTMLDetailsElement>('details:not([open])') ?? null;
		}
	}

	async function focusFieldByName(
		fieldName: string,
		opts: {
			blockIndex?: number;
			blockKey?: string;
			arrayIndex?: number;
			objectPath?: string;
			linkHref?: string;
		} = {}
	) {
		focusedFieldName = fieldName;
		await closeModals();
		// Switch to the field's group so it's visible before scrolling
		const field = schema?.fields.find((f) => f.name === fieldName);
		if (field?.group) {
			const group = Array.isArray(field.group) ? field.group[0] : field.group;
			if (group) activeGroup = group;
		}
		await tick();
		const container = document.querySelector<HTMLElement>(`[data-field-name="${fieldName}"]`);
		if (!container) return;
		unfoldAround(container);
		// For rich-text caret navigation, scroll the wrapper instantly to 'nearest' so it
		// doesn't smooth-animate the (possibly tall) field back to centre and shove the
		// caret off-screen — the editor's own scrollIntoView positions the caret precisely.
		const isRichtextNav = opts.blockIndex != null || !!opts.blockKey || !!opts.linkHref;
		container.scrollIntoView({
			behavior: isRichtextNav ? 'auto' : 'smooth',
			block: isRichtextNav ? 'nearest' : 'center'
		});
		setTimeout(() => {
			if (focusedFieldName === fieldName) focusedFieldName = null;
		}, 2000);

		const { blockIndex, blockKey, arrayIndex, objectPath, linkHref } = opts;

		// 1. Richtext field — position cursor (text blocks) or open modal (custom blocks)
		const richtextHandle = richtextEditors.get(fieldName);
		const richtextEditor = richtextHandle?.editor;

		// Link click — drop the cursor *inside* the matching link mark and open the link
		// popover explicitly (the editor's transaction heuristic can miss a programmatic
		// selection move, so we don't rely on it here).
		if (richtextEditor && linkHref) {
			const doc = richtextEditor.state.doc;
			let linkPos: number | null = null;
			doc.descendants((node, pos) => {
				if (linkPos !== null) return false;
				if (
					node.isText &&
					node.marks.some((m) => m.type.name === 'link' && m.attrs.href === linkHref)
				) {
					linkPos = pos + 1; // a position inside the link's text
					return false;
				}
				return true;
			});
			if (linkPos !== null) {
				// Chain focus → select → scrollIntoView so the caret is scrolled to the
				// actual selection, not left off-screen when the field scrolled to center.
				richtextEditor.chain().focus().setTextSelection(linkPos).scrollIntoView().run();
				richtextHandle?.openLinkPopover();
				return;
			}
		}

		if (richtextEditor && (blockIndex != null || blockKey)) {
			const doc = richtextEditor.state.doc;

			// Custom blocks carry a _key — find by key so index drift doesn't matter
			if (blockKey) {
				let nodePos: number | null = null;
				let nodeType: string | null = null;
				doc.forEach((node, offset) => {
					if (node.attrs._key === blockKey) {
						nodePos = offset;
						nodeType = node.attrs._type;
					}
				});
				if (nodePos !== null) {
					const domNode = richtextEditor.view.nodeDOM(nodePos) as HTMLElement | null;
					// Image blocks open their editor by clicking the block body — their only
					// <button> is Remove, so clicking the first button would DELETE the image.
					// Custom blocks (callout/code) open via their first button.
					if (nodeType === 'image') {
						domNode?.querySelector<HTMLElement>('[data-pt-image-edit]')?.click();
					} else {
						domNode?.querySelector<HTMLButtonElement>('button')?.click();
					}
				}
				return;
			}

			// Standard text blocks — use PT array to correctly map blockIndex → TipTap position,
			// accounting for list grouping and blockquote nesting.
			const ptBlocks = documentData[fieldName];
			if (Array.isArray(ptBlocks)) {
				const cursorPos = findTiptapCursorForPTBlock(ptBlocks, blockIndex!, doc);
				if (cursorPos !== null) {
					// Scroll to the caret itself — the field-level center scroll above can
					// leave the actual cursor position off-screen in a long block.
					richtextEditor.chain().focus().setTextSelection(cursorPos).scrollIntoView().run();
					// A caret alone is easy to miss: flash the paragraph it landed in, as
					// a clicked row or photo flashes.
					const { node } = richtextEditor.view.domAtPos(cursorPos);
					const at = node instanceof HTMLElement ? node : node.parentElement;
					const paragraph = at?.closest<HTMLElement>('li, p, h1, h2, h3, h4, h5, h6, blockquote');
					if (paragraph && richtextEditor.view.dom.contains(paragraph)) {
						paragraph.scrollIntoView({ behavior: 'smooth', block: 'center' });
						flash(paragraph);
					}
					return;
				}
			}
			// Fallback: just focus the editor
			richtextEditor.commands.focus();
			return;
		}

		// 2. Somewhere inside the field: `objectPath` spells the way down, as
		// `[3].columns[0].parts[2].text` (a page's fourth block › its first column ›
		// that column's third part › its text) or `seo.title`. Each array item lives
		// behind its own ObjectModal, so open them one by one, then focus the field
		// the path ends on. A step that can't be taken stops there: the author lands
		// on the deepest thing that could be opened, not back at the top.
		if (objectPath && (await followObjectPath(container, objectPath))) return;

		// 3a. Object / reference array — reveal the Nth *row* rather than opening it.
		// These rows are the drag-to-reorder handles, so surfacing the row in place is
		// what lets an author act on it (reorder, remove, or click in themselves);
		// auto-opening the row's editor would take that away and, for a reference row,
		// navigate off the document entirely.
		if (arrayIndex != null) {
			const row = container.querySelector<HTMLElement>(`[data-array-index="${arrayIndex}"]`);
			if (row) {
				row.scrollIntoView({ behavior: 'smooth', block: 'center' });
				// Animated directly rather than via `focusedFieldName` state: that ring is
				// field-wide, and plumbing a per-row index down through SchemaField →
				// ArrayField would add a prop to every array just for a 1.2s flash.
				flash(row);
				return;
			}
		}

		// 3b. Primitive array — focus the Nth input inside the array field
		if (arrayIndex != null) {
			const inputs = container.querySelectorAll<HTMLElement>(
				'input:not([disabled]):not([readonly]), textarea:not([disabled]):not([readonly])'
			);
			const target = inputs[arrayIndex];
			if (target) {
				target.scrollIntoView({ behavior: 'smooth', block: 'center' });
				target.focus({ preventScroll: true });
				return;
			}
		}

		// 4. Fallback — focus the first interactive element in the field, or flash it
		focusOrFlash(container);
	}

	// Field group tabs — only render when schema declares `groups`.
	// 'all' = show every field; otherwise filter to fields whose `group`
	// matches (supports string or string[]).
	let activeGroup = $state<string>('all');

	// Group tabs scroll sideways when there are more than fit, with no scrollbar.
	// Which edges hide more tabs, so those fade and get an arrow.
	let groupTabsEl = $state<HTMLDivElement | null>(null);
	let tabsOverflowStart = $state(false);
	let tabsOverflowEnd = $state(false);

	function measureGroupTabs() {
		const el = groupTabsEl;
		if (!el) return;
		tabsOverflowStart = el.scrollLeft > 1;
		tabsOverflowEnd = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
	}

	// A mouse wheel only scrolls up and down, so over the strip it scrolls the tabs
	// sideways instead. Trackpads already scroll sideways, and are left alone.
	function wheelGroupTabs(e: WheelEvent) {
		const el = groupTabsEl;
		if (!el || el.scrollWidth <= el.clientWidth) return;
		if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
		e.preventDefault();
		el.scrollLeft += e.deltaY;
	}

	$effect(() => {
		const el = groupTabsEl;
		if (!el) return;
		measureGroupTabs();
		const observer = new ResizeObserver(measureGroupTabs);
		observer.observe(el);
		for (const child of el.children) observer.observe(child);
		// Not passive, so the page doesn't scroll as well.
		el.addEventListener('wheel', wheelGroupTabs, { passive: false });
		return () => {
			observer.disconnect();
			el.removeEventListener('wheel', wheelGroupTabs);
		};
	});

	// Bring the chosen tab fully into view, in case it was half under an edge.
	$effect(() => {
		// Scrolls the strip only: scrollIntoView would move every scrolling ancestor.
		const el = groupTabsEl;
		const tab = el?.querySelector<HTMLElement>(`[data-group-tab="${CSS.escape(activeGroup)}"]`);
		if (!el || !tab) return;
		const edge = 48; // clear of the faded edge and its arrow
		const left = tab.offsetLeft - el.scrollLeft;
		const right = left + tab.offsetWidth;
		if (left < edge) el.scrollBy({ left: left - edge, behavior: 'smooth' });
		else if (right > el.clientWidth - edge)
			el.scrollBy({ left: right - el.clientWidth + edge, behavior: 'smooth' });
	});

	// The tab a schema opens on when the URL names none (or one it doesn't have).
	const defaultGroupName = $derived(
		schema?.groups?.find((g) => g.default && !g.hidden)?.name ?? 'all'
	);
	function isOpenableGroup(name: string | null | undefined): name is string {
		if (!name) return false;
		return name === 'all' || !!schema?.groups?.some((g) => g.name === name && !g.hidden);
	}

	$effect(() => {
		if (!schema?.groups?.length) {
			activeGroup = 'all';
			return;
		}
		const fromUrl = untrack(() => group);
		activeGroup = isOpenableGroup(fromUrl) ? fromUrl : defaultGroupName;
	});

	// Back and forward, or a link to another tab of the same document.
	$effect(() => {
		const fromUrl = group;
		if (!schema?.groups?.length || !isOpenableGroup(fromUrl)) return;
		if (fromUrl !== untrack(() => activeGroup)) activeGroup = fromUrl;
	});

	// Report the open tab for the URL. Declared after the effects above, so a URL
	// tab is read before the first report could overwrite it.
	$effect(() => {
		const open = activeGroup;
		if (!schema?.groups?.length) return; // not loaded yet, or no tabs at all
		const report = onGroupChange;
		untrack(() => report?.(open === defaultGroupName ? null : open));
	});

	function fieldInGroup(field: { group?: string | string[] }, groupName: string): boolean {
		if (groupName === 'all') return true;
		if (!field.group) return false;
		return Array.isArray(field.group) ? field.group.includes(groupName) : field.group === groupName;
	}

	function syntaxHighlightJson(json: string): string {
		return json.replace(
			/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
			(match) => {
				let cls = 'text-green-400'; // number
				if (/^"/.test(match)) {
					if (/:$/.test(match)) {
						// key
						const key = match.slice(0, -1); // remove trailing colon
						return `<span class="text-blue-400">${escapeHtml(key)}</span>:`;
					} else {
						cls = 'text-yellow-500'; // string
					}
				} else if (/true|false/.test(match)) {
					cls = 'text-orange-400'; // boolean
				} else if (/null/.test(match)) {
					cls = 'text-red-400'; // null
				}
				return `<span class="${cls}">${escapeHtml(match)}</span>`;
			}
		);
	}

	function escapeHtml(str: string): string {
		return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	}
	let inspectTab = $state<'parsed' | 'raw'>('parsed');
	let inspectPerspective = $state<'draft' | 'published'>('draft');

	// Header options dropdown
	let showHeaderMenu = $state(false);
	// The menu hangs from the button's right edge, unless that would run it off the
	// left of the screen: on a phone the toolbar wraps and the button can sit at the
	// start of a line, where it opens rightwards instead.
	let headerMenuOpensRight = $state(false);
	const HEADER_MENU_WIDTH = 220;

	function toggleHeaderMenu(event: MouseEvent) {
		if (!showHeaderMenu && event.currentTarget instanceof HTMLElement) {
			headerMenuOpensRight = event.currentTarget.getBoundingClientRect().right < HEADER_MENU_WIDTH;
		}
		showHeaderMenu = !showHeaderMenu;
	}
	let showScheduleDialog = $state(false);

	// Pending scheduled publish/unpublish for this document (replace semantics → at most one).
	type ScheduledJob = { jobId: string; type: string; runAt: string; status: string };
	let scheduledJobs = $state<ScheduledJob[]>([]);
	// The soonest pending schedule — what the header indicator shows.
	const nextSchedule = $derived(
		[...scheduledJobs].sort(
			(a, b) => new Date(a.runAt).getTime() - new Date(b.runAt).getTime()
		)[0] ?? null
	);

	async function loadSchedule() {
		if (!documentId) {
			scheduledJobs = [];
			return;
		}
		try {
			const res = await documents.getSchedule(documentId);
			scheduledJobs = res.success ? (res.data ?? []) : [];
		} catch {
			scheduledJobs = [];
		}
	}

	// Optimistic: the schedule call returns the created job, so show the badge immediately.
	// Replace semantics on the server mean this new job supersedes any prior one. Reconcile
	// with a background fetch so we converge on server truth (id, exact runAt).
	function onScheduleCreated(job: ScheduledJob) {
		scheduledJobs = [job];
		loadSchedule();
	}

	async function cancelSchedule() {
		if (!documentId) return;
		// Optimistically clear the badge; restore from the server if the cancel fails.
		const previous = scheduledJobs;
		scheduledJobs = [];
		const res = await documents.cancelSchedule(documentId);
		if (res.success) {
			toast.success('Schedule cancelled');
			loadSchedule();
		} else {
			scheduledJobs = previous;
			toast.error(res.error || 'Failed to cancel schedule');
		}
	}

	// Version history
	let showVersionHistory = $state(false);
	let previewingVersion = $state<{
		versionNumber: number;
		data: Record<string, any>;
		eventType: string;
		createdAt?: string;
	} | null>(null);
	const activePreview = $derived(externalVersionPreview || previewingVersion);
	const isPreviewingVersion = $derived(!!activePreview);
	/** What the form shows: a version being previewed, the published copy, or the draft. */
	const viewData = $derived(
		isPreviewingVersion && activePreview
			? activePreview.data
			: isViewingPublished && publishedData
				? publishedData
				: documentData
	);

	// Version list state — kept in component state so we can refresh it after
	// autosaves while the panel is open (otherwise new history events are
	// invisible until the panel is closed and reopened).
	let versionsList = $state<any[]>([]);
	let versionsLoading = $state(false);
	let versionsError = $state(false);

	async function loadVersions() {
		if (!documentId) return;
		versionsLoading = true;
		versionsError = false;
		try {
			const response = await documents.listVersions(documentId);
			if (response.success && response.data) {
				versionsList = response.data;
			} else {
				versionsError = true;
			}
		} catch {
			versionsError = true;
		} finally {
			versionsLoading = false;
		}
	}

	$effect(() => {
		if (showVersionHistory && documentId) {
			loadVersions();
		}
	});

	// Ticker to keep relative time updating
	let now = $state(Date.now());
	let tickerInterval: ReturnType<typeof setInterval> | null = null;

	$effect(() => {
		tickerInterval = setInterval(() => {
			now = Date.now();
		}, 10_000); // update every 10s
		return () => {
			if (tickerInterval) clearInterval(tickerInterval);
		};
	});

	function timeAgo(date: Date): string {
		const seconds = Math.floor((now - date.getTime()) / 1000);
		if (seconds < 5) return 'just now';
		if (seconds < 60) return `${seconds}s ago`;
		const minutes = Math.floor(seconds / 60);
		if (minutes < 60) return `${minutes}m ago`;
		const hours = Math.floor(minutes / 60);
		if (hours < 24) return `${hours}h ago`;
		return formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' });
	}

	const savedAgoText = $derived(lastSaved ? `Saved ${timeAgo(lastSaved)}` : null);

	// Relative future time for the scheduled-publish indicator ("in 3h"). Reads `now` so it ticks.
	function timeUntil(date: Date): string {
		const seconds = Math.floor((date.getTime() - now) / 1000);
		if (seconds <= 0) return 'now';
		if (seconds < 60) return `in ${seconds}s`;
		const minutes = Math.floor(seconds / 60);
		if (minutes < 60) return `in ${minutes}m`;
		const hours = Math.floor(minutes / 60);
		if (hours < 24) return `in ${hours}h`;
		const days = Math.floor(hours / 24);
		return `in ${days}d`;
	}

	// Human phrasing for the schedule banner: "today/tomorrow at 8:00 AM", "on Monday at …",
	// or "on Nov 10 at …" further out. Reads `now` so it stays current.
	function humanizeSchedule(date: Date): string {
		const time = formatDate(date, { hour: 'numeric', minute: '2-digit' });
		const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
		const days = Math.round((startOfDay(date) - startOfDay(new Date(now))) / 86_400_000);
		let day: string;
		if (days <= 0) day = 'today';
		else if (days === 1) day = 'tomorrow';
		else if (days < 7) day = `on ${formatDate(date, { weekday: 'long' })}`;
		else day = `on ${formatDate(date, { month: 'short', day: 'numeric' })}`;
		return `${day} at ${time}`;
	}

	// Auto-save functionality (every 2 seconds when there are changes)
	let hasUnsavedChanges = $state(false);
	let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
	// Set while a `DocumentWorkspace` batch (currently: one agent turn) is applying a burst of
	// `apply()` patches — suppresses autosave so N patches don't produce N separate CAS writes;
	// the batch's caller is responsible for one explicit `flushSave` before/at `endBatch()`.
	let batchActive = $state(false);
	/** Someone else saved first: autosave stops until the editor reloads (see save-policy). */
	let saveConflict = $state(false);
	/** The last save got no answer about the content; the same content is tried again. */
	let retrying = $state(false);
	let retryAttempt = 0;
	let retryTimer: ReturnType<typeof setTimeout> | null = null;
	/** When the oldest edit not yet sent was made, for autosave's maximum wait. */
	let unsavedSince: number | null = null;
	/**
	 * Which document a save belongs to. It goes up whenever the editor leaves a
	 * document (another one opens, the editor closes), so a response that arrives
	 * afterwards is for a document no longer on screen and must not touch this one.
	 */
	let editorGeneration = 0;
	/** The save in flight, so a save on leaving can follow it rather than race it. */
	let inFlight: Promise<SaveResult> | null = null;
	let hasValidationErrors = $state(false);
	/** Top-level fields failing validation, for the footer's "needs attention" link. */
	let invalidFieldNames = $state<string[]>([]);
	const attentionLabel = $derived(
		invalidFieldNames.length === 1
			? '1 field needs attention'
			: `${invalidFieldNames.length || 'Some'} fields need attention`
	);
	// Snapshot of the default-initialized data for a brand-new (unsaved) document.
	// Used to detect real user edits without relying on "is the value truthy" heuristics,
	// so unchecking a boolean counts as a change and booleans with initialValue: true
	// don't auto-create the doc on mount.
	let initialDocumentData: Record<string, any> | null = null;

	// Share save state with nested components (e.g. ObjectModal) via context
	setSaveStateContext({
		get saving() {
			return saving;
		},
		get hasUnsavedChanges() {
			return hasUnsavedChanges;
		},
		get savedAgoText() {
			return savedAgoText;
		},
		get conflict() {
			return saveConflict;
		},
		get retrying() {
			return retrying;
		}
	});

	// Inputs that change other fields too (a style picker clearing the hand-set look)
	// write here, as one change, under the same rules as any field's onUpdate.
	setDocumentWriter((fields) => {
		if (isReadOnly || isViewingPublished || isPreviewingVersion) return;
		documentData = { ...documentData, ...fields };
		hasUnsavedChanges = true;
	});

	const orphanedFields = $derived.by((): OrphanedField[] => {
		if (!schema || !documentData) return [];
		return findOrphanedFields(documentData, schema, schemas).orphanedFields;
	});
	let orphansOpen = $state(false);
	/** The document whose notice was dismissed: it stays away while that document is open. */
	let orphansDismissedFor = $state<string | null>(null);
	$effect(() => {
		void documentId;
		orphansOpen = false;
	});
	// Field components by name, so validation results can be pushed into them
	// after a load/autosave. Keyed by name rather than index: only the active
	// group's fields are rendered, so positions never line up with schema.fields.
	let schemaFields: Record<string, SchemaField | undefined> = $state({});

	// Track previous document to detect actual switches (not create→edit transitions)
	// Plain lets (not $state) — only read/written inside the clearing effect; no need for reactivity
	let previousDocumentId: string | null | undefined = undefined;
	let previousDocumentType: string | undefined = undefined;
	let justCreatedDocument = $state(false); // Flag to skip loadDocumentData after creation

	// Hash-based state tracking
	const hasUnpublishedContent = $derived(
		hasUnpublishedChanges(documentData, fullDocument?._meta?.publishedHash || null)
	);
	const isUnpublished = $derived(fullDocument?._meta?.status === 'unpublished');
	const canPublish = $derived(
		(hasUnpublishedContent || isUnpublished) && !saving && documentId && !hasValidationErrors
	);

	// The schedule button mirrors the inline action button's enabled state (permission is checked
	// separately, for visibility): scheduling a PUBLISH is enabled exactly when the Publish button
	// is (`canPublish` — there are unpublished, valid changes), so you can't queue a no-op publish;
	// scheduling an UNPUBLISH mirrors the Unpublish button (enabled whenever not mid-save).
	const canScheduleActionNow = $derived(
		scheduleAction === 'publish' ? Boolean(canPublish) : !saving
	);

	// Get preview title based on schema config. When viewing in published
	// perspective, read from the loaded published snapshot — otherwise the
	// header shows the draft's title even though the body shows published
	// fields, which is confusing.
	function getPreviewTitle(): string {
		const source = perspective === 'published' && publishedData ? publishedData : documentData;
		// Shared resolver: honors preview.prepare(), the literal preview.title, the
		// select.title dot-path, and conventional field fallbacks — the same title an
		// item shows in list/array/reference rows.
		return resolvePreviewTitle(source, schema);
	}

	// CRITICAL: Clear state IMMEDIATELY when switching documents to prevent cross-contamination
	$effect(() => {
		// This effect runs first - watching documentId and documentType
		const _docId = documentId;
		const _docType = documentType;

		cmsLogger.debug('[Document Editor]', 'hasValidationErrors: ', hasValidationErrors);

		// Detect if we're actually switching documents vs just transitioning from creating→editing.
		// A new document becoming the one this editor just created is the same document;
		// a new document left for some *other* one is a switch. (Treating every
		// new→existing change as the first kind kept the new document's typing on screen
		// and its autosave pending, and on a slow connection that autosave could land on
		// the document just opened.)
		const createdHere =
			previousDocumentId === null && untrack(() => fullDocument?.id ?? null) === _docId;
		const isSwitchingDocuments =
			previousDocumentId !== undefined && // Not first render
			previousDocumentType !== undefined &&
			(previousDocumentType !== _docType || // Different document type
				(previousDocumentId !== _docId && !createdHere)); // Different document, not create→edit

		// Only clear state if actually switching documents
		if (isSwitchingDocuments) {
			// Save what the last document had unsaved before its state is cleared,
			// then mark anything still in flight as belonging to it.
			const left = { id: previousDocumentId ?? null, type: previousDocumentType ?? _docType };
			untrack(() => saveOnLeave(left));
			editorGeneration++;
			unsavedSince = null;
			saveConflict = false;
			retrying = false;
			retryAttempt = 0;
			if (retryTimer) {
				clearTimeout(retryTimer);
				retryTimer = null;
			}
			// Clear all state immediately to prevent old data from being auto-saved
			documentData = {};
			fullDocument = null;
			initialDocumentData = null;
			hasUnsavedChanges = false;
			saveError = null;
			lastSaved = null;
			publishSuccess = null;
			perspective = 'draft';
			publishedData = null;
			previewingVersion = null;

			// Cancel pending auto-save
			if (autoSaveTimer) {
				clearTimeout(autoSaveTimer);
				autoSaveTimer = null;
			}

			cmsLogger.debug(
				'[Document Editor]',
				'🧹 Cleared state for document switch:',
				_docType,
				_docId || 'new'
			);
		}

		// Update tracking
		previousDocumentId = _docId;
		previousDocumentType = _docType;
	});

	// Load schema when the type is available or when switching to create mode.
	// Depends on `effectiveType`, so the schema is re-picked if the loaded
	// document turns out not to be the type the caller named.
	$effect(() => {
		if (effectiveType) {
			loadSchema();
		}
	});

	// Keep the schedule indicator in sync with the current document.
	$effect(() => {
		// Reference documentId so this re-runs when the editor switches documents.
		// eslint-disable-next-line @typescript-eslint/no-unused-expressions -- reactive dependency
		documentId;
		loadSchedule();
	});

	// Load existing document data when editing
	$effect(() => {
		if (!isCreating && documentId) {
			// Skip loading if we just created this document (data is already in memory)
			if (justCreatedDocument) {
				cmsLogger.debug(
					'[Document Editor]',
					'⏭️  Skipping loadDocumentData - just created document'
				);
				justCreatedDocument = false;
				return;
			}
			loadDocumentData();
		}
	});

	// Initialize new document with field defaults
	$effect(() => {
		if (isCreating && schema) {
			initializeDocument();
		}
	});

	function loadSchema() {
		schemaLoading = true;
		schemaError = null;

		cmsLogger.debug('[Document Editor]', 'RUNNING LOAD SCHEMA');
		cmsLogger.debug('[Document Editor]', 'SCHEMAS: ', schemas);

		try {
			// Find schema from provided schemas
			const foundSchema = schemas.find((s) => s.name === effectiveType);

			if (foundSchema) {
				schema = foundSchema;
			} else {
				throw new Error(`Schema type '${effectiveType}' not found`);
			}
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to load schema');
			schemaError = err instanceof Error ? err.message : 'Failed to load schema';
		} finally {
			schemaLoading = false;
		}
	}

	async function loadDocumentData() {
		if (!documentId) return;
		const docId = documentId;

		cmsLogger.debug('[Document Editor]', '📄 Loading document data for:', documentId);

		try {
			const response = await documents.getById(documentId);

			if (response.success && response.data) {
				// Store full document for hash comparison
				fullDocument = response.data;

				// With LocalAPI, data is flattened at top level (not in draftData)
				// Extract all fields except id and _meta
				const { id: _id, _meta, ...data } = response.data;
				cmsLogger.debug('[Document Editor', '📄 Full response.data:', _id);
				cmsLogger.debug('[Document Editor]', '📄 Full response.data:', response.data);
				cmsLogger.debug('[Document Editor]', '📄 Extracted data (after destructuring):', data);
				cmsLogger.debug('[Document Editor]', '📄 Keys in extracted data:', Object.keys(data));
				cmsLogger.debug('[Document Editor]', '📄 Published hash:', _meta?.publishedHash);

				documentData = { ...data };
				cmsLogger.debug('[Document Editor]', '📄 documentData after assignment:', documentData);
				cmsLogger.debug('[Document Editor]', '📄 Keys in documentData:', Object.keys(documentData));
				hasUnsavedChanges = false; // Just loaded, so no unsaved changes

				// Validate the loaded document so each field knows its errors (shown once
				// it's visited, or via the footer's "needs attention" link), and settle
				// hasValidationErrors now rather than after the first autosave —
				// otherwise Publish is enabled after a refresh until it's clicked.
				await tick(); // Wait for DOM to update with new data
				for (const [name, fieldComponent] of Object.entries(schemaFields)) {
					fieldComponent?.performValidation(documentData[name], documentData);
				}
				validateAllFields();
				loadedDocumentId = docId;
			} else {
				cmsLogger.debug('[Document Editor]', '❌ Failed to load document data:', response.error);
				saveError = response.error || 'Failed to load document';
			}
		} catch (err) {
			toast.error(err instanceof ApiError ? err.message : 'Failed to load document');
			saveError = err instanceof ApiError ? err.message : 'Failed to load document';
		}
	}

	async function initializeDocument() {
		if (!schema) return;

		cmsLogger.debug('[Document Editor]', '🆕 Initializing new document with field defaults');

		// Initialize document data with field defaults
		const initialData: Record<string, any> = {};

		for (const field of schema.fields) {
			if ('initialValue' in field && field.initialValue !== undefined) {
				// Resolve initialValue if it's a function
				if (typeof field.initialValue === 'function') {
					try {
						initialData[field.name] = await field.initialValue();
					} catch {
						toast.error(`Failed to resolve initial value for "${field.name}"`);
						// Fall back to default value for the field type
						initialData[field.name] = getDefaultValueForFieldType(field.type);
					}
				} else {
					// Use literal initialValue
					initialData[field.name] = field.initialValue;
				}
			} else if (field.type === 'boolean') {
				// Boolean fields default to false if no initialValue
				initialData[field.name] = false;
			} else if (field.type === 'array') {
				// Array fields default to empty array
				initialData[field.name] = [];
			} else if (field.type === 'object') {
				// Object fields default to empty object
				initialData[field.name] = {};
			} else if (field.type === 'number') {
				// Number fields default to null (not 0, which is a valid value)
				initialData[field.name] = null;
			} else {
				// String and other fields default to empty string
				initialData[field.name] = '';
			}
		}

		documentData = initialData;
		initialDocumentData = structuredClone(initialData);
		fullDocument = null;
		hasUnsavedChanges = false;
		lastSaved = null;
		saveError = null;
		cmsLogger.debug('[Document Editor]', '✅ Document initialized with:', initialData);
	}

	// Check if current data differs from last saved draft (or initial defaults for a new doc)
	function hasChangesFromSaved(): boolean {
		const baseline = fullDocument
			? (() => {
					const { id: _id, _meta, ...savedData } = fullDocument;
					return savedData;
				})()
			: initialDocumentData;

		if (!baseline) return true;

		const currentJson = JSON.stringify(sortObjectForComparison(documentData));
		const baselineJson = JSON.stringify(sortObjectForComparison(baseline));

		return currentJson !== baselineJson;
	}

	// Helper to recursively sort object keys for stable comparison
	// Strips _key fields since those are auto-generated and not real content changes
	function sortObjectForComparison(item: any): any {
		if (item === null || typeof item !== 'object') return item;

		if (Array.isArray(item)) {
			return item.map(sortObjectForComparison);
		}

		const { _key, ...rest } = item;
		item = rest;

		const sortedKeys = Object.keys(item).sort();
		const sortedObj: any = {};
		for (const key of sortedKeys) {
			sortedObj[key] = sortObjectForComparison(item[key]);
		}
		return sortedObj;
	}

	// Watch for changes to trigger auto-save (debounced)
	$effect(() => {
		const hasChanges = hasChangesFromSaved();

		hasUnsavedChanges = hasChanges;

		if (autoSaveTimer) {
			clearTimeout(autoSaveTimer);
		}

		// Debounced auto-save. Comparing against the initial-defaults snapshot (for new
		// docs) or the saved draft (for existing docs) means any real user edit triggers
		// save — including unchecking a boolean or clearing a field.
		if (hasChanges && schema && canWriteCurrentDoc && !batchActive && !saveConflict) {
			autoSaveTimer = setTimeout(
				() => {
					cmsLogger.debug(
						'[Document Editor]',
						'🔄 Auto-saving after typing pause (data changed)...',
						{
							documentId
						}
					);
					saveDocument(true); // auto-save
					// A new document is saved almost at once, so it's in the list while the
					// first thing is still being typed; after that, a pause in typing.
				},
				autosaveIn(isCreating, (unsavedSince ??= Date.now()), Date.now())
			);
		} else if (!hasChanges) {
			unsavedSince = null;
			cmsLogger.debug('[Document Editor]', '⏭️  Skipping auto-save - no changes from saved data');
		}

		return () => {
			if (autoSaveTimer) {
				clearTimeout(autoSaveTimer);
			}
		};
	});

	/** The actual persist — no toasts, no side-effect UI updates, just the write + CAS-conflict
	 * detection, returning a result `DocumentWorkspace.flushSave` can also consume directly.
	 * `saveDocument` (below) is the UI-facing wrapper that adds toasts/state-sync around this. */
	async function performSave(): Promise<SaveResult> {
		// What is sent is what counts as saved. Read once, before the request:
		// anything typed while it's in flight is newer than this, so it stays unsaved
		// and the next autosave picks it up. (Recording the document as it was when
		// the answer came back marked those keystrokes saved when they weren't.)
		const sent = $state.snapshot(documentData) as Record<string, any>;
		const generation = editorGeneration;
		try {
			let response;

			// ALWAYS allow saving drafts (even with validation errors) - Sanity-style
			if (isCreating) {
				// Create new document
				cmsLogger.debug('[Document Editor]', '🔄 Creating new document with data:', {
					type: documentType,
					data: documentData
				});
				response = await documents.create({
					type: documentType,
					data: sent
				});
				if (generation !== editorGeneration) {
					// Created after the editor moved on: keep it, but don't pull the
					// editor back to it.
					if (response.success && response.data) notifyDocumentChanged(response.data.id);
					return { success: !!response.success, id: response.data?.id };
				}

				cmsLogger.debug('[Document Editor]', '📝 Document creation response:', response);

				if (response.success && response.data) {
					cmsLogger.debug(
						'[Document Editor]',
						'✅ Document created successfully with ID:',
						response.data.id
					);
					// Set flag to prevent loadDocumentData from overwriting our data
					justCreatedDocument = true;
					// Store the response data for hash comparison
					fullDocument = response.data;
					// Always call onSaved to switch to edit mode after creation
					onSaved?.(response.data.id);
				} else {
					return { success: false, error: response?.error || 'Failed to create document' };
				}
			} else if (documentId) {
				// Update existing document. Send the revision we last read so a stale
				// write (another tab, an AI agent) surfaces as a 409 conflict below
				// instead of silently overwriting whatever changed in between.
				const savingId = documentId;
				response = await documents.updateById(savingId, {
					data: sent,
					expectedRevision: fullDocument?._meta?.revision as number | undefined
				});
				if (generation !== editorGeneration) {
					return {
						success: !!response?.success,
						id: savingId,
						revision: response?.data?._meta?.revision as number | undefined
					};
				}

				// Update fullDocument with the response to keep saved data in sync
				// We need to sync fullDocument to match what we just saved (documentData)
				// instead of what the server returned, in case server adds extra metadata
				if (response?.success && response.data) {
					cmsLogger.debug('[Document Editor]', 'meta response data:', response.data);
					const { id: responseId, _meta } = response.data;
					// The saved copy is what was sent, with the id and _meta the server
					// returned (the new revision among them).
					fullDocument = {
						id: responseId,
						_meta,
						...sent
					};
				}
			}

			if (response?.success) {
				return {
					success: true,
					id: fullDocument?.id,
					revision: fullDocument?._meta?.revision as number | undefined
				};
			}
			return {
				success: false,
				failure: 'rejected',
				error: response?.error || 'Failed to save document'
			};
		} catch (err) {
			// A 409 means someone else (another tab, an AI agent) saved this document
			// since we last read it — surface that distinctly rather than a generic
			// error, and never retry with a blind overwrite. The caller must reload to
			// see the other writer's change before saving again.
			const failure = classifySaveError(err);
			if (failure === 'conflict') {
				return {
					success: false,
					conflict: true,
					failure,
					error:
						'Conflict: this document was updated by someone else. Reload the page to continue editing.'
				};
			}
			// The server calls this `issues`. `validationErrors` was never sent, so a
			// rejected save used to show its raw technical message.
			const issues = responseIssues(err);
			if (issues.length > 0) {
				return {
					success: false,
					failure: 'rejected',
					error: `Couldn't save. ${describeIssues(issues).join(' ')}`
				};
			}
			return {
				success: false,
				failure,
				error: err instanceof ApiError ? err.message : 'Failed to save document'
			};
		}
	}

	async function saveDocument(isAutoSave = false): Promise<SaveResult> {
		if (saving) return { success: false, error: 'Already saving' };
		if (retryTimer) {
			clearTimeout(retryTimer);
			retryTimer = null;
		}

		saving = true;
		saveError = null;
		// Everything edited until now goes with this save; the next edit starts the clock again.
		unsavedSince = null;

		const generation = editorGeneration;
		const pending = performSave();
		inFlight = pending;
		const result = await pending;
		if (inFlight === pending) inFlight = null;
		// Left this document while it saved: its result belongs to the one left.
		if (generation !== editorGeneration) {
			saving = false;
			return result;
		}

		if (result.success) {
			retrying = false;
			retryAttempt = 0;
			lastSaved = new Date();
			hasUnsavedChanges = false;
			if (fullDocument?.id) notifyDocumentChanged(fullDocument.id);
			if (presentationMode && iframeRef?.contentWindow) {
				iframeRef.contentWindow.postMessage({ type: 'aphex:refresh' }, '*');
			}
			if (isAutoSave) {
				// Trigger validation on all fields after auto-save
				validateAllFields(); // Update validation status
				for (const [name, fieldComponent] of Object.entries(schemaFields)) {
					fieldComponent?.performValidation(documentData[name], documentData);
				}
				// Notify parent of autosave with current title
				if (onAutoSaved && documentId) {
					onAutoSaved(documentId, getPreviewTitle());
				}
			}
			if (showVersionHistory) {
				loadVersions();
			}
		} else if (result.conflict) {
			// Autosave stops (see the effect) while the other version is fetched and
			// merged below; only a field both changed keeps it stopped.
			saveConflict = true;
			retrying = false;
			saveError = result.error ?? 'Failed to save document';
		} else if (result.failure === 'retryable') {
			// No answer about the content: send the same again after a pause, and say so.
			if (!retrying) toast.error("Couldn't save. Trying again…");
			retrying = true;
			retryTimer = setTimeout(() => {
				retryTimer = null;
				void saveDocument(true);
			}, saveRetryDelay(retryAttempt++));
			saveError = result.error ?? 'Failed to save document';
		} else {
			retrying = false;
			toast.error(result.error ?? 'Failed to save document');
			saveError = result.error ?? 'Failed to save document';
		}

		saving = false;
		if (result.conflict) {
			// Someone else saved first: bring their version in and merge, rather than stop.
			void sync.check().then((outcome) => {
				if (outcome === 'skipped' && saveConflict && generation === editorGeneration) {
					toast.error('This document was changed elsewhere. Reload to see the latest version.');
				}
			});
		}
		return result;
	}

	/** Reload after a conflict: the other writer's version replaces this one's unsaved edits. */
	async function reloadAfterConflict() {
		saveConflict = false;
		saveError = null;
		conflictFields = [];
		await loadDocumentData();
	}

	// Saves made elsewhere (another tab, an AI agent over MCP), noticed within a few
	// seconds: with nothing unsaved here the editor shows them; with unsaved edits to
	// other fields, both are merged and autosave carries on; only a field both changed
	// stops it, named in the bar (document-sync.ts, document-merge.ts).

	/** Fields both this editor and someone else changed, by title, while that stands. */
	let conflictFields = $state<string[]>([]);

	const fieldTitle = (path: string): string => {
		const name = path.split(/[.[]/)[0] ?? path;
		return schema?.fields.find((field) => field.name === name)?.title ?? name;
	};

	const sync = documentSync({
		getMeta: (id) => documents.getMeta(id),
		getById: (id) =>
			documents.getById(id) as Promise<{ success?: boolean; data?: Record<string, unknown> }>,
		read: () => {
			if (
				isCreating ||
				!fullDocument?.id ||
				isViewingPublished ||
				isPreviewingVersion ||
				batchActive
			) {
				return null;
			}
			const { id, _meta, ...base } = $state.snapshot(fullDocument) as Record<string, any>;
			return {
				id,
				revision: _meta?.revision as number | undefined,
				base,
				local: $state.snapshot(documentData) as Record<string, unknown>,
				busy: saving || inFlight !== null
			};
		},
		apply: (action, saved) => void applyRemote(action, saved)
	});

	async function applyRemote(action: RemoteAction, saved: Record<string, unknown>) {
		if (action.kind === 'conflict') {
			const names = [...new Set(action.conflicts.map(fieldTitle))];
			if (!saveConflict || conflictFields.join() !== names.join()) {
				toast.error(
					`${names.join(', ')} ${names.length === 1 ? 'was' : 'were'} also changed elsewhere. Reload to see that version.`
				);
			}
			conflictFields = names;
			saveConflict = true;
			return;
		}
		fullDocument = saved;
		documentData = replaceChanged(documentData, action.data);
		saveConflict = false;
		saveError = null;
		conflictFields = [];
		toast.info(
			action.kind === 'take'
				? 'Updated with a change saved elsewhere.'
				: 'A change saved elsewhere was merged with yours.',
			{ id: 'aphex-remote-update' }
		);
		if (action.kind === 'take' && presentationMode && iframeRef?.contentWindow) {
			iframeRef.contentWindow.postMessage({ type: 'aphex:refresh' }, '*');
		}
		await tick();
		for (const [name, fieldComponent] of Object.entries(schemaFields)) {
			fieldComponent?.performValidation(documentData[name], documentData);
		}
		validateAllFields();
	}

	// Check while the tab is visible, and as soon as it's looked at again.
	$effect(() => {
		if (!documentId || isCreating) return;
		const check = () => {
			if (document.visibilityState === 'visible') void sync.check();
		};
		const timer = setInterval(check, SYNC_EVERY_MS);
		document.addEventListener('visibilitychange', check);
		window.addEventListener('focus', check);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', check);
			window.removeEventListener('focus', check);
		};
	});

	/**
	 * Save what's unsaved when the editor leaves this document: another document
	 * opens, the editor closes, the tab closes. Without it, an edit made in the
	 * last moment before leaving was dropped with its autosave timer. Reads
	 * everything it needs now, since the editor is about to show something else,
	 * and follows any save in flight so the two can't race.
	 *
	 * `leaving` names the document being left. When another document opens, the
	 * props already name the new one by the time this runs, so the caller passes
	 * the old id and type; reading `documentId` there would write the old
	 * document's content into the new one.
	 */
	function saveOnLeave(
		leaving: { id: string | null; type: string } = {
			id: fullDocument?.id ?? documentId ?? null,
			type: effectiveType
		},
		{ unloading = false }: { unloading?: boolean } = {}
	) {
		if (saveConflict || isReadOnly || isViewingPublished || isPreviewingVersion || !schema) return;
		if (!hasChangesFromSaved()) return;
		const data = $state.snapshot(documentData) as Record<string, any>;
		const id = fullDocument?.id ?? leaving.id;
		const revision = fullDocument?._meta?.revision as number | undefined;
		const type = leaving.type;
		const prior = inFlight;
		if (autoSaveTimer) {
			clearTimeout(autoSaveTimer);
			autoSaveTimer = null;
		}
		if (retryTimer) {
			clearTimeout(retryTimer);
			retryTimer = null;
		}
		// The page closing can't wait for a save in flight: send now, with keepalive so
		// the browser finishes the request after the page is gone. A save still in
		// flight would make the revision stale, so then it's sent without one: it is
		// this tab's own newest copy.
		if (unloading) {
			const options = { keepalive: true };
			void (
				id
					? documents.updateById(
							id,
							{ data, expectedRevision: prior ? undefined : revision },
							options
						)
					: documents.create({ type, data }, options)
			).catch(() => {});
			return;
		}
		void (async () => {
			const before = prior ? await prior : null;
			const targetId = before?.id ?? id;
			try {
				const response = targetId
					? await documents.updateById(targetId, {
							data,
							expectedRevision: before?.revision ?? revision
						})
					: await documents.create({ type, data });
				const savedId = targetId ?? response.data?.id;
				if (savedId) notifyDocumentChanged(savedId);
			} catch {
				toast.error("Couldn't save your last change before leaving. Open it again to check.");
			}
		})();
	}

	// Closing the tab or reloading: save, and ask the browser to hold on while it does.
	function onBeforeUnload(event: BeforeUnloadEvent) {
		if (!hasUnsavedChanges && !saving) return;
		saveOnLeave(undefined, { unloading: true });
		event.preventDefault();
		event.returnValue = '';
	}
	$effect(() => {
		window.addEventListener('beforeunload', onBeforeUnload);
		return () => window.removeEventListener('beforeunload', onBeforeUnload);
	});

	// The editor closing (another type opens, the view changes) is leaving too.
	onDestroy(() => {
		saveOnLeave();
		editorGeneration++;
	});

	async function publishDocument() {
		if (!documentId || saving) return;

		// Flush any pending debounced autosave so we publish the user's latest
		// edits, not the previously-saved draft.
		if (autoSaveTimer) {
			clearTimeout(autoSaveTimer);
			autoSaveTimer = null;
		}
		if (hasUnsavedChanges) {
			await saveDocument(false);
			if (saveError) return;
		}

		// Check for validation errors before publishing (Sanity-style).
		// validateAllFields stays top-level because it drives the Publish button:
		// counting nested problems there would grey the button out with nothing on
		// screen saying why. This also runs the validator the server is about to
		// run, so a problem deep inside a block is named here instead of rejected.
		const topLevel = await validateAllFields();
		const deep = await findPublishProblems();
		const invalid: Array<{ title: string; messages: string[]; detailed?: boolean }> =
			deep.length > 0 ? deep : topLevel;

		if (invalid.length > 0) {
			// Show up to three field titles in the toast so the user doesn't
			// have to hunt for the red outline — longer lists are summarised.
			const preview = invalid
				.slice(0, 3)
				.map((f) => f.title)
				.join(', ');
			const remainder = invalid.length > 3 ? ` and ${invalid.length - 3} more` : '';
			const lines = invalid.flatMap((f) =>
				f.messages.map((m) => (f.detailed ? m : `${f.title}: ${m}`))
			);
			const shown = lines.slice(0, 5);
			if (lines.length > shown.length) shown.push(`And ${lines.length - shown.length} more.`);

			saveError = `Can't publish yet. Check: ${preview}${remainder}`;
			void revealValidationErrors();
			toast.error(`Fix ${lines.length} thing${lines.length === 1 ? '' : 's'} to publish`, {
				description: shown.join('\n'),
				duration: 15000
			});
			return;
		}

		// Referential integrity guard: every referenced document must itself be
		// published. Without this, publishing a doc that points at drafts would
		// expose dangling references in the published perspective. One batched
		// HTTP call regardless of ref count.
		// Weak references (links) may point at drafts, so they aren't checked.
		const refIds = collectStrongReferenceIds(documentData, schema, schemas);
		if (refIds.length > 0) {
			let fetched: any[] = [];
			try {
				const res = await documents.getMany(refIds);
				if (res.success && res.data) fetched = res.data;
			} catch {
				// fall through — missing fetched IDs become "blockers" below
			}
			const fetchedById = new Map(fetched.map((d) => [d.id, d]));
			const checks = refIds.map((id) => ({ id, doc: fetchedById.get(id) ?? null }));
			const blockers = checks.filter((c) => !c.doc || (c.doc as any)._meta?.status !== 'published');
			// A reference the batch couldn't return points at a document that was
			// deleted (or one this user can't open). The field itself says which,
			// so here it's named as such, never as a bare id.
			const missing = blockers.filter((b) => !b.doc);
			if (missing.length > 0) {
				const n = missing.length;
				saveError = `Can't publish yet: ${n === 1 ? 'a field points' : `${n} fields point`} to something that was deleted. Choose something else there, or remove ${n === 1 ? 'it' : 'them'}.`;
				toast.error(saveError);
				return;
			}
			if (blockers.length > 0) {
				const titles = blockers
					.slice(0, 3)
					.map((b) => {
						const d = b.doc as any;
						const docSchema = schemas.find((s) => s.name === d._meta?.type) ?? null;
						return `“${resolvePreviewTitle(d, docSchema)}”`;
					})
					.join(', ');
				const remainder = blockers.length > 3 ? ` and ${blockers.length - 3} more` : '';
				const one = blockers.length === 1;
				saveError = `Can't publish yet: it uses ${titles}${remainder}, which ${one ? "isn't" : "aren't"} published.`;
				// Name what's blocking, so the author knows which document to go and publish.
				toast.error("Can't publish yet", {
					description: `This uses ${titles}${remainder}, which ${one ? "isn't" : "aren't"} published yet. Publish ${one ? 'it' : 'them'} first, then publish this.`
				});
				return;
			}
		}

		// Weak references (links) may point at drafts: publishing goes ahead, but the
		// author is told first, since a link to a draft won't show on the site.
		const strongIds = new Set(refIds);
		const weakIds = collectReferenceIds(documentData).filter((id) => !strongIds.has(id));
		if (weakIds.length > 0) {
			let fetched: any[] = [];
			try {
				const res = await documents.getMany(weakIds);
				if (res.success && res.data) fetched = res.data;
			} catch {
				// Unknown: treated as not published, so the author is still told.
			}
			const byId = new Map(fetched.map((d) => [d.id, d]));
			const pending = weakIds
				.map((id) => ({ id, doc: byId.get(id) ?? null }))
				.filter((c) => !c.doc || (c.doc as any)._meta?.status !== 'published');
			if (pending.length > 0) {
				const drafts = pending.filter((c) => c.doc);
				const gone = pending.length - drafts.length;
				const named = drafts.slice(0, 3).map((c) => {
					const d = c.doc as any;
					const docSchema = schemas.find((s) => s.name === d._meta?.type) ?? null;
					return {
						id: c.id,
						type: d._meta?.type as string,
						title: resolvePreviewTitle(d, docSchema)
					};
				});
				const more = drafts.length > 3 ? ` and ${drafts.length - 3} more` : '';
				const list = named.map((n) => `“${n.title}”`).join(', ') + more;
				const one = drafts.length === 1;
				const title = drafts.length
					? `${list} ${one ? "isn't" : "aren't"} published yet`
					: `${gone === 1 ? 'A link points' : `${gone} links point`} to something that was deleted`;
				const description = [
					drafts.length
						? `This links to ${one ? 'it' : 'them'}, and the link${one ? '' : 's'} won't show until ${one ? "it's" : "they're"} published.`
						: "Those links won't show.",
					drafts.length && gone
						? `${gone === 1 ? 'A link points' : `${gone} links point`} to something that was deleted, too.`
						: ''
				]
					.filter(Boolean)
					.join(' ');
				const go = await confirmDialog({
					title,
					description,
					confirmText: 'Publish anyway',
					cancelText: 'Cancel',
					links: onOpenReference
						? named.map((n) => ({
								label: `Open “${n.title}”`,
								onSelect: () => onOpenReference?.(n.id, n.type)
							}))
						: undefined
				});
				if (!go) return;
			}
		}

		saving = true;
		saveError = null;

		try {
			const response = await documents.publish(documentId, {
				expectedRevision: fullDocument?._meta?.revision as number | undefined
			});

			if (response.success && response.data) {
				// Update local state with new published hash. Sync documentData from
				// the response too — the server normalises data (e.g. dates) before
				// hashing for the published_hash, so the client must use the same
				// normalised values, otherwise hasUnpublishedChanges always returns
				// true and the publish button never disables.
				const { id: _id, _meta: _m, ...syncedData } = response.data as any;
				documentData = syncedData;
				fullDocument = response.data;
				lastSaved = new Date();
				publishSuccess = new Date();
				notifyDocumentChanged(documentId);
				cmsLogger.debug('[Document Editor]', '✅ Document published successfully');
				cmsLogger.debug('[Document Editor]', '📄 New published hash:', response.data.publishedHash);

				// Notify parent that document was published
				if (onPublished && documentId) {
					onPublished(documentId);
				}
				if (showVersionHistory) {
					loadVersions();
				}
			} else {
				throw new Error(response.error || 'Failed to publish document');
			}
		} catch (err) {
			// The server's own reference check (the one above can be beaten by a change in
			// another tab): a 409 too, but nothing to reload, only documents to publish first.
			const unpublishedRefs =
				err instanceof ApiError &&
				err.status === 409 &&
				err.response?.code === 'unpublished_references'
					? ((err.response?.unpublished ?? []) as Array<{ title: string }>)
					: null;
			if (unpublishedRefs) {
				const names = unpublishedRefs.map((d) => `“${d.title}”`).join(', ');
				saveError = `Can't publish yet: publish ${names || 'the documents this one uses'} first.`;
				toast.error(saveError);
			} else if (err instanceof ApiError && err.status === 409) {
				toast.error('This document was changed elsewhere. Reload to see the latest version.');
				saveError =
					'Conflict: this document was updated by someone else. Reload the page to continue editing.';
			} else {
				const issues = responseIssues(err);
				if (issues.length > 0) {
					const lines = describeIssues(issues);
					saveError = `Can't publish yet. ${lines.join(' ')}`;
					toast.error(`Fix ${lines.length} thing${lines.length === 1 ? '' : 's'} to publish`, {
						description: lines.slice(0, 5).join('\n'),
						duration: 15000
					});
				} else {
					saveError = err instanceof ApiError ? err.message : 'Failed to publish document';
					toast.error(saveError);
				}
			}
		} finally {
			saving = false;
		}
	}

	async function switchPerspective(newPerspective: 'draft' | 'published') {
		if (newPerspective === perspective) return;

		if (newPerspective === 'published') {
			// Unpublished: nothing is live, so there's no version to show (the read
			// refuses one that isn't published). The switch says so on that side.
			if (!documentId || isUnpublished) return;
			// Fetch published version of the document
			try {
				const response = await documents.getById(`${documentId}?perspective=published`);
				if (response.success && response.data) {
					publishedData = response.data;
					perspective = 'published';
				} else {
					toast.error('No published version available');
				}
			} catch {
				toast.error('Failed to load published version');
			}
		} else {
			perspective = 'draft';
			publishedData = null;
		}
	}

	async function unpublishDocument() {
		if (!documentId || saving) return;

		// Surface published back-references so the user knows what will end up
		// with dangling refs in the published perspective. Best-effort —
		// network errors fall through to the standard confirm.
		let backRefDescription =
			'It will be removed from published queries, but the data is preserved and you can re-publish anytime.';
		try {
			const backRefRes = await documents.getBackReferences(documentId);
			if (backRefRes.success && backRefRes.data) {
				const publishedBackRefs = backRefRes.data.filter((r) => r.status === 'published');
				if (publishedBackRefs.length > 0) {
					const count = publishedBackRefs.length;
					backRefDescription = `${count} published document${count === 1 ? '' : 's'} reference${count === 1 ? 's' : ''} this one — their references will be left dangling in the published perspective until you re-publish them. Continue?`;
				}
			}
		} catch {
			// Silently fall through to the generic confirm; ref index may be unpopulated.
		}

		const confirmUnpublish = await confirmDialog({
			title: `${labels.unpublish} this document?`,
			description: backRefDescription,
			confirmText: labels.unpublish,
			variant: 'destructive'
		});
		if (!confirmUnpublish) return;

		saving = true;
		saveError = null;

		try {
			const response = await documents.unpublish(documentId, {
				expectedRevision: fullDocument?._meta?.revision as number | undefined
			});
			if (response.success) {
				fullDocument = {
					...fullDocument,
					_meta: { ...fullDocument?._meta, status: 'unpublished' }
				};
				// Viewing the published version: it's gone, so back to the draft.
				perspective = 'draft';
				publishedData = null;
				notifyDocumentChanged(documentId);
				toast.success('Document unpublished — you can re-publish anytime');
				if (onUnpublished && documentId) {
					onUnpublished(documentId);
				}
			} else {
				throw new Error(response.error || 'Failed to unpublish');
			}
		} catch (err) {
			if (err instanceof ApiError && err.status === 409) {
				toast.error('This document was changed elsewhere. Reload to see the latest version.');
			} else {
				toast.error(err instanceof ApiError ? err.message : 'Failed to unpublish document');
			}
		} finally {
			saving = false;
		}
	}

	type ReportedIssue = { field: string; path?: string; errors: string[] };

	/** The `issues` a rejected save or publish carries, if the response has them. */
	function responseIssues(err: unknown): ReportedIssue[] {
		const issues: unknown = err instanceof ApiError ? err.response?.issues : undefined;
		if (!Array.isArray(issues)) return [];
		return issues.filter(
			(issue): issue is ReportedIssue =>
				typeof issue === 'object' &&
				issue !== null &&
				typeof issue.field === 'string' &&
				Array.isArray(issue.errors) &&
				issue.errors.every((message: unknown) => typeof message === 'string')
		);
	}

	/** Field problems, in words an editor can act on. */
	function describeIssues(issues: Array<ReportedIssue | FieldErrors>): string[] {
		return issues.flatMap((issue) => {
			const field = schema?.fields.find((f) => f.name === issue.field);
			const path = 'path' in issue ? issue.path : undefined;
			return issue.errors.map((message) =>
				humanizeValidationMessage(path ? `Field "${path}" ${message}` : message, {
					field,
					fieldName: issue.field,
					value: documentData[issue.field],
					schemas,
					includeRoot: true
				})
			);
		});
	}

	/**
	 * Everything the server would refuse at publish, nested fields included.
	 * Advisory: if the check itself throws, publish goes ahead and the server
	 * remains the authority.
	 */
	async function findPublishProblems(): Promise<
		Array<{ name: string; title: string; messages: string[]; detailed?: boolean }>
	> {
		if (!schema) return [];
		try {
			const { errors } = await validateDocumentData(schema, documentData, {
				schemas,
				// As the server does: leftovers of removed fields never stop a publish.
				stored: [documentData]
			});
			return errors.map((issue) => ({
				name: issue.field,
				title: schema?.fields.find((f) => f.name === issue.field)?.title ?? issue.field,
				messages: describeIssues([issue]),
				detailed: true
			}));
		} catch {
			return [];
		}
	}

	// Validate all fields before publishing
	async function validateAllFields(): Promise<
		Array<{ name: string; title: string; messages: string[] }>
	> {
		if (!schema) {
			hasValidationErrors = false;
			return [];
		}

		const invalid: Array<{ name: string; title: string; messages: string[] }> = [];

		for (const field of schema.fields) {
			if (field.validation) {
				try {
					const validationFunctions = Array.isArray(field.validation)
						? field.validation
						: [field.validation];

					const messages: string[] = [];
					for (const validationFn of validationFunctions) {
						const rule = validationFn(new Rule());
						const markers = await rule.validate(documentData[field.name], { path: [field.name] });

						for (const m of markers) {
							if (m.level === 'error') messages.push(m.message ?? 'Invalid');
						}
					}

					if (messages.length > 0) {
						invalid.push({ name: field.name, title: field.title ?? field.name, messages });
						cmsLogger.debug(
							`[DocumentEditor] Validation error in field '${field.name}':`,
							messages
						);
					}
				} catch {
					invalid.push({
						name: field.name,
						title: field.title ?? field.name,
						messages: ['Validation check threw an error']
					});
					toast.error(`Validation failed for field "${field.title ?? field.name}"`);
				}
			}
		}

		hasValidationErrors = invalid.length > 0;
		invalidFieldNames = invalid.map((f) => f.name);
		return invalid;
	}

	/**
	 * Show every field's errors and take the editor to the first one. Fields keep
	 * their errors to themselves until they've been visited (see `revealed` in
	 * SchemaField), so this is how a blocked Publish explains itself. Switches to
	 * "All fields" first, since a field on another tab isn't mounted to reveal.
	 */
	async function revealValidationErrors() {
		const [first] = await validateAllFields();
		if (!first) return;
		activeGroup = 'all';
		await tick();
		for (const [name, fieldComponent] of Object.entries(schemaFields)) {
			fieldComponent?.performValidation(documentData[name], documentData, { reveal: true });
		}
		await focusFieldByName(first.name);
	}

	/**
	 * The documents that still reference this one, by name: `INV-0001, INV-0002
	 * and 3 more invoices`. Names come from one batched fetch; any it can't read
	 * are counted, not named.
	 */
	async function describeReferrers(refs: Array<{ id: string; type: string }>): Promise<string> {
		let fetched: any[] = [];
		try {
			const res = await documents.getMany(refs.slice(0, 3).map((r) => r.id));
			if (res.success && res.data) fetched = res.data;
		} catch {
			// counted below rather than named
		}
		const names = fetched.map((doc) => {
			const docSchema = schemas.find((s) => s.name === doc._meta?.type);
			return `“${resolvePreviewTitle(doc, docSchema ?? null)}”`;
		});
		const types = [...new Set(refs.map((r) => r.type))];
		const typeLabel =
			types.length === 1
				? (schemas.find((s) => s.name === types[0])?.title ?? types[0]!).toLowerCase()
				: 'documents';
		const rest = refs.length - names.length;
		if (names.length === 0)
			return `${refs.length} ${refs.length === 1 ? typeLabel : plural(typeLabel)}`;
		if (rest === 0)
			return names.length === 1
				? names[0]!
				: `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
		return `${names.join(', ')} and ${rest} more ${rest === 1 ? typeLabel : plural(typeLabel)}`;
	}

	function plural(word: string): string {
		return word.endsWith('s') ? word : `${word}s`;
	}

	/** Asks before deleting a document others still point at. */
	async function confirmDeleteReferenced(refs: Array<{ id: string; type: string }>) {
		const self = getPreviewTitle() || 'This document';
		return confirmDialog({
			title: `“${self}” is still in use`,
			description: `It's used by ${await describeReferrers(refs)}. Deleting it leaves ${refs.length === 1 ? 'that one' : 'those'} pointing at nothing, until you choose something else in ${refs.length === 1 ? 'it' : 'each'}. This can't be undone.`,
			confirmText: 'Delete anyway',
			variant: 'destructive'
		});
	}

	async function deleteDocument() {
		if (!documentId || saving) return;

		// Ask first whether anything still points here: the server refuses that
		// delete unless forced, so this is where the editor gets to say what.
		let referrers: Array<{ id: string; type: string }> = [];
		try {
			const res = await documents.getBackReferences(documentId);
			if (res.success && res.data) referrers = res.data.filter((r) => r.id !== documentId);
		} catch {
			// The server still guards the delete; a 409 below asks then.
		}

		const confirmed =
			referrers.length > 0
				? await confirmDeleteReferenced(referrers)
				: await confirmDialog({
						title: 'Delete this document?',
						description: 'This action cannot be undone.',
						confirmText: 'Delete',
						variant: 'destructive'
					});
		if (!confirmed) return;

		saving = true;
		saveError = null;

		try {
			let response;
			try {
				response = await documents.deleteById(documentId, { force: referrers.length > 0 });
			} catch (err) {
				// Something started referencing it since we looked: ask about those.
				const latest =
					err instanceof ApiError && err.status === 409 ? err.response?.referencedBy : null;
				if (!Array.isArray(latest) || latest.length === 0) throw err;
				if (!(await confirmDeleteReferenced(latest))) return;
				response = await documents.deleteById(documentId, { force: true });
			}

			if (response.success) {
				cmsLogger.debug('[Document Editor]', '✅ Document deleted successfully');
				onDeleted?.();
			} else {
				throw new Error(response.error || 'Failed to delete document');
			}
		} catch (err) {
			toast.error(err instanceof ApiError ? err.message : 'Failed to delete document');
			saveError = err instanceof ApiError ? err.message : 'Failed to delete document';
		} finally {
			saving = false;
		}
	}

	// Schema cleanup functions
	function removeOrphanedField(field: OrphanedField) {
		documentData = withoutField($state.snapshot(documentData), field);
		hasUnsavedChanges = true;
	}

	function cleanupAllOrphanedFields() {
		if (!schema) return;
		documentData = findOrphanedFields($state.snapshot(documentData), schema, schemas).cleanedData;
		hasUnsavedChanges = true;
	}
</script>

{#snippet editorActions()}
	<!-- Wraps rather than overflowing: plugin actions can add any number of buttons. -->
	<div class="flex max-w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
		{#if saveConflict}
			<!-- A field both this editor and someone else changed: nothing more saves until a reload. -->
			<span
				class="text-destructive inline-flex items-center gap-1.5 text-[10px] font-medium tracking-wider whitespace-nowrap uppercase"
			>
				<span class="bg-destructive h-1.5 w-1.5 rounded-full"></span>
				{conflictFields.length
					? `${conflictFields.join(', ')} changed elsewhere`
					: 'Changed elsewhere'}
			</span>
			<Button size="sm" variant="outline" class="h-7 text-xs" onclick={reloadAfterConflict}>
				Reload
			</Button>
		{:else if retrying && !saving}
			<span
				class="inline-flex items-center gap-1.5 text-[10px] font-medium tracking-wider whitespace-nowrap text-amber-600 uppercase"
				title="Your changes are kept here and saved as soon as the connection is back."
			>
				<span class="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
				Not saved · retrying
			</span>
		{:else if saving}
			<span
				class="text-muted-foreground hidden items-center gap-1.5 text-[10px] font-medium tracking-wider whitespace-nowrap uppercase sm:inline-flex"
			>
				<span class="bg-muted-foreground/60 h-1.5 w-1.5 animate-pulse rounded-full"></span>
				Saving
			</span>
		{:else if hasUnsavedChanges}
			<span
				class="text-muted-foreground hidden items-center gap-1.5 text-[10px] font-medium tracking-wider whitespace-nowrap uppercase sm:inline-flex"
			>
				<span class="bg-muted-foreground/60 h-1.5 w-1.5 rounded-full"></span>
				Unsaved
			</span>
		{:else if savedAgoText}
			<span
				class="text-muted-foreground hidden items-center gap-1.5 text-[10px] font-medium tracking-wider whitespace-nowrap uppercase sm:inline-flex"
			>
				<span class="bg-muted-foreground/60 h-1.5 w-1.5 rounded-full"></span>
				Auto-saved
			</span>
		{/if}

		{#if documentId && fullDocument?._meta?.publishedHash && !statusOnly}
			{@const isPublished =
				fullDocument?._meta?.status === 'published' && fullDocument?._meta?.publishedAt}
			{@const isUnpub = fullDocument?._meta?.status === 'unpublished'}
			<!-- Which version the editor shows: a choice, so it looks like one (one
			     track, the chosen side raised), never like status pills. "View" names it
			     inside the track, set off by a rule so it doesn't read as a third option.
			     The dot on Draft: edits the live site doesn't show yet. -->
			<div
				class="bg-muted inline-flex items-center gap-0.5 rounded-lg p-[3px]"
				role="radiogroup"
				aria-label="View"
				data-tour="view-switch"
			>
				<span class="text-muted-foreground/80 pr-2 pl-2 text-xs select-none" aria-hidden="true"
					>View</span
				>
				<span class="bg-foreground/15 mr-1 h-4 w-px" aria-hidden="true"></span>
				<button
					type="button"
					role="radio"
					aria-checked={perspective === 'draft'}
					class="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors {perspective ===
					'draft'
						? 'bg-background text-foreground shadow-sm'
						: 'text-muted-foreground hover:text-foreground'}"
					onclick={() => switchPerspective('draft')}
				>
					{#if hasUnpublishedContent}
						<span class="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true"></span>
						<span class="sr-only">(changes not live yet)</span>
					{/if}
					{labels.draft}
				</button>
				<!-- Unpublished: a state, not a version to open (nothing is live), so
				     it can't be chosen and says why on hover. -->
				<button
					type="button"
					role="radio"
					aria-checked={perspective === 'published'}
					aria-disabled={isUnpub || undefined}
					title={isUnpub ? 'Not on the live site. Publish to put it back.' : undefined}
					class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors {isUnpub
						? 'text-muted-foreground/70 cursor-default'
						: perspective === 'published'
							? 'bg-background text-foreground cursor-pointer shadow-sm'
							: 'text-muted-foreground hover:text-foreground cursor-pointer'}"
					onclick={() => switchPerspective('published')}
				>
					{#if isPublished}
						{labels.published}<span class="text-muted-foreground hidden font-normal sm:inline"
							>&nbsp;· {timeAgo(new Date(fullDocument._meta.publishedAt))}</span
						>
					{:else if isUnpub}
						{labels.unpublished}
					{:else}
						{labels.published}
					{/if}
				</button>
			</div>
		{/if}

		<!-- Plugin document actions (aphex/document/action), applicable to this type -->
		{#if documentActionContext}
			{#each toolbarDocumentActions as action (action.id)}
				{@const ActionComponent = action.component}
				<ActionComponent action={{ ...documentActionContext, placement: 'toolbar' }} />
			{/each}
		{/if}

		{#if documentId}
			<div class="relative">
				<Button
					variant="ghost"
					size="icon"
					onclick={toggleHeaderMenu}
					class="h-8 w-8 cursor-pointer"
					aria-label="More actions"
					aria-expanded={showHeaderMenu}
				>
					<Ellipsis class="h-4 w-4" />
				</Button>
				<!-- Hidden rather than removed while closed: a plugin action in here may
				     have a dialog open, which must outlive the menu. A click on a row
				     closes the menu once the row has handled it. -->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					class="bg-background border-rule absolute top-full {headerMenuOpensRight
						? 'left-0'
						: 'right-0'} z-[60] mt-1 max-w-[calc(100vw-1rem)] min-w-[200px] rounded-md border py-1 shadow-lg {showHeaderMenu
						? ''
						: 'hidden'}"
					onclick={() => (showHeaderMenu = false)}
				>
					{#if documentActionContext && menuDocumentActions.length > 0}
						{#each menuDocumentActions as action (action.id)}
							{@const ActionComponent = action.component}
							<ActionComponent action={{ ...documentActionContext, placement: 'menu' }} />
						{/each}
						<div class="border-rule my-1 border-t"></div>
					{/if}
					<button
						onclick={() => {
							if (onOpenVersionHistory && documentId) {
								onOpenVersionHistory(documentId);
							} else {
								showVersionHistory = true;
							}
						}}
						class="hover:bg-muted flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm transition-colors"
					>
						<History class="h-3.5 w-3.5" /> Version history
					</button>
					<button
						onclick={() => (showInspect = true)}
						class="hover:bg-muted flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm transition-colors"
					>
						<Code class="h-3.5 w-3.5" /> Inspect
					</button>
					<button
						onclick={() => (showUsedBy = true)}
						class="hover:bg-muted flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm transition-colors"
					>
						<Link2 class="h-3.5 w-3.5" /> Used by
					</button>
					<!-- Focus mode lives here rather than as a header icon: an unlabelled
					     expand arrow beside Preview read as another way to open something. -->
					{#if onToggleFocus && !presentationMode}
						<button
							onclick={onToggleFocus}
							class="hover:bg-muted hidden w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm transition-colors lg:flex"
						>
							{#if focusMode}
								<Minimize2 class="h-3.5 w-3.5" /> Exit focus mode
							{:else}
								<Maximize2 class="h-3.5 w-3.5" /> Focus mode
							{/if}
						</button>
					{/if}
				</div>
				{#if showHeaderMenu}
					<!-- svelte-ignore a11y_click_events_have_key_events -->
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div class="fixed inset-0 z-[55]" onclick={() => (showHeaderMenu = false)}></div>
				{/if}
			</div>
		{/if}

		<!-- The preview toggle takes the far-right corner, beside the pane it opens,
		     set apart from the actions on the document by a rule. It stays put and
		     shows as pressed while open, so the same click closes it. There's no close
		     (✕) here: leaving a document is navigation, which the list and sidebar do,
		     and an ✕ next to a panel toggle left people guessing which one closed what.
		     Labelled, not a bare icon: as an icon people didn't find it. -->
		{#if onTogglePresentation && schema?.previewUrl}
			<div class="bg-border hidden h-5 w-px lg:block" aria-hidden="true"></div>
			<Button
				variant={presentationMode ? 'secondary' : 'ghost'}
				size="sm"
				onclick={onTogglePresentation}
				class="hidden h-8 gap-1.5 hover:cursor-pointer lg:flex"
				title={presentationMode
					? 'Hide the preview (Esc)'
					: 'Show a live preview beside the fields'}
				aria-pressed={presentationMode}
			>
				<Monitor class="h-4 w-4" />
				Preview
			</Button>
		{/if}
	</div>
{/snippet}

{#snippet editorBreadcrumb()}
	<div
		class="text-muted-foreground flex min-w-0 items-center gap-1.5 text-[11px] font-medium tracking-wider uppercase"
	>
		<!-- No back arrow here in the visual editor: the pressed Preview button closes
		     it, and an arrow here sat beside a reference pane's own "← Invoice",
		     two backs that went to different places. -->
		<!-- A stacked reference editor leads back to the document it was opened
		     from, on the left where "back" is expected, rather than a close (✕). -->
		{#if backLabel && !presentationMode}
			<button
				type="button"
				onclick={onBack}
				class="hover:text-foreground hover:bg-muted -ml-1.5 flex min-w-0 cursor-pointer items-center gap-1 rounded px-1.5 py-1 transition-colors"
				title="{backLabel} (Esc)"
			>
				<ArrowLeft class="h-3.5 w-3.5 shrink-0" />
				<span class="max-w-[12rem] truncate">{backLabel}</span>
			</button>
			<span class="shrink-0" aria-hidden="true">/</span>
		{/if}
		{#if presentationMode && onExitPreview && !backLabel}
			<!-- The way back to the list while the preview has its place. -->
			<button
				type="button"
				onclick={onExitPreview}
				class="hover:text-foreground hover:bg-muted -ml-1.5 flex shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 py-1 whitespace-nowrap uppercase transition-colors"
				title="Close the preview and show the list"
			>
				<ArrowLeft class="h-3.5 w-3.5 shrink-0" />
				{schema?.title || effectiveType}
			</button>
		{:else}
			<span class="shrink-0 whitespace-nowrap">{schema?.title || effectiveType}</span>
		{/if}
		<!-- The title is only shown here in presentation mode, where there's no <h1>.
		     In the normal editor the <h1> already renders it, so don't duplicate it. -->
		{#if presentationMode}
			<span class="shrink-0" aria-hidden="true">·</span>
			<span class="max-w-[24rem] min-w-0 truncate">{getPreviewTitle()}</span>
		{/if}
	</div>
{/snippet}

{#if presentationMode}
	<AdminSlot name="navbar-start" id="editor-breadcrumb">
		{@render editorBreadcrumb()}
	</AdminSlot>
	<AdminSlot name="navbar-end" id="editor-actions">
		{@render editorActions()}
	</AdminSlot>
{/if}

<div class="relative flex h-full w-full min-w-0 flex-col overflow-hidden">
	<!-- Scheduled publish/unpublish banner — a full-width strip pinned to the very top edge of
	     the editor, above the hero header (breadcrumb + actions), so a pending schedule is the
	     first thing seen. Inner padding matches the hero's (px-4 lg:px-6) so its text lines up
	     with the title below. -->
	{#if !presentationMode && nextSchedule}
		{@const isPub = nextSchedule.type === 'document.publish'}
		{@const runAtDate = new Date(nextSchedule.runAt)}
		<div
			class="border-primary/15 bg-primary/5 text-primary flex w-full flex-wrap items-center gap-x-2 gap-y-1 border-b px-4 py-2.5 lg:px-6"
		>
			<Lock class="h-4 w-4 shrink-0" />
			<span class="min-w-0 text-[0.9375rem] leading-tight font-medium">
				Scheduled to be {isPub ? 'published' : 'unpublished'}
				{humanizeSchedule(runAtDate)}
				<span class="text-primary/50 font-normal">· {timeUntil(runAtDate)}</span>
			</span>
			<div class="ml-auto flex items-center gap-1">
				<button
					type="button"
					class="hover:bg-primary/10 rounded px-2 py-1 text-xs font-medium transition-colors"
					onclick={() => (showScheduleDialog = true)}
				>
					Reschedule
				</button>
				<button
					type="button"
					class="hover:bg-primary/10 flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors"
					onclick={cancelSchedule}
				>
					<X class="h-3 w-3" /> Cancel
				</button>
			</div>
		</div>
	{/if}

	<!-- Hero Header. On a phone it's one row, the title and the actions: the app
	     header above already names the type and leads back, and the save status is
	     in the bottom bar, so the fields get the height. -->
	{#if !presentationMode}
		<div
			class="bg-background grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 overflow-x-clip px-4 py-2 sm:block sm:pt-4 sm:pb-5 lg:px-6 lg:pt-5"
		>
			<!-- Top row: breadcrumb + actions. Wraps rather than crumpling when the
			     editor is narrow (e.g. the reference panel). On a phone the row
			     dissolves into the grid and the breadcrumb is left out. -->
			<div
				class="contents sm:mb-4 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-3 sm:gap-y-2"
			>
				<div class="hidden min-w-0 sm:block">
					{@render editorBreadcrumb()}
				</div>
				{@render editorActions()}
			</div>

			<!-- Title (the whole hero is already hidden in presentation mode, where
			     the live preview shows the title instead). Always one line
			     (`truncate`); the font grows with the screen. -->
			<h1
				class="-order-1 block w-full min-w-0 truncate text-lg font-semibold tracking-tight sm:order-none sm:text-2xl lg:text-4xl"
			>
				{getPreviewTitle()}
			</h1>
		</div>
	{/if}

	<!-- Content Form -->
	<div
		data-document-editor
		class="relative flex min-h-0 flex-1 {presentationMode ? 'flex-row' : 'flex-col'}"
	>
		<!-- Non-scrolling positioning boundary: field modals (ObjectModal, asset browser)
		     are `absolute inset-0`, so they bind here and stay contained to the fields
		     column in presentation mode instead of covering the preview iframe. Scroll
		     lives on the inner container so the overlay doesn't scroll with the content. -->
		<div
			class="relative flex min-h-0 flex-col {presentationMode
				? 'bg-background shrink-0'
				: 'flex-1'}"
			style={presentationMode ? `width: ${fieldsWidth}px; min-width: 500px` : undefined}
		>
			<!-- Field Group Tabs — a fixed header OUTSIDE the scroll container, so they
			     never scroll away or get clipped by a field (previous sticky-inside-scroll
			     approach was fragile across field types). Only the fields below scroll. -->
			{#if schema && schema.groups && schema.groups.length > 0}
				{@const visibleGroups = schema.groups.filter((g) => !g.hidden)}
				<div class="border-rule/60 relative h-10 shrink-0 border-b sm:h-12">
					<div
						bind:this={groupTabsEl}
						onscroll={measureGroupTabs}
						class="relative flex h-full [scrollbar-width:none] items-center gap-1 overflow-x-auto overscroll-x-contain px-4 lg:px-6 [&::-webkit-scrollbar]:hidden"
						style:mask-image={tabsOverflowStart || tabsOverflowEnd
							? `linear-gradient(to right, ${tabsOverflowStart ? 'transparent 0, #000 3rem' : '#000 0'}, ${tabsOverflowEnd ? '#000 calc(100% - 3rem), transparent 100%' : '#000 100%'})`
							: undefined}
					>
						<button
							type="button"
							data-group-tab="all"
							onclick={() => (activeGroup = 'all')}
							class="cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors {activeGroup ===
							'all'
								? 'bg-muted text-foreground'
								: 'text-muted-foreground hover:text-foreground'}"
						>
							All fields
						</button>
						{#each visibleGroups as group (group.name)}
							<button
								type="button"
								data-group-tab={group.name}
								onclick={() => (activeGroup = group.name)}
								class="flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors {activeGroup ===
								group.name
									? 'bg-muted text-foreground'
									: 'text-muted-foreground hover:text-foreground'}"
							>
								{#if group.icon}
									{@const Icon = group.icon}
									<Icon class="h-4 w-4" />
								{/if}
								{group.title}
							</button>
						{/each}
					</div>
				</div>
			{/if}
			<!-- gap between fields is intentionally wider than each field's internal
			     spacing (space-y-2), so a label+description+input reads as one unit and
			     fields don't blur together — tighter within, looser between. Uniform 2rem:
			     mobile felt cramped on the smaller base gap while desktop was fine. -->
			<div class="min-h-0 w-full flex-1 overflow-y-auto">
				<div class="flex flex-col gap-8 p-4 lg:p-6">
					{#if saveError}
						<div class="bg-destructive/10 border-destructive/20 rounded-md border p-3">
							<p class="text-destructive text-sm">{saveError}</p>
						</div>
					{/if}

					{#if schemaError}
						<div class="bg-destructive/10 border-destructive/20 rounded-md border p-3">
							<p class="text-destructive text-sm">Schema Error: {schemaError}</p>
						</div>
					{:else if schemaLoading}
						<div class="p-6 text-center">
							<div class="text-muted-foreground text-sm">Loading schema...</div>
						</div>
					{:else if schema}
						<!-- Values left from fields the schema no longer has. They block nothing, so this is
						     a quiet line; the values themselves are for whoever opens it. -->
						{#if orphanedFields.length > 0 && orphansDismissedFor !== (documentId ?? '')}
							<div class="bg-muted/40 text-muted-foreground rounded-md border px-3 py-2 text-xs">
								<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
									<p class="min-w-0 flex-1 basis-48">
										{orphanedFields.length === 1
											? "This has an old value from a field that was removed. It isn't used, and nothing needs doing."
											: `This has ${orphanedFields.length} old values from fields that were removed. They aren't used, and nothing needs doing.`}
									</p>
									<div class="flex gap-1">
										<Button
											size="sm"
											variant="ghost"
											class="h-7 px-2 text-xs"
											aria-expanded={orphansOpen}
											onclick={() => (orphansOpen = !orphansOpen)}
										>
											{orphansOpen ? 'Hide' : 'Review'}
										</Button>
										<Button
											size="sm"
											variant="ghost"
											class="h-7 px-2 text-xs"
											onclick={() => (orphansDismissedFor = documentId ?? '')}
										>
											Dismiss
										</Button>
									</div>
								</div>
								{#if orphansOpen}
									<ul class="mt-2 max-h-64 divide-y overflow-y-auto border-t">
										{#each orphanedFields as field (field.path)}
											<li class="flex items-start justify-between gap-3 py-2">
												<div class="min-w-0">
													<div class="text-foreground font-mono break-all">{field.path}</div>
													<div class="truncate font-mono" title={JSON.stringify(field.value)}>
														{JSON.stringify(field.value)}
													</div>
												</div>
												<Button
													size="sm"
													variant="outline"
													class="h-7 shrink-0 px-2 text-xs"
													onclick={() => removeOrphanedField(field)}
												>
													Remove
												</Button>
											</li>
										{/each}
									</ul>
									{#if orphanedFields.length > 1}
										<Button
											size="sm"
											variant="outline"
											class="mt-2 h-7 px-2 text-xs"
											onclick={cleanupAllOrphanedFields}
										>
											Remove all {orphanedFields.length}
										</Button>
									{/if}
								{/if}
							</div>
						{/if}

						{#snippet topField(field: Field)}
							<!-- A hidden field renders nothing, but its wrapper would still take a
								     slot in the spacing, so a run of them leaves a gap. -->
							{#if isFieldVisible(field, viewData, viewData)}
								<div
									data-field-name={field.name}
									class="rounded-md transition-all duration-300 {focusedFieldName === field.name
										? 'ring-primary/40 ring-2 ring-offset-2'
										: ''}"
								>
									<SchemaField
										bind:this={schemaFields[field.name]}
										{field}
										value={viewData[field.name]}
										documentData={viewData}
										onUpdate={(newValue) => {
											if (isViewingPublished) return;
											documentData = { ...documentData, [field.name]: newValue };
											hasUnsavedChanges = true;
										}}
										{onOpenReference}
										schemaType={effectiveType}
										readonly={isReadOnly ||
											isViewingPublished ||
											isPreviewingVersion ||
											isFieldReadonly(field.name)}
										organizationId={fullDocument?._meta?.organizationId}
									/>
								</div>
							{/if}
						{/snippet}
						<!-- Dynamic Schema Fields -->
						<svelte:boundary
							onerror={(error) =>
								cmsLogger.error('[DocumentEditor]', 'Error in editor content:', error)}
						>
							<!-- Keyed by name, never by position: `schemaFields` finds each field's
							     component by name, and a slot reused for another field on a tab
							     switch would be validated with the old field's value. -->
							{#each layoutFields( schema.fields.filter((f) => fieldInGroup(f, activeGroup) && !hiddenFieldNames.has(f.name)), schema.fieldsets ) as item (item.kind === 'field' ? `field:${item.field.name}` : `fieldset:${item.fieldset.name}`)}
								{#if item.kind === 'field'}
									{@render topField(item.field)}
								{:else if item.fields.some((f) => isFieldVisible(f, viewData, viewData))}
									<FieldsetSection
										fieldset={item.fieldset}
										filled={filledCount(item.fields, viewData)}
									>
										{#each item.fields as f (f.name)}
											{@render topField(f)}
										{/each}
									</FieldsetSection>
								{/if}
							{/each}

							{#snippet failed(error, reset)}
								<div
									class="border-destructive/30 bg-destructive/5 rounded-md border p-4 text-center"
								>
									<p class="text-destructive font-medium">Document editor encountered an error</p>
									<p class="text-muted-foreground mt-1 text-sm">
										{error instanceof Error ? error.message : 'Unknown error'}
									</p>
									<button
										class="bg-primary text-primary-foreground mt-3 rounded px-4 py-2 text-sm"
										onclick={reset}
									>
										Reload editor
									</button>
								</div>
							{/snippet}
						</svelte:boundary>
					{:else}
						<div class="border-muted-foreground/30 rounded-md border border-dashed p-4">
							<p class="text-muted-foreground text-center text-sm">
								No schema found for document type: {effectiveType}
							</p>
						</div>
					{/if}
				</div>
			</div>
		</div>

		<!-- Preview iframe (presentation mode only) -->
		{#if presentationMode}
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<!-- Drag handle -->
			<!-- Also the visible line between the fields and the preview, top to bottom,
			     so the tabs and the preview's toolbar read as two panes, not one row. -->
			<div
				role="separator"
				aria-orientation="vertical"
				class="border-border hover:bg-primary/20 active:bg-primary/30 w-1 shrink-0 cursor-ew-resize border-l transition-colors"
				onmousedown={startResize}
			></div>
			<!-- min-w-0: a flex item won't shrink below its content by default, and the
			     preview's toolbar and page made this column wider than the space beside
			     the fields, running it off the right edge of the window. The pane is its
			     own surface, a grey canvas toolbar and all, set apart from the form. -->
			<div class="bg-muted/60 flex min-h-0 min-w-0 flex-1 flex-col">
				{#if iframeUrl}
					<!-- Preview toolbar -->
					<div
						class="border-border flex h-10 shrink-0 items-center gap-1 overflow-hidden border-b px-2 sm:h-12"
					>
						<!-- Names the pane, so its controls aren't read as more editor tabs. -->
						<span
							class="text-muted-foreground flex shrink-0 items-center gap-1.5 px-1.5 text-[11px] font-medium tracking-wider uppercase"
						>
							<Monitor class="h-3.5 w-3.5" />
							Preview
						</span>
						<div class="bg-border mx-1 h-4 w-px shrink-0" aria-hidden="true"></div>
						<!-- Click-to-edit toggle. Shown once the page says it supports it
						     (`aphex:ready` from the visual-editing overlay): on a page without
						     the overlay the switch could only ever do nothing. -->
						{#if previewReady}
							<button
								onclick={() => {
									previewEditMode = !previewEditMode;
									iframeRef?.contentWindow?.postMessage(
										{ type: 'aphex:edit-mode', enabled: previewEditMode },
										'*'
									);
								}}
								class="hover:bg-background flex shrink-0 cursor-pointer items-center gap-1.5 rounded px-2 py-1 transition-colors"
								title={previewEditMode
									? 'On: click something in the preview to jump to its field'
									: 'Off: the preview behaves like the live page'}
								aria-pressed={previewEditMode}
							>
								<!-- Toggle pill -->
								<div
									class="relative h-[14px] w-6 rounded-full transition-colors {previewEditMode
										? 'bg-primary'
										: 'bg-muted-foreground/30'}"
								>
									<div
										class="absolute top-[2px] h-[10px] w-[10px] rounded-full bg-white shadow transition-all {previewEditMode
											? 'left-[12px]'
											: 'left-[2px]'}"
									></div>
								</div>
								<span
									class="text-[11px] font-medium tracking-wide whitespace-nowrap {previewEditMode
										? 'text-foreground'
										: 'text-muted-foreground'}">Click to edit</span
								>
							</button>
						{/if}

						<!-- Refresh -->
						<button
							onclick={refreshPreview}
							class="hover:bg-background text-muted-foreground hover:text-foreground shrink-0 cursor-pointer rounded p-1.5 transition-colors"
							title="Refresh preview"
						>
							<RefreshCw class="h-3.5 w-3.5" />
						</button>

						<!-- URL bar: the first thing to go when the pane is narrow, so the
						     controls after it are never pushed out of view. -->
						{#if paneWidth === 0 || paneWidth >= 760}
							<div class="bg-background/70 mx-1 min-w-0 flex-1 rounded px-2.5 py-1">
								<span class="text-muted-foreground block truncate text-center font-mono text-[11px]"
									>{iframeUrl}</span
								>
							</div>
						{:else}
							<div class="flex-1"></div>
						{/if}

						{#if !compactToolbar}
							<!-- Viewport switcher -->
							<div class="bg-foreground/5 flex shrink-0 items-center gap-0.5 rounded p-0.5">
								{#each [{ v: 'desktop', Icon: Monitor, label: 'Desktop' }, { v: 'tablet', Icon: Tablet, label: 'Tablet' }, { v: 'mobile', Icon: Smartphone, label: 'Mobile' }] as { v, Icon, label } (v)}
									<button
										onclick={() => (previewViewport = v as typeof previewViewport)}
										class="cursor-pointer rounded p-1 transition-colors {previewViewport === v
											? 'bg-background text-foreground shadow-sm'
											: 'text-muted-foreground hover:text-foreground'}"
										title={label}
										aria-pressed={previewViewport === v}
									>
										<Icon class="h-3.5 w-3.5" />
									</button>
								{/each}
							</div>
						{/if}

						<!-- Fit: the whole page scaled to the pane (desktop only; the device
						     sizes are already fixed widths). -->
						{#if previewViewport === 'desktop'}
							<button
								onclick={() => (previewFit = !previewFit)}
								class="ml-1 shrink-0 cursor-pointer rounded px-1.5 py-1 text-[11px] font-medium transition-colors {previewFit
									? 'bg-background text-foreground shadow-sm'
									: 'text-muted-foreground hover:text-foreground hover:bg-background'}"
								title={previewFit ? 'Show at actual size' : 'Fit the page to the pane'}
								aria-pressed={previewFit}
							>
								Fit
							</button>
						{/if}

						{#if !compactToolbar}
							<!-- Zoom -->
							<div class="ml-1 flex shrink-0 items-center gap-0.5">
								<button
									onclick={() => zoomBy(-0.1)}
									disabled={shownZoom <= 0.25}
									class="hover:bg-background text-muted-foreground hover:text-foreground cursor-pointer rounded p-1.5 transition-colors disabled:cursor-default disabled:opacity-40"
									title="Zoom out"
								>
									<ZoomOut class="h-3.5 w-3.5" />
								</button>
								<button
									onclick={() => {
										previewFit = false;
										previewZoom = 1;
									}}
									class="text-muted-foreground hover:text-foreground w-9 cursor-pointer text-center font-mono text-[11px] tabular-nums transition-colors"
									title="Actual size"
								>
									{Math.round(shownZoom * 100)}%
								</button>
								<button
									onclick={() => zoomBy(0.1)}
									disabled={shownZoom >= 1.5}
									class="hover:bg-background text-muted-foreground hover:text-foreground cursor-pointer rounded p-1.5 transition-colors disabled:cursor-default disabled:opacity-40"
									title="Zoom in"
								>
									<ZoomIn class="h-3.5 w-3.5" />
								</button>
							</div>

							<!-- Open in new tab -->
							<button
								onclick={openPreviewInNewTab}
								class="hover:bg-background text-muted-foreground hover:text-foreground cursor-pointer rounded p-1.5 transition-colors"
								title="Open in new tab"
							>
								<ExternalLink class="h-3.5 w-3.5" />
							</button>
						{:else}
							<!-- A narrow pane keeps Click to edit, refresh and Fit in view and folds the
							     rest in here, rather than pushing it off the edge. -->
							<DropdownMenu.Root>
								<DropdownMenu.Trigger>
									{#snippet child({ props })}
										<button
											{...props}
											class="hover:bg-background text-muted-foreground hover:text-foreground ml-auto shrink-0 cursor-pointer rounded p-1.5 transition-colors"
											title="More preview options"
										>
											<Ellipsis class="h-3.5 w-3.5" />
										</button>
									{/snippet}
								</DropdownMenu.Trigger>
								<DropdownMenu.Content align="end">
									<DropdownMenu.Label>Size</DropdownMenu.Label>
									{#each [{ v: 'desktop', Icon: Monitor, label: 'Desktop' }, { v: 'tablet', Icon: Tablet, label: 'Tablet' }, { v: 'mobile', Icon: Smartphone, label: 'Mobile' }] as { v, Icon, label } (v)}
										<DropdownMenu.Item
											onclick={() => (previewViewport = v as typeof previewViewport)}
										>
											<Icon class="mr-2 h-4 w-4" />
											{label}{#if previewViewport === v}<span
													class="text-muted-foreground ml-auto text-xs">On</span
												>{/if}
										</DropdownMenu.Item>
									{/each}
									<DropdownMenu.Separator />
									<DropdownMenu.Label>Zoom · {Math.round(shownZoom * 100)}%</DropdownMenu.Label>
									<DropdownMenu.Item disabled={shownZoom >= 1.5} onclick={() => zoomBy(0.1)}>
										<ZoomIn class="mr-2 h-4 w-4" />
										Zoom in
									</DropdownMenu.Item>
									<DropdownMenu.Item disabled={shownZoom <= 0.25} onclick={() => zoomBy(-0.1)}>
										<ZoomOut class="mr-2 h-4 w-4" />
										Zoom out
									</DropdownMenu.Item>
									<DropdownMenu.Item
										onclick={() => {
											previewFit = false;
											previewZoom = 1;
										}}
									>
										Actual size
									</DropdownMenu.Item>
									<DropdownMenu.Separator />
									<DropdownMenu.Item onclick={openPreviewInNewTab}>
										<ExternalLink class="mr-2 h-4 w-4" />
										Open in new tab
									</DropdownMenu.Item>
								</DropdownMenu.Content>
							</DropdownMenu.Root>
						{/if}
					</div>

					<!-- `safe center`: centre the frame when it fits, but align to start when
					     it's wider than the container (zoomed in) so you can scroll to the
					     overflow — plain `justify-center` makes the left side unreachable. -->
					<div
						class="relative flex min-h-0 flex-1 [justify-content:safe_center] {previewViewport ===
						'desktop'
							? 'overflow-hidden'
							: 'overflow-auto p-4'}"
						bind:clientWidth={paneWidth}
						bind:clientHeight={paneHeight}
					>
						<div
							class={fitting
								? 'shrink-0'
								: previewViewport === 'desktop'
									? 'h-full w-full'
									: 'bg-background h-full shrink-0 overflow-hidden rounded-xl border shadow-sm'}
							style={frameStyle}
						>
							<iframe
								bind:this={iframeRef}
								data-tour="preview"
								src={iframeUrl}
								class="h-full w-full border-none"
								title="Page preview"
							></iframe>
						</div>
						{#if isResizing}
							<div class="absolute inset-0"></div>
						{/if}
					</div>
				{:else}
					<div class="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
						<Monitor class="text-muted-foreground/30 h-10 w-10" />
						<p class="text-muted-foreground text-sm">No preview URL yet.</p>
						<p class="text-muted-foreground/50 text-xs">
							Fill in the required fields to enable preview.
						</p>
					</div>
				{/if}
			</div>
		{/if}
	</div>

	<!-- Sanity-style bottom bar -->
	{#if documentId && !hideActionBar}
		<div class="border-rule bg-background relative z-50 border-t px-4 py-2.5 sm:p-4">
			{#if isPreviewingVersion && activePreview}
				<!-- Version preview footer -->
				<div class="flex items-center justify-between">
					<p class="text-muted-foreground text-sm">
						Revision from {formatDate(activePreview.createdAt || Date.now(), {
							month: 'short',
							day: 'numeric',
							hour: 'numeric',
							minute: '2-digit'
						})}
					</p>
					<Button
						size="sm"
						onclick={async () => {
							if (!documentId || !activePreview) return;
							try {
								await documents.restoreVersion(documentId, activePreview.versionNumber, {
									expectedRevision: fullDocument?._meta?.revision as number | undefined
								});
								const docRes = await documents.getById(documentId);
								if (docRes.success && docRes.data) {
									const doc = docRes.data as Record<string, any>;
									fullDocument = doc;
									const newData: Record<string, any> = {};
									if (schema) {
										for (const field of schema.fields) {
											if (doc[field.name] !== undefined) {
												newData[field.name] = doc[field.name];
											}
										}
									}
									documentData = newData;
									hasUnsavedChanges = false;
									lastSaved = new Date();
								}
								previewingVersion = null;
								perspective = 'draft';
								publishedData = null;
								toast.success('Revision restored');
								if (onRestored && documentId) {
									onRestored(documentId);
								}
							} catch (err) {
								if (err instanceof ApiError && err.status === 409) {
									toast.error(
										'This document was changed elsewhere. Reload to see the latest version.'
									);
								} else {
									toast.error('Failed to restore revision');
								}
							}
						}}
					>
						Restore
					</Button>
				</div>
			{:else if isViewingPublished}
				<!-- Published view footer -->
				<div class="flex items-center justify-between">
					<p class="text-muted-foreground text-sm">
						{#if fullDocument?._meta?.status === 'unpublished'}
							{labels.unpublished}
						{:else}
							{labels.published} on {fullDocument?._meta?.publishedAt
								? formatDate(fullDocument._meta.publishedAt, {
										month: 'short',
										day: 'numeric',
										year: 'numeric',
										hour: 'numeric',
										minute: '2-digit'
									})
								: 'Unknown'}
						{/if}
					</p>
					<div class="flex items-center gap-2">
						{#if documentId && canScheduleNow}
							<Button
								variant="ghost"
								size="icon"
								disabled={!canScheduleActionNow}
								onclick={() => (showScheduleDialog = true)}
								class="h-8 w-8 {canScheduleActionNow ? 'cursor-pointer' : ''} {nextSchedule
									? 'text-primary'
									: ''}"
								title={!canScheduleActionNow
									? 'Nothing to publish — make a change first'
									: nextSchedule
										? 'Reschedule'
										: scheduleAction === 'publish'
											? 'Schedule publish'
											: 'Schedule unpublish'}
							>
								<CalendarClock class="h-4 w-4" />
							</Button>
						{/if}
						{#if fullDocument?._meta?.status === 'unpublished'}
							{#if canPublishDoc}
								<Button size="sm" onclick={publishDocument} disabled={saving} data-tour="publish"
									>{labels.publish}</Button
								>
							{/if}
						{:else if canUnpublishDoc}
							<Button size="sm" variant="secondary" onclick={unpublishDocument} disabled={saving}>
								{labels.unpublish}
							</Button>
						{/if}
					</div>
				</div>
			{:else if statusOnly}
				<!-- `publishing.controls: 'status'`: a record that's live once saved, so the
				     bar says whether it's saved and offers Save, not publishing. -->
				<div class="flex items-center justify-between gap-3">
					<p class="text-muted-foreground min-w-0 text-sm" aria-live="polite">
						{#if saving}
							Saving…
						{:else if hasUnsavedChanges}
							Unsaved changes
						{:else if hasUnpublishedContent && hasValidationErrors}
							Saved as a draft.
							<button
								type="button"
								class="text-foreground cursor-pointer underline underline-offset-2"
								onclick={revealValidationErrors}
							>
								{attentionLabel}
							</button>
							to apply it.
						{:else if hasUnpublishedContent}
							Saved as a draft.
						{:else}
							{savedAgoText ?? 'Saved'}
						{/if}
					</p>
					<div class="flex shrink-0 items-center gap-2">
						{#if canWriteCurrentDoc}
							<Button
								size="sm"
								class="cursor-pointer"
								variant={hasUnsavedChanges ? 'default' : 'secondary'}
								disabled={!hasUnsavedChanges || saving}
								onclick={() => saveDocument()}
							>
								{hasUnsavedChanges ? 'Save' : 'Saved'}
							</Button>
						{:else if isViewingReadOnly}
							<Badge variant="secondary" class="text-xs">Read only</Badge>
						{/if}
						{#if canDelete && !schema?.singleton}
							<Button
								variant="ghost"
								size="icon"
								class="text-muted-foreground hover:text-destructive h-8 w-8"
								onclick={deleteDocument}
								title="Delete document"
							>
								<Trash2 class="h-4 w-4" />
							</Button>
						{/if}
					</div>
				</div>
			{:else}
				<div class="flex items-center justify-between">
					<!-- Left: Transient publish confirmation (save/unsaved now shown in header) -->
					<div class="flex items-center gap-2">
						{#if publishSuccess && now - publishSuccess.getTime() < 3000}
							<Badge variant="default">{labels.justPublished}</Badge>
						{:else if canPublishDoc && !isViewingPublished && hasUnpublishedContent && hasValidationErrors}
							<!-- Publish is greyed out below; this says why, and shows where. -->
							<button
								type="button"
								class="text-muted-foreground hover:text-foreground cursor-pointer text-sm underline underline-offset-2"
								onclick={revealValidationErrors}
							>
								{attentionLabel}
							</button>
						{:else}
							<!-- On a phone the header has no room for the save state, so it's here. -->
							<span
								class="text-muted-foreground inline-flex items-center gap-1.5 text-[10px] font-medium tracking-wider whitespace-nowrap uppercase sm:hidden"
								aria-live="polite"
							>
								{#if !fullDocument?._meta?.publishedHash && fullDocument?._meta?.status !== 'unpublished'}
									<span>Draft</span>
									<span aria-hidden="true">·</span>
								{/if}
								{#if saving}
									<span class="bg-muted-foreground/60 h-1.5 w-1.5 animate-pulse rounded-full"
									></span>
									Saving
								{:else if hasUnsavedChanges}
									Unsaved
								{:else if savedAgoText}
									Auto-saved
								{/if}
							</span>
						{/if}
					</div>

					<!-- Right: Publish button + horizontal three dots menu -->
					<div class="flex items-center gap-2">
						{#if documentId && canScheduleNow}
							<Button
								variant="ghost"
								size="icon"
								disabled={!canScheduleActionNow}
								onclick={() => (showScheduleDialog = true)}
								class="h-8 w-8 {canScheduleActionNow ? 'cursor-pointer' : ''} {nextSchedule
									? 'text-primary'
									: ''}"
								title={!canScheduleActionNow
									? 'Nothing to publish — make a change first'
									: nextSchedule
										? 'Reschedule'
										: 'Schedule publish'}
							>
								<CalendarClock class="h-4 w-4" />
							</Button>
						{/if}
						{#if canPublishDoc && !isViewingPublished}
							<Button
								data-tour="publish"
								onclick={publishDocument}
								disabled={!canPublish}
								size="sm"
								variant={canPublish ? 'default' : 'secondary'}
								class="cursor-pointer"
							>
								{#if saving}
									{labels.publishing}
								{:else if isUnpublished}
									{labels.publish}
								{:else if !hasUnpublishedContent}
									{labels.upToDate}
								{:else}
									{labels.publishChanges}
								{/if}
							</Button>
						{:else if isViewingReadOnly}
							<Badge variant="secondary" class="text-xs">Read only</Badge>
						{/if}

						{#if canDelete && !schema?.singleton}
							<Button
								variant="ghost"
								size="icon"
								class="text-muted-foreground hover:text-destructive h-8 w-8"
								onclick={deleteDocument}
								title="Delete document"
							>
								<Trash2 class="h-4 w-4" />
							</Button>
						{/if}
					</div>
				</div>
			{/if}
		</div>
	{/if}

	<!-- Version History Panel -->
	{#if showVersionHistory && documentId}
		<div class="absolute inset-0 z-50 flex">
			<!-- Backdrop -->
			<button
				class="flex-1 bg-black/30"
				onclick={() => {
					showVersionHistory = false;
					previewingVersion = null;
				}}
				aria-label="Close version history"
			></button>
			<!-- Panel -->
			<div class="bg-background border-rule flex w-80 flex-col border-l shadow-lg">
				<div class="border-rule flex items-center justify-between border-b px-4 py-3">
					<h3 class="text-sm font-medium">Version History</h3>
					<button
						class="hover:bg-muted rounded p-1 transition-colors"
						onclick={() => {
							showVersionHistory = false;
							previewingVersion = null;
						}}
						aria-label="Close version history"
					>
						<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path
								stroke-linecap="round"
								stroke-linejoin="round"
								stroke-width="2"
								d="M6 18L18 6M6 6l12 12"
							/>
						</svg>
					</button>
				</div>
				<div class="flex-1 overflow-auto">
					{#if versionsLoading && versionsList.length === 0}
						<div class="p-4 text-center">
							<span class="text-muted-foreground text-sm">Loading versions...</span>
						</div>
					{:else if versionsError}
						<div class="p-4 text-center">
							<span class="text-destructive text-sm">Failed to load versions</span>
						</div>
					{:else if versionsList.length > 0}
						<div class="divide-y">
							{#each versionsList as version}
								<button
									class="hover:bg-muted w-full space-y-1 px-4 py-3 text-left transition-colors {previewingVersion?.versionNumber ===
									version.versionNumber
										? 'bg-muted border-l-primary border-l-2'
										: ''}"
									onclick={async () => {
										try {
											const res = await documents.getVersion(documentId, version.versionNumber);
											if (res.success && res.data) {
												previewingVersion = {
													versionNumber: version.versionNumber,
													data: res.data.data ?? {},
													eventType: version.eventType
												};
											}
										} catch {
											toast.error('Failed to load version');
										}
									}}
								>
									<div class="flex items-center gap-2">
										<span class="text-xs font-medium">v{version.versionNumber}</span>
										<Badge
											variant={version.eventType === 'publish'
												? 'default'
												: version.eventType === 'restore'
													? 'outline'
													: 'secondary'}
											class="text-[10px]"
										>
											{version.eventType}
										</Badge>
									</div>
									<p class="text-muted-foreground text-[11px]">
										{formatDate(version.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}
									</p>
								</button>
							{/each}
						</div>
					{:else}
						<div class="p-4 text-center">
							<span class="text-muted-foreground text-sm">No versions yet</span>
						</div>
					{/if}
				</div>
			</div>
		</div>
	{/if}

	<!-- Inspect Modal -->
	{#if documentId}
		<ScheduleDialog
			bind:open={showScheduleDialog}
			{documentId}
			action={scheduleAction}
			onScheduled={onScheduleCreated}
		/>
	{/if}

	{#if showUsedBy && documentId}
		<UsedByDialog
			{documentId}
			{schemas}
			title={getPreviewTitle()}
			onClose={() => (showUsedBy = false)}
			onOpen={onOpenReference}
		/>
	{/if}

	{#if showInspect}
		<div class="absolute inset-0 z-50 flex items-center justify-center bg-black/50">
			<div
				class="bg-background border-rule mx-4 flex h-[80%] w-full max-w-3xl flex-col rounded-lg border shadow-xl"
			>
				<!-- Modal header -->
				<div class="flex items-center justify-between border-b px-4 py-3">
					<div>
						<h3 class="text-sm font-semibold">Inspecting <em>{getPreviewTitle()}</em></h3>
					</div>
					<Button
						variant="ghost"
						class="hover:bg-muted rounded p-1 transition-colors"
						onclick={() => (showInspect = false)}
					>
						<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path
								stroke-linecap="round"
								stroke-linejoin="round"
								stroke-width="2"
								d="M6 18L18 6M6 6l12 12"
							/>
						</svg>
					</Button>
				</div>

				<!-- Tabs -->
				<div class="flex items-center justify-between border-b">
					<div class="flex">
						<button
							class="px-4 py-2 text-sm font-medium transition-colors {inspectTab === 'parsed'
								? 'border-primary text-foreground border-b-2'
								: 'text-muted-foreground hover:text-foreground'}"
							onclick={() => (inspectTab = 'parsed')}
						>
							Parsed
						</button>
						<button
							class="px-4 py-2 text-sm font-medium transition-colors {inspectTab === 'raw'
								? 'border-primary text-foreground border-b-2'
								: 'text-muted-foreground hover:text-foreground'}"
							onclick={() => (inspectTab = 'raw')}
						>
							Raw JSON
						</button>
					</div>
					<div class="flex gap-1 pr-2">
						<button
							class="rounded px-2 py-1 text-xs font-medium transition-colors {inspectPerspective ===
							'draft'
								? 'bg-muted text-foreground'
								: 'text-muted-foreground hover:text-foreground'}"
							onclick={() => (inspectPerspective = 'draft')}
						>
							Draft
						</button>
						<button
							class="rounded px-2 py-1 text-xs font-medium transition-colors {inspectPerspective ===
							'published'
								? 'bg-muted text-foreground'
								: 'text-muted-foreground hover:text-foreground'}"
							onclick={() => (inspectPerspective = 'published')}
						>
							Published
						</button>
					</div>
				</div>

				<!-- Content -->
				<div class="flex-1 overflow-auto p-4 font-mono text-sm">
					{#if inspectPerspective === 'published' && !publishedData}
						<p class="text-muted-foreground text-sm">No published data available.</p>
					{:else}
						{@const inspectData =
							inspectPerspective === 'published' && publishedData
								? { id: documentId, _meta: fullDocument?._meta, ...publishedData }
								: { id: documentId, _meta: fullDocument?._meta, ...documentData }}
						{#if inspectTab === 'raw'}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
							<pre
								class="text-xs break-all whitespace-pre-wrap select-text"
								tabindex="0"
								onkeydown={(e) => {
									if ((e.metaKey || e.ctrlKey) && e.key === 'a') {
										e.preventDefault();
										e.stopPropagation();
										const sel = window.getSelection();
										const range = document.createRange();
										range.selectNodeContents(e.currentTarget);
										sel?.removeAllRanges();
										sel?.addRange(range);
									}
								}}>{@html syntaxHighlightJson(JSON.stringify(inspectData, null, 2))}</pre>
						{:else}
							{@render parsedValue(null, inspectData, 0)}
						{/if}
					{/if}
				</div>
			</div>
		</div>
	{/if}
</div>

{#snippet parsedValue(key: string | null, val: any, depth: number)}
	{#if val && typeof val === 'object'}
		<details class="my-0.5" open={depth < 2}>
			<summary class="cursor-pointer text-xs leading-relaxed">
				{#if key !== null}
					{#if typeof key === 'number' || /^\d+$/.test(String(key))}
						<span class="text-purple-400">{key}:</span>
					{:else}
						<span class="text-blue-400">{key}:</span>
					{/if}
				{/if}
				{#if Array.isArray(val)}
					<span class="text-muted-foreground"
						>[...] {val.length} {val.length === 1 ? 'item' : 'items'}</span
					>
				{:else}
					<span class="text-muted-foreground"
						>&#123;...&#125; {Object.keys(val).length}
						{Object.keys(val).length === 1 ? 'property' : 'properties'}</span
					>
				{/if}
			</summary>
			<div class="border-rule/50 ml-4 border-l pl-3">
				{#if Array.isArray(val)}
					{#each val as item, i}
						{@render parsedValue(String(i), item, depth + 1)}
					{/each}
				{:else}
					{#each Object.entries(val) as [k, v]}
						{@render parsedValue(k, v, depth + 1)}
					{/each}
				{/if}
			</div>
		</details>
	{:else}
		<div class="my-0.5 text-xs leading-relaxed">
			{#if key !== null}
				<span class="text-blue-400">{key}:</span>
			{/if}
			{#if typeof val === 'string'}
				<span class="text-yellow-500">{val}</span>
			{:else if typeof val === 'number'}
				<span class="text-green-400">{val}</span>
			{:else if typeof val === 'boolean'}
				<span class="text-orange-400">{val}</span>
			{:else if val === null || val === undefined}
				<span class="text-red-400">null</span>
			{:else}
				<span class="text-muted-foreground">{JSON.stringify(val)}</span>
			{/if}
		</div>
	{/if}
{/snippet}
