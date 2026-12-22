<script lang="ts">
	import { pick, t } from '#lib/i18n/index.ts';
	import type { Simulator } from '#lib/state/simulator.svelte.ts';
	import TriangleAlert from 'lucide-svelte/icons/triangle-alert';

	let { sim }: { sim: Simulator } = $props();

	const name = (id: string) => {
		const party = sim.party(id);
		return party ? pick(party.short) : id;
	};
</script>

{#if sim.summary.conflicts.length > 0}
	<div class="border-l-2 border-warning-500 pl-3">
		<h3 class="flex items-center gap-2 text-sm font-semibold text-warning-300">
			<TriangleAlert size={16} />{t('conflicts.heading')}
		</h3>
		<ul class="mt-1 space-y-1 text-sm">
			{#each sim.summary.conflicts as conflict (conflict.parties.join('|'))}
				<li>
					{t('conflicts.warning', {
						a: name(conflict.parties[0]),
						b: name(conflict.parties[1]),
						kind: t(`conflicts.kind.${conflict.kind}`)
					})}
					{#if conflict.note}<span class="muted"> {pick(conflict.note)}</span>{/if}
					{#if conflict.source}<a href={conflict.source} rel="external">
							{t('conflicts.source')}
						</a>{/if}
				</li>
			{/each}
		</ul>
	</div>
{/if}
