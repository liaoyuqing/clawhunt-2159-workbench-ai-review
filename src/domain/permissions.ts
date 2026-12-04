import type { AppUser, ReviewTask } from '../types/domain';

export type ReviewActionKey = 'pass_review' | 'return_task' | 'approve' | 'reject' | 'resubmit';

export interface ActionState {
  key: ReviewActionKey;
  label: string;
  visible: boolean;
  /** 是否必须填写意见（退回、驳回为 true）。 */
  requiresOpinion: boolean;
  theme: 'primary' | 'default' | 'danger';
  /** 不可用原因（仅在隐藏或禁用时给出，用于页面提示）。 */
  reason?: string;
}

export interface ActionPlan {
  actions: ActionState[];
  /** 审批人与起草人相同、或当前用户为起草人时的说明文案。 */
  approveBlockReason?: string;
}

/**
 * 操作按钮按「状态 + 角色」计算可见性。
 *
 * AC4 硬约束：批准按钮的可见性表达式必须显式排除起草人——
 *   visible = isApprover && !isDrafter && !selfApproval
 * 「当前用户是起草人、审批人是他人」时，不能只靠 isApprover=false 把按钮藏起来，
 * 必须由 !isDrafter 这条起草人判据独立兜住；只有审批人本人、且他不是起草人、
 * 也不是「审批人=起草人」的自审批单时才渲染「批准」。
 * 审批阻断说明分两种：自审批（审批人=起草人）、起草人想批他人的单（需改派审批人）。
 */
export function planActions(task: ReviewTask, currentUser: AppUser): ActionPlan {
  const actions: ActionState[] = [];
  const isReviewer = task.reviewerId === currentUser.id;
  const isApprover = task.approverId === currentUser.id;
  const isDrafter = task.drafterId === currentUser.id;
  const selfApproval = Boolean(task.approverId) && task.approverId === task.drafterId;
  let approveBlockReason: string | undefined;

  if (task.status === 'pending_approval' && isDrafter && !isApprover) {
    approveBlockReason = '当前用户是本条起草人，起草人不能自批，请改派其他审批人后再审批。';
  } else if (selfApproval && task.status !== 'effective' && (isApprover || isDrafter)) {
    approveBlockReason =
      '审批人与起草人为同一人，按双人复核规则不提供「批准」入口；请改派其他审批人后重新提交。';
  }

  if (task.status === 'pending_review') {
    actions.push({
      key: 'pass_review',
      label: '复核通过',
      visible: isReviewer,
      requiresOpinion: false,
      theme: 'primary',
      reason: isReviewer ? undefined : '当前用户不是本条复核人',
    });
    actions.push({
      key: 'return_task',
      label: '退回',
      visible: isReviewer,
      requiresOpinion: true,
      theme: 'default',
      reason: isReviewer ? undefined : '当前用户不是本条复核人',
    });
  }

  if (task.status === 'pending_approval') {
    actions.push({
      key: 'approve',
      label: '批准',
      // AC4：isDrafter 是独立且必须的判据，不能只靠 isApprover 隐藏按钮。
      visible: isApprover && !isDrafter && !selfApproval,
      requiresOpinion: false,
      theme: 'primary',
      reason: selfApproval
        ? '审批人与起草人为同一人，不提供「批准」入口'
        : isDrafter
          ? '当前用户是本条起草人，起草人不能自批，请改派审批人'
          : isApprover
            ? undefined
            : '当前用户不是本条审批人',
    });
    actions.push({
      key: 'reject',
      label: '驳回',
      visible: isApprover,
      requiresOpinion: true,
      theme: 'danger',
      reason: isApprover ? undefined : '当前用户不是本条审批人',
    });
  }

  if (task.status === 'returned' || task.status === 'rejected') {
    actions.push({
      key: 'resubmit',
      label: '重新提交',
      visible: isDrafter,
      requiresOpinion: false,
      theme: 'primary',
      reason: isDrafter ? undefined : '当前用户不是本条起草人',
    });
  }

  return { actions, approveBlockReason };
}

export function visibleActions(task: ReviewTask, currentUser: AppUser): ActionState[] {
  return planActions(task, currentUser).actions.filter((action) => action.visible);
}

/** 该操作是否必须填写意见（退回、驳回）。 */
export function requiresOpinion(actionKey: ReviewActionKey): boolean {
  return actionKey === 'return_task' || actionKey === 'reject';
}

/** 意见校验：仅空白字符也视为空。 */
export function validateOpinion(actionKey: ReviewActionKey, opinion: string): string | undefined {
  if (!requiresOpinion(actionKey)) return undefined;
  if (opinion.trim().length === 0) {
    return actionKey === 'return_task' ? '退回必须填写意见' : '驳回必须填写意见';
  }
  return undefined;
}
