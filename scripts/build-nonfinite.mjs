// 非谓语闯关内容管线：
// 解析《非谓语用法分类-to do与doing.md》的三类表格 → public/data/nonfinite.json
// 三类：只接 to do（to）/ 只接 doing（ing）/ 两者都可（both）
// 例句的正确答案从 src/data/answers/nonfinite-legacy.json 按题号取回（旧单选题库
// 已被真题单选替换，这里冻结了 Old 题库 123 道题的答案文本，专供非谓语闯关展示）。
// 任一行缺列、题号找不到、词条跨类重复都会直接报错退出。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, '非谓语用法分类-to do与doing.md');
const LEGACY = path.join(ROOT, 'src', 'data', 'answers', 'nonfinite-legacy.json');
const OUT = path.join(ROOT, 'public', 'data', 'nonfinite.json');

function die(msg) {
  console.error(`✗ build-nonfinite: ${msg}`);
  process.exit(1);
}

for (const f of [SRC, LEGACY]) {
  if (!fs.existsSync(f)) die(`找不到 ${path.relative(ROOT, f)}`);
}

const legacy = JSON.parse(fs.readFileSync(LEGACY, 'utf8'));
const answerOf = new Map(Object.entries(legacy).map(([k, v]) => [k, String(v)]));

const CATS = { 1: 'to', 2: 'ing', 3: 'both' };
const items = [];
let cat = null;
let section = '';

for (const raw of fs.readFileSync(SRC, 'utf8').split(/\r?\n/)) {
  const h1 = raw.match(/^# 1\.([123])\s/);
  if (h1) {
    cat = CATS[h1[1]];
    section = '';
    continue;
  }
  if (raw.startsWith('## ')) {
    section = raw.slice(3).trim();
    continue;
  }
  if (!cat || !raw.startsWith('| ') || raw.startsWith('| 词条') || raw.startsWith('| ---')) continue;

  const cols = raw.split('|').slice(1, -1).map((s) => s.trim());
  if (cols.length !== 5) die(`表格列数应为 5：${raw.slice(0, 80)}`);
  const [word, hint, rule, example, qid] = cols;
  if (!word || !hint || !rule || !example) die(`表格字段为空：${raw.slice(0, 80)}`);
  if (!answerOf.has(qid)) die(`题号 ${qid} 在 nonfinite-legacy.json 中不存在（${word}）`);

  items.push({
    id: `nf-${String(items.length + 1).padStart(3, '0')}`,
    cat,
    section,
    word,
    hint,
    rule,
    example,
    qid,
    answer: answerOf.get(qid),
  });
}

if (!items.length) die('没有解析到任何词条');
const seen = new Map();
for (const item of items) {
  const key = item.word.trim().toLowerCase();
  if (seen.has(key) && seen.get(key) !== item.cat) {
    die(`词条「${item.word}」同时出现在两个分类：${seen.get(key)} / ${item.cat}`);
  }
  seen.set(key, item.cat);
}

const counts = { to: 0, ing: 0, both: 0 };
items.forEach((i) => { counts[i.cat] += 1; });
const data = { generatedAt: new Date().toISOString(), total: items.length, counts, items };
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(data, null, 2) + '\n');
console.log(`✓ 非谓语闯关 ${items.length} 条（只接 to do ${counts.to} / 只接 doing ${counts.ing} / 两者都可 ${counts.both}）→ public/data/nonfinite.json`);
