import { describe, expect, it } from 'vitest';
import { ConfigError, REQUIRED_ENV_KEYS, loadConfig } from '../src/config/env';

const completeEnv = {
  VITE_APP_API_BASE_URL: '/api/v1/ai-review',
  VITE_APP_CURRENT_USER_ID: 'usr-1001',
  VITE_APP_DATA_SOURCE: 'mock',
  VITE_APP_REQUEST_TIMEOUT_MS: '15000',
};

describe('运行期配置：只从环境变量读取，缺失即 ConfigError', () => {
  it('四项环境变量齐全时返回配置，且不做任何隐式默认', () => {
    const config = loadConfig(completeEnv);
    expect(config).toEqual({
      apiBaseUrl: '/api/v1/ai-review',
      currentUserId: 'usr-1001',
      dataSource: 'mock',
      requestTimeoutMs: 15000,
    });
  });

  it('缺少任意一项都抛 ConfigError，并在消息中点名缺失的键', () => {
    for (const key of REQUIRED_ENV_KEYS) {
      const env: Record<string, string | undefined> = { ...completeEnv };
      delete env[key];
      expect(() => loadConfig(env)).toThrowError(ConfigError);
      expect(() => loadConfig(env)).toThrowError(new RegExp(key));
    }
  });

  it('空白字符串等价于缺失，不会被当成默认值使用', () => {
    expect(() => loadConfig({ ...completeEnv, VITE_APP_API_BASE_URL: '   ' })).toThrowError(ConfigError);
  });

  it('数据来源只允许 mock 或 api', () => {
    expect(() => loadConfig({ ...completeEnv, VITE_APP_DATA_SOURCE: 'sqlite' })).toThrowError(ConfigError);
    expect(loadConfig({ ...completeEnv, VITE_APP_DATA_SOURCE: 'api' }).dataSource).toBe('api');
  });

  it('超时必须是正整数毫秒', () => {
    expect(() => loadConfig({ ...completeEnv, VITE_APP_REQUEST_TIMEOUT_MS: '0' })).toThrowError(ConfigError);
    expect(() => loadConfig({ ...completeEnv, VITE_APP_REQUEST_TIMEOUT_MS: 'abc' })).toThrowError(ConfigError);
  });
});
