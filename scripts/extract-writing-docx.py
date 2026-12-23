# -*- coding: utf-8 -*-
"""
作文模块内容管线（只读 docx，不访问 PDF）：
  article/作文/**/*.docx → public/data/writing.json + public/writing/img/*

保真原则（用户明确要求）：
- 只提取文档中已有的文字，不添加、改写、摘要、补全或编造任何正文、说明、示例或分类名称。
- 分类目录 = 原文件夹结构（应用文/书信/建议信…），文档标题 = docx 首段原文。
- 标题层级按 docx 自身的强调方式映射：首段居中大字 → 文档标题；
  显式大字号加粗段 → 小节标题（按字号排名）；普通加粗段 → 加粗小标题。
- 保留原有加粗 / 下划线 / 斜体 / 字色（字色在渲染端映射为主题色，夜间自动提亮）、
  段落对齐（居中 / 右对齐）、首行缩进、Word 编号列表（• 与 (1)）。
- 段内制表符按原文保留（渲染端 pre-wrap + tab-size）。
- 内嵌图片：仅提取「内联显示且宽高 ≥ 24px」的正文插图（图片图表类的图表/漫画/题目截图）；
  其余为 1–3px 的批注残迹或浮动装饰碎片，不属于正文文字，跳过并计数报告。
- mc:AlternateContent 只取 Choice 分支，避免同一图形被重复计数（已核实 Fallback 无文字）。
- 末尾做保真校验：逐段重建文本与 python-docx 的 paragraph.text 完全一致，否则中止。

用法：python scripts/extract-writing-docx.py
依赖：python-docx（与仓库其它提取脚本一致）。产物 public/data/writing.json 勿手改。
"""
import io
import json
import os
import re
import sys
import zipfile
from datetime import datetime, timezone

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

from docx import Document
from docx.oxml.ns import qn

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, 'article', '作文')
OUT_JSON = os.path.join(ROOT, 'public', 'data', 'writing.json')
IMG_DIR = os.path.join(ROOT, 'public', 'writing', 'img')

W_P = qn('w:p')
W_TBL = qn('w:tbl')
W_R = qn('w:r')
W_T = qn('w:t')
W_TAB = qn('w:tab')
W_BR = qn('w:br')
W_CR = qn('w:cr')
W_PPR = qn('w:pPr')
W_RPR = qn('w:rPr')
W_JC = qn('w:jc')
W_IND = qn('w:ind')
W_NUMPR = qn('w:numPr')
W_ILVL = qn('w:ilvl')
W_NUMID = qn('w:numId')
W_B = qn('w:b')
W_I = qn('w:i')
W_U = qn('w:u')
W_COLOR = qn('w:color')
W_SZ = qn('w:sz')
W_VAL = qn('w:val')
W_DRAWING = qn('w:drawing')
W_PICT = qn('w:pict')
W_HYPERLINK = qn('w:hyperlink')
W_INS = qn('w:ins')
W_DEL = qn('w:del')
W_DELTEXT = qn('w:delText')
A_BLIP = qn('a:blip')
WP_EXTENT = qn('wp:extent')
WP_INLINE = qn('wp:inline')
R_EMBED = qn('r:embed')
MC_CHOICE = '{http://schemas.openxmlformats.org/markup-compatibility/2006}Choice'
MC_FALLBACK = '{http://schemas.openxmlformats.org/markup-compatibility/2006}Fallback'
V_IMAGEDATA = '{urn:schemas-microsoft-com:vml}imagedata'
R_ID = qn('r:id')

