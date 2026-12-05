<script lang="ts">
	import { useSite } from '$lib/site/context';
	import { formatTime, isWeekday, weekdayIndex, weekdayName } from '$lib/themes/i18n';

	/** Opening hours from the site settings, Monday first, today highlighted. */
	const site = useSite();
	const rows = $derived(
		(site.settings.openingHours ?? [])
			.filter((row) => isWeekday(row.day))
			.sort((a, b) => weekdayIndex(a.day as never) - weekdayIndex(b.day as never))
	);
	// Set in the browser only: the server doesn't know the visitor's day.
	let today = $state<number | null>(null);
	$effect(() => {
		today = (new Date().getDay() + 6) % 7;
	});
</script>

{#if rows.length > 0}
	<div class="hours">
		<h3 class="s-h3">{site.t('openingHours')}</h3>
		<table>
			<tbody>
				{#each rows as row, i (row._key ?? i)}
					{@const day = row.day as Parameters<typeof weekdayName>[0]}
					<tr class:today={today === weekdayIndex(day)}>
						<th scope="row">{weekdayName(day, site.language)}</th>
						<td>
							{#if row.closed || !row.opens}
								<span class="s-muted">{site.t('closed')}</span>
							{:else}
								{formatTime(row.opens, site.language)} – {formatTime(
									row.closes ?? '',
									site.language
								)}
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
		{#if site.settings.hoursNote}<p class="s-muted s-small">{site.settings.hoursNote}</p>{/if}
	</div>
{/if}

<style>
	.hours {
		display: grid;
		gap: 0.75rem;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--step--1);
	}
	th,
	td {
		padding: 0.4rem 0;
		text-align: start;
		border-bottom: 1px dashed var(--line);
	}
	th {
		font-weight: 550;
		text-transform: capitalize;
	}
	td {
		text-align: end;
		font-variant-numeric: tabular-nums;
	}
	.today th,
	.today td {
		color: var(--accent-ink);
		font-weight: 750;
	}
</style>
