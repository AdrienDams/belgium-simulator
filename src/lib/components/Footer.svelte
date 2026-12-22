<script lang="ts">
	import { t } from '#lib/i18n/index.ts';
	import { REPO_URL } from '#lib/site.ts';
	import GitHubMark from './GitHubMark.svelte';
</script>

<footer class="mt-16 border-t border-surface-800 pb-24 lg:pb-0">
	<div class="mx-auto max-w-6xl space-y-1 px-4 py-8 text-xs text-surface-300 sm:px-6">
		<p class="pb-2">
			<a href="{REPO_URL}#readme" rel="external" class="inline-flex items-center gap-1.5 py-1">
				<GitHubMark />{t('method.link')}
			</a>
		</p>
		<p>{t('footer.licence')}</p>
		<p>{t('footer.logos')}</p>
		<p>{t('footer.independent')}</p>
	</div>
</footer>
