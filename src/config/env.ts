/**
 * 运行期配置：**只从环境变量读取**，缺失即抛 ConfigError，不提供任何默认值。
 * 本模块不依赖浏览器 API，可在 Node 侧单元测试中直接调用。
 */

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export type DataSource = 'mock' | 'api';

export interface AppConfig {
  /** S5-GW-028 网关接口前缀，例如 /api/v1/ai-review。 */
  apiBaseUrl: string;
  /** S2-IAM 当前登录用户 id。 */
  currentUserId: string;
  /** 数据来源：mock 使用内置虚构数据，api 走真实网关。 */
  dataSource: DataSource;
  /** 网关请求超时（毫秒）。 */
  requestTimeoutMs: number;
}

export const REQUIRED_ENV_KEYS = [
  'VITE_APP_API_BASE_URL',
  'VITE_APP_CURRENT_USER_ID',
  'VITE_APP_DATA_SOURCE',
  'VITE_APP_REQUEST_TIMEOUT_MS',
] as const;

function readRaw(env: Record<string, string | undefined>, key: string): string | undefined {
  const raw = env[key];
  if (raw === undefined || raw === null) return undefined;
  const text = String(raw).trim();
  return text.length === 0 ? undefined : text;
}

export function loadConfig(env: Record<string, string | undefined>): AppConfig {
  const missing: string[] = [];
  const values: Record<string, string> = {};
  for (const key of REQUIRED_ENV_KEYS) {
    const value = readRaw(env, key);
    if (value === undefined) {
      missing.push(key);
    } else {
      values[key] = value;
    }
  }
  if (missing.length > 0) {
    throw new ConfigError(
      `ConfigError: 缺少必需的环境变量 ${missing.join(', ')}；配置只从环境变量读取，不设默认值。`,
    );
  }

  const dataSource = values.VITE_APP_DATA_SOURCE;
  if (dataSource !== 'mock' && dataSource !== 'api') {
    throw new ConfigError(
      `ConfigError: 环境变量 VITE_APP_DATA_SOURCE 只能是 mock 或 api，当前为 "${dataSource}"。`,
    );
  }

  const timeoutRaw = values.VITE_APP_REQUEST_TIMEOUT_MS;
  const timeout = Number(timeoutRaw);
  if (!Number.isInteger(timeout) || timeout <= 0) {
    throw new ConfigError(
      `ConfigError: 环境变量 VITE_APP_REQUEST_TIMEOUT_MS 必须是正整数毫秒数，当前为 "${timeoutRaw}"。`,
    );
  }

  return {
    apiBaseUrl: values.VITE_APP_API_BASE_URL,
    currentUserId: values.VITE_APP_CURRENT_USER_ID,
    dataSource,
    requestTimeoutMs: timeout,
  };
}

/** 读取构建期注入的环境变量集合（Vite 只暴露 VITE_ 前缀）。 */
export function readViteEnv(): Record<string, string | undefined> {
  return import.meta.env as unknown as Record<string, string | undefined>;
}

