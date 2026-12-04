import type { AiReviewApi, PerformActionPayload } from './types';
import type { AppConfig } from '../config/env';
import type { AppUser, DraftPayload, ReviewTask } from '../types/domain';
import type { ReviewActionKey } from '../domain/permissions';

/**
 * 真实网关实现（S5-GW-028 模型网关与 AI 复核队列）。
 * 接口路径与 README「对接 S5-GW-028」一节保持一致：
 *   GET   {apiBaseUrl}/tasks
 *   GET   {apiBaseUrl}/tasks/{id}
 *   PATCH {apiBaseUrl}/tasks/{id}/draft
 *   POST  {apiBaseUrl}/tasks/{id}/actions
 * 用户目录由 S2-IAM 提供：GET {apiBaseUrl}/iam/users。
 */
export function createHttpApi(config: AppConfig): AiReviewApi {
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.requestTimeoutMs);
    try {
      const response = await fetch(`${config.apiBaseUrl}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'X-User-Id': config.currentUserId,
          ...(init?.headers ?? {}),
        },
      });
      if (!response.ok) {
        throw new Error(`网关返回 ${response.status}：${path}`);
      }
      return (await response.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    listTasks: () => request<ReviewTask[]>('/tasks'),
    getTask: async (id: string) => {
      try {
        return await request<ReviewTask>(`/tasks/${id}`);
      } catch {
        return null;
      }
    },
    saveDraft: (id: string, draft: DraftPayload) =>
      request<ReviewTask>(`/tasks/${id}/draft`, {
        method: 'PATCH',
        body: JSON.stringify({ currentDraft: draft }),
      }),
    performAction: (id: string, action: ReviewActionKey, payload?: PerformActionPayload) =>
      request<ReviewTask>(`/tasks/${id}/actions`, {
        method: 'POST',
        body: JSON.stringify({ action, opinion: payload?.opinion ?? null }),
      }),
    listUsers: () => request<AppUser[]>('/iam/users'),
  };
}

