// 同学分类背诵管线（feat-054）：
// src/data/classmate-recite.source.json → public/data/classmate-recite.json
// 内容源来自《article/同学总结搭配汇总.txt》，按 txt 四部分 + 子小节分成 13 组。
// 分类 classmate「同学分类」，与 phrase / noun / discrim / fixed / exam 完全分开。
// 每条只有英→中一种题面；「twin」同义条目互不进对方的干扰项。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src', 'data', 'classmate-recite.source.json');
const OUT = path.join(ROOT, 'public', 'data', 'classmate-recite.json');

function die(msg) {
  console.error(`✗ build-classmate-recite: ${msg}`);
  process.exit(1);
}
if (!fs.existsSync(SRC)) die(`找不到 ${path.relative(ROOT, SRC)}`);

const source = JSON.parse(fs.readFileSync(SRC, 'utf8'));
if (!Array.isArray(source.groups) || !source.groups.length) die('内容源没有 groups');

const CJK = /[\u4e00-\u9fff]/;

// 与 build-recite.mjs 同一套「短释义」规则：答案与干扰项都用短释义
function shorten(text, max = 22) {
  const first = text.split(/[；;]/)[0].trim();
  const cut = first.search(/[，,]/);
  let out = cut > 6 ? first.slice(0, cut) : first;
  if (out.length > max) out = out.slice(0, max) + '…';
  return out;
}

const items = [];
const groups = [];
const problems = [];
const byGroup = new Map();
const catPool = [];

source.groups.forEach((g) => {
  if (!g.id || !g.label || !Array.isArray(g.items) || !g.items.length) {
    die(`分组结构不完整：${g.id || g.label || '(unknown)'}`);
  }
  const gid = `cls-${g.id}`;
  if (groups.some((x) => x.id === gid)) die(`分组 id 重复：${gid}`);
  groups.push({ id: gid, cat: 'classmate', label: g.label, count: g.items.length });
  const groupList = [];
  g.items.forEach((it, idx) => {
    if (!it.front || !it.back) {
      problems.push(`${gid} 第 ${idx + 1} 条缺 front/back`);
      return;
    }
    if (!CJK.test(it.back)) {
      problems.push(`${gid} 第 ${idx + 1} 条 back 不是中文：${it.back}`);
      return;
    }
    const item = {
      id: `${gid}-${String(idx + 1).padStart(2, '0')}`,
      cat: 'classmate',
      group: gid,
      groupLabel: g.label,
      kind: 'en2cn',
      front: it.front,
      back: it.back,
      short: shorten(it.back),
      tip: it.tip || '',
    };
    if (it.twin) item.twin = it.twin;
    items.push(item);
    groupList.push(item);
    catPool.push(item);
  });
  byGroup.set(gid, groupList);
});

if (problems.length) {
  console.error(`✗ build-classmate-recite: ${problems.length} 条数据有问题`);
  for (const p of problems.slice(0, 20)) console.error('  - ' + p);
  process.exit(1);
}

// 干扰项：优先同组，其次同分类；同释义、同 twin（同义条目）都不进选项
for (const it of items) {
  const pool = [];
  const push = (list) => {
    for (const cand of list) {
      if (cand.id === it.id) continue;
      if (cand.short === it.short) continue;
      if (it.twin && cand.twin === it.twin) continue;
      if (pool.includes(cand.short)) continue;
      pool.push(cand.short);
      if (pool.length >= 3) return;
    }
  };
  push(byGroup.get(it.group) || []);
  if (pool.length < 3) push(catPool);
  if (pool.length < 3) die(`${it.id} 干扰项不足（${it.front}）`);
  it.distractors = pool;
  it.answerShort = it.short;
}

const payload = {
  generatedAt: new Date().toISOString(),
  total: items.length,
  counts: { classmate: items.length },
  groups,
  items,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log(
  `✓ 同学分类 ${items.length} 条 / ${groups.length} 组（${groups
    .map((g) => `${g.label.replace(/^\d+\.\s*/, '')} ${g.count}`)
    .join('、')}）→ public/data/classmate-recite.json`,
);
