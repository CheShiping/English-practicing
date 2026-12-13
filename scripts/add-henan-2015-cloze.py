# -*- coding: utf-8 -*-
"""
把河南 2015 年完形填空（41–60）写入真题 Word 源文件
article/英语真题Word/河南专升本英语历年真题（2016-2026年）.docx

- 插入位置：2016 年真题之前（文档按年份倒序：2026 → … → 2017 → 2016 → 2015）
- 排版完全复用既有 run 级模板（年份标题 / 小节标题 / 题号 / 选项 / 【答案】/【解析】/ 解析正文）
- 同时更新封面年份区间、年份目录、文件名与 README 统计
"""
import sys
import copy
from docx import Document
from docx.oxml.ns import qn, nsdecls
from docx.oxml import parse_xml

sys.stdout.reconfigure(encoding='utf-8')

DOCX = 'article/英语真题Word/河南专升本英语历年真题（2016-2026年）.docx'
W = qn('w:p')

# ---------------------------------------------------------------- 模板段落
# 从现有文档里挑代表性段落作为样式母版，逐字复制 pPr / rPr，保证新内容与旧内容像素级同构
doc = Document(DOCX)
ps = doc.paragraphs


def find_para(pred, start=0):
    for i in range(start, len(ps)):
        if pred(ps[i].text):
            return i
    raise SystemExit('template paragraph not found')


IDX_YEAR = find_para(lambda t: t.strip() == '2016 年真题')          # 年份标题
IDX_SECTION = find_para(lambda t: t.strip() == '二、完形填空')       # 小节标题
IDX_NUM = find_para(lambda t: t.strip() == '41. （41）')            # 题号
IDX_OPT = find_para(lambda t: t.strip() == 'A. Just when')          # 选项
IDX_ANS = find_para(lambda t: t.strip() == '【答案】A')              # 答案
IDX_EXP = find_para(lambda t: t.strip() == '【解析】')                # 解析标题
IDX_BODY = find_para(lambda t: t.startswith('考点：这一空考时间状语'))  # 解析正文

TPL = {
    'year': ps[IDX_YEAR]._p,
    'section': ps[IDX_SECTION]._p,
    'num': ps[IDX_NUM]._p,
    'opt': ps[IDX_OPT]._p,
    'ans': ps[IDX_ANS]._p,
    'exp': ps[IDX_EXP]._p,
    'body': ps[IDX_BODY]._p,
}


def blank_para():
    """占位空段：与文档中题号之间的空段同构"""
    p = parse_xml('<w:p %s><w:pPr><w:spacing w:before="0" w:after="40" '
                  'w:line="240" w:lineRule="auto"/></w:pPr></w:p>' % nsdecls('w'))
    return p


def make_para(kind, runs):
    """
    kind: 'year' 'section' 'num' 'opt' 'ans' 'exp' 'body'
    runs: [(text, rPr_xml_or_None), ...]；rPr_xml 为 None 时沿用母版首个 run 的 rPr
    """
    src = TPL[kind]
    newp = parse_xml('<w:p %s/>' % nsdecls('w'))
    # 复制 pPr
    src_ppr = src.find(qn('w:pPr'))
    if src_ppr is not None:
        newp.append(copy.deepcopy(src_ppr))
    # 母版各 run 的 rPr
    src_rprs = [r.find(qn('w:rPr')) for r in src.findall(qn('w:r'))]
    for i, (text, override) in enumerate(runs):
        r = parse_xml('<w:r %s/>' % nsdecls('w'))
        if override is not None:
            rpr = parse_xml(override % nsdecls('w'))
        else:
            base = src_rprs[min(i, len(src_rprs) - 1)] if src_rprs else None
            if base is None:
                rpr = None
            else:
                rpr = copy.deepcopy(base)
        if rpr is not None:
            r.append(rpr)
        t = parse_xml('<w:t %s xml:space="preserve"></w:t>' % nsdecls('w'))
        t.text = text
        r.append(t)
        newp.append(r)
    return newp


RPR_BODY = '<w:rPr %s><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" ' \
           'w:eastAsia="宋体"/><w:b w:val="0"/><w:i w:val="0"/><w:sz w:val="20"/></w:rPr>'
