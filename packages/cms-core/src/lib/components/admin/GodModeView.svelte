<script lang="ts">
	import * as Card from '@aphexcms/ui/shadcn/card';
	import { Label } from '@aphexcms/ui/shadcn/label';
	import { Switch } from '@aphexcms/ui/shadcn/switch';
	import { toast } from 'svelte-sonner';
	import { instance } from '../../api/instance';
	import type { AdminGodModeData } from '../../admin/view-data';
	import CreateOrganization from './CreateOrganization.svelte';
	import GodModeUsers from './GodModeUsers.svelte';
	import OrganizationsList from './OrganizationsList.svelte';
	import GodModeShell from './GodModeShell.svelte';

	let {
		data,
		userEmail,
		tabs = []
	}: {
		data: AdminGodModeData;
		userEmail: string;
		/** The app's own tabs (`godMode.tabs` in `aphex.client.ts`). */
		tabs?: { label: string; href: string }[];
	} = $props();

	// Seeded from the load, then owned here so a failed save can put it back.
	let allowUserOrgCreation = $state(false);
	let saving = $state(false);

	$effect(() => {
		if (data.tab === 'organizations') allowUserOrgCreation = data.allowUserOrgCreation;
	});

	async function toggleOrgCreation(checked: boolean) {
		const previous = allowUserOrgCreation;
		allowUserOrgCreation = checked;
		saving = true;
		try {
			const result = await instance.updateSettings({ allowUserOrgCreation: checked });
			if (!result.success) throw new Error(result.error ?? 'Could not save');
		} catch (error) {
			allowUserOrgCreation = previous;
			toast.error(error instanceof Error ? error.message : 'Could not save');
		} finally {
			saving = false;
		}
	}
</script>

<GodModeShell {tabs}>
	{#if data.tab === 'general'}
		<Card.Root>
			<Card.Header>
				<Card.Title>Instance information</Card.Title>
				<Card.Description>Details about this Aphex instance</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-3">
				<div class="flex items-center justify-between">
					<span class="text-muted-foreground text-sm">Admin</span>
					<span class="text-sm font-medium">{userEmail}</span>
				</div>
				<div class="flex items-center justify-between">
					<span class="text-muted-foreground text-sm">Organizations</span>
					<a href="/admin/god-mode/organizations" class="text-sm font-medium hover:underline">
						{data.organizations.total}
					</a>
				</div>
				<div class="flex items-center justify-between">
					<span class="text-muted-foreground text-sm">Made in the last 7 days</span>
					<span class="text-sm font-medium">{data.organizations.lastWeek}</span>
				</div>
			</Card.Content>
		</Card.Root>
	{:else if data.tab === 'users'}
		<GodModeUsers {data} />
	{:else}
		<div>
			<div class="mb-4 flex items-center justify-between">
				<h2 class="text-lg font-medium">
					In this instance
					<span class="text-muted-foreground ml-1">· {data.organizations.length}</span>
				</h2>
				{#if data.canCreate}<CreateOrganization />{/if}
			</div>
			<OrganizationsList orgs={data.organizations} features={data.features} canDelete />
		</div>

		{#if data.canCreate}
			<div class="flex items-center justify-between rounded-lg border p-4">
				<div class="space-y-0.5">
					<Label for="prevent-org-creation" class="text-base font-medium">
						Prevent anyone else from creating an organization.
					</Label>
					<p class="text-muted-foreground text-sm">
						Toggling this on will let only you create organizations. You will have to invite users
						to new organizations.
					</p>
				</div>
				<Switch
					id="prevent-org-creation"
					checked={!allowUserOrgCreation}
					onCheckedChange={(checked) => toggleOrgCreation(!checked)}
					disabled={saving}
				/>
			</div>
		{/if}
	{/if}
</GodModeShell>
