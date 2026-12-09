// 背诵（feat-027）内容管线：
// 解析《背诵清单-动词短语、词汇辨析与固定搭配.md》的四张主表 → public/data/recite.json
// 设计约定：
//   一、动词短语  表格「短语 | 释义 | 提示」 → 英→中，四选一
//   二、名词辨析  表格「名词 | 释义 | 辨析要点」 → 英→中，四选一
//   三、词汇辨析  表格「辨析组 | 答案 | 辨析」 → 中→英，从四词中选
//   四、固定搭配  表格「搭配 | 释义 | 提示」 → 英→中，四选一
// 任何一行解析失败都会直接报错退出，避免把坏数据带进构建。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, '背诵清单-动词短语、词汇辨析与固定搭配.md');
const OUT = path.join(ROOT, 'public', 'data', 'recite.json');

const CJK = /[\u4e00-\u9fff]/;

// 不规则动词的过去式 / 过去分词 → 原形，用于把「答案」对回选项里的原形
const IRREG = {
  rose: 'rise', risen: 'rise', arose: 'arise', arisen: 'arise',
  struck: 'strike', laid: 'lay', lain: 'lie', lying: 'lie', lied: 'lie',
  found: 'find', brought: 'bring', taken: 'take', beaten: 'beat',
  mislaid: 'mislay', spoilt: 'spoil', bent: 'bend',
  wound: 'wind', wove: 'weave', woven: 'weave', fled: 'flee',
  bore: 'bear', borne: 'bear', dealt: 'deal', crept: 'creep',
};

function norm(word) {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (IRREG[w]) w = IRREG[w];
  for (const suf of ['ing', 'ed', 'es', 's']) {
    if (w.endsWith(suf) && w.length >= suf.length + 2) {
      w = w.slice(0, -suf.length);
      break;
    }
  }
  if (w.endsWith('e') && w.length > 3) w = w.slice(0, -1);
  if (w.endsWith('y') && w.length > 3) w = w.slice(0, -1) + 'i';
  if (/([bcdfglmnprst])\1$/.test(w)) w = w.slice(0, -1);
  return w;
}

function die(msg) {
  console.error(`✗ build-recite: ${msg}`);
  process.exit(1);
}

if (!fs.existsSync(SRC)) die(`找不到内容源 ${path.relative(ROOT, SRC)}`);

const raw = fs.readFileSync(SRC, 'utf8');
const lines = raw.split(/\r?\n/);

const SECTIONS = [
  { cat: 'phrase', title: '一、动词短语', kind: 'en2cn' },
  { cat: 'noun', title: '二、名词辨析', kind: 'en2cn' },
  { cat: 'discrim', title: '三、词汇辨析', kind: 'cn2en' },
  { cat: 'fixed', title: '四、固定搭配', kind: 'en2cn' },
];

// 切出四个一级章节
const parts = new Map();
let current = null;
for (const line of lines) {
  if (line.startsWith('# ')) {
    current = line.slice(2).trim();
    parts.set(current, []);
    continue;
  }
  if (current) parts.get(current).push(line);
}

for (const s of SECTIONS) {
  if (!parts.has(s.title)) die(`缺少章节「${s.title}」`);
}


function shorten(text, max = 22) {
  const first = text.split(/[；;]/)[0].trim();
  const cut = first.search(/[，,]/);
  let out = cut > 6 ? first.slice(0, cut) : first;
  if (out.length > max) out = out.slice(0, max) + '…';
  return out;
}

