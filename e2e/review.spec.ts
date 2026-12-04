import { expect, test } from '@playwright/test';

const AI_NOTICE = 'AI 生成内容，确认或批准后仅在系统内生效，不会自动对外发送';

test.describe('工作台 AI 复核队列', () => {
  test('AC1 列表页：5 个标签页 + 三种级别标签颜色', async ({ page }) => {
    await page.goto('/workbench/ai-review');
    await expect(page.getByTestId('review-tabs')).toBeVisible();

    const tabs = page.locator('[data-testid="review-tabs"] .t-tabs__nav-item');
    await expect(tabs).toHaveCount(5);
    for (const label of ['待我复核', '待我审批', '我发起的', '已生效', '已退回 / 驳回']) {
      await expect(page.locator('[data-testid="review-tabs"] .t-tabs__nav-item', { hasText: label })).toHaveCount(1);
    }

    const colors = await page.$$eval('.level-tag', (elements) =>
      elements.map((element) => window.getComputedStyle(element).color),
    );
    expect(colors.length).toBeGreaterThanOrEqual(3);
    const unique = [...new Set(colors)];
    expect(unique).toHaveLength(3);

    await page.screenshot({ path: 'docs/checks/list-page.png', fullPage: true });
  });

  test('AC1 反向对照：已退回与驳回合并在同一标签页', async ({ page }) => {
    await page.goto('/workbench/ai-review');
    await page.locator('[data-testid="review-tabs"] .t-tabs__nav-item', { hasText: '已退回 / 驳回' }).click();
    await expect(page.getByTestId('list-summary')).toContainText('当前展示 2 条');
    await expect(page.getByText('已退回：商机流转建议（会员企业 G）')).toBeVisible();
    await expect(page.getByText('已驳回：AI 生成招商周报（第 47 周）')).toBeVisible();
    await page.screenshot({ path: 'docs/checks/list-page-returned.png', fullPage: true });
  });

  test('AC1 级别筛选：点 L2 后只剩 L2 的行', async ({ page }) => {
    await page.goto('/workbench/ai-review');
    await page.locator('[data-testid="level-filter"] label', { hasText: 'L2' }).click();
    await expect(page.getByTestId('level-tag-L0')).toHaveCount(0);
    await expect(page.getByTestId('level-tag-L1')).toHaveCount(0);
    await expect(page.getByTestId('level-tag-L2')).toHaveCount(1);
    await expect(page.getByTestId('list-summary')).toContainText('当前展示 1 条');
  });

  test('AC2 详情页：左右对比 + 差异高亮 + 顶部固定提示', async ({ page }) => {
    await page.goto('/workbench/ai-review/task-2003');
    await expect(page.getByText(AI_NOTICE)).toBeVisible();
    await expect(page.getByText('AI 原稿（只读）')).toBeVisible();
    await expect(page.getByText('当前稿（可编辑）')).toBeVisible();

    const changed = page.locator('[data-testid="draft-compare"] [data-changed="true"]');
    expect(await changed.count()).toBeGreaterThan(0);
    await expect(page.getByTestId('compare-row-title')).toHaveAttribute('data-changed', 'true');
    await expect(page.locator('.compare-row.is-changed').first()).toBeVisible();
    await expect(page.getByText(/差异路径：/).first()).toBeVisible();

    await page.screenshot({ path: 'docs/checks/detail-l2.png', fullPage: true });
  });

  test('AC2 三种级别的详情页截图', async ({ page }) => {
    for (const [id, file] of [
      ['task-2001', 'docs/checks/detail-l0.png'],
      ['task-2002', 'docs/checks/detail-l1.png'],
    ] as const) {
      await page.goto('/workbench/ai-review/' + id);
      await expect(page.getByText(AI_NOTICE)).toBeVisible();
      await page.screenshot({ path: file, fullPage: true });
    }
  });

  test('AC4 审批人=起草人：L2 详情页不渲染「批准」并提示原因', async ({ page }) => {
    await page.goto('/workbench/ai-review/task-2007');
    await expect(page.getByTestId('detail-status')).toHaveText('待审批');
    await expect(page.getByTestId('action-approve')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '批准' })).toHaveCount(0);
    await expect(page.getByTestId('approve-block-reason')).toContainText('审批人与起草人为同一人');
    await expect(page.getByTestId('action-reject')).toBeVisible();
    await page.screenshot({ path: 'docs/checks/detail-l2-self-approval.png', fullPage: true });
  });

  test('AC4 反向对照：审批人≠起草人时「批准」按钮存在', async ({ page }) => {
    await page.goto('/workbench/ai-review/task-2005');
    await expect(page.getByTestId('action-approve')).toBeVisible();
    await expect(page.getByTestId('approve-block-reason')).toHaveCount(0);
  });

  test('AC3 退回：意见为空时提交按钮不可用，填写后可提交', async ({ page }) => {
    await page.goto('/workbench/ai-review/task-2001');
    await page.getByTestId('action-return_task').click();
    await expect(page.getByTestId('opinion-form')).toBeVisible();
    await expect(page.getByTestId('opinion-submit')).toHaveAttribute('disabled');

    await page.getByPlaceholder('请说明退回原因与整改要求').fill('请补充会员等级判定口径。');
    await expect(page.getByTestId('opinion-submit')).not.toHaveAttribute('disabled');
    await page.getByTestId('opinion-submit').click();
    await expect(page.getByTestId('detail-status')).toHaveText('已退回');
  });
});
