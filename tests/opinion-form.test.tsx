import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ActionBar } from '../src/components/ActionBar';
import { OpinionForm } from '../src/components/OpinionForm';
import { createMockApi } from '../src/api/mockApi';
import { MOCK_TASKS, MOCK_USERS } from '../src/mock/tasks';

const reviewer = MOCK_USERS.find((user) => user.id === 'usr-1001')!;
const task = (id: string) => MOCK_TASKS.find((item) => item.id === id)!;

describe('退回 / 驳回：意见为空时无法提交（AC3）', () => {
  it('OpinionForm 意见为空时提交按钮禁用，点击不会回调', async () => {
    const onSubmit = vi.fn();
    render(<OpinionForm actionKey="return_task" actionLabel="退回" onSubmit={onSubmit} onCancel={vi.fn()} />);
    const submit = screen.getByTestId('opinion-submit');
    expect(submit).toHaveAttribute('disabled');
    await userEvent.click(submit);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByTestId('opinion-hint')).toHaveTextContent('意见不能为空');
  });

  it('只输入空格仍然禁用（不把空白当意见）', async () => {
    const onSubmit = vi.fn();
    render(<OpinionForm actionKey="reject" actionLabel="驳回" onSubmit={onSubmit} onCancel={vi.fn()} />);
    const textarea = screen.getByPlaceholderText(/请说明驳回原因/);
    await userEvent.type(textarea, '    ');
    expect(screen.getByTestId('opinion-submit')).toHaveAttribute('disabled');
    await userEvent.click(screen.getByTestId('opinion-submit'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('反向对照：填写意见后按钮可用，提交时回传去空白后的意见', async () => {
    const onSubmit = vi.fn();
    render(<OpinionForm actionKey="return_task" actionLabel="退回" onSubmit={onSubmit} onCancel={vi.fn()} />);
    await userEvent.type(screen.getByPlaceholderText(/请说明退回原因/), '  请补充预算口径  ');
    const submit = screen.getByTestId('opinion-submit');
    expect(submit).not.toHaveAttribute('disabled');
    await userEvent.click(submit);
    expect(onSubmit).toHaveBeenCalledWith('请补充预算口径');
  });

  it('ActionBar：待复核单点「退回」后弹出意见框，空意见不可提交', async () => {
    const onAction = vi.fn();
    render(<ActionBar task={task('task-2001')} currentUser={reviewer} onAction={onAction} />);
    expect(screen.queryByTestId('opinion-form')).toBeNull();
    await userEvent.click(screen.getByTestId('action-return_task'));
    expect(screen.getByTestId('opinion-form')).toBeInTheDocument();
    expect(screen.getByTestId('opinion-submit')).toHaveAttribute('disabled');
    await userEvent.click(screen.getByTestId('opinion-submit'));
    expect(onAction).not.toHaveBeenCalled();
  });

  it('ActionBar：待审批单点「驳回」后同样受意见校验约束', async () => {
    const onAction = vi.fn();
    render(<ActionBar task={task('task-2005')} currentUser={reviewer} onAction={onAction} />);
    await userEvent.click(screen.getByTestId('action-reject'));
    expect(screen.getByTestId('opinion-submit')).toHaveAttribute('disabled');
    await userEvent.type(screen.getByPlaceholderText(/请说明驳回原因/), '金额与台账不一致');
    await userEvent.click(screen.getByTestId('opinion-submit'));
    expect(onAction).toHaveBeenCalledWith('reject', '金额与台账不一致');
  });

  it('ActionBar：无需意见的操作直接回调', async () => {
    const onAction = vi.fn();
    render(<ActionBar task={task('task-2001')} currentUser={reviewer} onAction={onAction} />);
    await userEvent.click(screen.getByTestId('action-pass_review'));
    expect(onAction).toHaveBeenCalledWith('pass_review');
    expect(screen.queryByTestId('opinion-form')).toBeNull();
  });
});

describe('mock 接口层同样拒绝空意见（双保险）', () => {
  it('performAction 收到空意见时抛出错误', async () => {
    const api = createMockApi();
    await expect(api.performAction('task-2001', 'return_task', { opinion: '   ' })).rejects.toThrow('退回必须填写意见');
    await expect(api.performAction('task-2005', 'reject', { opinion: '' })).rejects.toThrow('驳回必须填写意见');
  });

  it('反向对照：给出意见后状态正确流转', async () => {
    const api = createMockApi();
    const updated = await api.performAction('task-2001', 'return_task', { opinion: '请补充预算口径' });
    expect(updated.status).toBe('returned');
    expect(updated.opinion).toBe('请补充预算口径');
  });
});
