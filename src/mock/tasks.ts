/**
 * 虚构数据集：仅用于本单演示与测试。
 * 全部标题、人名、企业与数值均为虚构，不含任何真实个人信息或企业信息。
 * 时间以模块加载时刻为锚点相对生成，保证「距过期天数」始终有正有负、可读。
 */
import type { DraftFieldSchema, DraftPayload, ReviewTask } from '../types/domain';

const DAY = 24 * 60 * 60 * 1000;
const ANCHOR = Date.now();

function isoDaysFromNow(days: number): string {
  return new Date(ANCHOR + days * DAY).toISOString();
}

/** 会员资料补全：全部为简单字段，用于 L0。 */
const MEMBER_SCHEMA: DraftFieldSchema[] = [
  { key: 'companyName', label: '企业名称', type: 'text', required: true, description: '脱敏后的虚构企业名' },
  { key: 'industry', label: '所属行业', type: 'select', required: true, options: [
    { label: '智能装备', value: 'equipment' },
    { label: '工业软件', value: 'software' },
    { label: '供应链服务', value: 'supplychain' },
    { label: '绿色能源', value: 'energy' },
  ] },
  { key: 'memberTier', label: '会员等级', type: 'select', options: [
    { label: '观察会员', value: 'observer' },
    { label: '正式会员', value: 'regular' },
    { label: '理事会员', value: 'council' },
  ] },
  { key: 'seatCount', label: '登记工位数', type: 'number', unit: '个' },
  { key: 'needFollowUp', label: '需人工跟进', type: 'boolean' },
];

/** 资源对接摘要：含复杂字段，用于 L1（JSON 退化编辑器）。 */
const RESOURCE_SCHEMA: DraftFieldSchema[] = [
  { key: 'summary', label: '对接摘要', type: 'textarea', required: true },
  { key: 'matchScore', label: '匹配度', type: 'number', description: '0 至 100 的整数' },
  { key: 'channels', label: '触达渠道（多值）', type: 'json', description: '复杂字段，退化为 JSON 编辑器' },
  { key: 'owner', label: '跟进人', type: 'text' },
];

/** 商机流转建议：同时含 JSON 与枚举，用于 L2。 */
const OPPORTUNITY_SCHEMA: DraftFieldSchema[] = [
  { key: 'title', label: '商机标题', type: 'text', required: true },
  { key: 'stage', label: '流转阶段', type: 'select', required: true, options: [
    { label: '线索登记', value: 'lead' },
    { label: '需求确认', value: 'qualified' },
    { label: '方案报价', value: 'proposal' },
    { label: '商务谈判', value: 'negotiation' },
  ] },
  { key: 'amountCents', label: '预估金额', type: 'number', unit: '分', description: '金额一律以分存整数' },
  { key: 'resourcePlan', label: '资源投放计划', type: 'json', description: '复杂字段，退化为 JSON 编辑器' },
  { key: 'riskTags', label: '风险标记（多值）', type: 'json' },
  { key: 'manualReview', label: '需人工复核', type: 'boolean' },
];

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

interface SeedInput {
  id: string;
  title: string;
  feature: string;
  featureCode: string;
  level: ReviewTask['level'];
  status: ReviewTask['status'];
  drafterId: string;
  reviewerId?: string;
  approverId?: string;
  submittedDaysAgo: number;
  expireInDays: number;
  schema: DraftFieldSchema[];
  aiDraft: DraftPayload;
  currentDraft: DraftPayload;
  opinion?: string;
}

function buildTask(seed: SeedInput): ReviewTask {
  return {
    id: seed.id,
    title: seed.title,
    feature: seed.feature,
    featureCode: seed.featureCode,
    level: seed.level,
    status: seed.status,
    drafterId: seed.drafterId,
    reviewerId: seed.reviewerId,
    approverId: seed.approverId,
    submittedAt: isoDaysFromNow(-seed.submittedDaysAgo),
    expireAt: isoDaysFromNow(seed.expireInDays),
    schema: clone(seed.schema),
    aiDraft: clone(seed.aiDraft),
    currentDraft: clone(seed.currentDraft),
    opinion: seed.opinion,
    updatedAt: isoDaysFromNow(-seed.submittedDaysAgo),
  };
}

/**
 * 虚构用户目录。usr-1001 为默认演示登录账号（同时是复核人与起草人，便于覆盖 AC4）。
 */
export const MOCK_USERS = [
  { id: 'usr-1001', name: '林书砚', role: '复核专员' },
  { id: 'usr-1002', name: '程澜', role: '业务审批人' },
  { id: 'usr-1003', name: '陆晚舟', role: '招商运营' },
  { id: 'usr-1004', name: '沈见山', role: '合规复核' },
];

export function findMockUser(userId: string) {
  return MOCK_USERS.find((item) => item.id === userId);
}

