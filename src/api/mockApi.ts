import { MOCK_TASKS, MOCK_USERS } from '../mock/tasks';
import type { AiReviewApi, PerformActionPayload } from './types';
import type { AppUser, DraftPayload, ReviewTask } from '../types/domain';
import { requiresOpinion, type ReviewActionKey } from '../domain/permissions';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const NEXT_STATUS: Record<ReviewActionKey, ReviewTask['status'] | null> = {
  pass_review: 'pending_approval',
  return_task: 'returned',
  approve: 'effective',
  reject: 'rejected',
  resubmit: 'pending_review',
};

/**
 * 内存版 mock 实现：全部数据为虚构种子，动作会就地推进状态，便于组件测试断言。
 * 真实网关对接见 httpApi.ts 与 README「对接 S5-GW-028」。
 */
export function createMockApi(seed: ReviewTask[] = MOCK_TASKS): AiReviewApi {
  let store: ReviewTask[] = clone(seed);

  function find(id: string): ReviewTask {
    const task = store.find((item) => item.id === id);
    if (!task) throw new Error(`复核单 ${id} 不存在`);
    return task;
  }

  return {
    async listTasks() {
      return clone(store);
    },

    async getTask(id: string) {
      const task = store.find((item) => item.id === id);
      return task ? clone(task) : null;
    },

    async saveDraft(id: string, draft: DraftPayload) {
      const task = find(id);
      task.currentDraft = clone(draft);
      task.updatedAt = new Date().toISOString();
      return clone(task);
    },

    async performAction(id: string, action: ReviewActionKey, payload?: PerformActionPayload) {
      const task = find(id);
      const opinion = (payload?.opinion ?? '').trim();
      if (requiresOpinion(action) && opinion.length === 0) {
        throw new Error(action === 'return_task' ? '退回必须填写意见' : '驳回必须填写意见');
      }
      const next = NEXT_STATUS[action];
      if (!next) throw new Error(`不支持的操作：${action}`);
      task.status = next;
      if (opinion) task.opinion = opinion;
      task.updatedAt = new Date().toISOString();
      if (action === 'resubmit') {
        task.opinion = undefined;
      }
      return clone(task);
    },

    async listUsers(): Promise<AppUser[]> {
      return clone(MOCK_USERS);
    },
  };
}

