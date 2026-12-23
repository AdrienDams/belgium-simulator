import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import ts from 'typescript-eslint';

export default defineConfig(
	includeIgnoreFile(import.meta.dirname + '/.gitignore'),
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	// TypeScript already reports undefined identifiers.
	{ rules: { 'no-undef': 'off' } },
	{
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: { parserOptions: { parser: ts.parser } }
	}
);
