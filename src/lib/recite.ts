'use client';

import { KEYS } from '@/lib/storage';
import { readJson, writeJson } from '@/lib/storage';
import { escapeRegExp, todayKey } from '@/lib/utils';

export type ReciteCat = 'phrase' | 'noun' | 'discrim' | 'fixed' | 'classmate' | 'exam';

export interface ReciteItem {
  id: string;
  cat: ReciteCat;
  group: string;
  groupLabel: string;
  kind: 'en2cn' | 'cn2en';
  front?: string;
  back?: string;
  short?: string;
  answerShort?: string;
  tip?: string;
  options?: string[];
  answer?: string;
  prompt?: string;
  note?: string;
  distractors?: string[];
  forms?: string[];
}

export interface ReciteData {
  generatedAt: string;
  total: number;
  counts: Record<string, number>;
  groups: { id: string; cat: ReciteCat; label: string; count: number }[];
  items: ReciteItem[];
}

export const CAT_META: { key: ReciteCat; label: string; note: string }[] = [
  { key: 'phrase', label: '动词短语', note: '按核心动词分组，考“见到认得”' },
  { key: 'noun', label: '名词辨析', note: '按语义场分组，考“同场挑最贴切”' },
  { key: 'discrim', label: '词汇辨析', note: '四词一组，考“想到该用哪个”' },
  { key: 'fixed', label: '固定搭配', note: '介词与动宾搭配，考“顺手”' },
  { key: 'classmate', label: '同学分类', note: '同学总结：形容词 / 动词短语 / 非谓语 / 连词介词' },
  { key: 'exam', label: '真题包含的辨析题', note: '各省专升本真题，英→中 / 中→英两种形式' },
];

export const SESSION_SIZE = 15;
export const SESSION_SECONDS = 180;
export const HEARTS = 3;
export const DAILY_GOAL = 15;
export const REVENGE_SIZE = 20;
export const REVENGE_COIN = 5;
export const BADGE_RATIO = 0.8;

// 遗忘曲线：box 0~5 对应 0/1/3/7/15/30 天
const INTERVALS = [0, 1, 3, 7, 15, 30];
const DAY = 24 * 60 * 60 * 1000;

export interface ItemProgress {
  box: number;
  due: number;
  right: number;
  wrong: number;
  lastAt: number;
}

export type ReciteProgress = Record<string, ItemProgress>;

export interface ReciteStats {
  coins: number;
  days: Record<string, number>;
  total: number;
  right: number;
  bestCombo: number;
}

export type SessionMode = 'arcade' | 'revenge';

export interface ReciteSession {
  mode: SessionMode;
  ids: string[];
  index: number;
  hearts: number;
  combo: number;
  maxCombo: number;
  right: number;
  wrong: number;
  coins: number;
  startedAt: number;
  deadline: number;
  wrongIds: string[];
  finished: boolean;
}

export function loadRecite(): Promise<ReciteData> {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || '';
  const load = (file: string) =>
    fetch(`${base}/data/${file}`).then((r) => {
      if (!r.ok) throw new Error(`题库加载失败（${r.status}）`);
      return r.json() as Promise<ReciteData>;
    });
  return Promise.all([
    load('recite.json'),
    load('exam-recite.json').catch(() => null), // 旧构建产物可以没有真题分类
    load('classmate-recite.json').catch(() => null), // 旧构建产物可以没有同学分类
  ]).then(([main, exam, classmate]) => {
    const extras = [exam, classmate].filter((e): e is ReciteData => Boolean(e));
    if (!extras.length) return main;
    return {
      generatedAt: main.generatedAt,
      total: main.total + extras.reduce((n, e) => n + e.total, 0),
      counts: extras.reduce((acc, e) => ({ ...acc, ...e.counts }), { ...main.counts }),
      groups: [...main.groups, ...extras.flatMap((e) => e.groups)],
      items: [...main.items, ...extras.flatMap((e) => e.items)],
    };
  });
}

export function getProgress(): ReciteProgress {
  return readJson<ReciteProgress>(KEYS.recite, {});
}

export function saveProgress(next: ReciteProgress): void {
  writeJson(KEYS.recite, next);
}

export function getReciteStats(): ReciteStats {
  return readJson<ReciteStats>(KEYS.reciteStats, {
    coins: 0,
    days: {},
    total: 0,
    right: 0,
    bestCombo: 0,
  });
}

