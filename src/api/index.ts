import type { AppConfig } from '../config/env';
import type { AiReviewApi } from './types';
import { createMockApi } from './mockApi';
import { createHttpApi } from './httpApi';

export function createApi(config: AppConfig): AiReviewApi {
  return config.dataSource === 'mock' ? createMockApi() : createHttpApi(config);
}

export type { AiReviewApi } from './types';

