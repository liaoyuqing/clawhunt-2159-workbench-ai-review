import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReviewDetailPage } from '../src/pages/ReviewDetailPage';
import { AI_NOTICE_TEXT } from '../src/components/NoticeBanner';
import { MOCK_TASKS, MOCK_USERS } from '../src/mock/tasks';

const user1001 = MOCK_USERS.find((user) => user.id === 'usr-1001')!;
const task = (id: string) => MOCK_TASKS.find((item) => item.id === id)!;

function renderDetail(id: string) {
  const onBack = vi.fn();
  const onAction = vi.fn();
  const onSaveDraft = vi.fn();
  render(
    <ReviewDetailPage
      task={task(id)}
      users={MOCK_USERS}
      currentUser={user1001}
      onBack={onBack}
      onAction={onAction}
      onSaveDraft={onSaveDraft}
    />,
  );
  return { onBack, onAction, onSaveDraft };
}

describe('详情页：左右对比与差异高亮（AC2）', () => {
  it('顶部固定提示与左右两栏标题都渲染', () => {
    renderDetail('task-2003');
    expect(screen.getByText(AI_NOTICE_TEXT)).toBeInTheDocument();
    expect(screen.getByText('AI 原稿（只读）')).toBeInTheDocument();
    expect(screen.getByText('当前稿（可编辑）')).toBeInTheDocument();
    expect(screen.getByTestId('draft-compare')).toBeInTheDocument();
  });

  it('变化字段整行高亮，并列出差异路径', () => {
    renderDetail('task-2003');
    const changedRows = document.querySelectorAll('[data-changed="true"]');
    expect(changedRows.length).toBeGreaterThan(0);
    expect(screen.getByTestId('compare-row-title')).toHaveAttribute('data-changed', 'true');
    expect(screen.getByTestId('compare-row-title').className).toContain('is-changed');
    expect(screen.getAllByText(/差异路径：/).length).toBeGreaterThan(0);
    expect(screen.getByTestId('diff-summary').textContent).toMatch(/6 个字段/);
  });

  it('反向对照：未变化字段不高亮（已生效单只有工位数不同）', () => {
    renderDetail('task-2008');
    expect(screen.getByTestId('compare-row-companyName')).toHaveAttribute('data-changed', 'false');
    expect(screen.getByTestId('compare-row-companyName').className).not.toContain('is-changed');
    expect(screen.getByTestId('compare-row-seatCount')).toHaveAttribute('data-changed', 'true');
    expect(document.querySelectorAll('[data-changed="true"]')).toHaveLength(1);
  });

  it('已生效复核单右栏只读，并给出原因', () => {
    renderDetail('task-2008');
    expect(screen.getByText('当前稿（只读）')).toBeInTheDocument();
    expect(screen.getByTestId('dirty-hint').textContent).toContain('只读');
    expect(within(screen.getByTestId('draft-compare')).queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.getByTestId('save-draft')).toHaveAttribute('disabled');
  });
});

