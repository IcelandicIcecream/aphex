<script lang="ts">
	import type { FormFieldValue } from '@aphexcms/plugin-forms';
	import { withFieldKeys } from '@aphexcms/plugin-forms/keys';
	import { stegaClean, usePreview } from '@aphexcms/visual-editing';
	import { useSite } from '$lib/site/context';
	import { safeHref } from '$lib/site/resolve';
	import type { PublicForm } from '$lib/site/types';
	import { liveForm, UNPUBLISHED_FORM } from '$lib/site/forms';
	import RichText from './RichText.svelte';
	import { untrack } from 'svelte';

	/**
	 * A plugin-forms form, posted to `/api/form-submissions` on the site's own host
	 * (the one `/api` path a site may use). Errors come back per field.
	 */
	let {
		form: published,
		compact = false,
		submitLabel,
		sent = false
	}: {
		form: PublicForm | null | undefined;
		compact?: boolean;
		submitLabel?: string;
		/** Drawn as it is once sent: the thank-you, for the form's own preview. */
		sent?: boolean;
	} = $props();
	const site = useSite();

	type Status = 'idle' | 'sending' | 'sent' | 'error';
	let status = $state<Status>(untrack(() => (sent ? 'sent' : 'idle')));
	// The form is a document of its own: in preview, a click on it opens that document.
	const ve = usePreview();
	// In preview, while the form is open in the editor, show it as it's being typed.
	// A submission still quotes the published version.
	const form = $derived(
		published
			? liveForm(
					published,
					ve.live<Record<string, unknown> | null>(null, { type: 'form', id: published.id })
				)
			: published
	);
	let message = $state('');
	let errors = $state<Record<string, string>>({});

	// A question added since the last save has no answer key yet: the one its save
	// will give it, made from the question, so the preview shows it straight away.
	// In preview the answer key carries click-to-edit markers like any string; a key
	// is an identifier, so it's cleaned or the preview's messages wouldn't match.
	const inputs = $derived(
		withFieldKeys(form?.fields)
			.map((field) => (field.name ? { ...field, name: stegaClean(field.name) } : field))
			.filter((field) => field.name || field._type === 'formMessage')
	);
	/** Today in the visitor's own time zone, for a date that can't be in the past. */
	const today = () => {
		const now = new Date();
		return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
	};
	const fieldId = (field: FormFieldValue) => `f-${form?.id.slice(0, 8)}-${field.name}`;
	const optionValue = (option: { label?: string; value?: string }) =>
		stegaClean(option.value || option.label || '');
	/** The browser's own control for each kind: a phone's keypad, a date picker. */
	const INPUT_TYPES: Record<string, string> = {
		formEmail: 'email',
		formNumber: 'number',
		formPhone: 'tel',
		formDate: 'date'
	};

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!form) return;
		if (form.version === 'demo') {
			// A theme demo (/themes/<id>): there's no form to send to.
			message = 'This is the theme’s demo. On your site, this form sends messages to your email.';
			status = 'error';
			return;
		}
		if (form.version === UNPUBLISHED_FORM) {
			// The form's own preview, before its first publish: nothing to send to yet.
			message = 'Publish this form to start taking messages.';
			status = 'error';
			return;
		}
		const element = event.currentTarget as HTMLFormElement;
		const formData = new FormData(element);
		const data: Record<string, unknown> = {};
		for (const field of inputs) {
			if (!field.name) continue;
			if (field._type === 'formCheckbox') data[field.name] = formData.get(field.name) === 'on';
			else if (field._type === 'formNumber') {
				const raw = String(formData.get(field.name) ?? '');
				data[field.name] = raw === '' ? undefined : Number(raw);
			} else data[field.name] = String(formData.get(field.name) ?? '');
		}

		status = 'sending';
		errors = {};
		try {
			const response = await fetch('/api/form-submissions', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					form: form.id,
					version: form.version,
					data,
					website: String(formData.get('website') ?? '')
				})
			});
			const body = (await response.json().catch(() => ({}))) as {
				success?: boolean;
				error?: string;
				errors?: Record<string, string>;
				code?: string;
			};
			if (response.ok && body.success !== false) {
				const redirect =
					form.confirmationType === 'redirect' ? safeHref(form.redirectUrl) : undefined;
				if (redirect) {
					window.location.href = redirect;
					return;
				}
				status = 'sent';
				element.reset();
				return;
			}
			// The site's plan has used this month's messages. What the server says is
			// for the owner, so the visitor gets another way to reach the business.
			if (body.code === 'limit_reached') {
				const contact = site.settings.phone || site.settings.email;
				message = contact
					? `${site.t('formFull')} ${site.t('formFullReach', { contact })}`
					: site.t('formFull');
				status = 'error';
				return;
			}
			errors = body.errors ?? {};
			message = body.error ?? site.t('formError');
			status = 'error';
		} catch {
			message = site.t('formError');
			status = 'error';
		}
	}
</script>

