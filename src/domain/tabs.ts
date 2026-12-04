import type { ReviewTask } from '../types/domain';

export type ReviewTabKey =
  | 'pending_review'
  | 'pending_approval'
  | 'initiated'
  | 'effective'
  | 'returned_rejected';

export interface ReviewTabDef {
  key: ReviewTabKey;
  label: string;
  /** 该标签页的判定口径，渲染在列表页说明区，便于验收核对。 */
  description: string;
}

/** 列表页固定 5 个标签页（顺序即页面展示顺序）。 */
export const REVIEW_TABS: ReviewTabDef[] = [
  { key: 'pending_review', label: '待我复核', description: '状态为待复核且复核人是我' },
  { key: 'pending_approval', label: '待我审批', description: '状态为待审批且审批人是我' },
  { key: 'initiated', label: '我发起的', description: '起草人是我' },
  { key: 'effective', label: '已生效', description: '已生效（只读）' },
  { key: 'returned_rejected', label: '已退回 / 驳回', description: '已退回或已驳回' },
];

export const DEFAULT_TAB: ReviewTabKey = 'pending_review';

export function filterTasksByTab(
  tasks: ReviewTask[],
  tab: ReviewTabKey,
  currentUserId: string,
): ReviewTask[] {
  switch (tab) {
    case 'pending_review':
      return tasks.filter((t) => t.status === 'pending_review' && t.reviewerId === currentUserId);
    case 'pending_approval':
      return tasks.filter((t) => t.status === 'pending_approval' && t.approverId === currentUserId);
    case 'initiated':
      return tasks.filter((t) => t.drafterId === currentUserId);
    case 'effective':
      return tasks.filter((t) => t.status === 'effective');
    case 'returned_rejected':
      return tasks.filter((t) => t.status === 'returned' || t.status === 'rejected');
    default:
      return [];
  }
}

/** 功能维度筛选：空字符串表示不过滤。 */
export function filterTasksByFeature(tasks: ReviewTask[], featureCode: string): ReviewTask[] {
  if (!featureCode) return tasks;
  return tasks.filter((t) => t.featureCode === featureCode);
}

/** 级别维度筛选：空字符串表示不过滤。 */
export function filterTasksByLevel(tasks: ReviewTask[], level: string): ReviewTask[] {
  if (!level) return tasks;
  return tasks.filter((t) => t.level === level);
}

export function collectFeatureOptions(tasks: ReviewTask[]): { label: string; value: string }[] {
  const seen = new Map<string, string>();
  for (const task of tasks) {
    if (!seen.has(task.featureCode)) seen.set(task.featureCode, task.feature);
  }
  return [...seen.entries()].map(([value, label]) => ({ label, value }));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** 距过期天数：向上取整；已过期为负值。 */
export function daysToExpire(expireAt: string, now: Date = new Date()): number {
  const diff = new Date(expireAt).getTime() - now.getTime();
  return Math.ceil(diff / DAY_MS);
}

