# 一次性工具：从 article/英语真题Word/*.docx 抽取全部「词汇语法」单选题，
# 配省份 / 年份 / 原题号 / 答案 / 考点 / 正答 / 排除，并按语法框架（六大词性 /
# 两个态 / 三大从句 / 五大句型 / 四个重点 / 其他）分类，写成
# src/data/exam-single-choice.source.json（新单选题库的唯一内容源）。
# 只读解析 Word，不修改任何真题文件。
# 运行：python scripts/extract-exam-single-choice.py
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from docx import Document

ROOT = Path(__file__).resolve().parent.parent
DOC_DIR = ROOT / "article" / "英语真题Word"
OUT = ROOT / "src" / "data" / "exam-single-choice.source.json"

QSTART = re.compile(r"^(\d{1,3})[.．]\s*(.+)$")
OPT = re.compile(r"^([A-D])[.．、]\s*(.+)$")
YEAR = re.compile(r"^(\d{4}) 年真题$")
SECTION = re.compile(r"^[一二三四五六七八九十]+、(.+)$")
ANSWER = re.compile(r"【答案】\s*([A-D])")

WANTED_SECTIONS = {"词汇语法", "语音知识"}

# ---- 语法框架分类器：按「考点 + 题干」关键词，顺序即优先级 ----
# 越靠前越具体，先命中即停；每条 = (正则, 大类, 细分)
RULES = [
    # 四个重点：虚拟语气（最具体，先于从句/时态）
    (r"虚拟语气|虚拟条件|混合虚拟|错综虚拟|it'?s high time|wish 从句|if only|as if|as though|would rather.*从句|含蓄虚拟|should 虚拟", "四个重点", "虚拟语气"),
    # 五大句型
    (r"倒装|not only.*句首|never.*句首|seldom.*句首|hardly.*when|no sooner.*than|only then|地点状语前置|方位副词前置", "五大句型", "倒装句"),
    (r"反意疑问|反义疑问|附加疑问|tag question|祈使句.*疑问|let us|let'?s", "五大句型", "反义疑问句"),
    (r"强调句|it is.*that.*强调|it was.*that.*强调|强调句型|do 强调|助动词强调", "五大句型", "强调句"),
    (r"感叹句|what a|how \w+.*感叹|感叹号", "五大句型", "感叹句"),
    (r"祈使句|祈使语气|命令句|let sb do", "五大句型", "祈使句"),
    # 四个重点：非谓语（先于从句/语态/时态）
    (r"非谓语|不定式|to do|动名词|现在分词|过去分词|分词作|独立主格|having done|being done|省略 to|but to|rather than do|介词.*doing|avoid|enjoy|finish|mind|suggest doing|consider doing|practice doing|look forward to", "四个重点", "非谓语"),
    (r"主谓一致|谓语.*单数|谓语.*复数|many a|each and every|the number of|a number of|together with|as well as.*谓语|one and a half", "四个重点", "主谓一致"),
    (r"情态动词|情态.*表|must have|can'?t have|should have|needn'?t have|may have|might have|情态.*推测|情态.*虚拟", "四个重点", "情态动词"),
    # 三大从句
    (r"定语从句|限制性从句|非限制性从句|关系代词|关系副词|先行词|whose 引导|which 引导|that 引导.*先行|介词\+which|as 引导.*定语", "三大从句", "定语从句"),
    (r"名词性从句|宾语从句|主语从句|表语从句|同位语从句|whether.*从句|what 引导.*从句|that 引导.*宾|疑问词.*语序|it 作形式主语.*从句|形式宾语.*从句", "三大从句", "名词性从句"),
    (r"状语从句|时间状语|条件状语|原因状语|结果状语|目的状语|让步状语|方式状语|地点状语|比较状语|as soon as|no sooner|hardly.*when|not until|so that|in case|even if|although|though 引导|because 引导|if 引导|unless 引导|when 引导|while 引导|before 引导|after 引导|since 引导", "三大从句", "状语从句"),
    # 两个态
    (r"被动语态|被动形式|be done|get done|语态|主动.*被动|被动.*主动", "两个态", "语态"),
    (r"时态|现在完成|过去完成|将来完成|进行|一般过去|一般现在|一般将来|过去将来|过去进行|现在进行|by the time|since.*完成|for.*完成|ago|yesterday|tomorrow|next week|has been|have been|had been|will have", "两个态", "时态"),
    # 六大词性
    (r"冠词|不定冠词|定冠词|\ba\b.*\ban\b|零冠词|辅音音素|元音音素", "六大词性", "冠词"),
    (r"数词|序数词|基数词|分数|倍数|hundred|thousand|million|twice|first time", "六大词性", "数词"),
    (r"代词|人称代词|物主代词|反身代词|不定代词|指示代词|疑问代词|关系代词|it 用法|one.*that|such|some.*any|both.*all|either.*neither|another.*other", "六大词性", "代词"),
    (r"形容词|副词|比较级|最高级|比较结构|原级|副词修饰|形容词修饰|more.*than|the most|much 修饰|形容词辨析|副词辨析|so.*as|as.*as", "六大词性", "形容词副词"),
    (r"名词辨析|名词.*复数|不可数名词|可数名词|名词所有格|名词作定语|名词辨析|抽象名词|专有名词", "六大词性", "名词"),
    # 其他
    (r"介词|介词搭配|介词.*后接|后接介词|in.*on.*at|with.*by.*for", "其他", "介词"),
    (r"连词|并列连词|从属连词|连接词|and.*but.*or|both.*and|either.*or|neither.*nor|not only.*but also", "其他", "连词"),
    (r"动词短语|短语动词|动词\+介词|动词\+副词|phrasal|搭配.*动词|动词.*搭配", "其他", "动词短语"),
    (r"固定搭配|固定短语|固定用法|习惯搭配|搭配|表示.*的.*意思|be .* to|be .* with|be .* for", "其他", "固定搭配"),
    (r"词义|辨析|词汇|单词|mean|意思|近义词|同义词", "其他", "词汇辨析"),
]

