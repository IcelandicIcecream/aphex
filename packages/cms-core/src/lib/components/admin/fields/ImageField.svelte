<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Button } from '@aphexcms/ui/shadcn/button';
	import {
		Upload,
		Image as ImageIcon,
		FileImage,
		Download,
		Copy,
		CircleX,
		Crosshair,
		Plus
	} from '@lucide/svelte';
	import type { FocalPoint, ImageValue } from '../../../types/asset';
	import { announceAssetChange } from '../../../preview/asset-changes';
	import type { ImageField as ImageFieldType } from '../../../types/schemas';
	import { assets } from '../../../api/assets';
	import { ApiError } from '../../../api/client';
	import { toast } from 'svelte-sonner';
	import {
		DropdownMenu,
		DropdownMenuTrigger,
		DropdownMenuContent,
		DropdownMenuItem,
		DropdownMenuSeparator,
		DropdownMenuGroup
	} from '@aphexcms/ui/shadcn/dropdown-menu';
	import { Ellipsis } from '@lucide/svelte';
	import elementEvents from '../../../utils/element-events';
	import { copyUrlToClipboard, downloadFile } from '../../../utils/asset-actions';
	import AssetBrowserModal from '../AssetBrowserModal.svelte';
	import FocalPointDialog from '../FocalPointDialog.svelte';
	import { Input } from '@aphexcms/ui/shadcn/input';
	import { usePermissions } from '../../../permissions-context.svelte';
	import AssetImage from '../AssetImage.svelte';
	import {
		acceptedFileTypesInputValue,
		effectiveFileType,
		isAcceptedFileType,
		normalizeAcceptedFileTypes
	} from '../../../utils/file-accept';

	interface Props {
		field: ImageFieldType;
		value: ImageValue | null;
		validationClasses?: string;
		onUpdate: (value: ImageValue | null) => void;
		schemaType?: string;
		fieldPath?: string;
		readonly?: boolean;
		compact?: boolean; // Compact mode for arrays
		arrayItem?: boolean; // Minimal row mode for array DnD — just thumbnail + name, no controls
		organizationId?: string; // Document's organization ID for asset uploads
	}

	let {
		field,
		value,
		onUpdate,
		validationClasses,
		schemaType,
		fieldPath,
		readonly = false,
		compact = false,
		arrayItem = false,
		organizationId
	}: Props = $props();

	// Treat the field as read-only when the explicit prop is set OR the user
	// lacks asset.upload — both paths land the user at the same UX.
	const perms = usePermissions();
	const isReadOnly = $derived(readonly || !perms.can('asset.upload'));

	// Component state
	let isDragging = $state(false);
	// Drag-counter to defeat the dragleave/dragenter flicker: every child
	// element the cursor crosses fires `dragleave` on the parent immediately
	// followed by `dragenter`, so a naive `dragover → true / dragleave → false`
	// flickers `isDragging` rapidly. Counting enters/leaves and only resetting
	// at zero gives stable highlight state.
	let dragDepth = 0;
	let isUploading = $state(false);
	let uploadError = $state<string | null>(null);
	let fileInputRef: HTMLInputElement;
	let showAssetBrowser = $state(false);
	const acceptedFileTypes = $derived(normalizeAcceptedFileTypes(field.accept ?? 'image/*'));
	const acceptString = $derived(acceptedFileTypesInputValue(acceptedFileTypes));

	// Upload file to server
	async function uploadFile(file: File): Promise<ImageValue | null> {
		isUploading = true;
		uploadError = null;

		try {
			const formData = new FormData();
			formData.append('file', file);

			// Add document's organization ID so asset belongs to document's org
			if (organizationId) formData.append('organizationId', organizationId);

			// Add field metadata for privacy checking
			if (schemaType) formData.append('schemaType', schemaType);
			if (fieldPath) formData.append('fieldPath', fieldPath);
			formData.append('allowedMimeTypes', JSON.stringify(acceptedFileTypes));

			const result = await assets.upload(formData);

			if (!result.success) {
				throw new Error(result.error || 'Upload failed');
			}

			// Extract asset from response
			const asset = result.data;

			// Return Sanity-style image value
			return {
				_type: 'image',
				asset: {
					_type: 'reference',
					_ref: asset!.id
				}
			};
		} catch (error) {
			uploadError = error instanceof Error ? error.message : 'Upload failed';
			return null;
		} finally {
			isUploading = false;
		}
	}

	// Handle file selection
	async function handleFileSelect(files: FileList | null) {
		if (isReadOnly || !files || files.length === 0) return;

		const file = files[0]!;
		// Browsers that can't decode HEIC report an empty `type`; see `effectiveFileType`.
		const mimeType = effectiveFileType(file.name, file.type);
		if (!isAcceptedFileType(file.name, mimeType, acceptedFileTypes)) {
			uploadError = `File type "${mimeType || file.name}" is not allowed`;
			return;
		}

		const imageValue = await uploadFile(file);
		if (imageValue) {
			onUpdate(imageValue);
		}
	}

	// Drag and drop handlers
	function handleDragEnter(event: DragEvent) {
		if (isReadOnly) return;
		event.preventDefault();
		dragDepth++;
		isDragging = true;
	}

	function handleDragOver(event: DragEvent) {
		if (isReadOnly) return;
		event.preventDefault(); // required to allow `drop` to fire
	}

	function handleDragLeave(event: DragEvent) {
		if (isReadOnly) return;
		event.preventDefault();
		dragDepth = Math.max(0, dragDepth - 1);
		if (dragDepth === 0) isDragging = false;
	}

	function handleDrop(event: DragEvent) {
		if (isReadOnly) return;
		event.preventDefault();
		dragDepth = 0;
		isDragging = false;
		handleFileSelect(event.dataTransfer?.files || null);
	}

	// File input handlers
	function handleFileInputChange(event: Event) {
		if (isReadOnly) return;
		const target = event.target as HTMLInputElement;
		handleFileSelect(target.files);
	}

	function openFileDialog() {
		if (isReadOnly) return;
		fileInputRef?.click();
	}

	// Remove image
	function removeImage() {
		if (isReadOnly) return;
		onUpdate(null);
		uploadError = null;
	}

	// Asset data state
	let assetData = $state<any>(null);
	let loadingAsset = $state(false);
	let lastAssetId = $state<string | null>(null);

	// Fetch asset details when asset reference changes
	$effect(() => {
		async function loadAsset() {
			const assetId = value?.asset?._ref || null;

			// Only fetch if asset ID has actually changed
			if (assetId !== lastAssetId) {
				lastAssetId = assetId;

				if (assetId) {
					loadingAsset = true;
					try {
						const result = await assets.getById(assetId);
						if (result.success) {
							assetData = result.data;
						} else {
							toast.error('Failed to fetch asset details');
							assetData = null;
						}
					} catch (error) {
						// Reading a document doesn't imply reading assets, so a role
						// with `document.read` alone lands here. That's a permission
						// boundary, not a failure — the field falls back to rendering
						// the reference id, and an error toast would just be wrong.
						if (!(error instanceof ApiError && error.status === 403)) {
							toast.error('Failed to load image asset');
						}
						assetData = null;
					} finally {
						loadingAsset = false;
					}
				} else {
					assetData = null;
					loadingAsset = false;
				}
			}
		}
		loadAsset();
	});

	// Get asset URL for preview
	const previewUrl = $derived(assetData?.url || null);

	// Get display name for the image
	const displayName = $derived(
		assetData?.originalFilename || assetData?.filename || value?.asset?._ref || 'Image'
	);

	// Two layers of alt text:
	//  • Default — stored on the ASSET, shared across every placement. Set it once and
	//    it applies everywhere the image is used.
	//  • Override — stored on THIS image value, for when one spot needs a different
	//    description. Render precedence is `value.alt || asset.alt`.
	// The override is also what carries visual-editing stega.
	let assetAltText = $state('');
	let assetAltTimer: ReturnType<typeof setTimeout> | null = null;
	/** The debounced write still waiting to run, so it can be flushed on teardown. */
	let pendingAltWrite: (() => void) | null = null;

	// Sync the default from the loaded asset record.
	$effect(() => {
		assetAltText = assetData?.alt || '';
	});

	async function writeAssetAlt(assetId: string, alt: string) {
		try {
			// `null`, not `undefined` — undefined is dropped by JSON.stringify and
			// reads on the server as "leave it alone", so clearing the default alt
			// text would silently do nothing.
			await assets.update(assetId, { alt: alt || null });
			announceAssetChange({ id: assetId, alt: alt || null });
		} catch {
			toast.error('Failed to save alt text');
		}
	}

	function updateAssetAlt(newAlt: string) {
		assetAltText = newAlt;

		// Capture the asset id NOW rather than reading `value` when the timer
		// fires. This writes to the ASSET record, which is shared by every
		// placement of the image — so if the field's image is replaced inside the
		// debounce window, a late read would stamp the previous image's alt text
		// onto the new asset, everywhere it appears.
		const assetId = value?.asset?._ref;
		if (!assetId) return;

		if (assetAltTimer) clearTimeout(assetAltTimer);
		const write = () => {
			assetAltTimer = null;
			pendingAltWrite = null;
			void writeAssetAlt(assetId, newAlt);
		};
		pendingAltWrite = write;
		assetAltTimer = setTimeout(write, 800);
	}

	// Flush rather than drop: the field can go away inside the debounce window
	// (closing the asset modal, navigating between documents), and discarding the
	// timer there would silently lose alt text the user watched themselves type.
	onDestroy(() => {
		if (assetAltTimer) clearTimeout(assetAltTimer);
		pendingAltWrite?.();
	});

	function updateOverrideAlt(newAlt: string) {
		if (!value) return;
		onUpdate({ ...value, alt: newAlt || undefined });
	}

	// Whether to reveal the per-placement override input.
	let showOverride = $state(false);
	$effect(() => {
		if (value?.alt) showOverride = true;
	});

	// The focal point: the part of the photo that matters, kept in view wherever
	// the site crops it. Stored on the image, like the default alt text, so it
	// applies everywhere the photo is used. Set in a dialog, for `hotspot: true` fields.
	const focalPoint = $derived<FocalPoint | null>(assetData?.focalPoint ?? null);
	const canSetFocus = $derived(
		field.hotspot === true &&
			!isReadOnly &&
			!!previewUrl &&
			typeof assetData?.mimeType === 'string' &&
			assetData.mimeType.startsWith('image/')
	);
	let showFocalDialog = $state(false);

	/** Saves the point on the image. Throws when it fails, so the dialog stays open. */
	async function saveFocalPoint(point: FocalPoint | null) {
		const assetId = value?.asset?._ref;
		if (!assetId) return;
		const result = await assets.update(assetId, { focalPoint: point }).catch(() => null);
		if (!result?.success) {
			toast.error('Couldn’t save the focal point');
			throw new Error('Focal point not saved');
		}
		// The image may have been replaced while this was saving.
		if (assetData?.id === assetId) assetData = { ...assetData, focalPoint: point };
		announceAssetChange({ id: assetId, focalPoint: point });
	}

	// Download image
	function downloadImage() {
		if (previewUrl) {
			downloadFile(previewUrl, displayName);
		}
	}

	// Copy URL to clipboard
	async function copyUrl() {
		if (previewUrl) {
			await copyUrlToClipboard(previewUrl);
		}
	}
