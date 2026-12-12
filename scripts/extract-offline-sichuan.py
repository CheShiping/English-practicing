#!/usr/bin/env python3
"""一次性工具：从四川专升本线下机构的两个 PDF 提取题源 markdown。

阅读：article/阅读/四川专升本英语_阅读理解30篇(1).pdf
  → article/阅读/线下机构.md   （分类「线下机构」的唯一文章源）

完型：article/完型/四川专升本完形填空30篇 - 学生(1).pdf
  → article/完型/线下机构完型提取.md （完型题库第三个 bank 的源）

两个 PDF 都是学生版、没有答案页，答案与解析另写在 src/data/answers/ 下。
用法：python scripts/extract-offline-sichuan.py
"""
import os
import re
import sys

import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
READ_PDF = os.path.join(ROOT, 'article', '阅读', '四川专升本英语_阅读理解30篇(1).pdf')
CLOZE_PDF = os.path.join(ROOT, 'article', '完型', '四川专升本完形填空30篇 - 学生(1).pdf')
READ_MD = os.path.join(ROOT, 'article', '阅读', '线下机构.md')
CLOZE_MD = os.path.join(ROOT, 'article', '完型', '线下机构完型提取.md')

# ---------------------------------------------------------------- 通用工具

PAGE_NOISE = re.compile(r'^\s*-\s*\d+\s*-\s*$')


def page_lines(page):
    """按视觉顺序返回 (x0, y0, text) 行列表。"""
    rows = []
    for block in page.get_text('dict')['blocks']:
        if block['type'] != 0:
            continue
        for line in block['lines']:
            text = ''.join(s['text'] for s in line['spans'])
            if not text.strip():
                continue
            rows.append((round(line['bbox'][0], 1), round(line['bbox'][1], 1), text))
    rows.sort(key=lambda r: (r[1], r[0]))
    return rows


def is_page_footer(text, y0):
    """页脚：阅读 PDF 是「- 3 -」，完型 PDF 是右下角孤零零的页码数字。"""
    if PAGE_NOISE.match(text):
        return True
    return y0 > 700 and text.strip().isdigit()


def clean(text):
    text = text.replace(' ', ' ')
    text = re.sub(r'[ \t]+', ' ', text)
    return text.strip()


# ---------------------------------------------------------------- 阅读理解

READ_HEAD = re.compile(r'^Passage\s+(\d+)\s*(.*)$')
READ_META = re.compile(r'^难度[:：]\s*(.+)$')
READ_NUM = re.compile(r'^(\d{1,2})\s*[.．、]\s*(.*)$')
READ_OPT = re.compile(r'^([A-DＡ-Ｄ])\s*[.．、)）:：]\s*(.*)$')
# 同一行里两个选项被 PDF 粘在一起（如 "…ordinary habits.D. Adults should…"）
OPT_SPLIT = re.compile(r'(?<![A-Za-z])([A-D])\s*[.．、]\s*')


def split_options(text):
    """把一行里可能粘连的多个选项拆开，返回 [(letter, content), ...]。"""
    marks = [(m.start(), m.group(1), m.end()) for m in OPT_SPLIT.finditer(text)]
    if not marks:
        return []
    out = []
    for i, (start, letter, end) in enumerate(marks):
        stop = marks[i + 1][0] if i + 1 < len(marks) else len(text)
        out.append((letter, clean(text[end:stop])))
    return out