export const MOCK_TASKS: ReviewTask[] = [
  buildTask({
    id: 'task-2001',
    title: '会员企业资料补全建议（第 1 批）',
    feature: '会员数据中台',
    featureCode: 'member-center',
    level: 'L0',
    status: 'pending_review',
    drafterId: 'usr-1003',
    reviewerId: 'usr-1001',
    submittedDaysAgo: 1,
    expireInDays: 6,
    schema: MEMBER_SCHEMA,
    aiDraft: {
      companyName: '星野智能装备（虚构）',
      industry: 'equipment',
      memberTier: 'regular',
      seatCount: 42,
      needFollowUp: false,
    },
    currentDraft: {
      companyName: '星野智能装备（虚构）',
      industry: 'equipment',
      memberTier: 'council',
      seatCount: 48,
      needFollowUp: true,
    },
  }),
  buildTask({
    id: 'task-2002',
    title: '资源对接摘要生成（绿色能源专场）',
    feature: '资源对接与商机流转',
    featureCode: 'resource-match',
    level: 'L1',
    status: 'pending_review',
    drafterId: 'usr-1004',
    reviewerId: 'usr-1001',
    submittedDaysAgo: 2,
    expireInDays: 3,
    schema: RESOURCE_SCHEMA,
    aiDraft: {
      summary: '建议将会员企业 A 与会员企业 B 在储能运维场景下做一次闭门对接，双方在设备维保与备件供应上互补。',
      matchScore: 76,
      channels: ['专场对接会', '线上需求看板'],
      owner: '陆晚舟',
    },
    currentDraft: {
      summary: '建议将会员企业 A、会员企业 B、会员企业 C 三方在储能运维与备件供应场景下做一次闭门对接，并同步线上需求看板。',
      matchScore: 82,
      channels: ['专场对接会', '线上需求看板', '季度路演'],
      owner: '陆晚舟',
    },
  }),
  buildTask({
    id: 'task-2003',
    title: '商机流转阶段建议（智能制造客群）',
    feature: '资源对接与商机流转',
    featureCode: 'resource-match',
    level: 'L2',
    status: 'pending_review',
    drafterId: 'usr-1003',
    reviewerId: 'usr-1001',
    submittedDaysAgo: 0,
    expireInDays: 2,
    schema: OPPORTUNITY_SCHEMA,
    aiDraft: {
      title: '会员企业 D 产线升级需求',
      stage: 'qualified',
      amountCents: 48000000,
      resourcePlan: { weeks: 4, owners: ['usr-1003'], budgetCents: 1200000 },
      riskTags: ['回款周期长'],
      manualReview: true,
    },
    currentDraft: {
      title: '会员企业 D 产线升级与备件供应需求',
      stage: 'proposal',
      amountCents: 62000000,
      resourcePlan: { weeks: 6, owners: ['usr-1003', 'usr-1001'], budgetCents: 1800000 },
      riskTags: ['回款周期长', '账期超 90 天（虚构标注）'],
      manualReview: true,
    },
  }),
  buildTask({
    id: 'task-2004',
    title: '知识库 SOP 摘要（招商话术 3.2）',
    feature: '知识库与 SOP 工作台',
    featureCode: 'knowledge-sop',
    level: 'L1',
    status: 'pending_approval',
    drafterId: 'usr-1004',
    reviewerId: 'usr-1001',
    approverId: 'usr-1001',
    submittedDaysAgo: 3,
    expireInDays: 4,
    schema: RESOURCE_SCHEMA,
    aiDraft: {
      summary: '话术 3.2 聚焦首次到访后的 48 小时内跟进，强调资源清单与对接节奏。',
      matchScore: 68,
      channels: ['电话回访', '需求看板'],
      owner: '沈见山',
    },
    currentDraft: {
      summary: '话术 3.2 聚焦首次到访后的 48 小时内跟进，强调资源清单、对接节奏与二次到访邀约。',
      matchScore: 74,
      channels: ['电话回访', '需求看板', '二次到访邀约'],
      owner: '沈见山',
    },
  }),
  buildTask({
    id: 'task-2005',
    title: '商机金额校验（会员企业 E）',
    feature: '会员数据中台',
    featureCode: 'member-center',
    level: 'L2',
    status: 'pending_approval',
    drafterId: 'usr-1002',
    reviewerId: 'usr-1001',
    approverId: 'usr-1001',
    submittedDaysAgo: 4,
    expireInDays: 1,
    schema: OPPORTUNITY_SCHEMA,
    aiDraft: {
      title: '会员企业 E 年度服务续约',
      stage: 'negotiation',
      amountCents: 96000000,
      resourcePlan: { weeks: 2, owners: ['usr-1002'], budgetCents: 600000 },
      riskTags: [],
      manualReview: false,
    },
    currentDraft: {
      title: '会员企业 E 年度服务续约（含增值包）',
      stage: 'negotiation',
      amountCents: 108000000,
      resourcePlan: { weeks: 3, owners: ['usr-1002', 'usr-1003'], budgetCents: 900000 },
      riskTags: ['增值包定价待法务确认'],
      manualReview: true,
    },
  }),
  buildTask({
    id: 'task-2006',
    title: '我发起的：会员分级规则说明',
    feature: '知识库与 SOP 工作台',
    featureCode: 'knowledge-sop',
    level: 'L1',
    status: 'pending_review',
    drafterId: 'usr-1001',
    reviewerId: 'usr-1004',
    submittedDaysAgo: 5,
    expireInDays: 8,
    schema: RESOURCE_SCHEMA,
    aiDraft: {
      summary: '会员分级按年度贡献、资源活跃度、协同深度三个维度加权计算。',
      matchScore: 60,
      channels: ['月度简报'],
      owner: '林书砚',
    },
    currentDraft: {
      summary: '会员分级按年度贡献、资源活跃度、协同深度三个维度加权计算，权重每年复核一次。',
      matchScore: 66,
      channels: ['月度简报', '年度复盘会'],
      owner: '林书砚',
    },
  }),
  buildTask({
    id: 'task-2007',
    title: '我发起的：L2 商机金额异常提示',
    feature: '资源对接与商机流转',
    featureCode: 'resource-match',
    level: 'L2',
    status: 'pending_approval',
    drafterId: 'usr-1001',
    reviewerId: 'usr-1002',
    approverId: 'usr-1001',
    submittedDaysAgo: 6,
    expireInDays: 5,
    schema: OPPORTUNITY_SCHEMA,
    aiDraft: {
      title: '会员企业 F 产线改造',
      stage: 'qualified',
      amountCents: 32000000,
      resourcePlan: { weeks: 3, owners: ['usr-1001'], budgetCents: 700000 },
      riskTags: ['金额与历史均值偏离 38%'],
      manualReview: true,
    },
    currentDraft: {
      title: '会员企业 F 产线改造（分期）',
      stage: 'proposal',
      amountCents: 36000000,
      resourcePlan: { weeks: 4, owners: ['usr-1001', 'usr-1003'], budgetCents: 900000 },
      riskTags: ['金额与历史均值偏离 38%', '分期付款需单独审批'],
      manualReview: true,
    },
  }),
  buildTask({
    id: 'task-2008',
    title: '已生效：会员资料批量补全（第 0 批）',
    feature: '会员数据中台',
    featureCode: 'member-center',
    level: 'L0',
    status: 'effective',
    drafterId: 'usr-1003',
    reviewerId: 'usr-1001',
    submittedDaysAgo: 12,
    expireInDays: -2,
    schema: MEMBER_SCHEMA,
    aiDraft: {
      companyName: '云栖工业软件（虚构）',
      industry: 'software',
      memberTier: 'regular',
      seatCount: 26,
      needFollowUp: true,
    },
    currentDraft: {
      companyName: '云栖工业软件（虚构）',
      industry: 'software',
      memberTier: 'regular',
      seatCount: 30,
      needFollowUp: true,
    },
  }),
  buildTask({
    id: 'task-2009',
    title: '已退回：商机流转建议（会员企业 G）',
    feature: '资源对接与商机流转',
    featureCode: 'resource-match',
    level: 'L2',
    status: 'returned',
    drafterId: 'usr-1002',
    reviewerId: 'usr-1001',
    submittedDaysAgo: 8,
    expireInDays: -1,
    opinion: '资源投放计划缺少预算口径说明，请补充后重新提交。',
    schema: OPPORTUNITY_SCHEMA,
    aiDraft: {
      title: '会员企业 G 供应链协同',
      stage: 'lead',
      amountCents: 15000000,
      resourcePlan: { weeks: 2, owners: ['usr-1002'], budgetCents: 300000 },
      riskTags: [],
      manualReview: false,
    },
    currentDraft: {
      title: '会员企业 G 供应链协同',
      stage: 'qualified',
      amountCents: 18000000,
      resourcePlan: { weeks: 2, owners: ['usr-1002'], budgetCents: 300000 },
      riskTags: ['预算口径待补充'],
      manualReview: true,
    },
  }),
  buildTask({
    id: 'task-2010',
    title: '已驳回：AI 生成招商周报（第 47 周）',
    feature: '招商业务员工作台',
    featureCode: 'investment-desk',
    level: 'L1',
    status: 'rejected',
    drafterId: 'usr-1001',
    reviewerId: 'usr-1004',
    submittedDaysAgo: 9,
    expireInDays: -3,
    opinion: '周报引用的到访数据口径与台账不一致，驳回重做。',
    schema: RESOURCE_SCHEMA,
    aiDraft: {
      summary: '本周新增到访 12 家，意向转化 4 家，资源对接 6 组。',
      matchScore: 55,
      channels: ['周报'],
      owner: '林书砚',
    },
    currentDraft: {
      summary: '本周新增到访 14 家，意向转化 5 家，资源对接 7 组。',
      matchScore: 58,
      channels: ['周报', '月度复盘'],
      owner: '林书砚',
    },
  }),
];

