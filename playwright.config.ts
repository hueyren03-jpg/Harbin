import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
 testDir:'./test/browser', retries:0,workers:1,timeout:35_000,
 use:{...devices['Desktop Chrome'],channel:'chrome',baseURL:'http://127.0.0.1:4173',trace:'retain-on-failure'},
 webServer:{command:'npm run dev -- --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI},
});
