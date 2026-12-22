<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { navigate } from '../../utils/navigate';
	import { Badge } from '@aphexcms/ui/shadcn/badge';
	import { Button } from '@aphexcms/ui/shadcn/button';
	import { Checkbox } from '@aphexcms/ui/shadcn/checkbox';
	import * as Dialog from '@aphexcms/ui/shadcn/dialog';
	import * as DropdownMenu from '@aphexcms/ui/shadcn/dropdown-menu';
	import { Input } from '@aphexcms/ui/shadcn/input';
	import { Label } from '@aphexcms/ui/shadcn/label';
	import { Textarea } from '@aphexcms/ui/shadcn/textarea';
	import { Ellipsis } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { AdminGodModeData, AdminGodModeUser } from '../../admin/view-data';
	import type { InstanceUserSupportRequest } from '../../api/schemas/instance';
	import { instance } from '../../api/instance';
	import { formatDate } from '../../utils/dates';
	import ConfirmDelete from './ConfirmDelete.svelte';

	let { data }: { data: Extract<AdminGodModeData, { tab: 'users' }> } = $props();

	let deleting = $state<AdminGodModeUser | null>(null);
	let open = $state(false);
	const goesToo = $derived(
		deleting?.organizations.filter((org) => org.isOnlyMember).map((org) => org.name) ?? []
	);

	function href(page: number) {
		const params = new URLSearchParams();
		if (data.search) params.set('q', data.search);
		if (page > 1) params.set('page', String(page));
		const query = params.toString();
		return `/admin/god-mode/users${query ? `?${query}` : ''}`;
	}

	async function search(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		const q = String(new FormData(event.currentTarget).get('q') ?? '').trim();
		await navigate(`/admin/god-mode/users${q ? `?q=${encodeURIComponent(q)}` : ''}`, {
			keepPosition: true
		});
	}

	type Action = InstanceUserSupportRequest['action'];

	/** What each action does, as the dialog asks before doing it. */
	const ACTIONS: Record<Action, { title: string; button: string; body: string }> = {
		'sign-out': {
			title: 'Sign out of every device?',
			button: 'Sign out everywhere',
			body: 'Every session ends at once. They can sign in again as usual, so if someone else knows the password, secure the account instead.'
		},
		lock: {
			title: 'Secure this account?',
			button: 'Secure account',
			body: 'For a hacked account: signs out every device, cancels the password, every API key and every connected app, and emails a link to choose a new password.'
		},
		'send-reset': {
			title: 'Send a password reset link?',
			button: 'Send link',
			body: 'Emails a link to choose a new password, to the address below. Nothing changes until they use it.'
		},
		'disable-two-factor': {
			title: 'Turn off two-factor sign-in?',
			button: 'Turn off two-factor',
			body: 'For someone who lost their phone: they sign in with their password alone until they turn it on again. Check it’s really them first.'
		},
		'change-email': {
			title: 'Change the sign-in address?',
			button: 'Change address',
			body: 'For when someone has lost their email account to whoever took this one. Use an address you’ve checked with them: it counts as confirmed.'
		},
		block: {
			title: 'Block this account?',
			button: 'Block account',
			body: 'They’re signed out everywhere and can’t sign in, and their API keys and connected apps stop working until you lift the block. Nothing is deleted.'
		},
		unblock: {
			title: 'Lift the block?',
			button: 'Unblock',
			body: 'They can sign in again, and their API keys and connected apps work again.'
		}
	};

	let acting = $state<{ user: AdminGodModeUser; action: Action } | null>(null);
	let actingOpen = $state(false);
	let busy = $state(false);
	let newEmail = $state('');
	let lockAfterMove = $state(true);
	let reason = $state('');

	function act(user: AdminGodModeUser, action: Action) {
		acting = { user, action };
		newEmail = '';
		lockAfterMove = true;
		reason = '';
		actingOpen = true;
	}

	function request(action: Action): InstanceUserSupportRequest {
		if (action === 'change-email') return { action, email: newEmail.trim(), lock: lockAfterMove };
		if (action === 'block') return { action, reason: reason.trim() || undefined };
		return { action };
	}

	async function confirmAction(event: SubmitEvent) {
		event.preventDefault();
		if (!acting || busy) return;
		const { user, action } = acting;
		busy = true;
		try {
			const result = await instance.supportUser(user.id, request(action));
			if (!result.success) throw new Error(result.message || result.error || 'That didn’t work');
			const reset = result.data?.passwordReset ? ' A reset link is on its way.' : '';
			const done: Record<Action, string> = {
				'sign-out': `${user.email} was signed out everywhere.`,
				lock: `${user.email} is secured.${reset}`,
				'send-reset': `A reset link was sent to ${user.email}.`,
				'disable-two-factor': `Two-factor is off for ${user.email}.`,
				'change-email': `The address is now ${newEmail.trim()}.${reset}`,
				block: `${user.email} is blocked.`,
				unblock: `${user.email} can sign in again.`
			};
			toast.success(done[action]);
			actingOpen = false;
			await invalidateAll();
		} catch (error) {
			toast.error(error instanceof Error ? error.message : 'That didn’t work');
		} finally {
			busy = false;
		}
	}

	async function remove() {
		if (!deleting) return;
		const { id, email } = deleting;
		const result = await instance.deleteUser(id, { email });
		if (!result.success) throw new Error(result.message || result.error || 'Could not delete it');
		toast.success(`${email} was deleted`);
		await invalidateAll();
	}