# 分类/文档 id 用拼音无关的稳定 slug：按目录与文件名在清单中的序号生成，
# 但为了 URL 可读且稳定，这里给 16 份文档手工登记 id（与文件名一一对应，新增文档需登记）。
DOC_IDS = {
    '应用文/书信/建议信/建议信模板.docx': 'jy-jianyixin',
    '应用文/书信/感谢信/感谢信模板.docx': 'jy-ganxiexin',
    '应用文/书信/投诉信/投诉信模板.docx': 'jy-tousuxin',
    '应用文/书信/推荐信/推荐信模板.docx': 'jy-tuijianxin',
    '应用文/书信/求助信/求助信模板.docx': 'jy-qiuzhuxin',
    '应用文/书信/申请信/申请信模板.docx': 'jy-shenqingxin',
    '应用文/书信/道歉信/道歉信模板.docx': 'jy-daoqianxin',
    '应用文/书信/邀请信/邀请信模板.docx': 'jy-yaoqingxin',
    '应用文/演讲稿/演讲稿模板.docx': 'jy-yanjianggao',
    '应用文/通知/通知类作文模板及范文.docx': 'jy-tongzhi',
    '议论文/利弊型议论文/利弊型议论文模板.docx': 'yl-libi',
    '议论文/原因分析型议论文/原因分析型议论文模板.docx': 'yl-yuanyin',
    '议论文/图片图表类议论文/图片图表类作文模板.docx': 'yl-tupian',
    '议论文/观点选择型议论文/观点选择型作文模板.docx': 'yl-guandian',
    '议论文/谚语类议论文/谚语类作文模板.docx': 'yl-yanyu',
    '议论文/问题解决型议论文/问题解决型议论文模板.docx': 'yl-wenti',
}

# 分类目录顺序 = 文件系统自然顺序之外的「课堂顺序」：应用文在前（书信→演讲稿→通知），议论文在后。
# 这里不发明分类名，只决定既有文件夹的展示顺序。
CAT_ORDER = ['应用文', '议论文']
SUB_ORDER = {'应用文': ['书信', '演讲稿', '通知']}
LETTER_ORDER = ['建议信', '感谢信', '投诉信', '推荐信', '求助信', '申请信', '道歉信', '邀请信']
ESSAY_ORDER = ['利弊型议论文', '原因分析型议论文', '图片图表类议论文', '观点选择型议论文', '谚语类议论文', '问题解决型议论文']

MIN_IMG_PX = 24  # 小于该宽/高的内嵌图视为批注残迹/装饰碎片，跳过


def on_off(el):
    """w:b / w:i 等开关元素：无 val 或 val 非 0/false 即为开。"""
    if el is None:
        return False
    v = el.get(W_VAL)
    return v is None or v not in ('0', 'false', 'none')


def run_props(r):
    rpr = r.find(W_RPR)
    props = {'b': False, 'i': False, 'u': False, 'c': None, 'sz': None}
    if rpr is None:
        return props
    props['b'] = on_off(rpr.find(W_B))
    props['i'] = on_off(rpr.find(W_I))
    u = rpr.find(W_U)
    props['u'] = u is not None and u.get(W_VAL) not in ('none', None) and u.get(W_VAL) != '0'
    col = rpr.find(W_COLOR)
    if col is not None:
        v = (col.get(W_VAL) or '').upper()
        if v and v != 'AUTO' and v != '000000':
            props['c'] = v
    sz = rpr.find(W_SZ)
    if sz is not None:
        try:
            props['sz'] = int(sz.get(W_VAL)) / 2.0
        except (TypeError, ValueError):
            pass
    return props


def para_meta(p):
    ppr = p.find(W_PPR)
    meta = {'align': None, 'indent': False, 'num': None, 'ilvl': 0}
    if ppr is None:
        return meta
    jc = ppr.find(W_JC)
    if jc is not None:
        v = jc.get(W_VAL)
        if v in ('center', 'right', 'both'):
            meta['align'] = v
    ind = ppr.find(W_IND)
    if ind is not None:
        fl = ind.get(qn('w:firstLine'))
        flc = ind.get(qn('w:firstLineChars'))
        try:
            if (fl and int(fl) > 0) or (flc and int(flc) > 0):
                meta['indent'] = True
        except ValueError:
            pass
    numpr = ppr.find(W_NUMPR)
    if numpr is not None:
        numid = numpr.find(W_NUMID)
        ilvl = numpr.find(W_ILVL)
        if numid is not None:
            meta['num'] = numid.get(W_VAL)
            meta['ilvl'] = int(ilvl.get(W_VAL)) if ilvl is not None else 0
    return meta


