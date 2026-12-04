import { useState } from 'react';
import { Alert, Button } from 'tdesign-react';
import { planActions, requiresOpinion } from '../domain/permissions';
import type { ReviewActionKey } from '../domain/permissions';
import type { AppUser, ReviewTask } from '../types/domain';
import { OpinionForm } from './OpinionForm';

export interface ActionBarProps {
  task: ReviewTask;
  currentUser: AppUser;
  busy?: boolean;
  onAction: (action: ReviewActionKey, opinion?: string) => void;
}

/**
 * 操作区：按钮按「状态 + 角色」渲染；批准按钮在审批人=起草人时不渲染并给出原因（AC4）。
 */
export function ActionBar({ task, currentUser, busy = false, onAction }: ActionBarProps) {
  const plan = planActions(task, currentUser);
  const actions = plan.actions.filter((action) => action.visible);
  const [pending, setPending] = useState<ReviewActionKey | null>(null);
  const pendingAction = actions.find((action) => action.key === pending);

  function handleClick(key: ReviewActionKey) {
    if (requiresOpinion(key)) {
      setPending(key);
      return;
    }
    setPending(null);
    onAction(key);
  }

  return (
    <section className="action-bar" data-testid="action-bar">
      <div className="action-bar__buttons">
        {actions.length === 0 ? (
          <p className="action-bar__empty" data-testid="action-empty">
            当前状态下你没有可用操作。
          </p>
        ) : (
          actions.map((action) => (
            <Button
              key={action.key}
              theme={action.theme}
              variant={action.theme === 'default' ? 'outline' : 'base'}
              disabled={busy}
              onClick={() => handleClick(action.key)}
              data-testid={'action-' + action.key}
            >
              {action.label}
            </Button>
          ))
        )}
      </div>
      {plan.approveBlockReason ? (
        <div className="action-bar__reason" data-testid="approve-block-reason">
          <Alert theme="info" message={plan.approveBlockReason} />
        </div>
      ) : null}
      {pendingAction ? (
        <OpinionForm
          actionKey={pendingAction.key}
          actionLabel={pendingAction.label}
          busy={busy}
          onSubmit={(opinion) => {
            setPending(null);
            onAction(pendingAction.key, opinion);
          }}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </section>
  );
}
