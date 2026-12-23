<script lang="ts">
	import { pick, t } from '#lib/i18n.ts';
	import { partyColors } from '#lib/party-colors.ts';
	import type { Simulator } from '#lib/simulator.svelte.ts';
	import ChevronRight from 'lucide-svelte/icons/chevron-right';

	let { sim }: { sim: Simulator } = $props();

	const presets = $derived(
		sim.data.presets.map((preset) => ({
			preset,
			active: sim.isPreset(preset),
			parties: preset.parties.map((id) => sim.data.parties.find((p) => p.id === id)!)
		}))
	);
</script>

<!-- Open by default, so that the known coalitions are seen at once; the list can be collapsed. -->
<details id="presets" class="group" open>
	<summary
		class="flex min-h-9 w-fit cursor-pointer list-none items-center gap-1 subhead transition-colors hover:text-surface-50 [&::-webkit-details-marker]:hidden"
	>
		<ChevronRight
			size={16}
			aria-hidden="true"
			class="shrink-0 transition-transform group-open:rotate-90"
		/>
		{t('presets.heading')}
	</summary>
	<ul class="mt-1 border-t border-surface-800">
		{#each presets as { preset, active, parties } (preset.id)}
			<li class="border-b border-surface-800">
				<button
					type="button"
					aria-pressed={active}
					onclick={() => sim.setCoalition(preset.parties)}
					class={[
						'grid w-full gap-x-3 gap-y-1.5 px-2 py-2 text-left text-sm transition-colors sm:grid-cols-[9rem_1fr] sm:items-center',
						active ? 'bg-surface-800' : 'hover:bg-surface-900'
					]}
				>
					<span class={active ? 'font-semibold text-surface-50' : 'text-surface-100'}>
						{pick(preset.name)}
					</span>
					<span class="flex flex-wrap gap-1">
						{#each parties as party (party.id)}
							<!-- Every badge has the same size, wide enough for the longest label ("PVDA-PTB"). -->
							<span
								class="party inline-flex h-5 w-13 shrink-0 items-center justify-center rounded-sm bg-(--party) text-[0.65625rem] leading-none font-semibold text-(color:--party-ink)"
								style={partyColors(party)}
								data-party-chip
							>
								<span class="trim-cap">{pick(party.short)}</span>
							</span>
						{/each}
					</span>
				</button>
			</li>
		{/each}
	</ul>
</details>