RPR_NUM_BOLD = '<w:rPr %s><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" ' \
               'w:eastAsia="宋体"/><w:b/><w:sz w:val="21"/></w:rPr>'
RPR_NUM_PLAIN = '<w:rPr %s><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" ' \
                'w:eastAsia="宋体"/><w:sz w:val="21"/></w:rPr>'
RPR_ANS_LETTER = '<w:rPr %s><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" ' \
                  'w:eastAsia="宋体"/><w:b/><w:sz w:val="20"/></w:rPr>'
RPR_OPT = '<w:rPr %s><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" ' \
          'w:eastAsia="宋体"/><w:sz w:val="21"/></w:rPr>'

# ---------------------------------------------------------------- 2015 内容
# 答案串：41-45 ACBDB / 46-50 ACBAC / 51-55 DBCBC / 56-60 CAADA
# 来源：库课真题答案 Part Ⅱ
ANS = {
    41: 'A', 42: 'C', 43: 'B', 44: 'D', 45: 'B',
    46: 'A', 47: 'C', 48: 'B', 49: 'A', 50: 'C',
    51: 'D', 52: 'C', 53: 'B', 54: 'B', 55: 'C',
    56: 'C', 57: 'A', 58: 'A', 59: 'D', 60: 'A',
}

OPTS = {
    41: ['towards', 'in', 'on', 'of'],
    42: ['differ', 'change', 'vary', 'become'],
    43: ['if', 'even though', 'so', 'thus'],
    44: ['argue', 'prove', 'against', 'illustrate'],
    45: ['gift give', 'gift-giving', 'give receive', 'gift-receiving'],
    46: ['unusual', 'common', 'unique', 'extraordinary'],
    47: ['coming', 'going', 'leaving', 'staying'],
    48: ['is likely to', 'tend to', 'turn to', 'like to'],
    49: ['However', 'Despite', 'But', 'Thus'],
    50: ['ordered', 'demanded', 'required', 'suggested'],
    51: ['purposes', 'sympathy', 'apologies', 'gratitude'],
    52: ['select', 'selecting', 'chosen', 'Choose'],
    53: ['comparison', 'contrast', 'contract', 'contrary'],
    54: ['as', 'than', 'to', 'then'],
    55: ['care for', 'care about', 'care', 'care to'],
    56: ['truth', 'finding', 'fact', 'case'],
    57: ['appreciated', 'regarded', 'received', 'supposed'],
    58: ['instead of', 'when', 'instead', 'despite of'],
    59: ['Whether', 'Since', 'As', 'When'],
    60: ['in person', 'in man', 'by person', 'for person'],
}

