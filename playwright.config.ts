import { defineConfig, devices } from '@playwright/test';

/** Same base path as on GitHub Pages, so the tests cover the deployed configuration. */
const BASE_PATH = '/belgium-simulator';
const PORT = 4173;

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL: `http://localhost:${PORT}${BASE_PATH}/`,
		trace: 'retain-on-failure'
	},
	projects: [
		{
			name: 'laptop',
			use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } }
		},
		{ name: 'phone', use: { ...devices['Pixel 7'] } }
	],
	webServer: {
		command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
		env: { BASE_PATH },
		port: PORT,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	}
});
