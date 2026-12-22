<script lang="ts">
	import { t } from '#lib/i18n/index.ts';
	import type { Simulator } from '#lib/state/simulator.svelte.ts';
	import Check from 'lucide-svelte/icons/check';
	import Link from 'lucide-svelte/icons/link';

	let { sim }: { sim: Simulator } = $props();

	let status = $state<'idle' | 'copied' | 'failed'>('idle');
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		const query = sim.toQuery();
		const url = `${location.origin}${location.pathname}${query ? `?${query}` : ''}`;
		try {
			await navigator.clipboard.writeText(url);
			status = 'copied';
		} catch {
			status = 'failed';
		}
		clearTimeout(timer);
		timer = setTimeout(() => (status = 'idle'), 4000);
	}
</script>

<div class="relative">
	<button
		type="button"
		class="flex min-h-9 items-center gap-1.5 rounded-(--radius-base) px-2 text-sm text-surface-200 transition-colors hover:bg-surface-800 hover:text-surface-50"
		onclick={copy}
	>
		{#if status === 'copied'}<Check size={14} />{:else}<Link size={14} />{/if}
		{t('share.button')}
	</button>
	<p role="status" class="absolute top-full right-0 z-10 w-max max-w-64 text-right text-xs">
		{#if status === 'copied'}
			{t('share.copied')}
		{:else if status === 'failed'}
			<span class="text-warning-300">{t('share.failed')}</span>
		{/if}
	</p>
</div>
