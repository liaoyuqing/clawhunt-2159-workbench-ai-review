import { useMemo, useState } from 'react';
import { Button, Radio, Select, Table, Tabs } from 'tdesign-react';
import type { PrimaryTableCol } from 'tdesign-react';
import {
  DEFAULT_TAB,
  REVIEW_TABS,
  collectFeatureOptions,
  daysToExpire,
  filterTasksByFeature,
  filterTasksByLevel,
  filterTasksByTab,
} from '../domain/tabs';
import type { ReviewTabKey } from '../domain/tabs';
import { formatDateTime, formatExpiry } from '../utils/format';
import type { AppUser, ReviewTask } from '../types/domain';
import { LevelTag } from '../components/LevelTag';
import { StatusTag } from '../components/StatusTag';

export interface ReviewRow extends ReviewTask {
  drafterName: string;
  days: number;
}

export interface ReviewListPageProps {
  tasks: ReviewTask[];
  users: AppUser[];
  currentUser: AppUser;
  onOpenTask: (id: string) => void;
  initialTab?: ReviewTabKey;
  initialFeatureCode?: string;
  initialLevel?: string;
}

const LEVEL_OPTIONS = [
  { label: '全部', value: '' },
  { label: 'L0', value: 'L0' },
  { label: 'L1', value: 'L1' },
  { label: 'L2', value: 'L2' },
];

/**
 * 列表页：/workbench/ai-review。
 * 5 个标签页（已退回与驳回合并为一个标签页，状态口径见 REVIEW_TABS），支持按功能与级别筛选。
 */
export function ReviewListPage({
  tasks,
  users,
  currentUser,
  onOpenTask,
  initialTab = DEFAULT_TAB,
  initialFeatureCode = '',
  initialLevel = '',
}: ReviewListPageProps) {
  const [tab, setTab] = useState<ReviewTabKey>(initialTab);
  const [featureCode, setFeatureCode] = useState(initialFeatureCode);
  const [level, setLevel] = useState(initialLevel);

  const tabItems = useMemo(
    () =>
      REVIEW_TABS.map((definition) => ({
        value: definition.key,
        label: definition.label + '（' + filterTasksByTab(tasks, definition.key, currentUser.id).length + '）',
        key: definition.key,
        description: definition.description,
      })),
    [tasks, currentUser.id],
  );

  const activeTab = REVIEW_TABS.find((definition) => definition.key === tab) ?? REVIEW_TABS[0];

  const featureOptions = useMemo(
    () => [{ label: '全部功能', value: '' }, ...collectFeatureOptions(tasks)],
    [tasks],
  );

  const rows = useMemo<ReviewRow[]>(() => {
    const scoped = filterTasksByLevel(
      filterTasksByFeature(filterTasksByTab(tasks, tab, currentUser.id), featureCode),
      level,
    );
    return scoped.map((task) => ({
      ...task,
      drafterName: users.find((user) => user.id === task.drafterId)?.name ?? '—',
      days: daysToExpire(task.expireAt),
    }));
  }, [tasks, users, tab, currentUser.id, featureCode, level]);

  const columns = useMemo<PrimaryTableCol<ReviewRow>[]>(
    () => [
      {
        colKey: 'title',
        title: '标题',
        width: 300,
        cell: ({ row }) => (
          <button type="button" className="row-link" data-testid={'open-' + row.id} onClick={() => onOpenTask(row.id)}>
            {row.title}
          </button>
        ),
      },
      { colKey: 'feature', title: '功能', width: 180 },
      { colKey: 'level', title: '级别', width: 96, cell: ({ row }) => <LevelTag level={row.level} /> },
      { colKey: 'status', title: '状态', width: 110, cell: ({ row }) => <StatusTag status={row.status} /> },
      { colKey: 'drafterName', title: '起草人', width: 110 },
      {
        colKey: 'submittedAt',
        title: '提交时间',
        width: 160,
        cell: ({ row }) => formatDateTime(row.submittedAt),
      },
      {
        colKey: 'days',
        title: '距过期天数',
        width: 130,
        cell: ({ row }) => (
          <span className={row.days < 0 ? 'expiry expiry--overdue' : 'expiry'}>{formatExpiry(row.days)}</span>
        ),
      },
    ],
    [onOpenTask],
  );

  function resetFilters() {
    setFeatureCode('');
    setLevel('');
  }

  return (
    <div className="page" data-testid="review-list-page">
      <header className="page__header">
        <div>
          <h1 className="page__title">AI 复核队列</h1>
          <p className="page__subtitle">
            当前登录：{currentUser.name}（{currentUser.role}）· 共 {tasks.length} 条复核单
          </p>
        </div>
      </header>

      <div className="tabs-wrap" data-testid="review-tabs">
        <Tabs
          value={tab}
          list={tabItems}
          onChange={(value) => setTab(value as ReviewTabKey)}
        />
      </div>
      <p className="tabs-hint" data-testid="tab-hint">
        口径：{activeTab.description}
      </p>

      <div className="filter-bar" data-testid="filter-bar">
        <span className="filter-bar__label">功能</span>
        <div className="filter-bar__control" data-testid="feature-filter">
          <Select
            value={featureCode}
            options={featureOptions}
            placeholder="全部功能"
            onChange={(value) => setFeatureCode(String(value))}
          />
        </div>
        <span className="filter-bar__label">级别</span>
        <div className="filter-bar__control" data-testid="level-filter">
          <Radio.Group
            value={level}
            options={LEVEL_OPTIONS}
            variant="default-filled"
            onChange={(value) => setLevel(String(value))}
          />
        </div>
        <Button variant="text" onClick={resetFilters} data-testid="reset-filters">
          重置筛选
        </Button>
      </div>

      <div className="table-wrap" data-testid="task-table">
        <Table data={rows} columns={columns} rowKey="id" hover stripe />
        {rows.length === 0 ? (
          <p className="table-empty" data-testid="table-empty">
            当前标签页与筛选条件下没有复核单。
          </p>
        ) : null}
      </div>

      <p className="list-footer" data-testid="list-summary">
        当前展示 {rows.length} 条；5 个标签页口径见上方说明。
      </p>
    </div>
  );
}
