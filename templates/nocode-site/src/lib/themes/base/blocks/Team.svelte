<script lang="ts">
	import { useEdit } from '$lib/site/edit';
	import type { TeamBlock } from '$lib/site/types';
	import { hasImage } from '$lib/site/images';
	import SectionHead from '../parts/SectionHead.svelte';
	import Art from '../parts/Art.svelte';

	/**
	 * The people. With photographs, a grid of portraits; without, their names, roles
	 * and bios as a list, never a stand-in face.
	 */
	let { block, index }: { block: TeamBlock; index: number } = $props();
	const edit = useEdit();
	const members = $derived(block.members ?? []);
	const portraits = $derived(
		block.variant !== 'list' && members.some((member) => hasImage(member.photo))
	);
</script>

<section id={block.anchor || undefined} class="s-section" data-block={index}>
	<div class="s-container">
		<SectionHead
			eyebrow={block.eyebrow}
			heading={block.heading}
			intro={block.intro}
			head={block.head}
		/>
		<ul class={portraits ? 'grid' : 'list'}>
			{#each members as member, i (member._key ?? i)}
				<li
					class="member"
					class:s-lift={portraits && Boolean(member.link?._href)}
					{...edit.block(`[${index}].members[${i}]`)}
				>
					{#if portraits}
						<Art
							image={member.photo}
							alt={member.name}
							ratio="4 / 5"
							sizes="(max-width: 768px) 50vw, 18rem"
							href={member.link?._href}
							framing={member.framing}
						/>
					{/if}
					<div class="info">
						<h3 class="s-h3">
							{#if member.link?._href}<a class="s-textlink" href={member.link._href}
									>{member.name}</a
								>{:else}{member.name}{/if}
						</h3>
						{#if member.role}<p class="role">{member.role}</p>{/if}
						{#if member.bio}<p class="s-muted bio">{member.bio}</p>{/if}
					</div>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
		gap: var(--gap);
	}
	.member {
		display: grid;
		gap: 1rem;
		align-content: start;
	}
	.info {
		display: grid;
		gap: 0.3rem;
	}
	.role {
		color: var(--muted);
	}
	.list {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
		gap: 0 calc(3rem * var(--space));
	}
	.list .member {
		padding-block: 1.25rem;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.bio {
		margin-top: 0.4rem;
	}
</style>
