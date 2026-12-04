import { useCallback, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button } from 'tdesign-react';
import { loadConfig, readViteEnv } from './config/env';
import type { AppConfig } from './config/env';
import { createApi } from './api';
import type { AiReviewApi } from './api';
import { ReviewListPage } from './pages/ReviewListPage';
import { ReviewDetailPage } from './pages/ReviewDetailPage';
import type { ReviewActionKey } from './domain/permissions';
import type { AppUser, DraftPayload, ReviewTask } from './types/domain';

type LoadState = 'loading' | 'ready' | 'error';

interface ConfigResult {
  config?: AppConfig;
  error?: string;
}

function useConfig(): ConfigResult {
  return useMemo<ConfigResult>(() => {
    try {
      return { config: loadConfig(readViteEnv()) };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }, []);
}

function Shell() {
  const { config, error: configError } = useConfig();
  const api = useMemo<AiReviewApi | undefined>(() => (config ? createApi(config) : undefined), [config]);
  const [tasks, setTasks] = useState<ReviewTask[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [error, setError] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!api) return undefined;
    let alive = true;
    setState('loading');
    Promise.all([api.listTasks(), api.listUsers()])
      .then(([taskList, userList]) => {
        if (!alive) return;
        setTasks(taskList);
        setUsers(userList);
        setState('ready');
      })
      .catch((loadError: unknown) => {
        if (!alive) return;
        setError(loadError instanceof Error ? loadError.message : String(loadError));
        setState('error');
      });
    return () => {
      alive = false;
    };
  }, [api]);

  const handleAction = useCallback(
    async (taskId: string, action: ReviewActionKey, opinion?: string) => {
      if (!api) return;
      setSaving(true);
      try {
        const updated = await api.performAction(taskId, action, { opinion });
        setTasks((previous) => previous.map((item) => (item.id === taskId ? updated : item)));
      } catch (actionError: unknown) {
        setError(actionError instanceof Error ? actionError.message : String(actionError));
      } finally {
        setSaving(false);
      }
    },
    [api],
  );

  const handleSaveDraft = useCallback(
    async (taskId: string, draft: DraftPayload) => {
      if (!api) return;
      setSaving(true);
      try {
        const updated = await api.saveDraft(taskId, draft);
        setTasks((previous) => previous.map((item) => (item.id === taskId ? updated : item)));
      } catch (saveError: unknown) {
        setError(saveError instanceof Error ? saveError.message : String(saveError));
      } finally {
        setSaving(false);
      }
    },
    [api],
  );

  if (configError) {
    return (
      <div className="page page--state" data-testid="config-error">
        <Alert theme="error" message={configError} />
        <p className="state-hint">按 .env.example 复制为 .env.local 并填写全部变量后重启开发服务。</p>
      </div>
    );
  }

  const currentUser = config ? users.find((user) => user.id === config.currentUserId) : undefined;

  if (state === 'loading') {
    return (
      <div className="page page--state" data-testid="app-loading">
        <p>正在加载复核队列…</p>
      </div>
    );
  }

  if (state === 'error' || !config || !currentUser) {
    return (
      <div className="page page--state" data-testid="app-error">
        <Alert theme="error" message={error || '当前登录用户不在 S2-IAM 用户目录中，请检查 VITE_APP_CURRENT_USER_ID。'} />
      </div>
    );
  }

  return (
    <div className="app">
      <div className="app__bar">
        <span className="app__brand">会员空间平台 · 工作台</span>
        <span className="app__meta" data-testid="data-source">
          数据来源：{config.dataSource === 'mock' ? '内置虚构数据（mock）' : 'S5-GW-028 网关'} · 登录：{currentUser.name}
        </span>
      </div>
      <main className="app__main">
        <Routes>
          <Route
            path="/workbench/ai-review"
            element={(
              <ReviewListPage
                tasks={tasks}
                users={users}
                currentUser={currentUser}
                onOpenTask={(id) => navigate('/workbench/ai-review/' + id)}
              />
            )}
          />
          <Route
            path="/workbench/ai-review/:id"
            element={
              <DetailRoute
                tasks={tasks}
                users={users}
                currentUser={currentUser}
                saving={saving}
                onBack={() => navigate('/workbench/ai-review')}
                onAction={handleAction}
                onSaveDraft={handleSaveDraft}
              />
            }
          />
          <Route
            path="*"
            element={
              <div className="page page--state">
                <Alert theme="info" message="未找到该页面，请从列表页进入。" />
                <Button variant="text" onClick={() => navigate('/workbench/ai-review')}>
                  回到 AI 复核队列
                </Button>
              </div>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

interface DetailRouteProps {
  tasks: ReviewTask[];
  users: AppUser[];
  currentUser: AppUser;
  saving: boolean;
  onBack: () => void;
  onAction: (taskId: string, action: ReviewActionKey, opinion?: string) => void;
  onSaveDraft: (taskId: string, draft: DraftPayload) => void;
}

function DetailRoute({ tasks, users, currentUser, saving, onBack, onAction, onSaveDraft }: DetailRouteProps) {
  const { id } = useParams<{ id: string }>();
  const task = tasks.find((item) => item.id === id);

  if (!task) {
    return (
      <div className="page page--state" data-testid="task-not-found">
        <Alert theme="warning" message={'未找到复核单：' + String(id)} />
        <Button variant="text" onClick={onBack}>
          返回列表
        </Button>
      </div>
    );
  }

  return (
    <ReviewDetailPage
      key={task.id}
      task={task}
      users={users}
      currentUser={currentUser}
      saving={saving}
      onBack={onBack}
      onAction={(action, opinion) => onAction(task.id, action, opinion)}
      onSaveDraft={(draft) => onSaveDraft(task.id, draft)}
    />
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
