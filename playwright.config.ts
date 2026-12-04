import { defineConfig } from '@playwright/test';

const port = Number(process.env.RELOOP_TEST_PORT || 3100);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: 'tests/browser',
  outputDir: 'coverage/browser',
  workers: 2,
  use: {
    baseURL,
    browserName: 'chromium',
    reducedMotion: 'reduce',
    launchOptions: {
      executablePath: process.env.RELOOP_CHROMIUM_PATH,
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
    },
  },
  projects: [
    { name: 'fixtures', testMatch: 'reloop.spec.ts' },
    { name: 'production', testMatch: 'production.spec.ts', use: { baseURL: `http://127.0.0.1:${port + 1}` } },
  ],
  webServer: [{
    command: `npm run build:fixtures && NODE_ENV=production RELOOP_FIXTURE_SERVER=1 PORT=${port} npm start`,
    url: baseURL + '/api/health',
    reuseExistingServer: false,
  }, {
    command: `NODE_ENV=production PORT=${port + 1} npm start`,
    url: `http://127.0.0.1:${port + 1}/api/health`,
    reuseExistingServer: false,
  }],
});
