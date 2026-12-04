import { useMemo, useState } from 'react';
import { Alert, Button } from 'tdesign-react';
import { diffDraftFields } from '../domain/diff';
import type { ReviewActionKey } from '../domain/permissions';
import { STATUS_META } from '../components/StatusTag';
import { LevelTag } from '../components/LevelTag';
import { NoticeBanner } from '../components/NoticeBanner';
import { DraftCompare } from '../components/DraftCompare';
import { ActionBar } from '../components/ActionBar';
import { formatDateTime } from '../utils/format';
import type { AppUser, DraftPayload, DraftValue, ReviewTask } from '../types/domain';

export interface ReviewDetailPageProps {
  task: ReviewTask;
  users: AppUser[];
  currentUser: AppUser;
  onBack: () => void;
  onAction: (action: ReviewActionKey, opinion?: string) => void;
  onSaveDraft: (draft: DraftPayload) => void;
  saving?: boolean;
}

/**
 * 详情页：/workbench/ai-review/:id。
 * 顶部固定提示 + 左栏 AI 原稿只读 + 右栏当前稿可编辑 + 字段级差异高亮（AC2）。
 */
export function ReviewDetailPage({
  task,
  users,
  currentUser,
  onBack,
  onAction,
  onSaveDraft,
  saving = false,
}: ReviewDetailPageProps) {
  const [draft, setDraft] = useState<DraftPayload>(task.currentDraft);
  const [dirty, setDirty] = useState(false);

  const editable = task.status !== 'effective';
  const changedCount = useMemo(
    () => diffDraftFields(task.schema, task.aiDraft, draft).filter((item) => item.changed).length,
    [task.schema, task.aiDraft, draft],
  );

  function nameOf(userId?: string): string {
    return users.find((user) => user.id === userId)?.name ?? '—';
  }

  function handleFieldChange(key: string, value: DraftValue) {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setDirty(true);
  }

  function handleSaveDraft() {
    onSaveDraft(draft);
    setDirty(false);
  }

  return (
    <div className="page page--detail" data-testid="review-detail-page">
      <NoticeBanner />

      <nav className="detail-nav">
        <Button variant="text" onClick={onBack} data-testid="back-to-list">
          ← 返回列表
        </Button>
      </nav>

      <header className="detail-header">
        <h1 className="detail-header__title">{task.title}</h1>
        <div className="detail-header__tags">
          <LevelTag level={task.level} />
          <span className="detail-header__status" data-testid="detail-status">
            {STATUS_META[task.status].label}
          </span>
        </div>
      </header>

      <dl className="meta-grid" data-testid="task-meta">
        <div className="meta-grid__item">
          <dt>所属功能</dt>
          <dd>{task.feature}</dd>
        </div>
        <div className="meta-grid__item">
          <dt>起草人</dt>
          <dd>{nameOf(task.drafterId)}</dd>
        </div>
        <div className="meta-grid__item">
          <dt>复核人</dt>
          <dd>{nameOf(task.reviewerId)}</dd>
        </div>
        <div className="meta-grid__item">
          <dt>审批人</dt>
          <dd>{nameOf(task.approverId)}</dd>
        </div>
        <div className="meta-grid__item">
          <dt>提交时间</dt>
          <dd>{formatDateTime(task.submittedAt)}</dd>
        </div>
        <div className="meta-grid__item">
          <dt>过期时间</dt>
          <dd>{formatDateTime(task.expireAt)}</dd>
        </div>
      </dl>

      {task.opinion ? (
        <div className="detail-opinion" data-testid="task-opinion">
          <Alert theme="warning" message={'最近一次意见：' + task.opinion} />
        </div>
      ) : null}

      <DraftCompare
        schema={task.schema}
        aiDraft={task.aiDraft}
        currentDraft={draft}
        editable={editable}
        onChange={handleFieldChange}
      />

      <section className="detail-actions" data-testid="detail-actions">
        <div className="detail-actions__save">
          <Button
            theme="default"
            variant="outline"
            disabled={!editable || !dirty || saving}
            onClick={handleSaveDraft}
            data-testid="save-draft"
          >
            保存当前稿
          </Button>
          <span className="detail-actions__hint" data-testid="dirty-hint">
            {editable ? (dirty ? '当前稿有未保存修改（' + changedCount + ' 个字段）' : '当前稿已保存') : '已生效复核单只读，不可编辑'}
          </span>
        </div>
        <ActionBar
          task={task}
          currentUser={currentUser}
          busy={saving}
          onAction={(action, opinion) => onAction(action, opinion)}
        />
      </section>
    </div>
  );
}