# 每空解析：考点 / 信号 / 定位 / 替换 / 正答 / 排除 / 贴士
DETAIL = {
41: {
 'kao': '这一空考介词与名词 attitude 的固定搭配，介词只能用 towards 或 toward。',
 'xinhao': '空格前是 People’s attitude，空格后是 gift-giving，需要一个介词把「态度」与「送礼」连接起来。',
 'dingwei': '(41) People’s attitude towards gift-giving may vary from country to country.',
 'tihuan': 'attitude towards 相当于 attitude toward，都表示「对……的态度」，英式常用 towards。',
 'zheng': 'A。attitude towards 是固定搭配，意为「对……的态度」，句意是「各国对送礼的态度各不相同」。',
 'paichu': [
   'B 搭配不对：in 不能与 attitude 构成「对……的态度」，表此意只用 towards / toward。',
   'C 搭配不对：on 与 attitude 搭配表「关于……的态度」，一般接具体话题（on sth），此处搭配不成立。',
   'D 搭配不对：of 表所属，不表示「对某事的态度」。',
 ],
 'tieshi': 'attitude / approach / reply / answer 这类名词后接「对某事」时，介词是 towards、to、at，不能凭语感乱选。',
},
42: {
 'kao': '这一空考动词辨析：vary 表示「因地而异、各不相同」，与 differ、change、become 区分。',
 'xinhao': '空格后是 from country to country，空格前主语是 People’s attitude（复数），说明要表达「各国不同」。',
 'dingwei': '(42) may vary from country to country, even though the desire to convey a feeling of friendship is universal.',
 'tihuan': 'vary from A to B 意为「从 A 到 B 各不相同」，是固定搭配。',
 'zheng': 'C。vary 表「因情况而异」，vary from country to country 意为「因国而异」，与后半句 even though 形成的「形式不同、内里共通」呼应。',
 'paichu': [
   'B 语义不符：change 表「改变」，主语是态度的话应是「态度改变了」，而不是「各国态度不同」。',
   'D 语义不符：become 是系动词，后须接形容词，此处需要实义动词。',
   'A 语义不够准：differ 也表「不同」，但 differ 常接具体比较对象（differ from sb），此处强调「各国之间的差异」用 vary 更贴切。',
 ],
 'tieshi': 'vary / differ / be different 三者都译「不同」：vary 侧重「因地而异」，differ 侧重「与……不同」，答题时看搭配介词。',
},
43: {
 'kao': '这一空考让步状语从句的连词选择，空格后是一个完整的主谓结构。',
 'xinhao': '空格后 the desire to convey a feeling of friendship is universal 成分完整，可作从句；前后是「各国不同 vs 愿望共通」的转折让步关系。',
 'dingwei': '(43) even though the desire to convey a feeling of friendship is universal.',
 'tihuan': 'even though 引导让步状语从句，= although。',
 'zheng': 'B。even though 表让步，意为「尽管」，说明「虽然各国送礼方式不同，但传递友谊的愿望是共通的」。',
 'paichu': [
   'A 逻辑不符：if 表条件，would 引出条件句，不符合此处的让步语气。',
   'C 逻辑不符：so 表结果，与 even though 的让步语气相反，且 so 引导结果句不合逻辑。',
   'D 逻辑不符：thus 是副词，不能引导从句。',
 ],
 'tieshi': 'even though / although 引导让步从句，后接完整句子；despite / in spite of 后面只能接名词或动名词。',
},
44: {
 'kao': '这一空考动词义项辨析：illustrate 表「举例说明」。',
 'xinhao': '空格前是 an example to（to 表目的），空格后是 the differences，说明要用一个例子来说明差异。',
 'dingwei': 'Here is an example to (44) illustrate the differences.',
 'tihuan': 'illustrate = to explain by giving examples，「用……来说明」。',
 'zheng': 'D。illustrate 表「举例说明」，an example to illustrate the differences 即「一个用以说明差异的例子」。',
 'paichu': [
   'A 逻辑不符：argue 表「争论」，need not 用例子。',
   'B 逻辑不符：prove 表「证明」，需有确凿证据支撑结论。',
   'C 搭配不对：against 是介词，不能带 the differences 作此句谓语。',
 ],
 'tieshi': 'illustrate / explain / demonstrate 都可译「说明」，illustrate 强调「举例说明」，遇到 example 时优先想到它。',
},
45: {
 'kao': '这一空考复合形容词作定语，修饰名词 country。',
 'xinhao': '空格后是名词 country，需要一个作定语的形容词；Japan 是爱送礼之国，语义要「送礼的」。',
 'dingwei': 'Japan is a (45) gift-giving country.',
 'tihuan': 'gift-giving 是复合形容词，= a country where people give gifts。',
 'zheng': 'B。gift-giving 作定语修饰 country，意为「爱送礼的」，与下文日本送礼的习俗呼应。',
 'paichu': [
   'A 语法错误：gift give 是两个独立词，不能直接作定语。',
   'C 语法错误：give receive 同样不能作定语，且语义不通。',
   'D 语义不符：gift-receiving 是「收礼的」，与日本主动送礼的习俗相反。',
 ],
 'tieshi': '复合形容词作定语时要带连字符：gift-giving、low-paid、good-natured、well-made。',
},
46: {
 'kao': '这一空考形容词辨析，且要读出双重否定的语气。',
 'xinhao': '前有 is not，后半句说日本「送别或帮助过自己的人」都送礼，说明这在日本是常见做法。',
 'dingwei': 'It is not (46) in Japan to offer a gift to a person who is leaving or has been helpful.',
 'tihuan': 'not unusual = 并不稀奇；unusual 的反义是 common / ordinary。',
 'zheng': 'A。双重否定 not unusual 表示「并不罕见」，即在日本向离别或帮助过自己的人送礼是很平常的事。',
 'paichu': [
   'B 语义相反：common（常见的）加 not 变成「不常见」，与文意相反。',
   'C 语义不符：unique 表「独一无二」，此处不是强调独一无二。',
   'D 语义不符：extraordinary 表「非凡的、惊人的」，语气过重。',
 ],
 'tieshi': '遇到 not + 形容词，先还原成「并不……」，再判断后面的语境是肯定还是否定。',
},
47: {
 'kao': '这一空考现在分词与动名词的选择，who 引导定语从句修饰 person。',
 'xinhao': '空格后 or has been helpful 与空格处并列：一个人「正在离开」或「曾经帮过忙」。',
 'dingwei': 'to offer a gift to a person who is (47) leaving or has been helpful.',
 'tihuan': 'is leaving 是现在进行时表「即将离开」，leave 的现在分词为 leaving。',
 'zheng': 'C。leaving 表「正在离开、即将离开」，与 has been helpful（过去帮过忙）在时间上并列。',
 'paichu': [
   'A 语义不符：coming 表「到来」，与 leave 方向相反。',
   'B 语义不符：going 表「前往」，此处没有方向信息。',
   'D 语义不符：staying 表「留下」，与离别送礼的场景相反。',
 ],
 'tieshi': '完形里出现 leave / come / go / stay 这类方向动词，先看句子是「送别」还是「迎接」。',
},
48: {
 'kao': '这一空考近义短语辨析：tend to / be likely to / turn to / like to。',
 'xinhao': '空格前主语是 the gifts（复数），空格后 be substantial and expensive，说明是「礼物往往厚重昂贵」。',
 'dingwei': 'the gifts (48) tend to be substantial and expensive.',
 'tihuan': 'tend to do sth 意为「往往会做某事」，= be likely to。',
 'zheng': 'B。tend to 表「往往、倾向于」，此处描述日本送礼的普遍规律，与下文 at least in the typical Japanese style 的限定语气一致。',
 'paichu': [
   'A 语义不符：is likely to 表「有可能」，强调可能性而非普遍规律；且 gifts tend to 用主动更顺。',
   'C 搭配不通：turn to 表「求助于、转向」，不能接 be 形容词。',
   'D 语义不符：like to do 表「愿意、喜欢」，主语是礼物，谈不上「喜欢」。',
 ],
 'tieshi': 'tend to / be likely to / be apt to 都表「往往」，但 tend to 最常用于描述习惯性、规律性的现象。',
},
49: {
 'kao': '这一空考转折连词／副词的选择，前面是分号后接小句。',
 'xinhao': '空格后 at least in the typical Japanese style it is not required…，与前句「礼物厚重昂贵」构成转折。',
 'dingwei': '(49) However, at least in the typical Japanese style, it is not required to attach a thank-you note or card to the gift.',
 'tihuan': 'However 作转折副词，后面接逗号；表「然而」。',
 'zheng': 'A。However 位于句首加逗号，表示与前句相反：礼物厚重昂贵，但日式风格并不要求附感谢卡。',
 'paichu': [
   'B 语法错误：Despite 是介词，后面不能直接接句子。',
   'C 语法错误：But 是并列连词，此处不能像 However 那样在句首加逗号独立成转折副词，且上下文不是简单并列。',
   'D 逻辑不符：Thus 表结果，与前后文的转折关系不符。',
 ],
 'tieshi': '句首转折优先用 However / Nevertheless；Despite 后必须接名词或动名词，这是常错点。',
},
50: {
 'kao': '这一空考过去分词作表语，表被动。',
 'xinhao': 'it is not required to do sth 是固定句式，空格填形容词或过去分词表「被要求」。',
 'dingwei': 'it is not (50) required to attach a thank-you note or card to the gift.',
 'tihuan': 'require 的过去分词为 required，it is not required to do = 并不要求做。',
 'zheng': 'C。required 表被动「被要求」，it is not required to attach… 即「并不要求附上感谢条或卡片」。',
 'paichu': [
   'A 语义不符：ordered 表「命令、订购」，语气与「不要求」相反。',
   'B 语义不符：demanded 表「强烈要求」，语气更重且不合。',
   'D 语义不符：suggested 表「建议」，与「不要求」的客观陈述不合。',
 ],
 'tieshi': 'require / order / demand / suggest 语气强弱不同：suggest < require < demand < order。',
},
51: {
 'kao': '这一空考名词辨析：gratitude 与 sympathy、apology、purposes 的区别。',
 'xinhao': '空格后 and friendship 与空格处并列，共同作 express 的宾语。',
 'dingwei': 'Japanese people may express their (51) and friendship directly through the gift they have chosen and given to the person they love and respect.',
 'tihuan': 'gratitude = 感激之情；express one’s gratitude and friendship。',
 'zheng': 'D。gratitude 表「感激之情」，与 friendship 并列作 express 的宾语，符合「借礼物表达感激与友谊」的语境。',
 'paichu': [
   'A 语义不符：purposes（目的）复数，且与 friendship 搭配不协调。',
   'B 语义不符：sympathy 是「同情」，指对他人的处境表示同情，语境是送礼者表达自己的情感。',
   'C 语义不符：apologies（道歉）方向相反，送礼不是道歉。',
 ],
 'tieshi': 'gratitude / gratitude to sb for sth；empathy 是「共情」，sympathy 是「同情」，apology 是「道歉」。',
},
52: {
 'kao': '这一空考过去分词作后置定语，与后面的 and given 并列。',
 'xinhao': 'the gift they have (52) and given…，have 后面并列两个过去分词。',
 'dingwei': 'through the gift they have (52) and given to the person they love and respect.',
 'tihuan': 'have chosen and given = have + 过去分词（并列）。',
 'zheng': 'C。chosen 与 given 都是过去分词，共同作 have 的宾语补足语，表示「他们已经挑选并送出的礼物」。',
 'paichu': [
   'A 语法错误：select 是原形，have 后面须用过去分词 selected。',
   'B 语法错误：selecting 是现在分词，不能跟在 have 之后作宾补。',
   'D 形式错误：Choose 首字母大写且为原形，与句中 have 的结构不符。',
 ],
 'tieshi': 'have / has / had 后面接过去分词；现在分词不能跟在 have 后面表被动。',
},
53: {
 'kao': '这一空考介词短语辨析：in contrast / in comparison / in contract。',
 'xinhao': '空格前是句首介词 In，空格后逗号引出美国的情形，与前文日本形成对比。',
 'dingwei': 'In (53), you are likely to get more cards than gifts in the United States.',
 'tihuan': 'in contrast = 相比之下，是固定短语。',
 'zheng': 'B。in contrast 表「相比之下」，引出美国「收到卡片多于礼物」的情形，与前文的日本构成对比。',
 'paichu': [
   'A 语义不符：in comparison 多指「与……作比较」，需接比较对象，此处是段落转折。',
   'C 词义错误：contract 是「合同」，与语境无关。',
   'D 词义错误：contrary 是形容词，需接 to（contrary to），且句意是转折不是相反。',
 ],
 'tieshi': 'in contrast 与 by contrast 意思相同，前者常置于段首引出对比；in comparison 需搭配 with。',
},
54: {
 'kao': '这一空考比较结构 more … than 的固定搭配。',
 'xinhao': '空格前是 more cards，空格后是 gifts，是比较结构 more … than。',
 'dingwei': 'you are likely to get more cards (54) gifts in the United States.',
 'tihuan': 'more … than = 比……更……；than 引导比较对象。',
 'zheng': 'B。than 表比较，more cards than gifts 即「卡片比礼物多」。',
 'paichu': [
   'A 语法错误：as 不能跟在 more 后面作比较连词。',
   'C 语法错误：to 不能作比较连词。',
   'D 语义错误：then 表时间先后「然后」，与数量比较无关。',
 ],
 'tieshi': '比较结构：more / less / fewer / better + than；数量比较用 than，不用 as。',
},
55: {
 'kao': '这一空考 care 的搭配：care for / care about / care / care to。',
 'xinhao': '空格后 very much whether the gift is expensive or not，前有 don’t，说明要否定「在意」。',
 'dingwei': 'In general, American people don’t (55) very much whether the gift is expensive or not.',
 'tihuan': 'care = 在意，关心；don’t care very much = 不太在意。',
 'zheng': 'C。care 在此单独作动词表「在意」，don’t care very much whether… 表示「不太在意礼物是否昂贵」。',
 'paichu': [
   'A 搭配不对：care for 表「关心、照顾」，多接人（care for sb），不能接 whether 从句。',
   'B 搭配不对：care about 表「关心」，语义比 care 重，且与 very much 重复；此句强调「不太在意」。',
   'D 搭配不对：care to do sth 表「想要做某事」，后面必须接动词原形，此处是 whether 从句。',
 ],
 'tieshi': 'care about + 名词/动名词；care for + 人；care to do 想做；care whether 从句。',
},
56: {
 'kao': '这一空考固定短语 as a matter of fact。',
 'xinhao': '空格前是 As a matter of，空格后是逗号加完整句子，是 as a matter of fact 的句式。',
 'dingwei': 'As a matter of (56), your gift to them would be appreciated all the more if you made it yourself instead of buying it from a store.',
 'tihuan': 'as a matter of fact = 事实上。',
 'zheng': 'C。fact 构成固定短语 as a matter of fact，意为「事实上」，用来引出下面的说明。',
 'paichu': [
   'A 搭配错误：as a matter of truth 不是固定搭配。',
   'B 搭配错误：finding 是名词「发现」，as a matter of finding 不成句。',
   'D 搭配错误：as a matter of case 不存在。',
 ],
 'tieshi': 'as a matter of fact（事实上）；as a matter of course（当然）；as a matter of principle（原则上）要成块记。',
},
57: {
 'kao': '这一空考过去分词作表语表被动。',
 'xinhao': 'your gift to them would be (57) all the more，主语是礼物，动作是「被感激」。',
 'dingwei': 'your gift to them would be (57) all the more if you made it yourself instead of buying it from a store.',
 'tihuan': 'appreciate = 感激，珍视；would be appreciated = 会更受珍视。',
 'zheng': 'A。appreciated 表被动「被感激、被珍视」，would be appreciated all the more 即「会倍受珍视」。',
 'paichu': [
   'B 语义不符：regarded 表「 regarded 看待」，一般接 as，不表「珍视」。',
   'C 语义不符：received 只表「收到」，不含珍视之意。',
   'D 语义不符：supposed 表「 supposed 认为」，句意不通。',
 ],
 'tieshi': 'would be + 过去分词：be appreciated（受感激）、be welcomed（受欢迎）、be recommended（受推荐）。',
},
58: {
 'kao': '这一空考介词短语 instead of 的用法。',
 'xinhao': '空格后是动名词 buying，前后是「自己做 vs 买」的对立。',
 'dingwei': 'if you made it yourself (58) buying it from a store.',
 'tihuan': 'instead of = 而不是，后面可接名词或动名词。',
 'zheng': 'A。instead of 表对比，后接动名词 buying，意为「而不是从商店买」。',
 'paichu': [
   'B 逻辑错误：when 是连词，后面不能接动名词 buying 作宾语。',
   'C 结构错误：instead 单独用是副词，后面不能再直接接动名词。',
   'D 结构错误：despite of 是错误搭配，despite 后面直接接名词或动名词，不加 of。',
 ],
 'tieshi': 'instead of + 名词/动名词；instead 是副词，单独用；despite 不接 of。',
},
59: {
 'kao': '这一空考时间状语从句连词。',
 'xinhao': '空格后 someone does not have a card on hand，后面跟一连串动作 he or she would write…，是时间先后关系。',
 'dingwei': '(59) someone does not have a card on hand, he or she would write you a thank-you note on a piece of paper.',
 'tihuan': 'When 引导时间状语从句，主句用过去将来时 would。',
 'zheng': 'D。When 表「当……的时候」，主句用 would write，主从句时态搭配正确。',
 'paichu': [
   'A 语法错误：Whether 表「是否」，后面不能直接接 such 主句结构，且语义也不合。',
   'B 语法错误：Since 引导原因或时间起点，语义不合。',
   'C 语法错误：As 表「当……时」多接 as + adj.，此处上下文是具体时间点，When 更准确。',
 ],
 'tieshi': '主句过去将来时 would + 动词原形，从句用一般现在时，这是 when 引导从句的常见搭配。',
},
60: {
 'kao': '这一空考固定短语 in person。',
 'xinhao': '空格后 or put it in your pigeon hole，与前半句是两种递送方式的并列。',
 'dingwei': 'give it to you (60) or put it in your pigeon hole.',
 'tihuan': 'in person = 亲自，当面（= personally）。',
 'zheng': 'A。in person 表「亲自」，与「放进信箱」并列，构成两种送达方式。',
 'paichu': [
   'B 词义错误：in man 不是固定搭配。',
   'C 词义错误：by person 意为「按人计」，不合语境。',
   'D 词义错误：for person 无此搭配。',
 ],
 'tieshi': 'in person 亲自 / in writing 书面 / by hand 手写 / by post 邮寄，介词一换意思就变。',
},
}