describe('详情页：批准按钮按角色渲染（AC4）', () => {
  it('当前用户是起草人且审批人=起草人时，L2 详情页不渲染「批准」并提示原因', () => {
    renderDetail('task-2007');
    expect(task('task-2007').level).toBe('L2');
    expect(screen.queryByTestId('action-approve')).toBeNull();
    expect(screen.queryByRole('button', { name: '批准' })).toBeNull();
    expect(screen.getByTestId('approve-block-reason').textContent).toContain('审批人与起草人为同一人');
    // 驳回仍应可用，说明不是「整栏被隐藏」
    expect(screen.getByTestId('action-reject')).toBeInTheDocument();
  });

  it('反向对照：审批人≠起草人时，同一用户看到「批准」且无拦截提示', () => {
    renderDetail('task-2005');
    expect(screen.getByTestId('action-approve')).toBeInTheDocument();
    expect(screen.queryByTestId('approve-block-reason')).toBeNull();
  });

  it('当前用户=起草人、审批人为他人：由「起草人」判据不渲染「批准」，并提示改派审批人', () => {
    // AC4 的字面场景：当前用户就是起草人，但审批人是别人（非自审批）。
    // MOCK_TASKS 里没有这种 L2 单（task-2007 的审批人等于起草人），这里以真实
    // 种子 task-2007 为底、仅把审批人换成他人：不新增全局种子，以免改变列表页
    // 5 个标签的计数与 domain.test 的精确断言（避免靠改期望数字来凑绿）。
    const draftersOwnTask = { ...task('task-2007'), approverId: 'usr-1002' };
    expect(draftersOwnTask.level).toBe('L2');
    expect(draftersOwnTask.status).toBe('pending_approval');
    expect(draftersOwnTask.drafterId).toBe('usr-1001');
    expect(draftersOwnTask.approverId).not.toBe('usr-1001');

    render(
      <ReviewDetailPage
        task={draftersOwnTask}
        users={MOCK_USERS}
        currentUser={user1001}
        onBack={vi.fn()}
        onAction={vi.fn()}
        onSaveDraft={vi.fn()}
      />,
    );

    // 起草人不是审批人：批准与驳回都不该渲染
    expect(screen.queryByTestId('action-approve')).toBeNull();
    expect(screen.queryByRole('button', { name: '批准' })).toBeNull();
    expect(screen.queryByTestId('action-reject')).toBeNull();
    // 拦截文案必须点名「起草人」判据，而不是只靠 isApprover 偶合隐藏
    const reason = screen.getByTestId('approve-block-reason').textContent ?? '';
    expect(reason).toContain('起草人不能自批');
    expect(reason).toContain('改派');
  });

  it('同一单据切到审批人视角即可批准：证明隐藏来自起草人判据而非 isApprover 单条件', () => {
    // 与上一条同 task、同字段，仅把当前用户换成审批人 usr-1002：
    // 同一张单可批准，说明上一条的「无批准」不是整单不可批，而是当前用户是起草人。
    const approverView = { ...task('task-2007'), approverId: 'usr-1002' };
    render(
      <ReviewDetailPage
        task={approverView}
        users={MOCK_USERS}
        currentUser={MOCK_USERS.find((user) => user.id === 'usr-1002')!}
        onBack={vi.fn()}
        onAction={vi.fn()}
        onSaveDraft={vi.fn()}
      />,
    );
    expect(screen.getByTestId('action-approve')).toBeInTheDocument();
    expect(screen.queryByTestId('approve-block-reason')).toBeNull();
  });
});

describe('详情页：当前稿可编辑并保存', () => {
  it('修改字段后保存按钮可用，保存回传修改后的当前稿', async () => {
    const { onSaveDraft } = renderDetail('task-2003');
    const saveButton = screen.getByTestId('save-draft');
    expect(saveButton).toHaveAttribute('disabled');

    const titleRow = screen.getByTestId('compare-row-title');
    const input = within(titleRow).getByRole('textbox');
    expect(saveButton).toHaveAttribute('disabled');
    await userEvent.type(input, '（复核补充）');
    expect(screen.getByTestId('save-draft')).not.toHaveAttribute('disabled');
    expect(screen.getByTestId('dirty-hint').textContent).toContain('未保存修改');

    await userEvent.click(screen.getByTestId('save-draft'));
    expect(onSaveDraft).toHaveBeenCalledTimes(1);
    const submitted = onSaveDraft.mock.calls[0][0] as Record<string, unknown>;
    expect(submitted.title).toBe('会员企业 D 产线升级与备件供应需求（复核补充）');
  });

  it('复杂字段退化为 JSON 编辑器，语法错误时给出提示', async () => {
    renderDetail('task-2003');
    const jsonRow = screen.getByTestId('compare-row-resourcePlan');
    const editor = within(jsonRow).getByRole('textbox');
    await userEvent.clear(editor);
    await userEvent.type(editor, '{{');
    expect(within(jsonRow).getByText(/JSON 语法错误/)).toBeInTheDocument();
  });
});
