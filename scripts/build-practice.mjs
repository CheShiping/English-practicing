// 单选练习内容管线：
// 解析 src/data/exam-single-choice.source.json（从 article/英语真题Word/*.docx 抽取的
// 4499 道真题词汇语法单选）→ 生成 public/data/practice.json（运行时按需 fetch）。
// 每题按语法框架（六大词性/两个态/三大从句/五大句型/四个重点/其他）分类，
// 并带省份、年份、原题号与题库自带的考点/正答/排除详细解析。
// 旧题库文件 article/单选/专升本词汇语法试题_单选题.md 仅保留给非谓语闯关取答案，
// 不再进入单选练习。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src', 'data', 'exam-single-choice.source.json');
const OUT = path.join(ROOT, 'public', 'data', 'practice.json');

const CATEGORIES = ['六大词性', '两个态', '三大从句', '五大句型', '四个重点', '其他'];

function main() {
  if (!fs.existsSync(SRC)) {
    console.error(`✗ 找不到真题单选题库 ${path.relative(ROOT, SRC)}，请先运行 python scripts/extract-exam-single-choice.py`);
    process.exit(1);
  }
  const source = JSON.parse(fs.readFileSync(SRC, 'utf8'));
  const questions = (source.questions || []).map((q) => ({
    id: q.id,
    num: q.num,
    province: q.province,
    year: q.year,
    section: `${q.province}-${q.year}`,
    sectionTitle: `${q.province} ${q.year} 年真题 · 词汇语法`,
    part: q.category,
    stem: q.stem,
    options: q.options,
    answer: q.answer,
    category: q.category,
    sub: q.sub,
    point: q.point,
    right: q.right,
    excludes: q.excludes,
    explanation: q.explanation,
  }));

  const subcategories = {};
  for (const q of questions) {
    (subcategories[q.category] = subcategories[q.category] || []);
    if (!subcategories[q.category].includes(q.sub)) subcategories[q.category].push(q.sub);
  }

  const sections = [];
  const seen = new Set();
  for (const q of questions) {
    if (seen.has(q.section)) continue;
    seen.add(q.section);
    sections.push({ id: q.section, part: q.province, title: q.sectionTitle });
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    total: questions.length,
    categories: CATEGORIES.filter((c) => questions.some((q) => q.category === c)),
    subcategories,
    sections,
    questions,
  };

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(payload), 'utf8');

  console.log(`✓ 生成单选练习 ${questions.length} 题（真题词汇语法）→ public/data/practice.json`);
  console.log(`  含详细解析: ${questions.filter((q) => q.explanation).length} 题`);
  for (const c of payload.categories) {
    console.log(`  - ${c}: ${questions.filter((q) => q.category === c).length} 题`);
  }
}

main();