{#if !form}
	{#if site.preview}
		<p class="s-card s-muted s-small">This form isn’t published yet, so visitors won’t see it.</p>
	{/if}
{:else if status === 'sent'}
	<div
		class="s-card sent"
		role="status"
		{...ve.edit({ id: form.id, type: 'form', field: 'confirmationMessage' })}
	>
		<span class="tick" aria-hidden="true">✓</span>
		{#if sent && stegaClean(form.confirmationType) === 'redirect'}
			<p>Visitors go to {stegaClean(form.redirectUrl) || 'the page you set'} once it’s sent.</p>
		{:else if form.confirmationMessage?.length}
			<RichText value={form.confirmationMessage} />
		{:else}
			<p>{site.t('sent')}</p>
		{/if}
	</div>
{:else}
	<form
		class="form"
		class:compact
		onsubmit={submit}
		novalidate={false}
		{...form ? ve.edit({ id: form.id, type: 'form', field: 'fields' }) : {}}
	>
		{#each inputs as field (field._key ?? field.name)}
			{#if field._type === 'formMessage'}
				<div class="full"><RichText value={field.message} /></div>
			{:else if field.name}
				<div class="s-field" class:full={compact || field.width !== 'half'}>
					{#if field._type === 'formCheckbox'}
						<label class="check">
							<input
								type="checkbox"
								name={field.name}
								checked={field.defaultValue === true}
								required={field.required}
							/>
							<span>{field.label}</span>
						</label>
					{:else if field._type === 'formRadio'}
						<fieldset
							class="choices"
							role="radiogroup"
							aria-invalid={errors[field.name] ? 'true' : undefined}
						>
							<legend class="s-label">
								{field.label}{#if field.required}<span class="s-muted" aria-hidden="true">
										*</span
									>{/if}
							</legend>
							{#each field.options ?? [] as option (optionValue(option))}
								<label class="check">
									<input
										type="radio"
										name={field.name}
										value={optionValue(option)}
										required={field.required}
									/>
									<span>{option.label || option.value}</span>
								</label>
							{/each}
						</fieldset>
					{:else}
						<label class="s-label" for={fieldId(field)}>
							{field.label}{#if field.required}<span class="s-muted" aria-hidden="true">
									*</span
								>{/if}
						</label>
						{#if field._type === 'formTextarea'}
							<textarea
								id={fieldId(field)}
								class="s-input"
								name={field.name}
								rows={field.rows ?? 4}
								placeholder={field.placeholder}
								required={field.required}
								aria-invalid={errors[field.name] ? 'true' : undefined}
							></textarea>
						{:else if field._type === 'formSelect'}
							<select
								id={fieldId(field)}
								class="s-input"
								name={field.name}
								required={field.required}
								aria-invalid={errors[field.name] ? 'true' : undefined}
							>
								<option value="">—</option>
								{#each field.options ?? [] as option (optionValue(option))}
									<option value={optionValue(option)}>{option.label || option.value}</option>
								{/each}
							</select>
						{:else}
							<input
								id={fieldId(field)}
								class="s-input"
								name={field.name}
								type={INPUT_TYPES[field._type] ?? 'text'}
								min={field._type === 'formDate' ? (field.notPast ? today() : undefined) : field.min}
								max={field._type === 'formDate' ? undefined : field.max}
								placeholder={field.placeholder}
								value={typeof field.defaultValue === 'string' ? field.defaultValue : undefined}
								required={field.required}
								autocomplete={field._type === 'formEmail'
									? 'email'
									: field._type === 'formPhone'
										? 'tel'
										: field.name === 'name'
											? 'name'
											: undefined}
								aria-invalid={errors[field.name] ? 'true' : undefined}
							/>
						{/if}
					{/if}
					{#if errors[field.name]}<span class="s-error">{errors[field.name]}</span>{/if}
				</div>
			{/if}
		{/each}

		<!-- Honeypot: invisible to people, irresistible to bots. -->
		<div class="trap" aria-hidden="true">
			<label>Website <input type="text" name="website" tabindex="-1" autocomplete="off" /></label>
		</div>

		<div class="full actions">
			<button class="s-btn" type="submit" disabled={status === 'sending'}>
				{status === 'sending'
					? site.t('sending')
					: submitLabel || form.submitButtonLabel || site.t('send')}
			</button>
			{#if status === 'error'}<p class="s-error" role="alert">{message}</p>{/if}
		</div>
	</form>
{/if}

<style>
	.form {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.1rem;
	}
	.full {
		grid-column: 1 / -1;
	}
	@media (max-width: 560px) {
		.form > :global(*) {
			grid-column: 1 / -1;
		}
	}
	.choices {
		display: grid;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	.choices legend {
		margin-bottom: 0.35rem;
		padding: 0;
	}
	.check {
		display: flex;
		gap: 0.6rem;
		align-items: flex-start;
	}
	.check input {
		width: 1.15rem;
		height: 1.15rem;
		margin-top: 0.2rem;
		accent-color: var(--accent);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		align-items: center;
	}
	.actions button:disabled {
		opacity: 0.7;
		cursor: progress;
	}
	.trap {
		position: absolute;
		left: -10000px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}
	.sent {
		display: flex;
		gap: 1rem;
		align-items: flex-start;
	}
	.tick {
		display: grid;
		place-items: center;
		flex: none;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: 999px;
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 800;
	}
</style>
