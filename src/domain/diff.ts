import type { DraftFieldSchema, DraftPayload, DraftValue } from '../types/domain';

/** 结构化值的规范化序列化：对象按 key 排序，确保比较稳定。 */
export function stableStringify(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (Array.isArray(value)) return '[' + value.map((item) => stableStringify(item)).join(',') + ']';
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a.localeCompare(b),
    );
    return '{' + entries.map(([k, v]) => JSON.stringify(k) + ':' + stableStringify(v)).join(',') + '}';
  }
  return JSON.stringify(value);
}

export function isSameValue(a: unknown, b: unknown): boolean {
  return stableStringify(a) === stableStringify(b);
}

/** 深比较，返回不一致的路径（用于 JSON 字段的细粒度差异提示）。 */
export function deepDiffPaths(a: unknown, b: unknown, prefix = ''): string[] {
  if (isSameValue(a, b)) return [];
  const aObj = a !== null && typeof a === 'object';
  const bObj = b !== null && typeof b === 'object';
  if (!aObj || !bObj) return [prefix];
  const aIsArr = Array.isArray(a);
  const bIsArr = Array.isArray(b);
  if (aIsArr !== bIsArr) return [prefix];
  const paths: string[] = [];
  if (aIsArr && bIsArr) {
    const max = Math.max((a as unknown[]).length, (b as unknown[]).length);
    for (let i = 0; i < max; i += 1) {
      paths.push(...deepDiffPaths((a as unknown[])[i], (b as unknown[])[i], `${prefix}[${i}]`));
    }
    return paths;
  }
  const aRecord = a as Record<string, unknown>;
  const bRecord = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(aRecord), ...Object.keys(bRecord)]);
  for (const key of [...keys].sort()) {
    paths.push(...deepDiffPaths(aRecord[key], bRecord[key], prefix ? `${prefix}.${key}` : key));
  }
  return paths;
}

export interface FieldDiff {
  key: string;
  label: string;
  schema: DraftFieldSchema;
  changed: boolean;
  /** JSON 字段内部的差异路径；简单字段为空数组。 */
  changedPaths: string[];
  aiValue: DraftValue | undefined;
  currentValue: DraftValue | undefined;
}

/** 逐字段比对 AI 原稿与当前稿，产出字段级差异（AC2 的高亮依据）。 */
export function diffDraftFields(
  schema: DraftFieldSchema[],
  aiDraft: DraftPayload,
  currentDraft: DraftPayload,
): FieldDiff[] {
  return schema.map((field) => {
    const aiValue = aiDraft[field.key];
    const currentValue = currentDraft[field.key];
    const changed = !isSameValue(aiValue, currentValue);
    return {
      key: field.key,
      label: field.label,
      schema: field,
      changed,
      changedPaths: changed ? deepDiffPaths(aiValue, currentValue) : [],
      aiValue,
      currentValue,
    };
  });
}

export function countChangedFields(diffs: FieldDiff[]): number {
  return diffs.filter((d) => d.changed).length;
}