COMPILED = [(re.compile(p, re.I), c, s) for p, c, s in RULES]


def province_of(path: Path) -> str:
    name = path.stem
    # 广东卷文件名是「广东专插本英语历年真题…」，没有「专升本」字样，需单独截断
    name = re.split(r"专升本|专插本", name)[0]
    return name


def match_rules(text: str):
    for rx, cat, sub in COMPILED:
        if rx.search(text):
            return cat, sub
    return None


def classify(point: str, stem: str) -> tuple[str, str]:
    # 考点是题库对该题考点的权威标注，优先只用考点判定；
    # 题干里常有 Although / While / if 等词，若一起搜索会把词汇题误判成从句题。
    hit = match_rules(point)
    if hit:
        return hit
    hit = match_rules(stem)
    if hit:
        return hit
    return "其他", "词汇辨析"


def parse_file(path: Path):
    # docx 段落里可能带软换行（p.text 内含 \n），必须拆成行，否则题号行认不出、
    # 下一题的解析会并进上一题的「排除」里。
    lines = []
    for p in Document(str(path)).paragraphs:
        for seg in p.text.split("\n"):
            seg = seg.strip()
            if seg:
                lines.append(seg)
    blocks = []
    cur = None
    year = ""
    section = ""
    for ln in lines:
        m = YEAR.match(ln)
        if m:
            year = m.group(1)
            continue
        m = SECTION.match(ln)
        if m:
            section = m.group(1).strip()
            continue
        m = QSTART.match(ln)
        if m:
            if cur:
                blocks.append(cur)
            cur = {"num": int(m.group(1)), "stem": m.group(2), "options": {}, "lines": [], "year": year, "section": section}
            continue
        if cur is None:
            continue
        mo = OPT.match(ln)
        if mo:
            cur["options"][mo.group(1)] = mo.group(2).strip()
            continue
        cur["lines"].append(ln)
    if cur:
        blocks.append(cur)
    return blocks


