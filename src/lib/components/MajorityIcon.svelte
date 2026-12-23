<script lang="ts">
	import type { CoalitionSummary } from '#core/seats.ts';
	import Check from 'lucide-svelte/icons/check';
	import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
	import X from 'lucide-svelte/icons/x';

	let { summary }: { summary: CoalitionSummary } = $props();

	/** Scales with the text next to it. */
	const size = '1.15em';
</script>

<!-- Decorative: the status is always written next to it. -->
{#if !summary.hasMajority}
	<X {size} strokeWidth={3} aria-hidden="true" class="shrink-0 text-(--status-no)" />
{:else if summary.weakGroup}
	<TriangleAlert
		{size}
		strokeWidth={2.5}
		aria-hidden="true"
		class="shrink-0 text-(--status-weak)"
	/>
{:else}
	<Check {size} strokeWidth={3} aria-hidden="true" class="shrink-0 text-(--status-yes)" />
{/if}