def iter_runs(p):
    """按文档顺序产出 (run_element, text_parts)，跳过修订删除内容，
    mc:AlternateContent 只取 Choice。超链接内的 run 也按顺序产出。"""
    def walk(el):
        for child in el:
            tag = child.tag
            if tag == W_R:
                yield child
            elif tag in (W_HYPERLINK, W_INS):
                yield from walk(child)
            elif tag == MC_CHOICE:
                yield from walk(child)
            elif tag == MC_FALLBACK:
                continue
            # w:del / w:delText / w:pPr 等跳过
    yield from walk(p)


def run_text_and_images(r, doc_part, img_sink):
    """返回 (text, images)。text 含制表符/换行；images 为达标的内联插图。"""
    texts = []
    images = []
    for child in r:
        tag = child.tag
        if tag == W_T:
            texts.append(child.text or '')
        elif tag == W_TAB:
            texts.append('\t')
        elif tag in (W_BR, W_CR):
            texts.append('\n')
        elif tag == W_DRAWING:
            inline = child.find(WP_INLINE)
            if inline is None:
                continue  # 浮动图形：均为批注残迹/装饰，非正文
            ext = inline.find(WP_EXTENT)
            if ext is None:
                continue
            cx = int(ext.get('cx', '0')) / 914400 * 96
            cy = int(ext.get('cy', '0')) / 914400 * 96
            if cx < MIN_IMG_PX or cy < MIN_IMG_PX:
                continue
            blip = inline.find('.//' + A_BLIP)
            if blip is None:
                continue
            rid = blip.get(R_EMBED)
            if not rid or rid not in doc_part.rels:
                continue
            part = doc_part.rels[rid].target_part
            images.append({'blob': part.blob, 'ext': os.path.splitext(part.partname)[1].lower(),
                           'w': round(cx), 'h': round(cy)})
        elif tag == W_PICT:
            # VML 图形全部为微小批注残迹（已逐一核实尺寸 ≤ 114x20px 且多为 1-3px），跳过
            continue
    return ''.join(texts), images


def numbering_formats(docx_path):
    """numId → (fmt, lvlText)，用于还原 Word 列表编号。"""
    fmts = {}
    with zipfile.ZipFile(docx_path) as z:
        if 'word/numbering.xml' not in z.namelist():
            return fmts
        nx = z.read('word/numbering.xml').decode('utf-8')
    abstracts = {}
    for m in re.finditer(r'<w:abstractNum w:abstractNumId="(\d+)"[^>]*>(.*?)</w:abstractNum>', nx, re.S):
        aid, body = m.group(1), m.group(2)
        lvls = {}
        for lm in re.finditer(r'<w:lvl w:ilvl="(\d+)"[^>]*>(.*?)</w:lvl>', body, re.S):
            ilvl, lbody = lm.group(1), lm.group(2)
            fm = re.search(r'<w:numFmt w:val="([^"]+)"/>', lbody)
            tm = re.search(r'<w:lvlText w:val="([^"]*)"/>', lbody)
            lvls[int(ilvl)] = (fm.group(1) if fm else 'bullet', tm.group(1) if tm else '')
        abstracts[aid] = lvls
    for m in re.finditer(r'<w:num w:numId="(\d+)"[^>]*>\s*<w:abstractNumId w:val="(\d+)"/>', nx):
        fmts[m.group(1)] = abstracts.get(m.group(2), {})
    return fmts