def extract_reading():
    doc = pymupdf.open(READ_PDF)
    passages = []
    cur = None
    mode = None  # 'body' | 'questions'

    for pno in range(doc.page_count):
        for x0, y0, raw in page_lines(doc[pno]):
            text = clean(raw)
            if not text or is_page_footer(text, y0):
                continue

            head = READ_HEAD.match(text)
            if head and not text.startswith('第'):
                cur = {
                    'number': int(head.group(1)),
                    'title': clean(head.group(2)),
                    'meta': '',
                    'body': [],
                    'questions': [],
                }
                passages.append(cur)
                mode = None
                continue

            if cur is None:
                continue

            meta = READ_META.match(text)
            if meta and not cur['meta']:
                cur['meta'] = clean(meta.group(1))
                continue

            if text.startswith('一、阅读原文'):
                mode = 'body'
                continue
            if text.startswith('二、题目'):
                mode = 'questions'
                continue

            if mode == 'body':
                cur['body'].append((x0, text))
            elif mode == 'questions':
                cur['questions'].append(text)

    doc.close()

    # 正文段落：首行缩进（x0 较大）代表新段
    for p in passages:
        paras = []
        for x0, text in p['body']:
            if not paras or x0 > 80:
                paras.append(text)
            else:
                paras[-1] = paras[-1] + ' ' + text
        p['body'] = paras

    # 题目：题干 + A/B/C/D
    for p in passages:
        qs = []
        for text in p['questions']:
            m = READ_NUM.match(text)
            if m:
                qs.append({'num': int(m.group(1)), 'stem': clean(m.group(2)), 'options': []})
                continue
            opts = split_options(text)
            if opts and qs:
                for letter, content in opts:
                    qs[-1]['options'].append((letter, content))
                continue
            # 选项换行续写（如 B 选项末尾折到下一行的 "correct results."）
            if qs and qs[-1]['options']:
                letter, content = qs[-1]['options'][-1]
                qs[-1]['options'][-1] = (letter, clean(content + ' ' + text))
        p['questions'] = qs

    return passages


def render_reading(passages):
    out = [
        '<!-- 由 scripts/extract-offline-sichuan.py 从四川专升本线下机构阅读 PDF 提取，仅做排版还原 -->',
        '<!-- 答案与解析在 src/data/answers/offline-*.json，逐段译文在 src/data/translations-part16.json -->',
        '',
        '# 线下机构',
        '',
    ]
    for p in passages:
        out.append(f'## Passage {p["number"]} {p["title"]}')
        out.append(f'<!-- id: offline-{p["number"]:02d} -->')
        out.append('')
        for para in p['body']:
            out.append(para)
            out.append('')
        for q in p['questions']:
            out.append(f'{q["num"]}. {q["stem"]}')
            for letter, content in q['options']:
                out.append(f'{letter}. {content}')
            out.append('')
    return '\n'.join(out).rstrip() + '\n'


# ---------------------------------------------------------------- 完形填空

CLOZE_HEAD = re.compile(r'^第\s*(\d+)\s*篇\s*(.*)$')
CLOZE_INSTR = re.compile(r'^完形填空')
# 选项表头行的列中心
CLOZE_COLS = [184.4, 279.9, 376.0, 470.9]
OPT_PREFIX = re.compile(r'^[A-DＡ-Ｄ]\s*[.．、)）:：]\s*')


def column_of(x0, centers):
    return min(range(len(centers)), key=lambda i: abs(x0 - centers[i]))


