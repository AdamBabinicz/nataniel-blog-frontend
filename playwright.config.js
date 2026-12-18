const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 30000,
  use: { baseURL: 'http://127.0.0.1:4173', headless: true },
  webServer: { command: 'node e2e/static-server.js', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI },
});
