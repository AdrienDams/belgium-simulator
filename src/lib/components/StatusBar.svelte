<script lang="ts">
	import { onMount } from 'svelte';
	import { CHAMBER_SEATS, LANGUAGE_GROUPS } from '#core/constants.ts';
	import { t } from '#lib/i18n/index.ts';
	import type { Simulator } from '#lib/state/simulator.svelte.ts';
	import Check from 'lucide-svelte/icons/check';
	import Minus from 'lucide-svelte/icons/minus';
	import MajorityIcon from './MajorityIcon.svelte';

	let { sim, watch }: { sim: Simulator; watch: string } = $props();

	// Shown on small screens while the summary panel is scrolled out of view.
	let visible = $state(false);
	onMount(() => {
		const target = document.getElementById(watch);
		if (!target) return;
		const observer = new IntersectionObserver(([entry]) => {
			visible = !entry?.isIntersecting;
		});
		observer.observe(target);
		return () => observer.disconnect();
	});

	const summary = $derived(sim.summary);
	const groups = $derived(
		LANGUAGE_GROUPS.map((group) => ({ group, status: summary.groups[group] }))
	);
</script>

<!-- Repeats the summary for sighted users on small screens; screen readers get it from the summary itself. -->
<div
	aria-hidden="true"
	class={[
		'fixed inset-x-0 bottom-0 z-40 border-t border-surface-700 bg-surface-900 px-4 py-2 transition-transform duration-200 lg:hidden',
		visible ? 'translate-y-0' : 'translate-y-full'
	]}
>
	<div class="mx-auto flex max-w-xl items-center justify-between gap-3">
		<span class="flex items-center gap-1 text-lg font-semibold tabular-nums">
			{summary.seats}<span class="text-sm font-normal text-surface-300">/{CHAMBER_SEATS}</span>
			<MajorityIcon {summary} size={18} />
		</span>
		<span class="flex gap-4 text-sm tabular-nums">
			{#each groups as { group, status } (group)}
				<span
					class={[
						'flex items-center gap-1',
						status.hasMajority ? 'text-surface-50' : 'text-surface-200'
					]}
				>
					<span class="font-semibold">{t(`group.${group}.short`)}</span>
					{status.seats}/{status.size}
					{#if status.hasMajority}<Check size={14} strokeWidth={3} />{:else}<Minus
							size={14}
							class="text-surface-400"
						/>{/if}
				</span>
			{/each}
		</span>
	</div>
</div>
