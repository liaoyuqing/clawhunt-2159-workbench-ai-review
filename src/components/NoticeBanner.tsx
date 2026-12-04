import { Alert } from 'tdesign-react';

/** 页面顶部固定提示文案（AC2 要求截图可见，一字不改）。 */
export const AI_NOTICE_TEXT =
  'AI 生成内容，确认或批准后仅在系统内生效，不会自动对外发送';

export function NoticeBanner() {
  return (
    <div className="notice-banner" data-testid="ai-notice-banner">
      <Alert theme="warning" message={AI_NOTICE_TEXT} />
    </div>
  );
}