export function saveReciteStats(next: ReciteStats): void {
  writeJson(KEYS.reciteStats, next);
}

export function getSession(): ReciteSession | null {
  const s = readJson<ReciteSession | null>(KEYS.reciteSession, null);
  if (!s || !Array.isArray(s.ids) || s.finished) return null;
  if (!s.mode) s.mode = 'arcade';
  if (s.mode === 'arcade' && s.deadline <= Date.now()) return null;
  return s;
}

export function saveSession(s: ReciteSession | null): void {
  writeJson(KEYS.reciteSession, s);
}

export function clearSession(): void {
  writeJson(KEYS.reciteSession, null);
}

/** 今日已背条数 */
export function todayCount(stats = getReciteStats()): number {
  return stats.days[todayKey()] || 0;
}

/** 连续天数：从今天（或昨天）往回数 */
export function streakOf(stats: ReciteStats): number {
  const days = stats.days;
  const start = new Date();
  if (!days[todayKey(start)]) start.setDate(start.getDate() - 1);
  let n = 0;
  for (;;) {
    const key = todayKey(start);
    if (!days[key]) break;
    n += 1;
    start.setDate(start.getDate() - 1);
  }
  return n;
}

export function dueCount(items: ReciteItem[], progress: ReciteProgress, cats: ReciteCat[]): number {
  const now = Date.now();
  return items.filter((i) => cats.includes(i.cat) && progress[i.id] && progress[i.id].due <= now)
    .length;
}

export function freshCount(items: ReciteItem[], progress: ReciteProgress, cats: ReciteCat[]): number {
  return items.filter((i) => cats.includes(i.cat) && !progress[i.id]).length;
}

function shuffle<T>(list: T[]): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export interface Question {
  item: ReciteItem;
  prompt: string;
  hint: string;
  options: string[];
  answer: string;
  note: string;
  kind: 'en2cn' | 'cn2en';
}

function blankOut(text: string, word: string): string {
  const re = new RegExp(escapeRegExp(word), 'i');
  return re.test(text) ? text.replace(re, '＿＿＿') : `＿＿＿（${text}）`;
}

export function makeQuestion(item: ReciteItem): Question {
  if (item.kind === 'cn2en') {
    const options = shuffle(item.options || []);
    return {
      item,
      prompt: item.prompt || blankOut(item.note || '', item.answer || ''),
      hint: '选出对应的单词',
      options,
      answer: item.answer || '',
      note: item.note || '',
      kind: 'cn2en',
    };
  }
  const answer = item.short || item.back || '';
  const raw = [answer, ...(item.distractors || [])];
  // 短释义撞车时退回完整释义，保证四个选项互不相同
  const options = new Set(raw).size === 4 ? raw : [item.back || '', ...(item.distractors || [])];
  return {
    item,
    prompt: item.front || '',
    hint: '选出正确的释义',
    options: shuffle(options),
    answer,
    note: [item.back, item.tip].filter(Boolean).join('　·　'),
    kind: 'en2cn',
  };
}

/**
 * 组一局题：先取到期的，再取没背过的，最后补最早到期的。
 * 同一语义场最多连续两道，避免一局里全是 break。
 */
export function pickItems(
  items: ReciteItem[],
  progress: ReciteProgress,
  cats: ReciteCat[],
  size = SESSION_SIZE,
): ReciteItem[] {
  const now = Date.now();
  const pool = items.filter((i) => cats.includes(i.cat));
  const due = pool
    .filter((i) => progress[i.id] && progress[i.id].due <= now)
    .sort((a, b) => progress[a.id].due - progress[b.id].due);
  const fresh = pool.filter((i) => !progress[i.id]);
  const rest = pool
    .filter((i) => progress[i.id] && progress[i.id].due > now)
    .sort((a, b) => progress[a.id].due - progress[b.id].due);

  const bucket: ReciteItem[] = [];
  const seen = new Set<string>();
  for (const list of [shuffle(due), fresh, rest]) {
    for (const it of list) {
      if (bucket.length >= size) break;
      if (seen.has(it.id)) continue;
      seen.add(it.id);
      bucket.push(it);
    }
    if (bucket.length >= size) break;
  }

  // 同组不连排：贪心重排，尽量让相邻两题来自不同语义场
  const ordered: ReciteItem[] = [];
  const left = bucket.slice();
  while (left.length) {
    const last = ordered[ordered.length - 1];
    const idx = last ? left.findIndex((x) => x.group !== last.group) : 0;
    const [next] = left.splice(idx >= 0 ? idx : 0, 1);
    ordered.push(next);
  }
  return ordered;
}

