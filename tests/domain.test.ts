import { describe, expect, it } from 'vitest';
import { REVIEW_TABS, daysToExpire, filterTasksByFeature, filterTasksByLevel, filterTasksByTab } from '../src/domain/tabs';
import { planActions, validateOpinion, visibleActions } from '../src/domain/permissions';
import { countChangedFields, deepDiffPaths, diffDraftFields } from '../src/domain/diff';
import { MOCK_TASKS, MOCK_USERS } from '../src/mock/tasks';
import { LEVEL_META } from '../src/components/LevelTag';
import { STATUS_META } from '../src/components/StatusTag';

const user1001 = MOCK_USERS.find((user) => user.id === 'usr-1001')!;
const user1002 = MOCK_USERS.find((user) => user.id === 'usr-1002')!;
const task = (id: string) => MOCK_TASKS.find((item) => item.id === id)!;

describe('列表页 5 个标签页', () => {
  it('标签页数量为 5，且已退回与驳回合并为一个标签页', () => {
    expect(REVIEW_TABS).toHaveLength(5);
    expect(REVIEW_TABS.map((tab) => tab.label)).toEqual([
      '待我复核',
      '待我审批',
      '我发起的',
      '已生效',
      '已退回 / 驳回',
    ]);
  });

  it('每个标签页按状态 + 角色归属过滤', () => {
    expect(filterTasksByTab(MOCK_TASKS, 'pending_review', user1001.id).map((item) => item.id)).toEqual([
      'task-2001',
      'task-2002',
      'task-2003',
    ]);
    expect(filterTasksByTab(MOCK_TASKS, 'pending_approval', user1001.id).map((item) => item.id)).toEqual([
      'task-2004',
      'task-2005',
      'task-2007',
    ]);
    expect(filterTasksByTab(MOCK_TASKS, 'initiated', user1001.id).map((item) => item.id)).toEqual([
      'task-2006',
      'task-2007',
      'task-2010',
    ]);
    expect(filterTasksByTab(MOCK_TASKS, 'effective', user1001.id).map((item) => item.id)).toEqual(['task-2008']);
    expect(filterTasksByTab(MOCK_TASKS, 'returned_rejected', user1001.id).map((item) => item.id)).toEqual([
      'task-2009',
      'task-2010',
    ]);
  });

  it('功能与级别筛选可叠加，空字符串不过滤', () => {
    expect(filterTasksByFeature(MOCK_TASKS, 'member-center').map((item) => item.id)).toEqual([
      'task-2001',
      'task-2005',
      'task-2008',
    ]);
    expect(filterTasksByLevel(MOCK_TASKS, 'L2').map((item) => item.id)).toEqual([
      'task-2003',
      'task-2005',
      'task-2007',
      'task-2009',
    ]);
    expect(filterTasksByFeature(filterTasksByLevel(MOCK_TASKS, 'L2'), 'member-center').map((item) => item.id)).toEqual([
      'task-2005',
    ]);
    expect(filterTasksByFeature(MOCK_TASKS, '')).toHaveLength(MOCK_TASKS.length);
  });
});

describe('级别标签三种颜色（AC1）', () => {
  it('L0 / L1 / L2 三档色值互不相同', () => {
    const colors = [LEVEL_META.L0.color, LEVEL_META.L1.color, LEVEL_META.L2.color];
    expect(new Set(colors).size).toBe(3);
    expect(LEVEL_META.L0.text).toBe('L0');
    expect(LEVEL_META.L1.text).toBe('L1');
    expect(LEVEL_META.L2.text).toBe('L2');
  });

  it('状态标签覆盖五种状态', () => {
    expect(Object.keys(STATUS_META).sort()).toEqual([
      'effective',
      'pending_approval',
      'pending_review',
      'rejected',
      'returned',
    ]);
  });
});

describe('距过期天数', () => {
  it('未来为正、过去为负，按天向上取整', () => {
    const now = new Date('2026-12-04T00:00:00.000Z');
    expect(daysToExpire('2026-12-06T00:00:00.000Z', now)).toBe(2);
    expect(daysToExpire('2026-12-02T00:00:00.000Z', now)).toBe(-2);
    expect(daysToExpire('2026-12-04T06:00:00.000Z', now)).toBe(1);
  });
});

describe('字段级差异', () => {
  it('按 schema 逐字段比对并给出差异路径', () => {
    const schema = [
      { key: 'title', label: '标题', type: 'text' as const },
      { key: 'plan', label: '资源投放计划', type: 'json' as const },
    ];
    const diffs = diffDraftFields(
      schema,
      { title: 'A', plan: { weeks: 2, owners: ['u1'] } },
      { title: 'A', plan: { weeks: 4, owners: ['u1'] } },
    );
    expect(diffs[0].changed).toBe(false);
    expect(diffs[1].changed).toBe(true);
    expect(diffs[1].changedPaths).toEqual(['weeks']);
    expect(countChangedFields(diffs)).toBe(1);
  });

  it('deepDiffPaths 对数组按下标递归', () => {
    expect(deepDiffPaths([1, 2], [1, 3])).toEqual(['[1]']);
    expect(deepDiffPaths({ a: 1 }, { a: 1 })).toEqual([]);
  });
});

describe('操作可见性：批准按钮在审批人=起草人时一律不渲染（AC4）', () => {
  it('task-2007（L2，审批人=起草人）不渲染批准，并给出原因', () => {
    const plan = planActions(task('task-2007'), user1001);
    const visible = visibleActions(task('task-2007'), user1001).map((action) => action.key);
    expect(visible).not.toContain('approve');
    expect(visible).toContain('reject');
    expect(plan.approveBlockReason).toContain('审批人与起草人为同一人');
  });

  it('反向对照：task-2005（审批人≠起草人）对同一用户渲染批准', () => {
    const visible = visibleActions(task('task-2005'), user1001).map((action) => action.key);
    expect(visible).toContain('approve');
    expect(planActions(task('task-2005'), user1001).approveBlockReason).toBeUndefined();
  });

  it('非本条审批人看不到批准与驳回', () => {
    expect(visibleActions(task('task-2005'), user1002).map((action) => action.key)).toEqual([]);
  });

  it('当前用户=起草人、审批人为他人：approve.visible 为 false 且原因点名起草人（AC4 硬约束）', () => {
    const drafterView = { ...task('task-2007'), approverId: 'usr-1002' };
    const plan = planActions(drafterView, user1001);
    const approve = plan.actions.find((action) => action.key === 'approve')!;
    expect(approve.visible).toBe(false);
    expect(approve.reason).toContain('起草人不能自批');
    expect(plan.approveBlockReason).toContain('起草人不能自批');
    // 同一张单换成审批人视角即可批准，排除「整单不可批」的假绿。
    expect(visibleActions(drafterView, user1002).map((action) => action.key)).toContain('approve');
  });
});

describe('意见校验（AC3 的纯函数口径）', () => {
  it('退回与驳回必须填写意见，纯空白同样不通过', () => {
    expect(validateOpinion('return_task', '')).toBe('退回必须填写意见');
    expect(validateOpinion('reject', '   ')).toBe('驳回必须填写意见');
    expect(validateOpinion('return_task', '请补充预算口径')).toBeUndefined();
  });

  it('非意见类操作不受影响', () => {
    expect(validateOpinion('approve', '')).toBeUndefined();
    expect(validateOpinion('pass_review', '')).toBeUndefined();
    expect(validateOpinion('resubmit', '')).toBeUndefined();
  });
});
