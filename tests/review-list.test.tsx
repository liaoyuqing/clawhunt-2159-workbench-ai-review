import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReviewListPage } from '../src/pages/ReviewListPage';
import { MOCK_TASKS, MOCK_USERS } from '../src/mock/tasks';

const currentUser = MOCK_USERS.find((user) => user.id === 'usr-1001')!;

function renderPage(overrides: { initialLevel?: string; initialFeatureCode?: string } = {}) {
  const onOpenTask = vi.fn();
  render(
    <ReviewListPage
      tasks={MOCK_TASKS}
      users={MOCK_USERS}
      currentUser={currentUser}
      onOpenTask={onOpenTask}
      {...overrides}
    />,
  );
  return { onOpenTask };
}

describe('列表页：5 个标签页（AC1）', () => {
  it('渲染 5 个标签页并带各页条数', () => {
    renderPage();
    expect(screen.getByTestId('review-tabs')).toBeInTheDocument();
    expect(screen.getByText('待我复核（3）')).toBeInTheDocument();
    expect(screen.getByText('待我审批（3）')).toBeInTheDocument();
    expect(screen.getByText('我发起的（3）')).toBeInTheDocument();
    expect(screen.getByText('已生效（1）')).toBeInTheDocument();
    expect(screen.getByText('已退回 / 驳回（2）')).toBeInTheDocument();
  });

  it('默认停在「待我复核」，只展示复核人是我且待复核的单', () => {
    renderPage();
    expect(screen.getByText('会员企业资料补全建议（第 1 批）')).toBeInTheDocument();
    expect(screen.getByText('资源对接摘要生成（绿色能源专场）')).toBeInTheDocument();
    expect(screen.getByText('商机流转阶段建议（智能制造客群）')).toBeInTheDocument();
    // 反向对照：其他标签页的单不应出现在当前表格里
    expect(screen.queryByText('已生效：会员资料批量补全（第 0 批）')).toBeNull();
    expect(screen.queryByText('我发起的：会员分级规则说明')).toBeNull();
  });

  it('切换标签页后展示该页口径的单', async () => {
    renderPage();
    await userEvent.click(screen.getByText('已退回 / 驳回（2）'));
    expect(screen.getByText('已退回：商机流转建议（会员企业 G）')).toBeInTheDocument();
    expect(screen.getByText('已驳回：AI 生成招商周报（第 47 周）')).toBeInTheDocument();
    expect(screen.queryByText('会员企业资料补全建议（第 1 批）')).toBeNull();
  });
});

describe('列表页：级别标签与筛选', () => {
  it('表格里渲染三种级别标签，级别可由 data-level 断言', () => {
    renderPage();
    expect(screen.getByTestId('level-tag-L0')).toHaveAttribute('data-level', 'L0');
    expect(screen.getByTestId('level-tag-L1')).toHaveAttribute('data-level', 'L1');
    expect(screen.getByTestId('level-tag-L2')).toHaveAttribute('data-level', 'L2');
  });

  it('按级别筛选后只剩该级别的单', () => {
    renderPage({ initialLevel: 'L2' });
    expect(screen.getByText('商机流转阶段建议（智能制造客群）')).toBeInTheDocument();
    expect(screen.queryByText('会员企业资料补全建议（第 1 批）')).toBeNull();
    expect(screen.queryByTestId('level-tag-L0')).toBeNull();
    expect(screen.queryByTestId('level-tag-L1')).toBeNull();
  });

  it('按功能筛选后只剩该功能的单', () => {
    renderPage({ initialFeatureCode: 'member-center' });
    expect(screen.getByText('会员企业资料补全建议（第 1 批）')).toBeInTheDocument();
    expect(screen.queryByText('资源对接摘要生成（绿色能源专场）')).toBeNull();
  });

  it('点击级别单选可即时改变筛选结果', async () => {
    renderPage();
    const levelFilter = screen.getByTestId('level-filter');
    await userEvent.click(within(levelFilter).getByText('L1'));
    expect(screen.getByText('资源对接摘要生成（绿色能源专场）')).toBeInTheDocument();
    expect(screen.queryByText('会员企业资料补全建议（第 1 批）')).toBeNull();
  });

  it('点击标题回传复核单 id', async () => {
    const { onOpenTask } = renderPage();
    await userEvent.click(screen.getByTestId('open-task-2001'));
    expect(onOpenTask).toHaveBeenCalledWith('task-2001');
  });
});