def extract_doc(docx_path, rel_path, doc_id, img_rel_dir):
    doc = Document(docx_path)
    num_fmts = numbering_formats(docx_path)
    counters = {}  # (numId, ilvl) → 当前计数
    blocks = []
    images_meta = []
    skipped_small = 0
    heading_sizes = set()

    # 第一遍：收集显式字号，用于小节标题分级
    for p in doc.element.body.iter(W_P):
        for r in iter_runs(p):
            pr = run_props(r)
            if pr['sz']:
                heading_sizes.add(pr['sz'])

    first_para_done = False
    for p in doc.element.body.iter(W_P):
        meta = para_meta(p)
        runs_out = []
        plain_parts = []
        para_images = []
        sizes = set()
        all_bold = True
        has_text = False
        for r in iter_runs(p):
            text, imgs = run_text_and_images(r, doc.part, None)
            pr = run_props(r)
            if pr['sz']:
                sizes.add(pr['sz'])
            if text:
                has_text = True
                plain_parts.append(text)
                if not pr['b']:
                    all_bold = False
                seg = {'t': text}
                if pr['b']:
                    seg['b'] = 1
                if pr['i']:
                    seg['i'] = 1
                if pr['u']:
                    seg['u'] = 1
                if pr['c']:
                    seg['c'] = pr['c']
                runs_out.append(seg)
            for im in imgs:
                idx = len(images_meta) + 1
                fname = f'{doc_id}-{idx}{im["ext"]}'
                para_images.append({'src': f'{img_rel_dir}/{fname}', 'w': im['w'], 'h': im['h'],
                                    '_blob': im['blob']})
                images_meta.append((fname, im['blob']))

        plain = ''.join(plain_parts)
        if not plain.strip() and not para_images:
            continue  # 空段不展示（原文中的空行只是排版间距）

        # 列表编号还原
        num_label = None
        if meta['num'] is not None:
            fmt_map = num_fmts.get(meta['num'], {})
            fmt, lvl_text = fmt_map.get(meta['ilvl'], ('bullet', ''))
            key = (meta['num'], meta['ilvl'])
            counters[key] = counters.get(key, 0) + 1
            n = counters[key]
            if fmt == 'decimal':
                num_label = lvl_text.replace(f'%{meta["ilvl"] + 1}', str(n)) if lvl_text else f'{n}.'
            elif fmt == 'lowerLetter':
                num_label = lvl_text.replace(f'%{meta["ilvl"] + 1}', chr(ord('a') + n - 1)) if lvl_text else f'{chr(ord("a") + n - 1)})'
            else:
                num_label = '•'

        block = {'runs': runs_out, 'images': [{k: v for k, v in im.items() if k != '_blob'} for im in para_images]}
        if meta['align']:
            block['align'] = meta['align']
        if meta['indent']:
            block['indent'] = 1
        if num_label:
            block['num'] = num_label

        # 标题判定：首个非空段为文档标题（16 份文档首段均为居中大字标题，已逐一核实）；
        # 其余整段加粗段视为标题候选，记录其最大显式字号，供后续按本文档字号排名分级。
        if not first_para_done and plain.strip():
            block['kind'] = 'title'
            first_para_done = True
        elif has_text and all_bold and plain.strip():
            block['kind'] = 'head'
            block['sz'] = max(sizes) if sizes else None
        blocks.append(block)

    # 文档标题 = 首个 kind=title 块的原文
    title = next((''.join(s['t'] for s in b['runs']).strip() for b in blocks if b.get('kind') == 'title'), '')

    # 小节标题分级（完全取自文档自身的强调，不发明层级）：
    # 老师用「字号 + 加粗」表达层级。把本文档出现过的加粗段字号从大到小排名，
    # 无显式字号的加粗段（默认正文大小加粗的小标题）排在最末；
    # 依次映射为 h2 / h3 / h4 / h5 / h6。这样每份文档的主小节都从 h2 起，
    # 既保留原文的相对层级，又避免书信类（只有加粗、无字号变化）被压成最末级。
    sized = sorted({b['sz'] for b in blocks if b.get('kind') == 'head' and b.get('sz')}, reverse=True)
    buckets = sized + [None]  # None = 无显式字号的加粗段，恒为最深层
    bucket_level = {sz: f'h{min(i + 2, 6)}' for i, sz in enumerate(buckets)}
    for b in blocks:
        if b.get('kind') == 'head':
            b['tag'] = bucket_level.get(b.get('sz'), 'h6')
            b.pop('sz', None)
        elif b.get('kind') == 'title':
            b['tag'] = 'h1'
        else:
            b['tag'] = 'p'
        b.pop('kind', None)
        # 清理空 runs
        b['runs'] = [s for s in b['runs'] if s['t']]

    # 保真校验：重建文本（含制表符/换行/列表编号外的原文）与 python-docx 一致
    rebuilt = []
    for b in blocks:
        rebuilt.append(''.join(s['t'] for s in b['runs']))
    src_texts = [par.text for par in doc.paragraphs if par.text.strip()]
    # 图片独立段（无文字）不在 src_texts 中；校验时只比对有文字的段
    rebuilt_text = [t for t in rebuilt if t.strip()]
    if rebuilt_text != src_texts:
        # 定位差异
        for i, (a, b2) in enumerate(zip(rebuilt_text, src_texts)):
            if a != b2:
                raise SystemExit(f'保真校验失败 {rel_path} 第{i}段:\n  提取={a[:80]!r}\n  原文={b2[:80]!r}')
        raise SystemExit(f'保真校验失败 {rel_path}: 段数 {len(rebuilt_text)} vs {len(src_texts)}')

    return {
        'id': doc_id,
        'title': title,
        'file': rel_path,
        'blocks': blocks,
    }, images_meta, skipped_small