LETTERS = ['A', 'B', 'C', 'D']

# ---------------------------------------------------------------- 组装并插入
body = doc.element.body
# 2016 年真题标题前紧邻的是「年份分隔分页符段」，2015 要插在它之前，
# 这样结构变成：… 2017 → [分页] → 2015 → [分页] → 2016 …
_year_el = ps[IDX_YEAR]._p
_prev = _year_el.getprevious()
while _prev is not None and not _prev.findall('.//' + qn('w:br')):
    _prev = _prev.getprevious()
anchor = _prev if _prev is not None else _year_el

new_els = []

# 分页符段落（与既有年份之间一致）
page_p = parse_xml('<w:p %s><w:r><w:br w:type="page"/></w:r></w:p>' % nsdecls('w'))
new_els.append(page_p)

# 年份标题
new_els.append(make_para('year', [('2015 年真题', None)]))

# 小节标题
new_els.append(make_para('section', [('二、完形填空', None)]))

for q in range(41, 61):
    d = DETAIL[q]
    # 题号
    new_els.append(make_para('num', [
        ('%d. ' % q, RPR_NUM_BOLD),
        ('（%d）' % q, RPR_NUM_PLAIN),
    ]))
    # 选项
    for i, opt in enumerate(OPTS[q]):
        new_els.append(make_para('opt', [('%s. %s' % (LETTERS[i], opt), RPR_OPT)]))
    # 答案
    new_els.append(make_para('ans', [
        ('【答案】', None),
        (ANS[q], RPR_ANS_LETTER),
    ]))
    # 解析标题
    new_els.append(make_para('exp', [('【解析】', None)]))
    # 解析正文
    lines = [
        '考点：' + d['kao'],
        '信号：' + d['xinhao'],
        '定位：' + d['dingwei'],
        '替换：' + d['tihuan'],
        '正答：' + d['zheng'],
        '排除：',
    ]
    for item in d['paichu']:
        lines.append(item)
    lines.append('贴士：' + d['tieshi'])
    for line in lines:
        new_els.append(make_para('body', [(line, RPR_BODY)]))
    # 题与题之间的空段
    new_els.append(blank_para())

