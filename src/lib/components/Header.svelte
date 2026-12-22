<script lang="ts">
	import { t } from '#lib/i18n/index.ts';
	import LanguageSwitcher from './LanguageSwitcher.svelte';
</script>

<header class="border-b border-surface-800">
	<!-- On phones the language links get their own row: long titles ("Koalitionssimulator") need the width. -->
	<div
		class="mx-auto flex max-w-6xl flex-col-reverse gap-x-6 gap-y-1 px-4 pt-2 pb-5 sm:flex-row sm:items-start sm:justify-between sm:px-6 sm:pt-10 sm:pb-8"
	>
		<div class="min-w-0">
			<h1
				class="font-serif text-3xl leading-tight font-semibold hyphens-auto sm:text-4xl lg:text-5xl"
			>
				{t('header.title')}
			</h1>
			<p class="mt-2 max-w-3xl text-base muted sm:text-lg">{t('header.subtitle')}</p>
		</div>
		<div class="self-end sm:self-auto">
			<LanguageSwitcher />
		</div>
	</div>
</header>
