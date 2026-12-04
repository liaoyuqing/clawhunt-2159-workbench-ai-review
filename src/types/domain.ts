/** 领域模型：AI 复核队列（对接 S5-GW-028 模型网关与 AI 复核队列）。 */

/** 复核级别：L0 灰 / L1 蓝 / L2 橙。 */
export type ReviewLevel = 'L0' | 'L1' | 'L2';

/** 复核单状态机：待复核 → 待审批 → 已生效；退回/驳回为终止分支，可重新提交。 */
export type ReviewStatus = 'pending_review' | 'pending_approval' | 'effective' | 'returned' | 'rejected';

/** 表单字段类型；json 为复杂字段，退化为 JSON 编辑器。 */
export type DraftFieldType = 'text' | 'textarea' | 'number' | 'select' | 'boolean' | 'json';

export interface DraftFieldOption {
  label: string;
  value: string;
}

export interface DraftFieldSchema {
  key: string;
  label: string;
  type: DraftFieldType;
  required?: boolean;
  description?: string;
  options?: DraftFieldOption[];
  unit?: string;
}

export type DraftValue = string | number | boolean | null | DraftValue[] | { [k: string]: DraftValue };

export type DraftPayload = Record<string, DraftValue>;

/** 当前用户（来自 S2-IAM 身份、角色与数据范围）。 */
export interface AppUser {
  id: string;
  name: string;
  role: string;
}

export interface ReviewTask {
  id: string;
  title: string;
  /** 所属功能模块（列表页「功能」列与筛选维度）。 */
  feature: string;
  featureCode: string;
  level: ReviewLevel;
  status: ReviewStatus;
  /** 起草人用户 id。 */
  drafterId: string;
  /** 复核人用户 id（待我复核标签页按此归属）。 */
  reviewerId?: string;
  /** 审批人用户 id。 */
  approverId?: string;
  /** 提交时间（ISO 字符串）。 */
  submittedAt: string;
  /** 过期时间（ISO 字符串），用于「距过期天数」。 */
  expireAt: string;
  /** 当前稿的表单 schema，决定右栏渲染方式。 */
  schema: DraftFieldSchema[];
  /** AI 原稿（只读基线）。 */
  aiDraft: DraftPayload;
  /** 当前稿（可编辑）。 */
  currentDraft: DraftPayload;
  /** 最近一次退回/驳回意见。 */
  opinion?: string;
  updatedAt: string;
}

export interface TaskListQuery {
  tab: string;
  feature?: string;
  level?: string;
}

export interface OpinionPayload {
  opinion: string;
}

