import type { AppUser, DraftPayload, ReviewTask } from '../types/domain';
import type { ReviewActionKey } from '../domain/permissions';

export interface PerformActionPayload {
  opinion?: string;
}

/** AI 复核队列数据访问接口；mock 与 HTTP 两种实现共用此契约。 */
export interface AiReviewApi {
  listTasks(): Promise<ReviewTask[]>;
  getTask(id: string): Promise<ReviewTask | null>;
  saveDraft(id: string, draft: DraftPayload): Promise<ReviewTask>;
  performAction(id: string, action: ReviewActionKey, payload?: PerformActionPayload): Promise<ReviewTask>;
  listUsers(): Promise<AppUser[]>;
}

