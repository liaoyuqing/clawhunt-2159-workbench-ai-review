import { defineConfig, devices } from '@playwright/test';

// 配置只从环境变量读取：缺失 PW_BASE_URL 即报错，不提供默认值。
const baseURL = process.env.PW_BASE_URL;
if (!baseURL || !baseURL.trim()) {
  throw new Error(
    "ConfigError: 缺少环境变量 PW_BASE_URL（E2E 预览服务地址）。请按 README「E2E」一节设置后重跑。",
  );
}

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["json", { outputFile: "test-results/e2e-report.json" }]],
  use: {
    baseURL,
    trace: "off",
    video: "off",
    screenshot: "off",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        channel: process.env.PW_CHANNEL || undefined,
      },
    },
  ],
  webServer: {
    command: "npm run preview -- --port 4173 --strictPort",
    url: baseURL,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});