for el in new_els:
    anchor.addprevious(el)

# ---------------------------------------------------------------- 封面 / 目录更新
def set_para_text(p, text):
    """保留首个 run 的 rPr，替换文本"""
    runs = p.findall(qn('w:r'))
    if not runs:
        return
    first = runs[0]
    t = first.find(qn('w:t'))
    if t is None:
        t = parse_xml('<w:t %s xml:space="preserve"></w:t>' % nsdecls('w'))
        first.append(t)
    t.text = text
    for extra in runs[1:]:
        p.remove(extra)

# 封面：年份区间 + 套数（河南现有 11 套 2016-2026，加 2015 后为 12 套）
for i, p in enumerate(ps):
    if p.text.strip().startswith('（2016 — 2026 年，共 11 套）'):
        set_para_text(p._p, '（2015 — 2026 年，共 12 套）')
        cover = i
        break

# 年份目录：在 2016 行之后插入 2015 行（目录为倒序：2026 → 2015）
for i, p in enumerate(ps):
    if p.text.strip() == '2016 年真题（101 题）':
        dir_anchor = i
        break

dir_row = copy.deepcopy(ps[dir_anchor]._p)
set_para_text(dir_row, '2015 年真题（20 题）')
ps[dir_anchor]._p.addnext(dir_row)

doc.save(DOCX)
print('已写入 2015 年完形填空 20 题（41–60）')