/** 记录一道题的结果：答对升一档，答错回到零档并立即到期（复仇池） */
export function applyAnswer(itemId: string, correct: boolean): void {
  const all = getProgress();
  const prev = all[itemId] || { box: 0, due: 0, right: 0, wrong: 0, lastAt: 0 };
  const box = correct ? Math.min(INTERVALS.length - 1, prev.box + 1) : 0;
  const due = correct ? Date.now() + INTERVALS[box] * DAY : Date.now();
  all[itemId] = {
    box,
    due,
    right: prev.right + (correct ? 1 : 0),
    wrong: prev.wrong + (correct ? 0 : 1),
    lastAt: Date.now(),
  };
  saveProgress(all);
}

/** 结算：把本局结果并进统计与日历 */
export function settleSession(session: ReciteSession): ReciteStats {
  const stats = getReciteStats();
  const answered = session.right + session.wrong;
  const key = todayKey();
  const next: ReciteStats = {
    coins: stats.coins + session.coins,
    days: { ...stats.days, [key]: (stats.days[key] || 0) + answered },
    total: stats.total + answered,
    right: stats.right + session.right,
    bestCombo: Math.max(stats.bestCombo, session.maxCombo),
  };
  saveReciteStats(next);
  return next;
}

/** 复仇池：答错过且还没有重新答对的词条（box 回到 0） */
export function revengePool(items: ReciteItem[], progress: ReciteProgress): ReciteItem[] {
  return items
    .filter((i) => {
      const p = progress[i.id];
      return p && p.wrong > 0 && p.box === 0;
    })
    .sort((a, b) => (progress[a.id]?.lastAt || 0) - (progress[b.id]?.lastAt || 0));
}

export function poolSize(items: ReciteItem[], progress: ReciteProgress): number {
  return revengePool(items, progress).length;
}

/** 复仇关：按最近答错时间排序，最多 20 条 */
export function pickRevenge(
  items: ReciteItem[],
  progress: ReciteProgress,
  size = REVENGE_SIZE,
): ReciteItem[] {
  return revengePool(items, progress).slice(0, size);
}

/** 词条卡点亮的档位：答对 1 / 2 / 3 次 */
export function cardTier(p: ItemProgress | undefined): 0 | 1 | 2 | 3 {
  if (!p) return 0;
  return Math.min(3, p.right) as 0 | 1 | 2 | 3;
}

export interface GroupProgress {
  total: number;
  lit: number;
  ratio: number;
  badge: boolean;
}

/** 收集册按「一个词一张卡」计数：exam 分类的英→中 / 中→英合并成一张 */
export function cardUnits(list: ReciteItem[]): { item: ReciteItem; ids: string[] }[] {
  const map = new Map<string, { item: ReciteItem; ids: string[] }>();
  for (const item of list) {
    const key =
      item.cat === 'exam'
        ? `exam|${(item.front || item.answer || '').toLowerCase()}`
        : `${item.cat}|${item.id}`;
    const cur = map.get(key);
    if (cur) cur.ids.push(item.id);
    else map.set(key, { item, ids: [item.id] });
  }
  return [...map.values()];
}

export function unitTier(ids: string[], progress: ReciteProgress): number {
  return Math.max(0, ...ids.map((id) => cardTier(progress[id])));
}

export function groupProgress(
  items: ReciteItem[],
  progress: ReciteProgress,
  group: string,
): GroupProgress {
  const units = cardUnits(items.filter((i) => i.group === group));
  const lit = units.filter((u) => unitTier(u.ids, progress) >= 3).length;
  const ratio = units.length ? lit / units.length : 0;
  return { total: units.length, lit, ratio, badge: units.length > 0 && ratio >= BADGE_RATIO };
}

export function catSummary(
  items: ReciteItem[],
  progress: ReciteProgress,
  cat: ReciteCat,
): { total: number; lit: number; badge: number; groups: GroupProgress[] } {
  const list = items.filter((i) => i.cat === cat);
  const units = cardUnits(list);
  const lit = units.filter((u) => unitTier(u.ids, progress) >= 3).length;
  const groups = Array.from(new Set(list.map((i) => i.group))).map((g) =>
    groupProgress(items, progress, g),
  );
  return { total: units.length, lit, badge: groups.filter((g) => g.badge).length, groups };
}
