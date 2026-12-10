// 真题辨析词游戏管线（feat-030）：
// src/data/exam-discrimination.source.json → public/data/exam-recite.json
// 每个词做两种题面：英→中（给英文选中文释义）/ 中→英（给中文选英文词）。
// 分类 exam「真题包含的辨析题」，与原有 phrase / noun / discrim / fixed 完全分开。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src', 'data', 'exam-discrimination.source.json');
const OUT = path.join(ROOT, 'public', 'data', 'exam-recite.json');

function die(msg) {
  console.error(`✗ build-exam-recite: ${msg}`);
  process.exit(1);
}
if (!fs.existsSync(SRC)) die(`找不到 ${path.relative(ROOT, SRC)}，请先运行 python scripts/extract-exam-discrimination.py`);

const questions = JSON.parse(fs.readFileSync(SRC, 'utf8'));
if (!Array.isArray(questions) || !questions.length) die('源数据为空');

const key = (w) => w.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.,;:!?]$/, '');
const split = (s) => s.split(/[;；]/).map((x) => x.trim()).filter(Boolean);

// 「supreme; adopted」这类双空选项拆成两个词，各自的释义也拆开
function optionUnits(o) {
  const parts = split(o.word);
  if (parts.length <= 1) {
    return [{ word: o.word, lemma: (o.lemma || o.word).trim(), short: o.short, full: o.full }];
  }
  const lemmas = split(o.lemma || o.word);
  const shorts = split(o.short);
  const fulls = split(o.full);
  return parts.map((word, i) => ({
    word,
    lemma: lemmas[i] || word,
    short: shorts[i] || o.short,
    full: fulls[i] || o.full,
  }));
}

const words = new Map();
for (const q of questions) {
  for (const o of q.options) {
    for (const u of optionUnits(o)) {
      // 按原形合并：adopted / adopting → adopt，避免同一个词反复出现
      const lemma = u.lemma || u.word;
      const k = key(lemma);
      if (!k) continue;
      const display = lemma || u.word;
      const prev = words.get(k);
      if (prev) {
        if (!prev.types.includes(q.type)) prev.types.push(q.type);
        if (!prev.forms.includes(u.word)) prev.forms.push(u.word);
        prev.count += 1;
        continue;
      }
      words.set(k, {
        word: display,
        forms: [u.word],
        short: u.short,
        full: u.full,
        types: [q.type],
        province: q.province,
        year: q.year,
        stem: q.stem,
        qid: q.id,
        count: 1,
      });
    }
  }
}

const all = [...words.values()].sort((a, b) => a.word.localeCompare(b.word));
const byType = new Map();
all.forEach((w, idx) => {
  const t = w.types[0];
  if (!byType.has(t)) byType.set(t, []);
  byType.get(t).push(idx);
});

function peers(idx, n) {
  const w = all[idx];
  const t = w.types[0];
  const pool = (byType.get(t) || []).filter((i) => i !== idx && all[i].short !== w.short);
  const fallback = all.map((_, i) => i).filter((i) => i !== idx && all[i].short !== w.short);
  const source = pool.length >= n ? pool : [...pool, ...fallback];
  const out = [];
  for (let step = 1; out.length < n && step < source.length * 2; step += 1) {
    const cand = source[(idx + step * 7) % source.length];
    if (!out.includes(cand)) out.push(cand);
  }
  return out;
}

const items = [];
all.forEach((w, idx) => {
  const type = w.types[0];
  const group = `exam-${type}`;
  const groupLabel = `真题 · ${type}`;
  const note = `${w.province}${w.year} · ${w.stem.slice(0, 76)}`;
  const others = peers(idx, 3);

  items.push({
    id: `exw-${String(idx + 1).padStart(4, '0')}-e`,
    cat: 'exam',
    group,
    groupLabel,
    kind: 'en2cn',
    front: w.word,
    short: w.short,
    back: w.full,
    tip: `${note} · ${w.qid}`,
    forms: w.forms,
    distractors: others.map((i) => all[i].short),
    note: w.full,
  });
  items.push({
    id: `exw-${String(idx + 1).padStart(4, '0')}-c`,
    cat: 'exam',
    group,
    groupLabel,
    kind: 'cn2en',
    prompt: w.short,
    options: [w.word, ...others.map((i) => all[i].word)],
    answer: w.word,
    forms: w.forms,
    note: `${note} · ${w.qid}`,
  });
});

const groups = [...byType.entries()].map(([type, idxs], i) => ({
  id: `exam-${type}`,
  cat: 'exam',
  label: `${i + 1}. 真题 · ${type}`,
  count: idxs.length * 2,
}));

const data = {
  generatedAt: new Date().toISOString(),
  total: items.length,
  counts: { exam: all.length }, // 卡片按「词」计数，题目数看 total
  groups,
  items,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(data, null, 2) + '\n');
console.log(`✓ 真题辨析词 ${all.length} 个 → ${items.length} 条题目（英→中 ${all.length} / 中→英 ${all.length}），${groups.length} 个题型分组 → public/data/exam-recite.json`);
