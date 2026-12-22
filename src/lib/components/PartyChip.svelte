<script lang="ts">
	import type { Party } from '#core/schema.ts';
	import { pick } from '#lib/i18n/index.ts';
	import { partyVars } from '#lib/party-colors.ts';

	let { party }: { party: Party } = $props();
</script>

<!-- Every chip has the same size, wide enough for the longest short label ("PVDA-PTB"). -->
<span
	class="party inline-flex h-5 w-13 shrink-0 items-center justify-center rounded-sm bg-(--party) text-[0.65625rem] leading-none font-semibold text-(color:--party-ink)"
	style={partyVars(party)}
	data-party-chip
>
	<span class="trim-cap">{pick(party.short)}</span>
</span>