</script>

<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
	<h2 class="text-lg font-medium">
		{data.search ? 'Found' : 'Accounts'}
		<span class="text-muted-foreground ml-1">· {data.total}</span>
	</h2>
	<form onsubmit={search} class="flex gap-2" role="search">
		<Input
			name="q"
			type="search"
			value={data.search}
			placeholder="Name or email"
			aria-label="Search accounts"
			class="w-56"
		/>
		<Button type="submit" variant="outline">Search</Button>
	</form>
</div>

{#if data.users.length === 0}
	<p class="text-muted-foreground text-sm">
		{data.search ? 'No account matches that.' : 'No accounts here.'}
	</p>
{:else}
	<div class="divide-y rounded-lg border">
		{#each data.users as user (user.id)}
			<div class="flex items-center gap-4 p-4">
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-center gap-2">
						<span class="truncate font-medium">{user.email}</span>
						{#if user.blocked}<Badge variant="destructive">Blocked</Badge>{/if}
					</div>
					<div class="text-muted-foreground text-sm">
						{user.name ? `${user.name} · ` : ''}Joined {formatDate(
							user.createdAt
						)}{user.twoFactorEnabled ? ' · Two-factor on' : ''}
					</div>
					{#if user.blocked}
						<div class="text-muted-foreground text-sm">
							Blocked {formatDate(user.blocked.at)}{user.blocked.reason
								? `: ${user.blocked.reason}`
								: ''}
						</div>
					{/if}
					<div class="text-muted-foreground text-sm">
						{user.organizations.map((org) => `${org.name} (${org.role})`).join(', ') ||
							'In no workspace'}
					</div>
				</div>
				{#if user.canSupport || user.canDelete}
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<Button
									{...props}
									variant="ghost"
									size="icon"
									class="shrink-0"
									aria-label="Actions for {user.email}"
								>
									<Ellipsis class="size-4" />
								</Button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" class="w-56">
							{#if user.canSupport}
								{#if data.support.signOut}
									<DropdownMenu.Item onclick={() => act(user, 'sign-out')}
										>Sign out everywhere</DropdownMenu.Item
									>
								{/if}
								{#if data.support.lock}
									<DropdownMenu.Item onclick={() => act(user, 'lock')}
										>Secure account…</DropdownMenu.Item
									>
								{/if}
								<DropdownMenu.Item onclick={() => act(user, 'send-reset')}
									>Send password reset</DropdownMenu.Item
								>
								{#if data.support.disableTwoFactor && user.twoFactorEnabled !== false}
									<DropdownMenu.Item onclick={() => act(user, 'disable-two-factor')}
										>Turn off two-factor</DropdownMenu.Item
									>
								{/if}
								{#if data.support.changeEmail}
									<DropdownMenu.Item onclick={() => act(user, 'change-email')}
										>Change sign-in address…</DropdownMenu.Item
									>
								{/if}
								<DropdownMenu.Separator />
								{#if user.blocked}
									<DropdownMenu.Item onclick={() => act(user, 'unblock')}>Unblock</DropdownMenu.Item
									>
								{:else}
									<DropdownMenu.Item onclick={() => act(user, 'block')}>Block…</DropdownMenu.Item>
								{/if}
							{/if}
							{#if user.canDelete}
								<DropdownMenu.Item
									class="text-destructive focus:text-destructive"
									onclick={() => {
										deleting = user;
										open = true;
									}}
								>
									Delete account…
								</DropdownMenu.Item>
							{/if}
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				{/if}
			</div>
		{/each}
	</div>
{/if}

{#if data.pages > 1}
	<nav class="mt-4 flex items-center justify-between text-sm" aria-label="Pages">
		<Button variant="outline" href={href(data.page - 1)} disabled={data.page <= 1}>Previous</Button>
		<span class="text-muted-foreground">Page {data.page} of {data.pages}</span>
		<Button variant="outline" href={href(data.page + 1)} disabled={data.page >= data.pages}>
			Next
		</Button>
	</nav>
{/if}

{#if acting}
	{@const { user, action } = acting}
	{@const copy = ACTIONS[action]}
	<Dialog.Root
		open={actingOpen}
		onOpenChange={(next) => {
			if (!busy) actingOpen = next;
		}}
	>
		<Dialog.Content class="sm:max-w-md">
			<form onsubmit={confirmAction} class="grid gap-4">
				<Dialog.Header>
					<Dialog.Title>{copy.title}</Dialog.Title>
					<Dialog.Description>{copy.body}</Dialog.Description>
				</Dialog.Header>
				<p class="text-sm">
					<span class="text-muted-foreground">Account:</span>
					<span class="font-medium break-all">{user.email}</span>
				</p>
				{#if action === 'change-email'}
					<div class="grid gap-2">
						<Label for="god-mode-new-email">New address</Label>
						<Input
							id="god-mode-new-email"
							type="email"
							required
							bind:value={newEmail}
							autocomplete="off"
							disabled={busy}
						/>
					</div>
					{#if data.support.lock}
						<label class="flex items-start gap-2 text-sm">
							<Checkbox bind:checked={lockAfterMove} disabled={busy} class="mt-0.5" />
							<span>Then secure the account, so the reset link goes to the new address</span>
						</label>
					{/if}
				{:else if action === 'block'}
					<div class="grid gap-2">
						<Label for="god-mode-block-reason">Reason (for other super admins, optional)</Label>
						<Textarea
							id="god-mode-block-reason"
							bind:value={reason}
							rows={2}
							maxlength={500}
							disabled={busy}
						/>
					</div>
				{/if}
				<Dialog.Footer>
					<Button
						type="button"
						variant="outline"
						disabled={busy}
						onclick={() => (actingOpen = false)}>Cancel</Button
					>
					<Button
						type="submit"
						variant={action === 'block' || action === 'lock' ? 'destructive' : 'default'}
						disabled={busy || (action === 'change-email' && !newEmail.trim())}
					>
						{busy ? 'Working…' : copy.button}
					</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	</Dialog.Root>
{/if}

{#if deleting}
	<ConfirmDelete
		bind:open
		title="Delete this account?"
		phrase={deleting.email}
		action="Delete account"
		onConfirm={remove}
	>
		Their sign-in, profile and memberships are erased for good.
		{#if goesToo.length > 0}
			They're the only member of <span class="text-foreground font-medium"
				>{goesToo.join(', ')}</span
			>, so {goesToo.length === 1 ? 'it is' : 'those are'} deleted too, with every page and file.
		{/if}
	</ConfirmDelete>
{/if}