def split_explain(lines: list[str]):
    """把【解析】后的行按 考点 / 正答 / 排除 拆开。"""
    point, right, excludes = [], [], []
    mode = None
    for ln in lines:
        if not ln:
            continue
        if ln.startswith("考点"):
            mode = "point"
            rest = re.sub(r"^考点[：:]\s*", "", ln).strip()
            if rest:
                point.append(rest)
            continue
        if ln.startswith("正答"):
            mode = "right"
            rest = re.sub(r"^正答[：:]\s*", "", ln).strip()
            if rest:
                right.append(rest)
            continue
        if ln.startswith("排除"):
            mode = "exclude"
            rest = re.sub(r"^排除[：:]\s*", "", ln).strip()
            if rest:
                excludes.append(rest)
            continue
        if ln.startswith("【") or ln.startswith("题目") or ln.startswith("依据") or ln.startswith("译文"):
            mode = None
            continue
        if mode == "point":
            point.append(ln)
        elif mode == "right":
            right.append(ln)
        elif mode == "exclude":
            excludes.append(ln)
    return "".join(point).strip(), "".join(right).strip(), [x.strip() for x in excludes if x.strip()]


questions = []
stats = Counter()
for path in sorted(DOC_DIR.glob("*.docx")):
    province = province_of(path)
    for b in parse_file(path):
        if b["section"] not in WANTED_SECTIONS:
            continue
        stats["vocab_total"] += 1
        lines = b["lines"]
        joined = " ".join(lines)
        am = ANSWER.search(joined)
        if not am:
            stats["skip_no_answer"] += 1
            continue
        answer = am.group(1)
        if len(b["options"]) < 2:
            stats["skip_no_options"] += 1
            continue
        point, right, excludes = split_explain(lines)
        if not point and not right:
            stats["skip_no_explain"] += 1
            continue
        cat, sub = classify(point or "", b["stem"])
        opts = [b["options"].get(k, "") for k in "ABCD"]
        detail = []
        if point:
            detail.append("【考点】" + point)
        if right:
            detail.append("【正答】" + right)
        if excludes:
            detail.append("【排除】\n" + "\n".join(excludes))
        explanation = "\n".join(detail)
        qid = f"zq-{province}-{b['year']}-{b['num']:03d}"
        # 极少数省份同年同题号重复出现（如湖北 2023 #21），追加序号保证 id 唯一
        dup = sum(1 for x in questions if x["id"] == qid)
        if dup:
            qid = f"{qid}-{dup + 1}"
        questions.append({
            "id": qid,
            "province": province,
            "year": b["year"],
            "num": b["num"],
            "stem": b["stem"],
            "options": opts,
            "answer": answer,
            "category": cat,
            "sub": sub,
            "point": point,
            "right": right,
            "excludes": excludes,
            "explanation": explanation,
        })
        stats["kept"] += 1

# 分类汇总
c2s = defaultdict(Counter)
for q in questions:
    c2s[q["category"]][q["sub"]] += 1

payload = {
    "generatedAt": "",
    "total": len(questions),
    "categories": [c for c in ["六大词性", "两个态", "三大从句", "五大句型", "四个重点", "其他"] if c2s[c]],
    "subcategories": {c: list(counter.keys()) for c, counter in c2s.items()},
    "questions": questions,
}

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"✓ 真题单选 {len(questions)} 道 → {OUT.relative_to(ROOT)}")
for k, v in stats.most_common():
    print(f"  {k}: {v}")
print("分类分布:")
for c in ["六大词性", "两个态", "三大从句", "五大句型", "四个重点", "其他"]:
    if not c2s[c]:
        continue
    print(f"  [{c}] {sum(c2s[c].values())}")
    for s, n in c2s[c].most_common():
        print(f"     {n:5d}  {s}")
