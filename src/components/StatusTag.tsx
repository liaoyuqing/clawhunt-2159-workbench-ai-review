import { Tag } from 'tdesign-react';
import type { ReviewStatus } from '../types/domain';

export const STATUS_META: Record<
  ReviewStatus,
  { label: string; theme: 'default' | 'primary' | 'success' | 'warning' | 'danger' }
> = {
  pending_review: { label: '待复核', theme: 'warning' },
  pending_approval: { label: '待审批', theme: 'primary' },
  effective: { label: '已生效', theme: 'success' },
  returned: { label: '已退回', theme: 'default' },
  rejected: { label: '已驳回', theme: 'danger' },
};

export function StatusTag({ status }: { status: ReviewStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className="status-tag-wrap" data-status={status} data-testid={'status-tag-' + status}>
      <Tag theme={meta.theme} variant="outline" className="status-tag">
        {meta.label}
      </Tag>
    </span>
  );
}