</script>

<!-- Hidden file input -->
<input
	bind:this={fileInputRef}
	type="file"
	accept={acceptString}
	style="display: none"
	onchange={handleFileInputChange}
/>

{#if arrayItem}
	<!-- Minimal row for array items — thumbnail + name only, no controls -->
	{#if value && value.asset}
		<div class="flex items-center gap-3">
			<div
				class="bg-muted flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded"
			>
				{#if loadingAsset}
					<div class="border-primary h-4 w-4 animate-spin rounded-full border-b-2"></div>
				{:else if previewUrl}
					<AssetImage
						src={previewUrl}
						alt={value?.alt || assetData?.alt || displayName}
						mimeType={assetData?.mimeType}
						class="h-full w-full object-cover"
						loading="lazy"
					/>
				{:else}
					<ImageIcon size={18} class="text-muted-foreground" />
				{/if}
			</div>
			<span class="truncate text-sm">{displayName}</span>
		</div>
	{:else}
		<span class="text-muted-foreground text-sm">No image</span>
	{/if}
{:else if compact}
	<!-- Compact mode for arrays -->
	{#if value && value.asset}
		<!-- Compact image row with thumbnail -->
		<div class="border-border flex items-center gap-3 rounded-md border p-2 {validationClasses}">
			<!-- Thumbnail -->
			<div
				class="bg-muted flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded"
			>
				{#if loadingAsset}
					<div class="border-primary h-4 w-4 animate-spin rounded-full border-b-2"></div>
				{:else if previewUrl}
					<AssetImage
						src={previewUrl}
						alt={value?.alt || assetData?.alt || displayName}
						mimeType={assetData?.mimeType}
						class="h-full w-full object-cover"
						loading="lazy"
					/>
				{:else}
					<ImageIcon size={20} class="text-muted-foreground" />
				{/if}
			</div>

			<!-- File name -->
			<div class="flex-1 overflow-hidden">
				<p class="truncate text-sm font-medium">{displayName}</p>
				{#if assetData?.size}
					<p class="text-muted-foreground text-xs">
						{(assetData.size / 1024).toFixed(1)} KB
					</p>
				{/if}
			</div>

			<!-- Options menu -->
			{#if !isReadOnly}
				<DropdownMenu>
					<DropdownMenuTrigger>
						<Button variant="ghost" size="sm" class="h-8 w-8 p-0">
							<Ellipsis size={16} />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" class="!z-[9999]">
						<DropdownMenuGroup>
							<DropdownMenuItem onclick={openFileDialog} disabled={isUploading}>
								<Upload size={16} />
								Upload
							</DropdownMenuItem>
							<DropdownMenuItem
								onclick={() => {
									showAssetBrowser = true;
								}}
								disabled={isUploading}
							>
								<ImageIcon size={16} />
								Replace
							</DropdownMenuItem>
						</DropdownMenuGroup>
						<DropdownMenuSeparator />
						<DropdownMenuItem
							onclick={removeImage}
							disabled={isUploading}
							class="text-destructive focus:text-destructive"
						>
							<CircleX size={16} />
							Remove
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			{/if}
		</div>
	{:else}
		<!-- Compact upload button -->
		<Button
			variant="outline"
			class="w-full justify-start"
			onclick={openFileDialog}
			disabled={isUploading || isReadOnly}
			type="button"
		>
			{#if isUploading}
				<div class="border-primary mr-2 h-4 w-4 animate-spin rounded-full border-b-2"></div>
				Uploading...
			{:else}
				<Upload size={16} class="mr-2" />
				Upload Image
			{/if}
		</Button>
	{/if}
{:else}
	<!-- Full mode (original) -->
	{#if value && value.asset}
		<!-- Image preview with controls -->
		<div class="border-border overflow-hidden rounded-md border {validationClasses}">
			<div class="group relative">
				<!-- Image preview: a fixed height rather than an aspect ratio, so a small
				     or square image (a logo, an icon) isn't stretched into a huge, mostly
				     empty box on a wide panel. -->
				<div class="bg-muted flex items-center justify-center" style="height: 260px;">
					{#if loadingAsset}
						<div class="text-muted-foreground flex flex-col items-center gap-2">
							<div class="border-primary h-8 w-8 animate-spin rounded-full border-b-2"></div>
							<span class="text-sm">Loading image...</span>
						</div>
					{:else if previewUrl && canSetFocus}
						<!-- Sized to the photo itself, so the point sits where it is in the photo,
						     not in the grey box around it. A click opens the editor. -->
						<button
							type="button"
							class="focus-visible:ring-ring relative max-h-full max-w-full cursor-pointer rounded-sm focus-visible:ring-2 focus-visible:outline-none"
							aria-label="Edit the focal point"
							title="Edit the focal point"
							onclick={() => (showFocalDialog = true)}
						>
							<AssetImage
								src={previewUrl}
								alt={value?.alt || assetData?.alt || 'Uploaded image'}
								mimeType={assetData?.mimeType}
								class="block max-h-[260px] max-w-full object-contain"
								loading="lazy"
							/>
							{#if focalPoint}
								<span
									class="pointer-events-none absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow-[0_0_0_1px_rgba(0,0,0,0.35),0_1px_4px_rgba(0,0,0,0.4)]"
									style="left: {focalPoint.x * 100}%; top: {focalPoint.y * 100}%;"
								>
									<Plus size={12} />
								</span>
							{/if}
						</button>
					{:else if previewUrl}
						<AssetImage
							src={previewUrl}
							alt={value?.alt || assetData?.alt || 'Uploaded image'}
							mimeType={assetData?.mimeType}
							class="h-full w-full object-contain"
							loading="lazy"
						/>
					{:else}
						<div class="text-muted-foreground flex flex-col items-center gap-2">
							<ImageIcon size={32} />
							<span class="text-sm">Image: {value.asset._ref}</span>
							<span class="text-xs">Failed to load preview</span>
						</div>
					{/if}
				</div>

				<!-- Overlay controls (hidden for read-only) -->
				{#if !isReadOnly}
					<div class="pointer-events-none absolute inset-2 flex items-start justify-end gap-2">
						<div class="pointer-events-auto">
							<DropdownMenu>
								<DropdownMenuTrigger>
									<Button variant="secondary" size="icon" class="h-8 w-8">
										<Ellipsis size={16} />
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" class="!z-[9999]">
									<DropdownMenuGroup>
										<DropdownMenuItem onclick={openFileDialog} disabled={isUploading}>
											<Upload size={16} />
											Upload
										</DropdownMenuItem>
										<DropdownMenuItem
											onclick={() => {
												showAssetBrowser = true;
											}}
											disabled={isUploading}
										>
											<ImageIcon size={16} />
											Replace
										</DropdownMenuItem>
									</DropdownMenuGroup>
									{#if canSetFocus}
										<DropdownMenuSeparator />
										<DropdownMenuItem onclick={() => (showFocalDialog = true)}>
											<Crosshair size={16} />
											Edit focal point
										</DropdownMenuItem>
									{/if}
									<DropdownMenuSeparator />
									<DropdownMenuGroup>
										<DropdownMenuItem onclick={downloadImage} disabled={!previewUrl}>
											<Download size={16} />
											Download
										</DropdownMenuItem>
										<DropdownMenuItem onclick={copyUrl} disabled={!previewUrl}>
											<Copy size={16} />
											Copy URL
										</DropdownMenuItem>
									</DropdownMenuGroup>
									<DropdownMenuSeparator />
									<DropdownMenuItem
										onclick={removeImage}
										disabled={isUploading}
										class="text-destructive focus:text-destructive"
									>
										<CircleX size={16} />
										Remove
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</div>
					</div>
				{/if}
			</div>

			{#if canSetFocus}
				<div
					class="border-border text-muted-foreground flex items-center justify-between gap-3 border-t px-3 py-2 text-xs"
				>
					<span>
						{focalPoint
							? `Focal point ${Math.round(focalPoint.x * 100)}% across, ${Math.round(focalPoint.y * 100)}% down: kept in view wherever the photo is cropped.`
							: 'No focal point: crops keep the centre.'}
					</span>
					<Button
						variant="outline"
						size="sm"
						class="h-7 shrink-0 text-xs"
						onclick={() => (showFocalDialog = true)}
					>
						<Crosshair size={14} class="mr-1.5" />
						Edit focal point
					</Button>
				</div>
			{/if}

			<!-- Alt text — asset-level default + optional per-placement override -->
			<div class="border-border space-y-2 border-t p-3">
				<div class="space-y-1.5">
					<label class="text-sm font-medium" for="alt-{field.name}">Alt text</label>
					<p class="text-muted-foreground text-xs">
						Describes the image everywhere it's used (accessibility &amp; SEO).
					</p>
					<Input
						id="alt-{field.name}"
						type="text"
						placeholder="Describe this image..."
						value={assetAltText}
						oninput={(e) => updateAssetAlt(e.currentTarget.value)}
						disabled={isReadOnly}
					/>
				</div>

				{#if showOverride}
					<div class="space-y-1.5">
						<div class="flex items-center justify-between">
							<label
								class="text-muted-foreground text-xs font-medium"
								for="alt-override-{field.name}">Override for this placement</label
							>
							{#if !isReadOnly}
								<button
									type="button"
									class="text-muted-foreground hover:text-foreground text-xs underline-offset-2 hover:underline"
									onclick={() => {
										updateOverrideAlt('');
										showOverride = false;
									}}
								>
									Hide
								</button>
							{/if}
						</div>
						<Input
							id="alt-override-{field.name}"
							type="text"
							placeholder={assetAltText || 'Describe this image...'}
							value={value?.alt ?? ''}
							oninput={(e) => updateOverrideAlt(e.currentTarget.value)}
							disabled={isReadOnly}
						/>
					</div>
				{:else if !isReadOnly}
					<button
						type="button"
						class="text-muted-foreground hover:text-foreground text-xs underline-offset-2 hover:underline"
						onclick={() => (showOverride = true)}
					>
						+ Override for this placement
					</button>
				{/if}
			</div>
		</div>
	{:else}
		<!-- Sanity-style upload bar -->
		<div
			class="border-border flex h-12 items-center overflow-hidden rounded-md border transition-colors {validationClasses} {isReadOnly
				? ''
				: isDragging
					? 'border-primary bg-primary/5'
					: ''}"
			use:elementEvents={{
				events: [
					{ name: 'dragenter', handler: handleDragEnter },
					{ name: 'dragover', handler: handleDragOver },
					{ name: 'drop', handler: handleDrop },
					{ name: 'dragleave', handler: handleDragLeave }
				]
			}}
		>
			<!-- Drop zone text -->
			<div class="flex flex-1 items-center gap-2 px-3">
				{#if isUploading}
					<div
						class="border-primary h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"
					></div>
					<span class="text-muted-foreground text-sm">Uploading...</span>
				{:else}
					<FileImage size={16} class="text-muted-foreground" />
					<span class="text-muted-foreground text-sm">
						{isReadOnly ? 'No image' : isDragging ? 'Drop image here' : 'Drag or paste image here'}
					</span>
				{/if}
			</div>

			<!-- Buttons -->
			<div class="flex items-center gap-1 pr-2">
				<button
					onclick={openFileDialog}
					disabled={isUploading || isReadOnly}
					type="button"
					class="text-muted-foreground hover:text-foreground flex items-center gap-1 px-2 py-1 text-sm transition-colors disabled:opacity-50"
				>
					<Upload size={14} />
					Upload
				</button>
				<button
					disabled={isUploading || isReadOnly}
					type="button"
					onclick={() => {
						showAssetBrowser = true;
					}}
					class="text-muted-foreground hover:text-foreground flex items-center gap-1 px-2 py-1 text-sm transition-colors disabled:opacity-50"
				>
					<ImageIcon size={14} />
					Select
				</button>
			</div>
		</div>
	{/if}
{/if}

<!-- Error display -->
{#if uploadError}
	<p class="text-destructive mt-2 text-sm">{uploadError}</p>
{/if}

{#if canSetFocus && previewUrl}
	<FocalPointDialog
		bind:open={showFocalDialog}
		src={previewUrl}
		filename={displayName}
		value={focalPoint}
		onApply={saveFocalPoint}
	/>
{/if}

<!-- Asset Browser Modal -->
<AssetBrowserModal
	bind:open={showAssetBrowser}
	onOpenChange={(v) => (showAssetBrowser = v)}
	assetTypeFilter="image"
	accept={acceptedFileTypes}
	{schemaType}
	{fieldPath}
	onSelect={(asset) => {
		const imageValue: ImageValue = {
			_type: 'image',
			asset: {
				_type: 'reference',
				_ref: asset.id
			}
		};
		onUpdate(imageValue);
	}}
/>
