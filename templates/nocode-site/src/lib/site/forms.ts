import type { PublicForm } from './types';

/** The `version` of a form shown in its own preview before it was ever published. */
export const UNPUBLISHED_FORM = 'unpublished';

/**
 * The form a block shows: the one the load attached, only while the block still
 * points at it. In preview an editor can change the reference before the next
 * load; the old form must not stay on screen under the new choice.
 */
export function formFor(block: { form?: unknown; _form?: PublicForm | null }): PublicForm | null {
	const ref = block.form as { _ref?: unknown } | null | undefined;
	if (!ref || typeof ref._ref !== 'string') return null;
	return block._form && block._form.id === ref._ref ? block._form : null;
}

/**
 * The published form with a draft's visible parts laid over it: in preview, the
 * form document as the editor has it. `id` and `version` stay the published ones,
 * which a submission quotes.
 */
export function liveForm(
	form: PublicForm,
	draft: Record<string, unknown> | null | undefined
): PublicForm {
	if (!draft) return form;
	return {
		...form,
		title: typeof draft.title === 'string' ? draft.title : undefined,
		fields: Array.isArray(draft.fields) ? (draft.fields as PublicForm['fields']) : [],
		submitButtonLabel:
			typeof draft.submitButtonLabel === 'string' ? draft.submitButtonLabel : undefined,
		confirmationType: draft.confirmationType === 'redirect' ? 'redirect' : 'message',
		confirmationMessage: Array.isArray(draft.confirmationMessage)
			? (draft.confirmationMessage as PublicForm['confirmationMessage'])
			: undefined,
		redirectUrl: typeof draft.redirectUrl === 'string' ? draft.redirectUrl : undefined
	};
}
