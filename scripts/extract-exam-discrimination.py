# 一次性工具：从 article/英语真题Word/*.docx 抽取「辨析类单选」的四个选项词，
# 配中文释义，写成 src/data/exam-discrimination.source.json（游戏题库的唯一内容源）。
# 只读解析 Word，不会修改任何真题文件。
# 运行：python scripts/extract-exam-discrimination.py
import json
import re
from collections import Counter
from pathlib import Path

from docx import Document

ROOT = Path(__file__).resolve().parent.parent
DOC_DIR = ROOT / "article" / "英语真题Word"
OUT = ROOT / "src" / "data" / "exam-discrimination.source.json"
DICT_DIR = ROOT / "public" / "dict" / "words"
FORMS = json.loads((ROOT / "src" / "data" / "core-dict.json").read_text(encoding="utf-8"))["forms"]

QSTART = re.compile(r"^(\d{1,3})[.．]\s*(.+)$")
OPT = re.compile(r"^([A-D])[.．、]\s*(.+)$")
YEAR = re.compile(r"^(\d{4}) 年真题$")
SECTION = re.compile(r"^[一二三四五六七八九十]+、(.+)$")
POINT = re.compile(r"考点[：:]\s*(.*)$")
MEANING = re.compile(r"表示|意为|意思是|指|译为|即")
CJK = re.compile(r"[\u4e00-\u9fff]")

# 只取客观单选题；阅读/完形/选词填空里的空不算
WANTED_SECTIONS = {"词汇语法", "语音知识"}

DICT = {}
for p in DICT_DIR.glob("*.json"):
    DICT.update(json.loads(p.read_text(encoding="utf-8"))["words"])


# 这些 -s 形式是独立词，不能并回单数
STOP_LEMMA = {
    "besides", "customs", "contents", "manners", "arms", "goods", "clothes",
    "savings", "surroundings", "belongings", "earnings", "outskirts", "remains",
    "stairs", "thanks", "congratulations", "means", "series", "species", "news",
}

IRREG = {
    "came": "come", "broke": "break", "got": "get", "took": "take", "went": "go",
    "made": "make", "said": "say", "saw": "see", "found": "find", "gave": "give",
    "felt": "feel", "kept": "keep", "left": "leave", "lost": "lose", "paid": "pay",
    "rose": "rise", "set": "set", "spent": "spend", "stood": "stand", "taught": "teach",
    "thought": "think", "won": "win", "wrote": "write", "born": "bear", "held": "hold",
}


def lemma(word: str) -> str:
    w = word.strip().lower().strip(".,;:!?")
    if w in STOP_LEMMA:
        return w
    if w in IRREG and IRREG[w] in DICT:
        return IRREG[w]
    # 先还原到原形，避免「ranged → ring 的过去式 / changed → a. 变化的」这类错义
    cands = []
    if w.endswith("ies") and len(w) > 5:
        cands += [w[:-3] + "y", w[:-3]]
    if w.endswith("ing") and len(w) > 5:
        cands += [w[:-3] + "e", w[:-3], w[:-4]]
    if w.endswith("ed") and len(w) > 4:
        cands += [w[:-1], w[:-2], w[:-3]]
    if w.endswith("es") and len(w) > 4:
        cands += [w[:-2], w[:-1]]
    if w.endswith("s") and len(w) > 3:
        cands += [w[:-1]]
    for cand in cands:
        entry = DICT.get(cand)
        if entry and not re.search(r"过去式|过去分词|复数形式", entry.get("t", "")):
            return cand
    if w in DICT:
        return w
    if w in FORMS and FORMS[w] in DICT:
        return FORMS[w]
    return w


# 从全部真题解析里建立「英文词/短语 → 中文释义」索引，补词典覆盖不到的短语
EXPL_MEANS = {}
PHRASE_RE = re.compile(
    r"([A-Za-z][A-Za-z\s'-]{0,45}?)\s*(?:是固定搭配[，,]?\s*)?(?:表示|意为|意思是|指)\s*[“\"']?([^”\"'。，；;]{2,30})"
)


def norm_key(text: str) -> str:
    return re.sub(r"[^a-z\s'-]", "", text.strip().lower()).strip()


def variants(word: str):
    base = norm_key(word)
    out = [base]
    out.append(norm_key(lemma(word)))
    parts = base.split()
    if len(parts) > 1:
        out.append(norm_key(lemma(parts[0]) + " " + " ".join(parts[1:])))
        out.append(" ".join(lemma(p) for p in parts))
    return [x for x in out if x]


POS_HINT = {
    "名词辨析": "n",
    "动词辨析": "v",
    "动词短语辨析": "v",
    "形容词辨析": "a",
    "副词辨析": "adv",
    "介词辨析": "prep",
    "连词辨析": "conj",
    "代词辨析": "pron",
}


def dict_meaning(word: str, pos: str = ""):
    entry = DICT.get(lemma(word))
    if not entry:
        return None
    raw = entry.get("t", "")
    lines = [x.strip() for x in raw.split("\n") if x.strip()]
    if not lines:
        return None
    # 按题型取对应词性的那一行，避免 company 取到动词「陪伴」、range 取到名词
    matched_pos = next((x for x in lines if re.match(rf"^{pos}\.\s", x)), None) if pos else None
    verb = next((x for x in lines if re.match(r"^(vt?|vi)\.\s", x)), None)
    chosen = matched_pos or verb or lines[0]
    full = re.sub(r"\[[^\]]+\]", "", chosen).strip()
    body = re.sub(r"^[a-zA-Z]+\.\s*", "", full)
    parts = [p.strip() for p in body.split(",") if p.strip()]
    short = ",".join(parts[:2])[:14] or body[:14]
    return full, short


