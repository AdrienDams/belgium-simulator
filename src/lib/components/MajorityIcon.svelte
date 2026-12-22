<script lang="ts">
	import type { CoalitionSummary } from '#core/coalition.ts';
	import Check from 'lucide-svelte/icons/check';
	import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
	import X from 'lucide-svelte/icons/x';

	let { summary, size = 16 }: { summary: CoalitionSummary; size?: number | string } = $props();
</script>

<!-- Decorative: the status is always written next to it, or in the summary. -->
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
