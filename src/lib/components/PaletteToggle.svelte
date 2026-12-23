<script lang="ts">
	import { onMount } from 'svelte';
	import { t } from '#lib/i18n.ts';
	import { PALETTE_KEY, store } from '#lib/storage.ts';

	// The choice is the `data-palette` attribute of <html>, which app.html sets from the storage before
	// the first paint. The switch is drawn from it (the `colour-blind:` variant), so it looks right
	// before the page is interactive. `on` keeps aria-checked in step.
	let on = $state(false);
	onMount(() => {
		on = document.documentElement.dataset.palette === 'colour-blind';
	});

	function toggle() {
		on = !on;
		const palette = on ? 'colour-blind' : 'official';
		document.documentElement.dataset.palette = palette;
		store(PALETTE_KEY, palette);
	}
</script>

<button
	type="button"
	role="switch"
	aria-checked={on}
	onclick={toggle}
	class="flex min-h-9 items-center gap-2 rounded-(--radius-base) px-2 text-sm text-surface-200 transition-colors hover:bg-surface-800 hover:text-surface-50"
>
	<span
		aria-hidden="true"
		class="relative h-4 w-7 shrink-0 rounded-full border border-surface-400 bg-surface-800 transition-colors colour-blind:border-surface-50 colour-blind:bg-surface-50"
	>
		<span
			class="absolute top-0.5 left-0.5 size-2.5 rounded-full bg-surface-300 transition-transform colour-blind:translate-x-3 colour-blind:bg-surface-950"
		></span>
	</span>
	{t('palette.toggle')}
</button>