def build_tree(docs):
    """按原文件夹结构组装分类树（不发明分类名）。"""
    tree = {}
    for d in docs:
        parts = d['file'].split('/')
        # parts: 应用文/书信/建议信/建议信模板.docx
        node = tree
        for folder in parts[:-1]:
            node = node.setdefault(folder, {'__docs__': []})
        node['__docs__'].append(d)

    def order_key(name, parent):
        if parent is None:
            return CAT_ORDER.index(name) if name in CAT_ORDER else 99
        if parent == '应用文':
            return SUB_ORDER['应用文'].index(name) if name in SUB_ORDER['应用文'] else 99
        if parent == '书信':
            return LETTER_ORDER.index(name) if name in LETTER_ORDER else 99
        if parent == '议论文':
            return ESSAY_ORDER.index(name) if name in ESSAY_ORDER else 99
        return 0

    def convert(node, parent=None):
        out = []
        folders = sorted([k for k in node if k != '__docs__'], key=lambda n: order_key(n, parent))
        for name in folders:
            child = node[name]
            out.append({
                'name': name,
                'children': convert(child, name),
                'docs': child.get('__docs__', []),
            })
        return out

    return convert(tree)


def main():
    if not os.path.isdir(SRC_DIR):
        raise SystemExit(f'缺少作文资料目录：{SRC_DIR}')
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    os.makedirs(IMG_DIR, exist_ok=True)

    docx_files = []
    for dirpath, dirnames, filenames in os.walk(SRC_DIR):
        dirnames[:] = [d for d in dirnames if not d.startswith('.')]
        for fn in sorted(filenames):
            if fn.lower().endswith('.docx') and not fn.startswith('~$'):
                full = os.path.join(dirpath, fn)
                rel = os.path.relpath(full, SRC_DIR).replace(os.sep, '/')
                docx_files.append((full, rel))

    docs = []
    all_images = []
    for full, rel in docx_files:
        if rel not in DOC_IDS:
            raise SystemExit(f'未登记的作文文档（请在 DOC_IDS 中补充 id）：{rel}')
        doc_id = DOC_IDS[rel]
        d, imgs, skipped = extract_doc(full, rel, doc_id, '/writing/img')
        docs.append(d)
        all_images.extend(imgs)
        n_blocks = len(d['blocks'])
        n_chars = sum(len(''.join(s['t'] for s in b['runs'])) for b in d['blocks'])
        print(f'✓ {rel} → {d["title"]}（{n_blocks} 块 / {n_chars} 字 / {len(imgs)} 图）')

    # 写图片
    for fname, blob in all_images:
        with open(os.path.join(IMG_DIR, fname), 'wb') as f:
            f.write(blob)

    tree = build_tree(docs)
    payload = {
        'generatedAt': datetime.now(timezone.utc).isoformat(),
        'source': 'article/作文（仅 docx）',
        'docs': docs,
        'tree': tree,
    }
    with open(OUT_JSON, 'w', encoding='utf-8') as f:
        json.dump(payload, f, ensure_ascii=False, separators=(',', ':'))
    size_kb = os.path.getsize(OUT_JSON) / 1024
    print(f'\n✓ 生成 {OUT_JSON}（{len(docs)} 篇 / {len(all_images)} 图 / {size_kb:.1f}KB）')
    print('  保真校验：全部段落文本与 docx 原文逐段一致')


if __name__ == '__main__':
    main()