<script lang="ts">
	import { asset } from '$app/paths';
	import type { AssetPath } from '$app/types';
	import type { Party } from '#core/schema.ts';
	import { pick } from '#lib/i18n/index.ts';
	import { partyVars } from '#lib/party-colors.ts';

	let { party }: { party: Party } = $props();

	// Logos are decorative: the party name is always written next to them.
</script>

{#if party.logo}
	<span class="flex h-10 w-20 shrink-0 items-center justify-center rounded-sm bg-white p-1.5">
		<img
			src={asset(party.logo.file as AssetPath)}
			alt=""
			class="max-h-full max-w-full object-contain"
			decoding="async"
		/>
	</span>
{:else}
	<span
		aria-hidden="true"
		class="party flex h-10 w-20 shrink-0 items-center justify-center rounded-sm bg-(--party) text-sm leading-none font-bold text-(color:--party-ink)"
		style={partyVars(party)}
		data-party-mark
	>
		<span class="trim-cap">{pick(party.short)}</span>
	</span>
{/if}
