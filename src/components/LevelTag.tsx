import { Tag } from 'tdesign-react';
import type { ReviewLevel } from '../types/domain';

/**
 * 级别标签：L0 灰 / L1 蓝 / L2 橙（AC1 要求三种颜色可数）。
 * 除 TDesign theme 外再用自定义类锁定确切色值，保证截图可核对。
 * 说明：TDesign 组件的 props 只声明 className/style，data-* 需挂在包裹元素上。
 */
export const LEVEL_META: Record<
  ReviewLevel,
  { theme: 'default' | 'primary' | 'warning'; className: string; text: string; color: string }
> = {
  L0: { theme: 'default', className: 'level-tag level-tag--l0', text: 'L0', color: '#8a8a8a' },
  L1: { theme: 'primary', className: 'level-tag level-tag--l1', text: 'L1', color: '#0052d9' },
  L2: { theme: 'warning', className: 'level-tag level-tag--l2', text: 'L2', color: '#d54900' },
};

export interface LevelTagProps {
  level: ReviewLevel;
}

export function LevelTag({ level }: LevelTagProps) {
  const meta = LEVEL_META[level];
  return (
    <span className="level-tag-wrap" data-level={level} data-testid={'level-tag-' + level}>
      <Tag theme={meta.theme} variant="light" className={meta.className}>
        {meta.text}
      </Tag>
    </span>
  );
}
