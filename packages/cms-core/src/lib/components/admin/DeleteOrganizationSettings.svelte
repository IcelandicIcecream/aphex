<script lang="ts">
	/**
	 * Danger-zone card for deleting the active organization. Core-owned. Member
	 * count arrives as a prop (no join); the server re-enforces that only an owner
	 * may delete and refuses to strand members.
	 */
	import { Button } from '@aphexcms/ui/shadcn/button';
	import { Label } from '@aphexcms/ui/shadcn/label';
	import { Input } from '@aphexcms/ui/shadcn/input';
	import * as Card from '@aphexcms/ui/shadcn/card';
	import * as Dialog from '@aphexcms/ui/shadcn/dialog';
	import { toast } from 'svelte-sonner';
	import { navigate } from '../../utils/navigate';
	import { organizations } from '../../api';
	import type { Organization } from '../../types/organization';

	type Props = {
		organization: Organization;
		memberCount: number;
		/** Only owners may delete; the server enforces this too. */
		canDelete: boolean;
	};

	let { organization, memberCount, canDelete }: Props = $props();

	let open = $state(false);
	let confirmation = $state('');
	let isDeleting = $state(false);

	const confirmed = $derived(confirmation.trim() === organization.name);

	function onOpenChange(next: boolean) {
		if (isDeleting) return;
		open = next;
		if (!next) confirmation = '';
	}

	async function deleteOrganization() {
		if (!confirmed || isDeleting) return;

		// Read before navigating. Props read through to the page data, and once the
		// navigation lands on /admin that data has no `organization`, so reading
		// `organization.name` afterwards throws even though the delete worked.
		const { id, name } = organization;
		isDeleting = true;
		try {
			const result = await organizations.remove(id);
			if (!result.success) {
				throw new Error(result.message || result.error || 'Could not delete this workspace');
			}

			// The server moves everyone still signed in onto another workspace, or clears
			// their active one. Reload from the server rather than patching local state —
			// which workspace you land in is its decision, not something to guess at here.
			await navigate('/admin', { refresh: true });
			toast.success(`${name} was deleted`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : 'Could not delete this workspace');
			isDeleting = false;
		}
	}
</script>

<Card.Root class="border-destructive/40">
	<Card.Content class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div class="space-y-1">
			<p class="text-sm font-medium">Delete workspace</p>
			<p class="text-muted-foreground max-w-prose text-sm">
				Permanently deletes <span class="font-medium">{organization.name}</span> along with every document,
				uploaded file, role and invitation in it. This can't be undone.
			</p>
			{#if !canDelete}
				<p class="text-muted-foreground text-sm">Only owners can delete a workspace.</p>
			{/if}
		</div>

		<Button
			variant="destructive"
			class="shrink-0"
			disabled={!canDelete}
			onclick={() => (open = true)}
		>
			Delete workspace
		</Button>
	</Card.Content>
</Card.Root>

<Dialog.Root {open} {onOpenChange}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Delete {organization.name}?</Dialog.Title>
			<Dialog.Description>
				Every document, uploaded file, role and invitation in this workspace is erased, and
				{memberCount === 1 ? 'its member is' : `all ${memberCount} members are`} removed. This is permanent.
			</Dialog.Description>
		</Dialog.Header>

		<div class="grid gap-2 py-2">
			<Label for="delete-org-confirmation">
				Type <span class="font-mono font-medium">{organization.name}</span> to confirm
			</Label>
			<Input
				id="delete-org-confirmation"
				bind:value={confirmation}
				autocomplete="off"
				disabled={isDeleting}
			/>
		</div>

		<Dialog.Footer>
			<Button variant="outline" onclick={() => onOpenChange(false)} disabled={isDeleting}>
				Cancel
			</Button>
			<Button
				variant="destructive"
				onclick={deleteOrganization}
				disabled={!confirmed || isDeleting}
			>
				{isDeleting ? 'Deleting…' : 'Delete workspace'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