def extract_cloze():
    doc = pymupdf.open(CLOZE_PDF)
    passages = []
    cur = None

    for pno in range(doc.page_count):
        page = doc[pno]
        # 选项表的一行 = 同一个 block 里 y 相同的若干 cell（题号 + 四个选项）
        table_rows = []
        body_lines = []
        for block in page.get_text('dict')['blocks']:
            if block['type'] != 0:
                continue
            lines = []
            for line in block['lines']:
                text = clean(''.join(s['text'] for s in line['spans']))
                if not text:
                    continue
                lines.append((round(line['bbox'][0], 1), round(line['bbox'][1], 1), text))
            if not lines:
                continue
            ys = {y for _, y, _ in lines}
            if len(lines) >= 2 and len(ys) == 1 and min(x for x, _, _ in lines) < 130:
                # 同一行的多个 cell：只有左侧是纯数字时才是选项表
                if re.match(r'^\d{1,2}$', lines[0][2]):
                    table_rows.append(lines)
                    continue
            body_lines.extend(lines)

        body_lines.sort(key=lambda c: (c[1], c[0]))
        table_rows.sort(key=lambda r: r[0][1])

        # 先按 y 排序，把选项行与正文行还原成阅读顺序
        stream = [(r[0][1], 'table', r) for r in table_rows]
        stream += [(y, 'body', (x, y, t)) for x, y, t in body_lines]
        stream.sort(key=lambda s: s[0])

        for _, kind, payload in stream:
            if kind == 'table':
                if cur is None:
                    continue
                cells = payload
                num = int(cells[0][2])
                buckets = {i: [] for i in range(4)}
                for x0, y0, text in cells[1:]:
                    col = column_of(x0, CLOZE_COLS)
                    buckets[col].append(text)
                options = []
                for i in range(4):
                    content = clean(' '.join(buckets[i]))
                    content = OPT_PREFIX.sub('', content)
                    options.append(content)
                cur['options'][num] = options
                continue

            x0, y0, text = payload
            if is_page_footer(text, y0):
                continue
            if text in ('题号', 'A', 'B', 'C', 'D'):
                continue

            head = CLOZE_HEAD.match(text)
            if head:
                cur = {
                    'number': int(head.group(1)),
                    'title': clean(head.group(2)),
                    'body': [],
                    'options': {},
                }
                passages.append(cur)
                continue

            if cur is None:
                continue

            if CLOZE_INSTR.match(text) or text.startswith('给的A、B、C、D') or text.startswith('阅读下面短文'):
                continue

            cur['body'].append((x0, text))

    doc.close()

    for p in passages:
        paras = []
        for x0, text in p['body']:
            if not paras or x0 > 90:
                paras.append(text)
            else:
                paras[-1] = paras[-1] + ' ' + text
        p['body'] = paras

    return passages


def render_cloze(passages):
    out = [
        '<!-- 由 scripts/extract-offline-sichuan.py 从四川专升本线下机构完型 PDF 提取，仅做排版还原 -->',
        '<!-- 答案与解析在 src/data/answers/cloze-offline-*.json，逐段译文在 src/data/translations-cloze-offline-*.json -->',
        '',
    ]
    for p in passages:
        out.append(f'## 第 {p["number"]} 篇 {p["title"]}')
        out.append('')
        for para in p['body']:
            out.append(para)
            out.append('')
        for num in sorted(p['options']):
            opts = p['options'][num]
            out.append(f'{num}. ' + ' '.join(f'{l}. {o}' for l, o in zip('ABCD', opts)))
        out.append('')
    return '\n'.join(out).rstrip() + '\n'


def main():
    reading = extract_reading()
    with open(READ_MD, 'w', encoding='utf-8') as f:
        f.write(render_reading(reading))
    print(f'✓ 阅读 → {os.path.relpath(READ_MD, ROOT)}：{len(reading)} 篇 / '
          f'{sum(len(p["questions"]) for p in reading)} 题')
    for p in reading:
        bad = [q['num'] for q in p['questions'] if len(q['options']) != 4]
        if bad or len(p['questions']) != 4:
            print(f'  ⚠ Passage {p["number"]}: 题数 {len(p["questions"])}，选项不齐 {bad}')

    cloze = extract_cloze()
    with open(CLOZE_MD, 'w', encoding='utf-8') as f:
        f.write(render_cloze(cloze))
    print(f'✓ 完型 → {os.path.relpath(CLOZE_MD, ROOT)}：{len(cloze)} 篇 / '
          f'{sum(len(p["options"]) for p in cloze)} 空')
    for p in cloze:
        nums = sorted(p['options'])
        if nums != list(range(1, 21)):
            print(f'  ⚠ 第 {p["number"]} 篇：空格编号 {nums}')
        for n, opts in p['options'].items():
            if len(opts) != 4 or any(not o for o in opts):
                print(f'  ⚠ 第 {p["number"]} 篇 第{n}空 选项异常：{opts}')


if __name__ == '__main__':
    main()
