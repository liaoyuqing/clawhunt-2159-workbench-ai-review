import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// 开发/预览服务监听所有网卡，端口固定；预览地址由 E2E 侧通过 PW_BASE_URL 环境变量提供。
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    restoreMocks: true,
    reporters: ['default'],
  },
});
