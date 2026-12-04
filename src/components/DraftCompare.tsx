import { useEffect, useRef, useState } from 'react';
import { Checkbox, Input, Select, Textarea } from 'tdesign-react';
import { countChangedFields, diffDraftFields, stableStringify } from '../domain/diff';
import type { FieldDiff } from '../domain/diff';
import type { DraftFieldSchema, DraftPayload, DraftValue } from '../types/domain';
import { renderValueText } from '../utils/format';

export interface DraftCompareProps {
  schema: DraftFieldSchema[];
  aiDraft: DraftPayload;
  currentDraft: DraftPayload;
  editable: boolean;
  onChange: (key: string, value: DraftValue) => void;
}

interface JsonEditorProps {
  value: DraftValue | undefined;
  onChange: (value: DraftValue) => void;
}

/** 复杂字段退化编辑器：语法正确时实时回写，语法错误时只提示不污染当前稿。 */
function JsonEditor({ value, onChange }: JsonEditorProps) {
  const [raw, setRaw] = useState<string>(() => JSON.stringify(value ?? null, null, 2));
  const [error, setError] = useState<string | undefined>(undefined);
  const rawRef = useRef(raw);
  rawRef.current = raw;
  const valueKey = stableStringify(value ?? null);

  useEffect(() => {
    let same = false;
    try {
      same = stableStringify(JSON.parse(rawRef.current)) === valueKey;
    } catch {
      same = false;
    }
    if (same) return;
    setRaw(JSON.stringify(value ?? null, null, 2));
    setError(undefined);
  }, [valueKey]);

  function handleChange(text: string) {
    setRaw(text);
    try {
      const parsed = JSON.parse(text) as DraftValue;
      setError(undefined);
      onChange(parsed);
    } catch (err) {
      setError(err instanceof Error ? 'JSON 语法错误：' + err.message : 'JSON 语法错误');
    }
  }

  return (
    <div className="json-field">
      <Textarea
        value={raw}
        autosize={{ minRows: 4 }}
        placeholder="复杂字段以 JSON 编辑"
        onChange={(text) => handleChange(String(text))}
      />
      <p className={error ? 'json-field__hint json-field__hint--error' : 'json-field__hint'}>
        {error ?? '复杂字段以 JSON 编辑，语法正确时实时写入当前稿。'}
      </p>
    </div>
  );
}

interface FieldEditorProps {
  field: DraftFieldSchema;
  value: DraftValue | undefined;
  onChange: (value: DraftValue) => void;
}

function FieldEditor({ field, value, onChange }: FieldEditorProps) {
  switch (field.type) {
    case 'text':
      return (
        <Input
          value={typeof value === 'string' ? value : ''}
          placeholder={field.description}
          onChange={(next) => onChange(String(next))}
        />
      );
    case 'textarea':
      return (
        <Textarea
          value={typeof value === 'string' ? value : ''}
          autosize={{ minRows: 3 }}
          onChange={(next) => onChange(String(next))}
        />
      );
    case 'number':
      return (
        <Input
          type="number"
          value={value === null || value === undefined ? '' : String(value)}
          onChange={(next) => {
            const text = String(next);
            if (text.trim().length === 0) {
              onChange(null);
              return;
            }
            const parsed = Number(text);
            onChange(Number.isFinite(parsed) ? parsed : null);
          }}
        />
      );
    case 'select':
      return (
        <Select
          value={typeof value === 'string' ? value : ''}
          options={(field.options ?? []).map((option) => ({ label: option.label, value: option.value }))}
          placeholder="请选择"
          onChange={(next) => onChange(String(next))}
        />
      );
    case 'boolean':
      return (
        <Checkbox checked={value === true} onChange={(checked) => onChange(Boolean(checked))}>
          是
        </Checkbox>
      );
    case 'json':
      return <JsonEditor value={value} onChange={onChange} />;
    default:
      return null;
  }
}

interface CompareRowProps {
  diff: FieldDiff;
  editable: boolean;
  onChange: (key: string, value: DraftValue) => void;
}

function CompareRow({ diff, editable, onChange }: CompareRowProps) {
  const changed = diff.changed;
  return (
    <div
      className={changed ? 'compare-row is-changed' : 'compare-row'}
      data-testid={'compare-row-' + diff.key}
      data-field-key={diff.key}
      data-changed={changed ? 'true' : 'false'}
    >
      <div className="compare-row__title">
        <span className="compare-row__label">{diff.label}</span>
        {diff.schema.unit ? <span className="compare-row__unit">（{diff.schema.unit}）</span> : null}
        {changed ? <span className="compare-row__badge">已修改</span> : null}
      </div>
      <div className="compare-row__cells">
        <div className="compare-cell compare-cell--ai" data-testid={'compare-ai-' + diff.key}>
          {renderValueText(diff.aiValue)}
        </div>
        <div className="compare-cell compare-cell--current">
          {editable ? (
            <FieldEditor field={diff.schema} value={diff.currentValue} onChange={(next) => onChange(diff.key, next)} />
          ) : (
            renderValueText(diff.currentValue)
          )}
        </div>
      </div>
      {changed && diff.changedPaths.length > 0 ? (
        <p className="compare-row__paths">差异路径：{diff.changedPaths.join('、')}</p>
      ) : null}
    </div>
  );
}

/**
 * 左栏 AI 原稿（只读）、右栏当前稿（可编辑），逐字段做差异高亮（AC2）。
 */
export function DraftCompare({ schema, aiDraft, currentDraft, editable, onChange }: DraftCompareProps) {
  const diffs = diffDraftFields(schema, aiDraft, currentDraft);
  const changedCount = countChangedFields(diffs);

  return (
    <section className="compare" data-testid="draft-compare">
      <header className="compare__head">
        <h2 className="compare__title">原稿对比</h2>
        <p className="compare__summary" data-testid="diff-summary">
          共 {diffs.length} 个字段，{changedCount} 个与 AI 原稿不同
        </p>
      </header>
      <div className="compare__columns">
        <span className="compare__column-label">AI 原稿（只读）</span>
        <span className="compare__column-label">{editable ? '当前稿（可编辑）' : '当前稿（只读）'}</span>
      </div>
      <div className="compare__body">
        {diffs.map((diff) => (
          <CompareRow key={diff.key} diff={diff} editable={editable} onChange={onChange} />
        ))}
      </div>
    </section>
  );
}
