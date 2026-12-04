import { useState } from 'react';
import { Button, Textarea } from 'tdesign-react';
import { validateOpinion } from '../domain/permissions';
import type { ReviewActionKey } from '../domain/permissions';

export interface OpinionFormProps {
  actionKey: ReviewActionKey;
  actionLabel: string;
  busy?: boolean;
  onSubmit: (opinion: string) => void;
  onCancel: () => void;
}

/**
 * 退回 / 驳回的意见输入：意见为空（含纯空白）时提交按钮禁用，且提交入口二次校验（AC3）。
 */
export function OpinionForm({ actionKey, actionLabel, busy = false, onSubmit, onCancel }: OpinionFormProps) {
  const [opinion, setOpinion] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const invalid = Boolean(validateOpinion(actionKey, opinion));

  function handleSubmit() {
    const message = validateOpinion(actionKey, opinion);
    if (message) {
      setError(message);
      return;
    }
    setError(undefined);
    onSubmit(opinion.trim());
  }

  return (
    <div className="opinion-form" data-testid="opinion-form">
      <p className="opinion-form__title">填写{actionLabel}意见（必填）</p>
      <div className="opinion-form__input" data-testid="opinion-input">
        <Textarea
          value={opinion}
          autosize={{ minRows: 4 }}
          placeholder={'请说明' + actionLabel + '原因与整改要求'}
          onChange={(next) => {
            setOpinion(String(next));
            if (error) setError(undefined);
          }}
        />
      </div>
      <p className="opinion-form__hint" data-testid="opinion-hint">
        {invalid ? '意见不能为空：' + actionLabel + '必须填写具体原因，仅输入空格同样不通过。' : '提交后意见随本条复核单留痕。'}
      </p>
      <div className="opinion-form__actions">
        <Button
          theme="primary"
          disabled={invalid || busy}
          onClick={handleSubmit}
          data-testid="opinion-submit"
        >
          确认{actionLabel}
        </Button>
        <Button variant="outline" onClick={onCancel} data-testid="opinion-cancel">
          取消
        </Button>
      </div>
    </div>
  );
}
