<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { LOCALE_NAMES, LOCALES, type Locale } from '#core/locales.ts';
	import { locale, t } from '#lib/i18n.ts';
	import { LANGUAGE_KEY, store } from '#lib/storage.ts';

	/** Remembers the choice and keeps the current coalition (query string) when switching. */
	function choose(event: MouseEvent, lang: Locale) {
		store(LANGUAGE_KEY, lang);
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		void goto(resolve(`${lang}/${location.search}`));
	}
</script>

<nav aria-label={t('lang.label')} class="shrink-0">
	<ul class="flex text-sm font-semibold uppercase">
		{#each LOCALES as lang (lang)}
			<li>
				<a
					href={resolve(`${lang}/`)}
					hreflang={lang}
					{lang}
					aria-current={lang === locale() ? 'page' : undefined}
					onclick={(event) => choose(event, lang)}
					class={[
						'flex min-h-9 min-w-9 items-center justify-center decoration-2 underline-offset-[0.4em]',
						lang === locale()
							? 'text-surface-50 underline decoration-surface-50'
							: 'text-surface-300 no-underline hover:text-surface-50'
					]}
				>
					{lang}<span class="sr-only"> {LOCALE_NAMES[lang]}</span>
				</a>
			</li>
		{/each}
	</ul>
</nav>