def index_explanations(text: str):
    for m in PHRASE_RE.finditer(text):
        key = norm_key(m.group(1))
        val = m.group(2).strip()
        if key and CJK.search(val) and len(key) > 1:
            EXPL_MEANS.setdefault(key, val)


def text_meaning(word: str, explanation: str):
    """从解析里的「X 表示…/意为…」抽中文释义。"""
    for v in variants(word):
        val = EXPL_MEANS.get(v)
        if val:
            return val, val[:14]
    if not explanation:
        return None
    w = re.escape(word.strip())
    for m in re.finditer(rf"{w}\s*(?:是固定搭配[，,]?\s*)?(?:表示|意为|意思是|指)\s*[“\"']?([^”\"'。，；;]{2,30})", explanation):
        val = m.group(1).strip()
        if CJK.search(val):
            return val, val[:14]
    for m in re.finditer(r"(?:表示|意为|意思是)\s*[“\"']([^”\"']{2,30})[”\"']", explanation):
        seg = explanation[max(0, m.start() - 60) : m.end()]
        if word.strip().lower() in seg.lower():
            val = m.group(1).strip()
            if CJK.search(val):
                return val, val[:14]
    return None


def resolve_word(word: str, explanation: str, pos: str = ""):
    """支持「supreme; adopted」这类双空选项，逐段取义再拼起来。"""
    parts = [x.strip() for x in re.split(r"[;；]", word) if x.strip()]
    if len(parts) <= 1:
        return dict_meaning(word, pos) or text_meaning(word, explanation)
    meanings = []
    shorts = []
    for part in parts:
        got = dict_meaning(part, pos) or text_meaning(part, explanation)
        if not got:
            return None
        meanings.append(got[0])
        shorts.append(got[1])
    return "；".join(meanings), "；".join(shorts)[:14]


def kind_of(point: str, stem: str) -> str:
    p = point
    if "动词短语" in p:
        return "动词短语辨析"
    # 一句话里常同时提到两个词性，按最先出现的那个定性：
    # 「名词词义与动词搭配」算名词，「动词辨析与名词搭配」算动词
    best = None
    best_pos = len(p) + 1
    for label, key in [
        ("动词辨析", "动词"),
        ("名词辨析", "名词"),
        ("形容词辨析", "形容词"),
        ("副词辨析", "副词"),
        ("介词辨析", "介词"),
        ("连词辨析", "连词"),
        ("代词辨析", "代词"),
    ]:
        idx = p.find(key)
        if 0 <= idx < best_pos:
            best, best_pos = label, idx
    if best:
        return best
    if "词义" in p or "词语" in p:
        return "词语辨析"
    return "其他辨析"


def parse_file(path: Path):
    lines = [p.text.strip() for p in Document(str(path)).paragraphs]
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


parsed = []
for path in sorted(DOC_DIR.glob("*.docx")):
    blocks = parse_file(path)
    for b in blocks:
        index_explanations(" ".join(b["lines"]))
    parsed.append((path, blocks))

results = []
stats = Counter()
for path, blocks in parsed:
    province = re.sub(r"专升本.*$", "", path.stem).replace("专插本", "")
    for b in blocks:
        if b["section"] not in WANTED_SECTIONS:
            continue
        explanation = " ".join(b["lines"])
        m = POINT.search(explanation)
        point = m.group(1).strip() if m else ""
        if not ("辨析" in point or "词义" in point or "词语" in point):
            continue
        ans_m = re.search(r"【答案】\s*([A-D])", explanation)
        if not ans_m or len(b["options"]) < 4:
            continue
        answer = ans_m.group(1)
        if any(k not in b["options"] for k in "ABCD"):
            continue
        qtype = kind_of(point, b["stem"])
        pos = POS_HINT.get(qtype, "")
        items = []
        for letter in "ABCD":
            word = b["options"][letter].strip()
            got = resolve_word(word, explanation, pos)
            if not got:
                break
            full, short = got
            items.append(
                {
                    "letter": letter,
                    "word": word,
                    "lemma": "；".join(lemma(x) for x in re.split(r"[;；]", word) if x.strip()),
                    "full": full,
                    "short": short,
                }
            )
        if len(items) < 4:
            stats["skip_no_meaning"] += 1
            continue
        shorts = [i["short"] for i in items]
        if len(set(shorts)) < 3:
            stats["skip_same_meaning"] += 1
            continue
        if len(set(shorts)) < 4:
            seen = {}
            for i in items:
                seen[i["short"]] = seen.get(i["short"], 0) + 1
            for i in items:
                if seen[i["short"]] > 1:
                    i["short"] = i["full"][:16]
            if len(set(i["short"] for i in items)) < 4:
                stats["skip_same_meaning"] += 1
                continue
        results.append(
            {
                "id": f"ex-{len(results) + 1:04d}",
                "province": province,
                "year": b["year"],
                "section": b["section"],
                "type": qtype,
                "stem": b["stem"],
                "point": point,
                "answer": answer,
                "options": items,
            }
        )
        stats["kept"] += 1

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"✓ 真题辨析题 {len(results)} 道 → {OUT.relative_to(ROOT)}")
for k, v in stats.most_common():
    print(f"  {k}: {v}")
print("题型分布:", dict(Counter(r["type"] for r in results).most_common()))
print("省份数:", len(set(r["province"] for r in results)))