function cleanPrompt(gloss) {
  let g = gloss.replace(/^[A-Za-z()（）\s'’\/.,:;\-]+/, '').trim();
  if (!CJK.test(g)) return '';
  return g;
}

const items = [];
const groups = [];
const problems = [];
const skipped = [];

function slug(text, fallback) {
  const ascii = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || fallback;
}

function parseTable(lines_, cat, kind, groupLabel) {
  // 收集该组的所有表格行（跳过表头与分隔行）
  const rows = [];
  for (const line of lines_) {
    if (!line.startsWith('|')) continue;
    const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
    if (!cells.length) continue;
    if (cells.every((c) => /^-{2,}$/.test(c))) continue;
    if (/^(短语|名词|搭配|辨析组|词)$/.test(cells[0])) continue;
    if (cells[0].includes('见第') || cells[0].includes('见本表') || cells[0].includes('见本组')) continue;
    rows.push(cells);
  }
  return rows;
}

function cleanCell(s) {
  return s.replace(/\*\*/g, '').replace(/`/g, '').trim();
}

// 从「辨析」文本里抠出某个词的释义片段
function glossOf(text, word) {
  const lower = text.toLowerCase();
  const w = word.toLowerCase();
  const stems = [w];
  for (const suf of ['ing', 'ed', 'es', 's', 'd']) {
    if (w.endsWith(suf) && w.length > suf.length + 2) stems.push(w.slice(0, -suf.length));
  }
  let hit = -1;
  let hitStem = '';
  for (const s of stems) {
    const idx = lower.indexOf(s);
    if (idx >= 0) {
      hit = idx;
      hitStem = s;
      break;
    }
  }
  if (hit < 0) return '';
  let rest = text.slice(hit + hitStem.length).trim();
  rest = rest.replace(/^(sb|sth|doing|to do|that)[\s,，]*/i, '').trim();
  const cut = rest.search(/[；;，。]/);
  if (cut >= 0) rest = rest.slice(0, cut);
  rest = rest.trim();
  return rest;
}

let groupSeq = 0;
for (const s of SECTIONS) {
  const body = parts.get(s.title);
  let groupLabel = '';
  let buffer = [];
  let groupIndex = 0;

  const flush = () => {
    if (!groupLabel || !buffer.length) return;
    groupIndex += 1;
    groupSeq += 1;
    const gid = `${s.cat}-${String(groupIndex).padStart(2, '0')}`;
    groups.push({ id: gid, cat: s.cat, label: groupLabel, count: 0 });
    const group = groups[groups.length - 1];
    let rowIndex = 0;
    for (const cells of buffer) {
      if (s.cat === 'discrim') {
        if (cells.length !== 3) {
          problems.push(`${gid} 列数异常：${cells.join(' | ')}`);
          continue;
        }
        const [grp, ans, text] = cells.map(cleanCell);
        const options = grp.split(/\s*\/\s*/).map((o) => o.trim()).filter(Boolean);
        if (options.length !== 4 || options.some((o) => o.length > 28)) {
          skipped.push(`${gid} ${grp.slice(0, 40)}`);
          continue;
        }
        const answer =
          options.find((o) => o.toLowerCase() === ans.toLowerCase()) ||
          options.find((o) => norm(o) === norm(ans)) ||
          options.find((o) => norm(o).replace(/e$/, '') === norm(ans).replace(/e$/, ''));
        if (!answer) {
          problems.push(`${gid} 答案不在选项里：${ans} / ${grp}`);
          continue;
        }
        const gloss = glossOf(text, answer);
        rowIndex += 1;
        items.push({
          id: `${gid}-${String(rowIndex).padStart(2, '0')}`,
          cat: s.cat,
          group: gid,
          groupLabel,
          kind: s.kind,
          options,
          answer,
          prompt: CJK.test(gloss) ? cleanPrompt(gloss) : '',
          note: text,
        });
        group.count += 1;
      } else {
        if (cells.length < 2) {
          problems.push(`${gid} 列数异常：${cells.join(' | ')}`);
          continue;
        }
        const [front, back, tip = ''] = cells.map(cleanCell);
        if (!front || !back) {
          problems.push(`${gid} 空单元格：${cells.join(' | ')}`);
          continue;
        }
        rowIndex += 1;
        items.push({
          id: `${gid}-${String(rowIndex).padStart(2, '0')}`,
          cat: s.cat,
          group: gid,
          groupLabel,
          kind: s.kind,
          front,
          back,
          short: shorten(back),
          tip,
        });
        group.count += 1;
      }
    }
    buffer = [];
  };

  for (const line of body) {
    if (line.startsWith('## ')) {
      flush();
      groupLabel = line.slice(3).trim();
      // 第二部分末尾的「附：容易混进名词题的动词辨析」是附录，不收进题库
      if (s.cat === 'noun' && /^12\./.test(groupLabel)) {
        groupLabel = '';
      }
      continue;
    }
    if (line.startsWith('|')) {
      const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      if (!cells.length) continue;
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
      if (/^(短语|名词|搭配|辨析组|词|考点|表达)$/.test(cells[0])) continue;
      buffer.push(cells);
      continue;
    }
    // 表格之间出现空行或正文，先收掉当前表
    if (buffer.length) flush();
    // 但保留当前 groupLabel，让同一标题下的多张表各自成组
  }
  flush();
}

if (problems.length) {
  console.error(`✗ build-recite: ${problems.length} 行无法解析`);
  for (const p of problems.slice(0, 20)) console.error('  - ' + p);
  process.exit(1);
}

// 给「英→中」的题补三个干扰项：优先同组，其次同类别
const byGroup = new Map();
const byCat = new Map();
for (const it of items) {
  if (it.kind !== 'en2cn') continue;
  if (!byGroup.has(it.group)) byGroup.set(it.group, []);
  byGroup.get(it.group).push(it);
  if (!byCat.has(it.cat)) byCat.set(it.cat, []);
  byCat.get(it.cat).push(it);
}

for (const it of items) {
  if (it.kind !== 'en2cn') continue;
  const pool = [];
  const pushPool = (list) => {
    for (const cand of list) {
      if (cand.id === it.id) continue;
      if (cand.back === it.back) continue;
      const short = shorten(cand.back);
      if (short === shorten(it.back)) continue;
      if (pool.includes(short)) continue;
      pool.push(short);
      if (pool.length >= 3) return;
    }
  };
  pushPool(byGroup.get(it.group) || []);
  if (pool.length < 3) pushPool(byCat.get(it.cat) || []);
  if (pool.length < 3) problems.push(`${it.id} 干扰项不足（${it.front}）`);
  it.distractors = pool.slice(0, 3);
  it.answerShort = shorten(it.back);
}

if (problems.length) {
  console.error(`✗ build-recite: 干扰项不足 ${problems.length} 条`);
  for (const p of problems.slice(0, 10)) console.error('  - ' + p);
  process.exit(1);
}

const counts = items.reduce((acc, it) => {
  acc[it.cat] = (acc[it.cat] || 0) + 1;
  return acc;
}, {});

const payload = {
  generatedAt: new Date().toISOString(),
  total: items.length,
  counts,
  groups,
  items,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(payload), 'utf8');

const lacking = items.filter((it) => it.kind === 'cn2en' && !it.prompt).length;
if (skipped.length) console.log(`· 跳过 ${skipped.length} 行非四选一的结构类条目`);
console.log(
  `✓ recite: ${items.length} 条（动词短语 ${counts.phrase || 0} / 名词辨析 ${counts.noun || 0} / 词汇辨析 ${counts.discrim || 0} / 固定搭配 ${counts.fixed || 0}），${groups.length} 个分组；中→英缺释义 ${lacking} 条（运行时改用挖空题面）`,
);
