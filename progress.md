# 会话进度日志

## 当前状态

**最后更新：** 2026-12-23
**当前功能：** feat-071 单选解析「问 AI」按钮（跳千问，已完成）

## 2026-12-23 单选解析「问 AI」按钮：带着题去问千问（feat-071）

- **用户需求**：单选题的解析处加一个按钮，功能是「带着问题问 AI」，跳转到千问；用户给出参数格式 `https://www.qianwen.com/?pre=<问题>`，并明确**只给题干和选项，其他内容（答案、考点、解析）不提供给这个接口**
- **千问接口实测**：`?pre=` 为预填输入框且不自动发送（学生确认后再发），`?q=` 会自动发送，所以采用 `pre`；新标签页首次加载较慢（约 20–30s）后才完成预填，属正常现象
- **实现**：`src/lib/practice.ts` 新增 `buildAskAiPrompt` / `askAiUrl`（prompt = 一句引导语 + 题干 + A–D 选项，`encodeURIComponent` 编码）；`PracticePage.tsx` 新增 `AskAiButton`，挂在 `QuestionExplanation` 末尾，答题反馈、背题卡、错题回顾、标记本、错题本五处解析自动带出；无结构化解析的分支也保留入口。样式 `.pe-ask` / `.pe-ask-btn` 加在 `app/pages.css`（右对齐胶囊按钮、虚线分隔、主题变量适配夜间）
- **验证**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）。playwright 实测：桌面 1280px 与移动 390px 按钮均正常显示、无横向溢出（sw=cw）；链接 host=www.qianwen.com、仅 `pre` 一个参数，解码后 10 行，内容只有引导语 + 题干 + 四个选项，不含答案/考点/解析；用按钮真实 href 打开千问，输入框完整预填题干与选项

## 2026-12-23 作文模块：课堂作文模板文档站（feat-070）

- **用户需求**：基于 `article/作文/` 新增「作文」模块，按文档类网站展示（分类目录 + 正文阅读区）；只提取 docx 已有文字、按原分类/标题层级/文件结构分门别类，不添加/改写/摘要/补全/编造；放导航末尾替换原数据页入口，数据页保留并在首页加按钮进入；响应式适配移动端。用户中途明确「只访问 docx，不要访问 PDF」
- **内容提取**：`scripts/extract-writing-docx.py`（python-docx 只读）解析 16 份 docx → `public/data/writing.json`（595.8KB）+ `public/writing/img/` 4 张内联正文插图。逐段保真校验：1716 个非空段 / 93240 字与原文完全一致。标题层级取自文档自身强调（首段居中大字→h1；整段加粗段按本文档字号排名→h2–h6）；保留加粗/下划线/斜体/字色（色相映射主题色，夜间提亮）、对齐、首行缩进、Word 编号列表、段内制表符。分类名全部来自原文件夹（应用文/书信/8 信+演讲稿+通知、议论文 6 类），无发明。微小批注残迹图（1–3px）与浮动装饰碎片跳过
- **管线**：`scripts/build-writing.mjs` 接入 `npm run content`（缺 Python 时沿用现有产物并提示，不阻断 CI）；`build-content.mjs` SKIP_DIRS 加「作文」避免污染文章管线
- **前端**：router 加 `#/writing/:docId`；`src/lib/writing.ts` 加载器 + types；`WritingPage.tsx` 桌面左目录+右正文（面包屑/上一篇下一篇/全文搜索），移动端目录按钮+底部抽屉（Escape 关闭、锁滚动）；Header/MobileTabBar 末尾「作文」替换「学习数据/数据」；HomePage 加作文横幅 + 学习数据横幅（StatsPage 保留）
- **证据**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；playwright 桌面 1280px / 移动 390px 均无横向溢出、目录 16 篇齐全、切换/搜索/翻页正常、4 图全部加载、夜间可读、控制台 0 报错；首页两横幅分别直达 #/writing 与 #/stats
- **本次改动文件**：`scripts/extract-writing-docx.py`（新增）、`scripts/build-writing.mjs`（新增）、`src/lib/writing.ts`（新增）、`src/components/pages/WritingPage.tsx`（新增）、`public/data/writing.json`（新增）、`public/writing/img/`（新增）、`article/作文/`（用户提供的源）、`src/lib/router.ts`、`src/lib/types.ts`、`src/components/AppShell.tsx`、`src/components/Header.tsx`、`src/components/MobileTabBar.tsx`、`src/components/pages/HomePage.tsx`、`app/pages.css`、`scripts/build-content.mjs`、`package.json`、`AGENTS.md`、`feature_list.json`、`progress.md`

## 2026-12-10 全站回到顶部按钮（feat-034）

- **用户需求**：提供一个一键回到顶部的按钮
- **实现**：新增 `src/components/BackToTop.tsx`，全局挂在 AppShell；滚动超过 480px 出现，点击平滑回顶；顶部时 `aria-hidden=true` 且 `tabIndex=-1`；移动端 bottom 抬到 78px 避让底部导航；支持 `prefers-reduced-motion` 关闭动画；`.back-top` 使用主题变量、hover 与 focus-visible
- **证据**：tsc exit 0；npm run build exit 0（导出 2/2）；headless 实测顶部隐藏、滚到 900 出现、桌面按钮 (1212,828)、点击后 scrollY=0 并隐藏；390px 按钮底部 766 / 底栏顶部 783，无横向溢出；控制台零报错
- **本次改动文件**：`src/components/BackToTop.tsx`（新增）、`src/components/AppShell.tsx`、`app/globals.css`、`README.md`、`feature_list.json`、`progress.md`、`package.json`、`package-lock.json`

## 2026-12-10 收集册按拼写去重、词形保持独立（feat-033）

- **用户口径**：adopt / adopted / adopting、accept / accepted 作为不同词收录是对的，不要按原形合并；只需要修「收集册里看起来重复」
- **修正**：`build-exam-recite.mjs` 分组键从 lemma 改回 word，只合并完全相同的拼写，词形全部保留；双空选项仍拆开；`cardUnits / unitTier` 继续把 exam 分类的英→中与中→英折叠成一张卡；搜索去掉 tip / note / options / forms，只匹配词条与释义，搜 accepted 不再带出同题的 finally / formerly / partly / widely
- **结果**：2040 个拼写 / 4080 题（英→中与中→英各 2040）；收集册真题册 0/2040，代词组 40 张卡且标题 40 个唯一；搜 accepted 仅 1 条并定位成功
- **证据**：tsc exit 0；npm run build exit 0（导出 2/2）；headless 实测上述计数、卡片唯一性、搜索结果与定位，控制台零报错
- **本次改动文件**：`scripts/build-exam-recite.mjs`、`src/components/pages/RecitePage.tsx`、`src/lib/recite.ts`（沿用）、`public/data/exam-recite.json`、`README.md`、`AGENTS.md`、`feature_list.json`、`progress.md`、`package.json`、`package-lock.json`

## 2026-12-10 真题辨析词按原形合并去重（feat-032）

- **用户反馈**：真题的辨析词都在重复
- **原因**：① 同一词的变形被当成不同词收录（adopt / adopted / adopting、accept / accepted、attack / attacks 等 200 多组）；② 双空选项「superior; adopted」整串当一个词；③ 游戏每个词有英→中 / 中→英两条，收集册卡片墙按题目渲染，同词出现两次
- **修复**：抽取脚本为每个选项输出 lemma（词典还原、不规则动词表、besides/customs/contents 等独立复数停用表），双空选项逐段取原形与释义；build 脚本按 lemma 合并并按 `；` 拆开双空选项；收集册新增 cardUnits / unitTier，按「一个词一张卡」统计与渲染，英→中与中→英共用最高点亮档；搜索把 forms 纳入匹配，搜 adopted 也能命中 adopt；释义按题型取对应词性（company 从「陪伴」修正为「公司」）
- **结果**：2076 → **1800 个词**、4152 → **3600 题**；收集册真题册 0/1800，代词组 39 张卡且标题全部唯一，无复合卡
- **证据**：tsc exit 0；npm run build exit 0（导出 2/2）；headless 实测搜索 adopted 命中 1 条 adopt、分类卡与模式卡 1800 条、开局正常、390px 无溢出、控制台零报错
- **本次改动文件**：`scripts/extract-exam-discrimination.py`、`scripts/build-exam-recite.mjs`、`src/lib/recite.ts`、`src/components/pages/RecitePage.tsx`、`src/data/exam-discrimination.source.json`、`public/data/exam-recite.json`、`package.json`、`package-lock.json`、`README.md`、`feature_list.json`、`progress.md`

## 2026-12-10 词条收集册分类搜索与一键定位（feat-031）

- **用户需求**：收集册里提供搜索，能按分类搜，点结果一键定位
- **搜索**：收集册顶部新增搜索框，默认「当前分类」，可切「全部分类」；匹配词条、释义、题源、选项；结果按「词条完全命中 > 前缀 > 包含 > 释义/题源 > 选项」排序，最多显示 80 条并提示总数；带清空按钮与空态引导
- **一键定位**：点结果自动切到对应册、展开所属语义场、滚动词条卡到视口中间并高亮 2.6s；同时修正中→英卡在卡片墙里只显示四个选项的问题（现在显示答案词 + 中文题干）
- **证据**：tsc exit 0；npm run build exit 0（导出 2/2）；headless 实测当前分类搜 abandon 0 条空态、全部分类 8 条、点首条切到「真题包含的辨析题」并展开语义场、focus 卡滚动到 y=412、搜索词自动清空；搜 enjoy 17 条；全部分类搜 deduced 首条为 deduced；390px 无横向溢出、控制台零报错
- **本次改动文件**：`src/components/pages/RecitePage.tsx`、`app/recite.css`、`package.json`、`package-lock.json`、`README.md`、`feature_list.json`、`progress.md`

## 2026-12-10 真题包含的辨析题（feat-030）

- **用户需求**：把 25 省专升本真题 Word 里的单选辨析题（动词 / 名词 / 词语）涉及的词提取出来，做到游戏上，和原有辨析词分开单开「真题包含的辨析题」，页面两种形式都做（英→中 / 中→英）速记
- **抽取**：新增 `scripts/extract-exam-discrimination.py`，python-docx 只读解析（tencent-docx 逐份读取约 3 分钟/份，25 份不现实，故用只读解析；未改动任何 Word）；25 省 / 211 套 / 12981 题里抽出 912 道考点含辨析或词义的词汇语法单选，22 省覆盖；四选项词去重 2076 个，释义来自本地 26489 词词典（还原原形、优先动词义）＋全真题解析「X 表示…」索引；源数据 `src/data/exam-discrimination.source.json`
- **题库**：新增 `scripts/build-exam-recite.mjs` 接入 `npm run content`，生成 `public/data/exam-recite.json` 4152 条（英→中 / 中→英各 2076）、10 个题型分组；`loadRecite` 合并两个题库（旧构建缺真题题库时自动降级）
- **游戏页**：`ReciteCat` 增加 `exam`，分类卡与模式卡都叫「真题包含的辨析题」，独立路由 `#/recite/exam` 自动只选该分类；收集册第五册可用；干扰项取自同题型真题词；`.rct-cats` 改 auto-fit 容纳第五张卡；`build-content.mjs` 跳过 `英语真题Word` 目录（避免把 README.md 当文章）
- **证据**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（内容管线无警告，导出 2/2）；headless Chrome 实测 5 张分类卡、模式卡 1 个、真题分类计数 4152、开局题面同时含「选出正确的释义」与「选出对应的单词」、四选项、localStorage 写入 3 条、收集册第五册、390px 无横向溢出；题面切换「两种都练 / 只看英→中 / 只看中→英」生效；控制台无应用报错（仅 Google Fonts 外链超时）
- **本次改动文件**：`scripts/extract-exam-discrimination.py`（新增）、`scripts/build-exam-recite.mjs`（新增）、`src/data/exam-discrimination.source.json`（新增）、`public/data/exam-recite.json`（新增）、`article/英语真题Word/`（用户提供的真题源）、`src/lib/recite.ts`、`src/lib/router.ts`、`src/components/pages/RecitePage.tsx`、`scripts/build-content.mjs`、`app/recite.css`、`package.json`、`package-lock.json`、`README.md`、`AGENTS.md`、`feature_list.json`、`progress.md`

## 2026-12-10 非谓语闯关：to do / doing 三类用法（feat-029）

- **用户需求**：从题库里看非谓语「只用 to do / 只用 doing / 两者都可」的情况，总结成文档，并做到网站游戏页；确认后选择「新增闯关小游戏」的呈现形式
- **内容梳理**：扫描 2774 道单选题，其中「非谓语」子类 303 道、含 to/doing 对照选项 171 道、解释里谈到不定式或动名词 332 道；按三类归纳 127 条，写成根目录《非谓语用法分类-to do与doing.md》，每条含词条、中文提示、规则、题库挖空例句与题号（只接 to 42 / 只接 doing 65 / 两者都可 20）
- **数据管线**：新增 `scripts/build-nonfinite.mjs`，解析三个一级章节的五列表格，按题号从 `practice.json` 取回正确选项填入「补全句」；缺列、题号不存在、同词跨类重复直接报错；接入 `npm run content` 生成 `public/data/nonfinite.json`，不改生成物
- **玩法**：路由 `#/recite/nonfinite`（view='nonfinite'），街机页模式卡与首页 3.5 横幅可达；`NonfiniteArena` 独立组件，一轮 12 题、三颗心、三选一判断，答对 900ms 自动下一题、答错留原地看规则与补全真题、扣完心结算；键盘 1-3 / 空格；进度存 `moread.nonfinite.v1`，答错过下一轮优先出现；另有可搜索的三类速查表
- **证据**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2，日志含「非谓语闯关 127 条」）；headless Chrome 实测标题与 42/65/20 计数、模式卡 1 个、开局 12 题与 3 选项、反馈含正确答案与补全句、localStorage 写入、空格到第 2/12 题、结算「本轮结束 · 67% · 连击 2」、速查表三组且搜 enjoy 命中 1 条、390px 无横向溢出、控制台零报错
- **本次改动文件**：`非谓语用法分类-to do与doing.md`（新增）、`scripts/build-nonfinite.mjs`（新增）、`src/components/NonfiniteArena.tsx`（新增）、`src/components/pages/RecitePage.tsx`、`src/components/pages/HomePage.tsx`、`src/lib/router.ts`、`src/lib/storage.ts`、`app/recite.css`、`package.json`、`README.md`、`AGENTS.md`、`feature_list.json`、`progress.md`

## 2026-12-09 词条收集册 + 复仇关（feat-028）

- **用户需求**：把上一版留的坑一起补上——词条收集册与复仇关入口
- **收集册**：新路由 `#/recite/book`。每条词块按答对次数分 0–3 档（`cardTier` = min(3, right)），语义场点亮 ≥80% 收徽章（`BADGE_RATIO`）；四册切换（动词短语 / 名词辨析 / 词汇辨析 / 固定搭配），点语义场展开卡片墙，金卡 = 已点亮、三点显示档位，未点亮为虚线灰卡
- **复仇关**：新路由 `#/recite/revenge`。池子 = `wrong > 0 && box === 0` 的词条（答对即升到 box 1 出池），按最近答错时间排序，一次最多 20 条；不扣心、不限时，答对 +5 金币，HUD 隐藏心与倒计时并显示「复仇关 · 不扣心」，结算改「清算结束 / 已清掉 / 池子剩余 / 还是没记住」，可「再清一轮」
- **接线**：`ReciteSession` 增加 `mode: 'arcade' | 'revenge'`（旧存档缺 mode 时按街机局处理，避免上一局存档失效）；setup 页新增两张模式入口卡（显示待清算条数与已点亮总数）；`lib/recite.ts` 新增 `revengePool / pickRevenge / poolSize / cardTier / groupProgress / catSummary`
- **证据**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；headless Chrome——入口显示「3 条等着你清算 / 已点亮 3 / 1264 条」；收集册四册读数 3/304、0/235、0/389、0/336，展开 break 组 8 张卡（3 张金卡）；复仇关列表 3 条、开局后无 hearts/无 timer、答对 +5 且侧栏「已清掉 1 条」；结算「清掉 1 条，复仇池还剩 2 条」；390px 收集册单列、无横向溢出；控制台零报错
- **本次改动文件**：`src/lib/recite.ts`、`src/components/pages/RecitePage.tsx`、`src/lib/router.ts`、`src/components/AppShell.tsx`、`app/recite.css`、`README.md`、`package.json`、`feature_list.json`、`progress.md`

## 2026-12-09 词块街机：背诵页（feat-027）

- **用户需求**：在现有站点上做一个背诵记忆页面，要求有互动性、游戏性、有趣不枯燥；经两轮提问定下「连击闯关 + 收集册长线 + 整局限时 + 三心扣血 + 错题复仇 + 间隔重复外壳」，第一版先做 SRS + 街机局 + 三心 + 金币，收集册与独立复仇关放下一版
- **数据管线**：新增 `scripts/build-recite.mjs`，把根目录《背诵清单-动词短语、词汇辨析与固定搭配.md》的四张主表解析成 `public/data/recite.json`——动词短语 / 名词辨析 / 固定搭配取「英文 | 释义 | 提示」出英→中四选一（干扰项优先同组、其次同类），词汇辨析取「辨析组 | 答案 | 辨析」出中→英（答案释义从辨析文本里抠，抠不到就退回挖空题面）；词形用不规则表 + 后缀归一把答案对回选项；任何一行列数或答案异常直接退出构建，非四选一的结构类条目跳过并打印条数。产物 1264 条 / 61 组：动词短语 304、名词辨析 235、词汇辨析 389、固定搭配 336
- **记忆调度**：`src/lib/recite.ts` 用箱式间隔重复（box 0–5 → 0/1/3/7/15/30 天），答对升一档、答错回零并立即到期（复仇池就是「提前到期」），组卷顺序为「到期 → 未背过 → 最早到期」，同语义场不连排；存储键 `moread.recite.v1`（逐条 box/due/right/wrong）、`moread.recite.session.v1`（进行中的一局）、`moread.recite.stats.v1`（金币 / 日历 / 累计 / 最大连击）
- **游戏循环**：一局 15 题、整局 3 分钟、三颗心；答错扣心、扣完结束，时间到按已答结算；连对 3 / 5 / 8 题金币 ×1.5 / ×2 / ×3，答错清零，金币只做展示不解锁数值；答对 780ms 自动跳下一题，答错留在原地看解析；键盘 1–4 选项、空格继续；每题作答即写 localStorage，刷新后 setup 出现「继续上一局」
- **界面**：独立页 `#/recite`（路由、顶栏、移动端 tabbar 都加了「背诵」），setup 有今日环形进度、四个分类卡（显示条数与到期数）、30 天热力条、规则三卡；play 有 HUD（题号 / 进度 / 心 / 倒计时 / 连击）、题卡（英→中大字号衬线、中→英题干）、四选项、对错反馈与解析；result 有正确率 / 最大连击 / 金币 / 错题数与复仇池回顾
- **统计**：`StatsPage` 新增「词块背诵」区块（背过词块、已掌握 box≥2、连续天数、金币、最近 30 天热力条），并把背诵数据计入 `hasData`；首页 3.1 背题横幅换成 3.3 词块街机入口
- **证据**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；headless Chrome 实测——4 个分类卡、开局 03:00、答对 +10 且三心不掉、连对 4 题累计 45 金币并显示「连击 4 ×1.5」、刷新出现「继续上一局：第 4/15 题 剩 02:55」并成功续局、结算「答对 4 题 / 最大连击 4 / 今天累计 4 条」、三个 localStorage 键写入、学习数据页读数 4 / 0 / 1 / 45、390px 无横向溢出、控制台零报错
- **本次改动文件**：`scripts/build-recite.mjs`（新增）、`src/lib/recite.ts`（新增）、`src/components/pages/RecitePage.tsx`（新增）、`app/recite.css`（新增）、`src/lib/storage.ts`、`src/lib/router.ts`、`src/components/AppShell.tsx`、`src/components/Header.tsx`、`src/components/MobileTabBar.tsx`、`src/components/pages/HomePage.tsx`、`src/components/pages/StatsPage.tsx`、`app/layout.tsx`、`package.json`、`README.md`、`feature_list.json`、`progress.md`

## 2026-12-09 单选背诵清单：动词短语 + 名词辨析 + 词汇辨析 + 固定搭配

- **用户需求**：把单选里「动词短语辨析」涉及的动词短语、「名词辨析」涉及的辨析、「词汇辨析」涉及的全部辨析词，以及「固定搭配」题型涉及的搭配，整理成一份分门别类的 md，供单独背诵（固定搭配、词汇辨析为追加需求）
- **产出**：根目录 `背诵清单-动词短语、词汇辨析与固定搭配.md`（不属于站点内容，`article/` 未改动，内容管线不受影响）
  - 一、动词短语：按 30 个核心动词分组（break / bring / call / carry / catch / come / count / cut / do / drop-fall / figure-fit-grow / get / give / go / hand-hang-hear / hold / keep / lay / leave-let / look / make / pass-pay-pick / pull-put / result-lead-lie / run-seek-set / stand-take / throw-turn / wear-work + 高频固定搭配），末尾附「形近陷阱对照表」与「三条通用规则（代词位置 / doing 还是 to do / 及物动词不加介词）」
  - 二、名词辨析：按 12 个语义场分组（钱款收入、商业职场、竞赛文娱、地点空间、痕迹线索、抽象性质、缺陷错误、变化进程、数量份额、身份陪伴、零散实体、易混动词辨析）
  - 三、词汇辨析：435 题按语义场分 14 组——感知言语 / 认知心理 / 位移与身体动作 / 数量增减 / 过程因果 / 态度请求 / 损益处置 / 其他动词 / 形容词性质 / 形容词情感（含 -ed/-ing）/ 副词与连接词 / 名词补遗 / 词形结构 / 零散补遗，共 399 组，每组列四个候选、答案、一句话区别
  - 四、固定搭配：按结构六层（动词＋介词 / 动词＋名词 / 名词＋介词 / 形容词＋介词 / 介词短语 / 习语与句型），498 题覆盖约 330 条
  - 五、附：易错名词的数与所有格（furniture / clothing / hair / room / phenomenon / a year or two's 等）
- **取数方式**：`public/data/practice.json` 按 `sub` 取题（动词短语 190、词汇辨析 546、固定搭配 498），名词部分再用 `public/dict/words/*.json` 的 ECDICT 词性标注筛选选项全为名词的题，人工剔除误判（notice / mend / wrap / burst 等实为动词、形容词题）；剩余 435 道词汇辨析逐条读过解析后按语义归类
- **证据**：脚本比对答案短语覆盖率，动词短语仅剩屈折变体（broke down → break down）与 3 道非短语误标题（15-108 watch sb doing、16-112 语序、10-034 jogging 辨析）；词汇辨析按答案词形归一化比对，仅 2 道疑难项（13-089 safety 选项印刷疏漏、12-070 upset stomach 属搭配）未单列；md 表格列数校验全部一致、三章无重复组；固定搭配章节标注了「原答案字母有误、以解析为准」的约 20 题

## 2026-11-21 阅读与完型自动计时（feat-026）

- **用户需求**：阅读进来自动计时，上一篇 / 下一篇不退出阅读就要继续计时，只有退出阅读才弹计时框说明本次耗时并自动清零、下次重开；完型进来自动计时，没做完就退出要在弹框里说明题没做完且退出后不再继续计时，完型一次一篇，答完后自动推送（自动交卷到结果页）
- **全局会话计时**：`AppProvider` 用 `StudySession` 替换原来的手动计时器（`TimerState` / 倒计时 / 暂停 / 悬浮卡全部移除）。`startSession(kind, meta)` 开表、`syncSession` 同步完型已答进度、`endSession` 结算并产出 `sessionRecap`；页面切到后台时把计时挂起（`startedAt=null`），回来继续，挂机时间不计入
- **阅读**：`ReaderPage` 挂载即 `startSession('reading')`；路由换篇时同一会话继续走、`passages` 累加（同一篇重复进入不重置）；卸载时才 `endSession()`，停留 ≥3 秒才弹结算框，避免误点弹出。顶栏原「计时」按钮改为实时胶囊（`SessionClock`，每秒局部刷新，不带动整页重渲染），侧栏「数据」页显示「本次阅读」
- **完型**：进入 `quiz` 即开表，换篇视为新的一局（重置为 00:00）；「题库」返回、浏览器返回、切到别的页面都会 `endSession({ completed:false })`，弹框标题「本篇没做完」并说明计时已停止、已答 X / Y 空；手动交卷与自动交卷走 `silent` 结算，时间只在结果页「本次用时」展示
- **答完自动交卷**：本次作答亲手填满最后一个空后 900ms 自动 `finish(true)` 跳到结果页并 toast「全部答完，已自动交卷」；重进已答完的篇不会闪退，仍可通读复盘
- **清理**：删除 `src/components/reader/Timer.tsx`（手动计时弹窗 + 悬浮卡）与 `app/reader.css` 中 224 行 `.timer-*` 样式；`KEYS.timer` 仅保留用于导出 / 清理旧数据
- **证据**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（120 篇 / 588 题、完型 65 篇 / 1065 空，导出 2/2）；headless Chrome 18 项断言全 PASS——阅读 2.2s 后 00:03、下一篇 00:03→00:05 不清零、侧栏「本次阅读」00:05、退出到文章库弹「本次阅读结束 · 00:05 / 连续阅读 2 篇」、关闭后重进从 00:01 开始；完型进入 00:02→00:04、答 1 空后返回题库弹「本篇没做完 · 00:04 / 已答 1 / 10 空 / 题没做完就退出」，1.8s 后读数不变且页面无 `.practice-clock`、重进 00:00、连答 10 空后 900ms 自动进结果页显示「本次用时 00:03」、交卷与离开结果页均不再弹结算框；390px 阅读器与完型页 `scrollWidth === innerWidth` 且计时胶囊可见；停留不足 3 秒不弹结算、地址栏切篇也不清零
- **提交与推送**：`f1e7728` feat-026，已推送 `34aa250..f1e7728  main -> main`（本会话可用代理为 `127.0.0.1:7897` + `http.sslBackend=openssl`；`$HTTPS_PROXY` 指向的 50231 端口返回 502）
- **本次改动文件**：`src/state/AppProvider.tsx`、`src/lib/types.ts`、`src/lib/cloze.ts`、`src/lib/storage.ts`、`src/components/AppShell.tsx`、`src/components/SessionClock.tsx`（新增）、`src/components/SessionRecap.tsx`（新增）、`src/components/pages/ReaderPage.tsx`、`src/components/pages/ClozePage.tsx`、`src/components/reader/ReaderBar.tsx`、`src/components/reader/ReaderRail.tsx`、`app/reader.css`、`app/pages.css`、`README.md`、`package.json`、`feature_list.json`、`progress.md`、`session-handoff.md`；删除 `src/components/reader/Timer.tsx`

## 2026-11-20 网站 3.1：单选背题模式（feat-025）

- **用户需求**：新增背题功能覆盖单选与完型，版本升到 3.1.1，验证完直接提交。**同日用户反馈调整**：完型不要背题功能；单选背题改成**直接显示答案**，不再手动点「记住了 / 没记住」。最终按调整后的形态收口
- **单选背题**：`PracticePage` 加 `drill` 状态与「做题 / 背题」模式块。背题时**进入即显示**四个选项（正确项绿色高亮、其余淡化）、正确答案、考点标签与中文解析，逐题过一遍；删掉了原版的「想好了？翻开答案」按钮与两个自评按钮，也删掉了遮盖逻辑
- **完型背题全部撤销**：顶部「背题」开关、`drill` 状态、答案填充渲染（`.cloze-inline.recite`）、逐空自评面板（`reciteCard`）、空号一览的绿/红着色、题库卡片的背题进度标识、题库页的背题本入口全部删除，完型回到改动前的样子
- **背题本整体移除**：`RecitePage.tsx`、`src/lib/recite.ts`、`#/recite` 路由、`storage.ts` 的 `recite` key、Header 导航的「背题本」项、首页 3.1 横幅（改为指向 `#/practice`）全部删掉；`PracticeSource` 的 `unknown` 分支与 `PracticeResume` 的 `seen` 字段也一并清掉
- **存档隔离保留**：背题 `recite:<大类>:<细分>` 与做题 `pool:<大类>:<细分>` 各占一槽，互不覆盖；`answeredCount` 在背题模式按 `cursor + 1` 计（翻到第几题就是进度）
- **背题结果页**：背题没有作答与判分，单独给一张「背题完成」卡（「过完 N 题」+「再背一组 / 返回」），不再显示正确率与错题回顾
- **证据**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（静态导出 2/2）；headless Chrome 实测单选：切背题后主按钮变「开始背题（2774 题）」、进入即显示 4 个选项且正确项 `Dcame` 高亮、其余 3 个淡化、显示「正确答案 D」+中文解析+考点标签（两个态 / 时态），`recite-open-btn` 与 `recite-actions` 按钮数均为 0；翻到第 3 题答案依然常驻、存档 `cursor=2` / `mode=recite` / key 为 `recite:全部:全部`；答题卡标题「背题进度（2774 题）」；最后一题点「背完这组」进入「背题完成」页显示「过完 2774 题」+「再背一组 / 返回」、无误题回顾、存档已清空；完型 `#/cloze/b01` 顶部按钮回到「题库 / 答题卡 / 交卷」三项、侧栏标题「答题」、正文空格仍为题号、`.cloze-inline.recite` 与 `.cloze-card-recite` 计数均为 0；`#/recite` 路由返回 404 页、Header 导航回到 6 项、首页横幅文案改为「背题模式上线：单选题直接看答案与解析」且按钮指向 `#/practice`；移动端 390px 下练习设置 / 背题卡 / 完型页 `scrollWidth === clientWidth`；同时开做题与背题两个卷时存档并存 `pool:全部:全部` 与 `recite:全部:全部`
- **本次改动文件**：`src/components/pages/PracticePage.tsx`、`src/components/pages/ClozePage.tsx`、`src/components/pages/HomePage.tsx`、`src/components/Header.tsx`、`src/components/AppShell.tsx`、`src/lib/practice.ts`、`src/lib/router.ts`、`src/lib/storage.ts`、`app/pages.css`、`README.md`、`feature_list.json`、`progress.md`、`session-handoff.md`；删除 `src/components/pages/RecitePage.tsx`、`src/lib/recite.ts`

## 2026-11-19 移动端整句选区工具条避让（feat-023）

- **用户反馈**：滑词翻译正常，但移动端划句子做标记时浏览器弹出的「复制」气泡盖住了高亮/批注工具条
- **做法**：`SelectionTools` 按选区是否为单词加 `sel-toolbar-sentence`，定位改走 CSS 变量；`reader.css` 在文章正文及子节点加 `-webkit-touch-callout: none`（iOS 长按气泡），并在 `(hover: none) and (pointer: coarse)` 下把整句工具条固定到底栏上方、水平居中（Android 复制气泡无法用 CSS 屏蔽，改从位置上避开）；`ArticleBody` 只在 coarse pointer 下拦 `contextmenu`，桌面右键菜单不受影响
- **边界**：单词选区不加深色句选类，仍在手指选区上方原位；练习页题干的 `SelectionBar` 仍用行内 `top/left`，不受 CSS 变量化影响
- **证据**：headless Chrome 移动仿真 360×732：选句工具条 bottom=72px、top=625px，点色块成功落 1 个 `.ann`；选单词工具条 top=270px 且无 `sel-toolbar-sentence`；`contextmenu` defaultPrevented=true。桌面 1280 宽选句工具条 top=326px、右键 defaultPrevented=false；练习页题干条 top=169px；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）
- **本次改动文件**：`src/components/reader/SelectionTools.tsx`、`src/components/reader/ArticleBody.tsx`、`app/reader.css`、`feature_list.json`、`progress.md`

## 2026-11-19 网站 3.0：完型填空上线（feat-024）

- **题目提取**：新增 `scripts/extract-cloze-pdf.py`，把 `article/完型/` 的 3 份 PDF 还原成 markdown——按「第（N）篇」切分、把散落的数字行/`__N__`/`N ______` 统一成 `___N___`、合并被换行拆断的句子与 `life-\nsaving` 这类连字符、按出现顺序把 A-D 选项对回题号（PDF 里有编号重复与错位）。40 篇中 35 篇有完整选项，第 22/23/37/38/40 篇 PDF 本身没有选项，未收录；3 处原文缺空格/编号笔误（第 3 篇缺第 3 空、第 15 篇把 11 写成 2、第 20 篇漏下划线）在脚本里定点修补
- **题库规模**：`完形填空_题目提取.md` 基础 30 篇 + PDF 提取的进阶 35 篇 = **65 篇 / 1065 空**；每空都补了 A-D 答案与中文解析，解析写成 `src/data/answers/cloze-*.json`（11 个文件），中文小标题写进 `src/data/cloze-meta.ts`
- **内容管线**：新增 `scripts/build-cloze.mjs`，读两份 md 与 `answers/cloze*.json`，重排不连续题号（第 18 篇原文 21-35 → 1-15）、把 PDF 里的 `/` 选项显示成「（不填）」、自动从正文截取含答案的「原句」，生成 `public/data/cloze.json`；`npm run content` 已串上这一步
- **前端**：新增 `#/cloze` 题库页与 `#/cloze/:id` 作答页——正文里空格做成编号胶囊（点胶囊跳到小题）、逐空 2×2 选项、选中即判定并显示中文解析与原句、答题卡弹层（绿对/红错/金框当前）、交卷结果页只列错题、可重做本篇；作答实时写 `moread.cloze.v1`，重新打开同一篇带着上次答案继续
- **入口与版本**：Header 与移动端底栏新增「完型」（移动端顺序为 首页 / 文库 / 完型 / 单选 / 语法 / 数据），首页 hero 下新增 3.0 横幅，`package.json` 升到 `3.0.0`
- **作答布局（用户反馈改版）**：桌面端把答题区挪到正文右侧的固定面板（当前空选项 + 空号一览 + 上一空/下一空），移动端改为点正文空格从底部弹层作答，取消原来的长列表滚动；弹层锁背景滚动、Esc/遮罩/X 关闭
- **全文翻译（用户反馈新增）**：新增 `src/data/translations-cloze*.json`（65 篇 / 245 段，空格按正确答案译出、不跳过），「全文翻译」抽屉里英文行用正确答案补全并标绿、下方给逐段中文；桌面端右侧滑出、移动端底部弹出
- **划线批注与划词翻译（用户反馈新增）**：复用阅读器的 `SelectionToolbar` / `NoteModal` / `SelectionAnalysisModal`，选中正文可四色高亮、写批注、翻译、复制；批注存 `moread.annotations.v1`，`articleId = cloze:<篇 id>`；偏移以整段文本为坐标系、空格按 `___N___` 宽度计（答案变了偏移不变），选区文本先把空格按正确答案补全再送翻译
- **批注侧栏（用户反馈补充）**：正文右上角新增「批注（N）」，从右侧滑出本篇全部划线（移动端底部弹出），每条显示高亮色、被标注原句、笔记、段号与时间，支持编辑（复用 NoteModal）、定位回原文、删除；空态给出选中即标注的提示
- **一个踩坑**：选区跨 `.w` 词 span 与空格胶囊，`commonAncestorContainer` 常常不是段落本身；改为「找包含选区起点的 `.cloze-para`」；另外一条高亮被空格切成多段时会重复画小圆点，改为只在标注真实结尾输出一次，并把圆点改成 8px 命中区 + 负外边距，既不占字宽也点得到
- **一个交互坑**：点卡片后先 `setPaper` 再改 hash，路由副作用会用旧 `passageId` 把页面打回题库；改成用 `enteredRef` 记住已进入的篇目、路由副作用只负责「直链进入」与「回题库」两种情况
- **证据**：`npm run content` 完型 65 篇 / 1065 空 / 含解析 1065 空 / 含全文翻译 65 篇、无警告；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；headless Chrome 实测题库 65 张卡片、chips「全部 65 篇 / 1065 空 / 基础 30 篇 / 450 空 / 进阶 35 篇 / 615 空」；b01 有 10 个内联空格与 10 道小题，选 D 即时判对、胶囊变绿、`moread.cloze.v1` 写入、刷新后恢复；答满 10 空出现「查看结果」→ 4/10 · 40% + 6 条错题回顾，题库卡片变「已完成 · 40%」；直链 `#/cloze/j17` 进入 20 空篇、答题卡 20 格、点第 5 格跳第 5 空；交卷显示「未答 10 空」，重做后已答标记清零；390px 视口题库页与答题页 `scrollWidth === clientWidth`，底部 6 个 tab；改版后复测：桌面 744+356 双栏、右侧面板点第 3 个空格即切到第 3 空、选 B 判对并出解析、空号格变绿；移动端右侧面板隐藏、底部进度条常驻、点空格弹出选项（4 项）、选 A 判对、下一空留在弹层、关闭后胶囊显示 A、`body.overflow=hidden`；全文翻译抽屉桌面 3 段 / 10 个补全词、无 `___` 残留，移动端 6 段、无横向溢出；划线批次复测：三击选中段落后工具条出现（4 色）、点黄色生成 4 段 `mark.ann`、`moread.annotations.v1` 写入 `cloze:b01/0/0-336/yellow`、刷新后标注仍在、点圆点打开批注弹窗、选中第二段点翻译弹出「翻译与句法提示」且正文为按答案补全的 `pay attention to it`；移动端工具条出现在底栏上方，标黄成功、无横向溢出
- **本次改动文件**：`scripts/extract-cloze-pdf.py`（新增）、`scripts/build-cloze.mjs`（新增）、`article/完型/完型填空_PDF提取.md`（生成）、`article/完型/完形填空_题目提取.md`（补 1 处缺失空格）、`src/data/answers/cloze-*.json`（新增 11 个）、`src/data/cloze-meta.ts`（新增）、`src/lib/cloze.ts`（新增）、`src/lib/types.ts`、`src/lib/router.ts`、`src/lib/storage.ts`、`src/components/pages/ClozePage.tsx`（新增）、`src/components/AppShell.tsx`、`src/components/Header.tsx`、`src/components/MobileTabBar.tsx`、`src/components/pages/HomePage.tsx`、`app/pages.css`、`app/globals.css`、`package.json`、`README.md`、`AGENTS.md`、`feature_list.json`

## 2026-11-19 五大语法分区全面更新与内容目录重组（feat-022）

- **用户更新**：5 个语法框架 md 全部重写，内容量约 2.4 倍——两个态 10239、三大从句 7494、四个重点 23321、五大句型 11735、六大词性 15951 字符（合计约 6.9 万字，此前约 2.9 万字）；新增主谓一致、虚拟语气、非谓语、倒装、反义疑问、感叹、强调、祈使等大量内容，`六大词性` 新增「介词」「连词」两个考点
- **同时发生的目录重组**：`article/` 拆成 `阅读/`（10 个分类文件）、`单选/`（原单选源）与 `完型/`（3 份 PDF + 提取的 md），另有一份高频词组 PDF
- **发现的阻塞**：`build-content.mjs` 只扫 `article/` 顶层（此时已无 md，会静默生成 0 篇），`build-practice.mjs` 仍指向已移动的单选源（会 ENOENT 抛错）；GitHub Actions 跑的正是 `npm run build`，直接推送会导致部署失败、语法更新也上不了线
- **管线适配**：`build-content.mjs` 改为递归扫描 `article/`，跳过 `语法框架` / `单选` / `完型` 三个目录，`file` 字段仍取纯文件名；`build-practice.mjs` 单选源支持 `article/单选/` 与顶层两个候选路径，都找不到时警告并保留现有 `practice.json`，不再让构建崩溃
- **渲染增强**：`grammar-md.ts` 支持标准分割线 `---` / `***` / `___` → `<hr/>`（`五大句型` 的「完全倒装 / 部分倒装」之间有一条）；`pages.css` 补 `.grammar-content hr` 虚线样式
- **核对结果**：`articles.generated.json` 与 `practice.json` 除 `generatedAt` 外与 HEAD **完全一致**（10 个阅读文件与单选源 sha1 逐一比对均与旧文件相同，只是移动位置），网站文章库与题库不受影响
- **证据**：`npm run content` 120 篇 / 588 题 / 32568 词 + 2774 单选 + 语法 5 分区（130 / 176 / 273 / 185 / 312 行）；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；headless Chrome `#/grammar` 无错误页，DOM 含 5 个分区标题、16 张表格、1 条 `<hr>`、1 个 callout、38 处彩色 span；五个分区「源 md ↔ 渲染可见文字」逐一比对全部一致；1440 宽截图确认 `两个态` / `五大句型` / `四个重点` 的标题层级、表格与列表排版正常
- **本次改动文件**：`article/语法框架/*.md`（5 个，用户改动）、`article/` 目录重组（用户改动）、`scripts/build-content.mjs`、`scripts/build-practice.mjs`、`src/lib/grammar-md.ts`、`app/pages.css`、`src/data/grammar.generated.json`（生成）、`README.md`、`AGENTS.md`、`feature_list.json`、`progress.md`、`session-handoff.md`

## 2026-11-14 同步六大词性语法知识点更新（feat-021）

- **用户更新**：`article/语法框架/六大词性.md` 重新导出，从 212 行 / 8532 字变成 1 行 / 13763 字；新增名词复数变化口诀与不可数名词具体化、人称代词五行六列表格、比较级变化规则、数词 / 冠词 / 情态动词的大量补充，并出现 `color:rgb(38, 38, 38)` 形式的颜色标注
- **问题**：整篇压成一行会让按行解析的渲染器把 1.3 万字塞进单个 `<p>`，标题、表格、彩色标注全丢；`rgb()` 颜色也不被 `fontToSpan` 识别
- **做法**：源文件保持用户导出的原样，改造内容管线而不是手改 md
  - `scripts/build-grammar.mjs` 新增 `restoreFlattenedMarkdown`：只在「单个超长非空行 + ≥2 个内联标题或内联表格」时启用；把 `| |` 交界拆成表格行、用标签栈保护 `<font>` / `<u>` 内部空格、按两个以上空格还段落、把 `# XX考点` 与正文分离；表格 10 行连续拼接（否则渲染器收不成表）；末尾用「去空白后逐字比对」做保真校验，不一致直接中止生成
  - `src/lib/grammar-md.ts` 的 `fontToSpan` 支持 `#hex` 与 `rgb()`；`#262626` / `rgb(38,38,38)` / `rgb(15,17,21)` / 纯白视为笔记默认色，去掉后跟随站点主题（夜间模式不会黑字）；跳过只剩空标记的段落
- **结果**：六大词性 224 行 / 13763 字，6 个考点标题、1 张 10 行表格、27 处彩色标注、0 空段落；源 md ↔ 生成内容 ↔ 渲染可见文字一致；另 4 个分区内容与行数完全未变（97 / 152 / 234 / 56）
- **证据**：`npm run content` 120 篇 / 588 题 / 32568 词、2774 单选、语法 5 分区（06 标注「已还原压平导出」）；`npx tsc --noEmit` exit 0；`npm run build` exit 0（静态导出 2/2）；headless Chrome 实测 `#/grammar` DOM 含 6 个考点标题、新增口诀「妻子持刀去宰狼」与「情态动词加have done表虚拟语气」、6 张表格、31 处彩色 span、无错误页；1440 宽截图确认标题分层、分段、下划线、彩色标注与表格表头正常
- **本次改动文件**：`scripts/build-grammar.mjs`、`src/lib/grammar-md.ts`、`src/data/grammar.generated.json`（生成）、`feature_list.json`、`progress.md`、`session-handoff.md`；`article/语法框架/六大词性.md` 为用户改动，原样保留
- **提交卫生**：`public/data/practice.json` 与 `src/data/articles.generated.json` 只有 `generatedAt` 时间戳变化，已还原，不纳入提交

## 2026-11-13 补齐 29 条元数据并重拍全部界面截图（feat-020）

- **发现的问题**：重拍文库截图时，第二排卡片仍显示 `Passage 5` / `Passage 6` 这类首句回退标题；全站 120 篇里只有 91 篇有 `ARTICLE_META`
- **元数据补齐**：`src/data/article-meta.ts` 补 29 条（kepu-11~17、shehui-13~21、lishi-03~12、jingli-12、yingyong-03/04），每条含英文标题、中文副标题、2~3 个标签与一句话摘要；现在 120 篇一一对应，missing 0 / extra 0
- **重拍截图**：用 `out/` 静态产物 + headless Chromium 重拍 6 张，替换 `assets/readme/` 下原 5 张，新增 `shot-practice-resumes.png`
  - 桌面 5 张 1440×900：首页 / 阅读器 / 文章库 / 练习答题卡 / 练习存档面板
  - 移动端 1 张 390×844：练习答题卡
  - 练习图按真实答题造出绿对 / 红错 / 金框标记三种题号状态，呼应 README 的答题卡与存档说明
- **可见差异**：首页总词数由旧的 `32,558` 更新为 `32,568`；文库第二排变成 `Should Obesity Be Called a Disease?` / `The Harm of Second-hand Smoke` 及中文摘要
- **README**：界面速览引用新图，新增「未完成的练习」存档图与说明，桌面 / 移动端答题卡 alt 补上颜色图例
- **证据**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（静态导出 2/2）；6 张图尺寸与引用路径逐一核对
- **本次改动文件**：`src/data/article-meta.ts`、`README.md`、`assets/readme/*.png`（5 张替换 + 1 张新增）、`feature_list.json`

## 2026-11-13 补齐 17 篇旧文章译文与解析（feat-019）

- **范围**：冲刺训练2 拆分产生的 `kepu-11` ~ `kepu-17`、`shehui-13` ~ `shehui-21`、`jingli-12`，共 17 篇 / 89 段 / 84 题
- **译文**：新增 `src/data/translations-part15.json`，按 block 索引逐段对应，含列表型文章的 5 条建议
- **解析**：新增 `src/data/answers/legacy-11-21.json`，`answer` 沿用源文件（校验 84 题答案与原文完全一致），补写中文 `explanation` 与英文 `evidence`
- **覆盖结果**：全站 120 篇全部有译文、582 个正文块全部有 `translation`、588 题全部有 `answer` / `explanation` / `evidence`
- **原文依据补齐**：21 道旧题（kepu-01/03/05/08/09、shehui-01/02/04/06/08/09/10、chongci-06/07/10/11/12、lishi-02、jingli-04、yingyong-04）按各文件原有排版逐行插入 `evidence`，10 个文件合计 21 行 diff，无整体重排
- **证据**：`npm run content` 120 篇 / 588 题 / 32568 词，含答案 588 题、含译文 120 篇，无警告；校验缺失块 0、缺失解析 0、缺失依据 0，21 条新依据均可在正文定位；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）
- **本次改动文件**：`src/data/translations-part15.json`（新增）、`src/data/answers/legacy-11-21.json`（新增）、`src/data/answers/chongci-01-08.json`、`chongci-09-13.json`、`lishi-shehui-01-02.json`、`shehui-03-06.json`、`shehui-07-10.json`、`jingli-04-06.json`、`kepu-01-03.json`、`kepu-04-06.json`、`kepu-07-10.json`、`yingyong-03-04.json`、`feature_list.json`

## 2026-11-13 新增 40 篇内容收尾：答案、解析、译文与元数据（feat-018）

- **答案与解析**：新增 `src/data/answers/read-01-20.json`、`read-21-40.json`，覆盖 read-01 ~ read-40 共 200 题，每题含 `answer`、中文 `explanation` 与英文 `evidence`
- **译文**：新增 `src/data/translations-part13.json`、`translations-part14.json`，按 block 索引覆盖 40 篇 / 172 段，与源文段落一一对应
- **文库元数据**：`article-meta.ts` 新增 40 条 `ARTICLE_META`，补齐英文标题、中文副标题、标签与一句话摘要，文库不再使用首句回退标题
- **源文件修复（影响题目与段落）**：清掉 9 处被并进选项行尾的 `## Exercise N` 分节标记（read-04/08/12/16/20/24/28/32/36）；合并 7 处被空行截断的句子（read-03/04/05/18/19/26/33）；补全 read-05 两处右边界截词与 read-11 首句缺失的谓语
- **证据**：`npm run content` 生成 120 篇 / 588 题 / 32568 词，含答案 588 题、含译文 103 篇，无警告；校验 588 题 answer 与 explanation 均非空、read-01~40 的 172 个正文块全部有译文、无 `## Exercise` 残留；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）
- **本次改动文件**：`src/data/answers/read-01-20.json`（新增）、`src/data/answers/read-21-40.json`（新增）、`src/data/translations-part13.json`（新增）、`src/data/translations-part14.json`（新增）、`src/data/article-meta.ts`、`article/*.md`（7 个分类文件的断句与标记清理）、`feature_list.json`

## 2026-11-13 练习支持多份未完成记录（feat-017）

- **问题**：续答只有一条 `practice.resume.v1`，换分类开新卷会把上一条覆盖掉，之前的速度全废
- **存档改多槽**：换成 `moread.practice.resumes.v2`，key 为 `pool:大类:细分` / `wrong` / `marked`，每份卷各存 `ids / picks / marks / label / source / cursor / updatedAt`；`savePracticeResume` 按 `updatedAt` 淘汰，最多留 20 份
- **新增 API**：`practiceResumeKey` / `getPracticeResumes` / `getPracticeResume(key)` / `clearPracticeResume(key)` / `clearAllPracticeResumes` / `answeredCount`；`PracticeResume` 增加 `key` 与 `cursor`（续答回到上次停留的题，不再只回到最后答过的那道）
- **设置页**：单张「上次练习」卡片换成「未完成的练习」列表——每行显示标签、已答 / 总数、相对时间（刚刚 / N 分钟前 / 昨天 / N 天前），右侧「继续」与删除图标；面板右上「清空全部」，超过 4 条时底部「展开全部（N）」/「收起」
- **开始区**：当前考点已有记录时，主按钮变「继续练习（已答 N / M）」，旁边给「重新开始（N 题）」，提示文案说明重新开始会覆盖这个考点的记录
- **兼容**：首次读取时把旧的 `practice.resume.v1` 迁成 `legacy:<时间戳>` 槽并清掉 v1，历史进度不丢
- **证据**：headless 实测两大考点各答几题后两槽共存、列表两行；继续后回到第 3 题且已答 2；完成练习只清当前槽；重新开始覆盖同一 key（0 picks、ids=2774）；5 条记录默认展示 4 行 + 展开全部；旧 v1 迁移为 legacy 槽且 v1 被删除；1280 / 390 截图确认行内不折行、按钮不溢出；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）
- **本次改动文件**：`src/components/pages/PracticePage.tsx`、`src/lib/practice.ts`、`src/lib/storage.ts`、`app/pages.css`、`feature_list.json`

## 2026-11-13 练习标记本、切题回顶与题干点词查义（feat-016）

- **标记落成真正的本子**：`storage.ts` 新增 `moread.practice.mark.v1`，`types.ts` 新增 `PracticeMarkEntry`；`lib/practice` 提供 `getMarkBook/getMarkedIds/markQuestion/removeMark/toggleMarkQuestion/clearMarkBook`
- **标记不再随练习消失**：`PracticePage` 的 `marks` 从局部 state 改为读标记本（`markVersion` 驱动刷新），点标记即写盘；旧续答存档里的 `marks` 在恢复时自动补写进标记本，`PracticeResume.source` 扩展为 `pool | wrong | marked`
- **标记本页面**：新路由 `#/practice/marked`（`router.ts` 的 `tab` 扩为 `wrong | marked`），设置页在「错题本」右侧新增「标记本（N）」入口；页面复用错题本版式，卡片带金色左边框与「标记于 11/13 13:19」，支持取消标记、清空、重做标记题（按标记时间出卷）
- **切题回到顶部**：`cursor` 或阶段变化时 `window.scrollTo({ top: 0 })`，上一题、下一题、答题卡跳转都会回到顶部，同时关掉可能残留的词典卡；对 `prefers-reduced-motion` 用户降级为瞬时滚动
- **题干点词查义**：新增 `src/components/WordText.tsx`（把英文切成可点词 span，复用阅读器 `.w` 悬停样式），单选题干改用它渲染，点词弹出同一个 `WordPopover`
- **题干划词翻译**：新增 `src/components/SelectionBar.tsx`（复用 `.sel-toolbar` 样式，只保留「翻译」与「复制」），题干 `mouseup`/`touchend` 捕获选区，选中多个词才出工具条、单选一个词仍走点词查义；点「翻译」打开阅读器同款 `SelectionAnalysisModal`（参考译文 + 重点词汇 + 句法提示），点别处或 Esc 收起；题干上方提示改为「点词查义 · 选中可翻译」
- **头部布局**：`.practice-head` 左列改为可收缩（`flex: 1 1 auto; min-width: 0`）、`.practice-head-actions` 不收缩，三个入口在 1280 与 390 两档都不换行
- **证据**：headless 实测点标记后 `moread.practice.mark.v1` 写入 `danxuan-01-001`；重载 `#/practice/marked` 渲染「标记本」1 条并带金色左边框；「重做标记题」得到「标记题重做」2 题卷；取消标记后列表转空态且 store 变 `{}`；900×520 窗口滚到 273px 点「下一题」后 `scrollY=0`；点第 4 个可点词弹出 the 的词典卡；选中 `good chance the child` 出工具条、点「翻译」弹出「翻译与句法提示」（参考译文「孩子很有可能」、重点词汇 chance/child），只选一个词不出工具条，点外部自动收起；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）
- **本次改动文件**：`src/components/pages/PracticePage.tsx`、`src/components/WordText.tsx`（新增）、`src/components/SelectionBar.tsx`（新增）、`src/lib/practice.ts`、`src/lib/router.ts`、`src/lib/storage.ts`、`src/lib/types.ts`、`app/pages.css`、`feature_list.json`

## 2026-11-13 动效审计与五处交互补齐（feat-015）

- **审计口径**：按「频率 → 目的 → 时长 → 是否妨碍功能」四道门槛筛，候选先淘汰再落地；全站只留 5 处，题目切换、文章库筛选重排、首页数字滚动、路由切换一律不动
- **练习即时判定**：判定解析块以 `practice-reveal-in` 200ms `--ease` 从 `translateY(4px)` 落位；对错图标 `practice-state-in` 140ms 从 `scale(0.8)` 起跳（不用 0）
- **交卷结果页**：成绩卡 `practice-score-in` 280ms（新增 `--dur-slow`）；错题回顾按 60/100/140/180/220/260ms 递进，只作用于 `.practice-review-list.result`，错题本整页列表保持静态
- **生词卡展开**：释义文本固定渲染 6 行，用 `max-height: calc(2 * 1.7em) → calc(6 * 1.7em)` 过渡裁切，替代原来的 `slice(0, open ? 6 : 2)` 行数跳变
- **Toast 退场**：`ToastItem` 增加 `closing`，`dismissToast` 先打标记、180ms 后再摘节点；`.toast` 入场改用 `@starting-style`，退场走 `.closing`，同一条边进出；自动消失从 3200ms 调整为 3000ms + 180ms 过渡
- **证据**：headless 实测 reveal 200ms / stateIcon 140ms / scoreCard 280ms / 回顾首项 delay 60ms / 生词卡 40.8px→122.4px / toast 入场 opacity 0.69 中间态、3050ms 带 closing、3550ms 已移除，pageerrors none；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）
- **本次改动文件**：`app/globals.css`、`app/pages.css`、`app/reader.css`、`src/state/AppProvider.tsx`、`src/components/ToastStack.tsx`、`src/components/pages/PracticePage.tsx`、`src/components/pages/VocabPage.tsx`

## 2026-11-13 单选练习全量出题、续答与答题卡弹层；README 改造（feat-014）

- **删除题量选择**：设置页只保留考点大类 / 细分考点 / 顺序，开始练习直接出当前考点全部题目（全池 2774 题可用）
- **进度续答**：新增 `practice.resume.v1`（试卷题目顺序、作答、标记实时写盘）；重新进入 `#/practice` 自动恢复，光标落在最后答过的那道题上，已答统计与标记一并恢复；「完成练习」或存档题目失效时清除；退出练习不再弹确认框
- **答题卡底部弹层**：移除页面常驻答题卡，导航栏中间新增「答题卡」按钮，底部弹出面板（遮罩点击 / Esc / 收起按钮关闭，`safe-area-inset-bottom` 适配，打开时锁背景滚动），点题号跳题并关闭
- **README 改造**：新增 `assets/readme/hero.svg`（纸感 + 行线 + 精读印章视觉，含在线入口文案）与 5 张真实界面截图；重排阅读顺序（hero → 界面速览 → 它是什么 → 功能 → 快速开始 → 添加文章 → 部署 → 目录结构 → 说明）；部署地址 `https://cheshiping.github.io/English-practicing/` 写入正文
- **部署**：git remote 由 `CheShiping/English-reading.git` 改为 `cheshiping/English-practicing.git`；部署工作流用 `actions/configure-pages` 自动探测 base_path，无需改配置
- **续答路径补全（用户反馈修复）**：自动续答原本只在重新打开页面时生效，用户「退出 → 再点开始练习」会开出全新试卷覆盖进度；现退出后设置页顶部显示「继续上次练习」卡片（已答 N / 总数 · 考点标签），一键恢复到最后答过的题，附「放弃」清除入口；恢复逻辑抽为 `restoreResume` 供挂载自动续答与卡片共用
- **续答改为手动（用户反馈调整）**：取消「一进练习页自动跳回答题」的行为，进入页面一律停在设置页，由顶部「继续上次练习」卡片手动进入；挂载逻辑恢复 cleanup，去掉自动恢复分支
- **证据**：headless 实测 size-block-gone:true、开始练习（2774 题）、inline-sheet:absent、sheet-opens:true、弹层点题号跳到第 5 题、刷新后 resume「第 5 / 2774 题 · 已答 2 · 对 1」均 PASS；续答卡片流程实测 no-resume-card-fresh:true、resume-card「已答 2 / 2774 题 · 全部考点」、continue「第 2 / 2774 题 · 已答 2 · 对 1」、discard:card-gone、fresh-after-discard 第 1 题、reload-resume「第 1 / 2774 题 · 已答 1」全部 PASS；改为手动续答后复测 reenter:setup、auto-quiz:none、card 正常、continue 回到第 2 题 PASS；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；beautify-github-readme 审计脚本「image references and SVG basics」PASS；hero 在 1200 宽与 GitHub 360 宽缩放下目检通过
- **本次改动文件**：`src/components/pages/PracticePage.tsx`、`src/lib/practice.ts`、`src/lib/storage.ts`、`app/pages.css`、`README.md`、`assets/readme/*`（新增）、`feature_list.json`

## 2026-11-11 移动端分类横滑自动居中与语法知识点全量搬入（feat-013）

- **语法知识点**：放弃 19 个精简知识点，改为内容管线 `scripts/build-grammar.mjs` 直接读取 `article/语法框架/*.md` 原文，生成 `src/data/grammar.generated.json`；`GrammarPage` 用 `src/lib/grammar-md.ts` 原样渲染标题、段落、列表、表格、`:::info`、粗体、下划线与彩色标注，5 个分区文本保真校验与源文完全一致
- **移动端语法页**：框架导航在 ≤980px 变为吸顶横向胶囊，滚动时高亮当前分区并自动滑到中间；表格放入独立横向滚动容器，320px 下无页面溢出；正文与标题字号、间距单独适配
- **分类横滑居中**：新增 `ChipScroller`，文章库 `cat-chips` 与单选练习四组 `practice-chips` 在切换分类后把当前按钮自动滑到可视区中间；移动端单选分类条改为单行横向滑动，不再换行堆叠
- **单选默认顺序**：`PracticeMode` 初始值改为 `ordered`，顺序按钮排到随机前面
- **证据**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（120 篇 / 588 题 / 32558 词 + 单选 2774 题，导出 2/2）；headless Chrome 390px 与 320px 下 10 条路由 `scrollWidth === clientWidth`；文章库「文化与历史」centerDelta 0；单选「三大从句」centerDelta 0；语法页 5 分区 / 5 表格，导航自动滑动生效
- **本次改动文件**：`scripts/build-grammar.mjs`（新增）、`src/lib/grammar-md.ts`（新增）、`src/components/ChipScroller.tsx`（新增）、`src/data/grammar.ts`、`src/data/grammar.generated.json`（生成）、`src/components/pages/GrammarPage.tsx`、`src/components/pages/LibraryPage.tsx`、`src/components/pages/PracticePage.tsx`、`app/pages.css`、`package.json`、`README.md`

## 2026-11-11 语法知识点页与生词本入口调整（feat-011）

- **页面结构**：新增 `src/data/grammar.ts`，按用户 23456 框架编排 5 个分区 / 19 个知识点：两个态 → 三大从句 → 四个重点 → 五大句型 → 六大词性；每卡包含速记摘要、规则清单、双语例句与易错点
- **交互**：`GrammarPage` 支持关键词搜索（标题、规则、例句、易错点全量匹配）、单卡折叠、展开/收起全部；桌面端左侧框架索引，移动端横向胶囊导航
- **入口调整**：Header 与移动端底栏的「生词本」改为「语法」（`#/grammar`）；原 `#/vocab` 生词本保留，学习数据页头部新增「生词本」按钮，生词本页脚增加返回学习数据入口
- **做题联动**：单选练习设置页与答题页均增加「语法速查」，答题页用新标签打开，不打断本次作答
- **证据**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；dev 实测 5 个分区可见、搜索「虚拟」命中 1 个、展开全部生效、数据页生词本入口可进入、练习页语法速查存在，均 PASS

## 2026-11-11 网站 2.0 单选练习功能（feat-010）

- **内容工程**：`article/专升本词汇语法试题_单选题.md` 共 2774 题（29 个练习组），按语法框架完成大类+细分考点分类；652 道缺答案题补齐；全部题补框架思路中文解析（语法题：标志→规则→锁答案；词汇题：辨析+搭配+翻译）
- **答案校订**：源文件答案键存在多处系统性错误（UNIT 12 区、语法二反义疑问句区等共 155 处），已按框架独立判断校订，校订结果存 `src/data/answers/danxuan.json` 并在解析中注明"原答案有误"；md 源文件补 651 条 `✅ 答案` 行，并修复 25 处选项格式异常（缺选项行、内联选项、重复题号等）
- **数据管线**：新增 `scripts/build-practice.mjs`，`npm run content` 现同时生成 `public/data/practice.json`（1.5MB，按需 fetch，不进主 bundle）；build-content.mjs 跳过该文件避免文章管线噪音警告；danxuan.json 键为练习组 id + 组内顺序索引（规避源文件重复题号）
- **前端**：新增 `#/practice` 路由与 `PracticePage`（考点大类/细分筛选 → 题量与随机/顺序组卷 → 答题卡答题 → 交卷判分 → 逐题解析 → 错题自动入错题本）；`#/practice/wrong` 错题本（错题重做、单题移除、清空、最近练习记录）；Header 与移动端底部导航加"单选练习"入口，首页 hero 加入口按钮；练习数据写入学习统计（recordActivity）
- **证据**：`npx tsc --noEmit` exit 0；`npm run build` exit 0（80 篇 / 388 题不变 + 单选练习 2774 题，导出 2/2）；dev 实测：组卷、答题计分（8/10 · 80%）、逐题对错与解析、只重做错题均 PASS
- **已知边界**：错题本/练习记录存 localStorage，跨浏览器配置不共享（与全站一致）；错题重做（错题本内）当前按顺序出题

## 2026-11-11 练习改为即时判定模式（用户反馈）

- 练习交互从"整组交卷后看解析"改为"答一题判一题"：点选项立即锁定并判对错（对=绿✓/错=红✗/其余变灰），题卡下方即时出现判定条（正确答案、考点标签、中文解析），错题实时入错题本、成绩实时计入学习统计
- 答题卡改为绿=对/红=错着色；最后一题按钮由"交卷"改为"完成练习"，结果页基于实时累计（答对/已答/正确率），只列错题回顾
- 证据：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；dev 实测：选项锁定、即时判定（对/错两种）、实时计分"已答 2 · 对 1"均 PASS

## 状态概览

### 已完成

- [x] 建立项目 harness：`AGENTS.md`、`init.ps1` / `init.sh`、功能与进度追踪文件
- [x] 基线验证：`npx tsc --noEmit` 与 `npm run build` 均通过
- [x] 内容资产：10 个题材分类 / 120 篇 / 588 题 / 32568 词；588 题的答案、解析、原文依据齐全，582 个正文块全部有译文，120 篇均有 `ARTICLE_META`（feat-002 ~ feat-009、feat-012、feat-018、feat-019）
- [x] 练习与工具：2774 道单选练习、语法速查、生词本、学习统计、导入与备份（feat-010 ~ feat-017）
- [x] 视觉与品牌：C1 猫头鹰标记、首页与共享样式精修、动效审计（feat-006、feat-007、feat-015）
- [x] 文档同步：README 分类表与规模说明、AGENTS 内容规则、交接文档（feat-005）
- [x] 视觉资产：补齐剩余 29 条 `ARTICLE_META`，重拍 6 张 README 截图并新增练习存档图（feat-020）
- [x] 语法知识点同步：六大词性更新上线，内容管线支持笔记软件压平导出与 `rgb()` 颜色（feat-021）
- [x] 语法框架全面更新：五大分区约 6.9 万字上线，分割线渲染与题型分目录的内容管线适配（feat-022）
- [x] 完型填空：65 篇 / 1065 空题库、内联空格作答页、答题卡与结果页，3.0 上线（feat-024）
- [x] 单选背题模式：可切「做题 / 背题」，背题直接显示答案与解析，3.1 上线（feat-025）
- [x] 移动端划句标记：整句选区工具条避让浏览器复制气泡，单词选区与桌面端保持原位（feat-023）
- [x] 非谓语闯关：127 条真题归纳文档 + 三选一闯关与速查表，3.5 上线（feat-029）
- [x] 真题包含的辨析题：25 省真题抽 912 题 / 2076 词，两种题面速记，3.6 上线（feat-030）
- [x] 词条收集册搜索：分类 / 全部范围、结果排序与一键定位高亮，3.7 上线（feat-031）
- [x] 真题辨析词按原形合并去重：1800 词 / 3600 题，收集册一词一卡，3.7.1（feat-032，后按用户口径调整）
- [x] 收集册去重修正：词形独立保留 2040 个拼写 / 4080 题，同拼写只显示一张卡，3.7.2（feat-033）
- [x] 全站回到顶部按钮：滚过一屏出现、平滑回顶、移动端避让底栏，3.7.3（feat-034）

### 进行中

- 无。内容、练习、背题、文档与视觉素材各条线均已收口

### 下一步

1. 用户确认后检查一次阅读器与文库的整体展示
2. 若其他语法分区也从笔记软件重新导出，先跑 `npm run content`，确认日志出现「已还原压平导出」且无保真校验报错
3. 完型第 22/23/37/38/40 篇 PDF 内没有选项，未收录；若用户补上选项，重跑 `python scripts/extract-cloze-pdf.py` 再补 `cloze-*.json` 即可
4. 完型的错题与标记尚未并入单选的错题本/标记本，目前按篇独立保存；如需统一，可把完型空号也写进 `practiceWrong`
5. 背题目前只做「直接显示答案」的过题式复习；若之后想加「先遮答案自己回忆」的翻卡交互或间隔重复队列，可在 `drill` 模式上再扩展

## 阻塞 / 风险

- [x] 2026-11-14 推送受阻已解除：`git push` 一度因本机代理 `127.0.0.1:63727` 返回 `CONNECT tunnel failed, response 502`（绕过代理直连为 `Connection was reset`）失败；14:16 重试成功，`dc1275b..95e93d8  main -> main`，2 个提交已上远端，GitHub Pages 自动部署已触发
- [x] 2026-11-19 推送受阻已解除：本地提交 `161da01`（feat-023 选区工具条）与 `6062711`、`17e279e`（feat-024 完型）一并推送成功（`ef9849c..17e279e  main -> main`）。当时代理返回 `CONNECT tunnel failed, response 502`、直连超时、schannel 报 `CRYPT_E_REVOCATION_OFFLINE`；最终可用命令是 `git -c http.sslBackend=openssl -c http.schannelCheckRevoke=false push origin main`（会顺带提示 `credential-manager-core` 不是 git 命令，但推送正常完成）
- [x] 2026-11-19 完型交互改版推送成功（`8b03be6..a87a4f3  main -> main`）。当时代理 `127.0.0.1:50619` 对 github.com 返回 `CONNECT tunnel failed, response 502`，直连超时；本机 Clash 端口 `7897` 能通隧道但 schannel 报 `CRYPT_E_REVOCATION_OFFLINE`。**可用命令**：`git -c http.proxy=http://127.0.0.1:7897 -c http.sslBackend=openssl push origin main`（先用 `curl --ssl-no-revoke -x http://127.0.0.1:7897 https://github.com/` 探活；仅加 `sslBackend=openssl` 不带 7897 仍会 502）
- [x] 2026-11-20 背题功能推送成功（`26c447e..acf67e9  main -> main`）。旧记录的 Clash 端口 7897 已不通；**可用命令**是直接用环境里的代理：`git -c http.proxy=http://127.0.0.1:58602 -c https.proxy=http://127.0.0.1:58602 -c http.sslBackend=openssl push origin main`（端口来自 `HTTPS_PROXY` 环境变量，每次可能变；先 `curl -s -o /dev/null -w "%{http_code}" https://github.com/` 确认代理通，再按 `$HTTPS_PROXY` 里的端口替换）
- [x] 2026-11-20 背题调整推送成功（`ec12b93..170e88d  main -> main`）。**代理端口每个会话都会变**（58602 → 54944），别照抄旧数字：先跑 `env | grep -iE '^(http|https)_proxy'` 拿到当前端口，再用 `git -c http.proxy=http://127.0.0.1:<端口> -c https.proxy=http://127.0.0.1:<端口> -c http.sslBackend=openssl push origin main`
- [ ] Windows 构建缓存：`npx next build` 可能因缺失 `.next/static/<id>/_ssgManifest.js` 失败；先删除 `.next` 并预建 `.next\static` 再构建
- [ ] 生成文件噪声：`src/data/articles.generated.json`、`public/data/practice.json`、`src/data/grammar.generated.json` 含 `generatedAt` 时间戳，每次构建都会产生 diff
- [ ] 无 ESLint 配置：`npm run lint` 会进入交互式初始化，不能作为验证门槛

## 已做出的决策

- **验证门槛只保留类型检查与构建**：`npx tsc --noEmit` + `npm run build`，避免不可用的 lint 阻塞 agent
- **Windows 入口独立**：`init.ps1` 供 PowerShell 使用，`init.sh` 保留为跨平台入口
- **不手改生成物**：只改 `article/*.md`、`src/data/answers/*.json`、`src/data/translations-part*.json` 与 `article-meta.ts`，由 `npm run content` 生成数据
- **内容四件套**：答案/解析/依据、逐段译文、文库元数据缺一不可，已写入 `AGENTS.md` 的完成定义

## 本次会话修改的文件

- `README.md` - 分类篇数表、内容规模、译文与答案解析功能点、内容四件套与目录结构
- `AGENTS.md` - 项目地图（译文/答案/练习库）、内容管线规则、完成定义、生成物边界
- `feature_list.json` - feat-002 ~ feat-005 收口，新增 feat-018、feat-019
- `progress.md`、`session-handoff.md` - 状态、证据与下一步同步
- `src/data/answers/*.json`、`src/data/translations-part13/14/15.json`、`src/data/article-meta.ts` - 内容补齐

## 2026-11-09 unslop 精修

- `app/globals.css` - 共享色板/字体/按钮/圆角/动效与首页样式
- `app/pages.css` - 文库筛选控件、卡片悬停、统计柱图颜色
- `src/components/pages/HomePage.tsx` - 首页文案、图标、样张词卡、分类色点
- `src/components/Header.tsx` - 英文品牌字样改为 Moread English
- 证据：`npx tsc --noEmit` exit 0；`npm run build` exit 0（63 篇 / 304 题 / 16470 词，导出 2/2）；桌面、390px 移动端与夜间主题截图复核

## 2026-11-10 卡片设计感恢复

- `src/components/pages/HomePage.tsx` - 恢复样张「精读」印章、`PASSAGE · 01` 标签、今日目标渐变进度条
- `app/globals.css` - 恢复样张倾斜/悬浮词卡、READ 背景字、今日卡红色光斑、卡片 24px 圆角与悬停上浮、进度条渐变
- `app/pages.css` - 移动端样张保持不倾斜，避免 390px 溢出
- 证据：`npx tsc --noEmit` exit 0；`npm run build` exit 0（63 篇 / 304 题 / 16470 词，导出 2/2）；桌面与 390px 移动端截图确认印章、READ 背景字、光斑与词卡均正常且不遮挡正文

## 2026-11-10 全站译文补全

- 新增 `src/data/translations-part7.json` ~ `translations-part12.json`，按 block 索引补齐 39 篇缺失译文（应用文 2、历史人文 12、社会生活 12、冲刺训练 13）
- 覆盖后 63 篇文章全部具备逐段译文；表格类文章（chongci-04）译文以可读文字概述整表
- 证据：`npm run content` 显示「含译文: 63 篇」；校验脚本确认 63 篇所有 block 均有 translation（缺失 0）；`npx tsc --noEmit` exit 0；`npm run build` exit 0（63 篇 / 304 题 / 16470 词，导出 2/2）

### 品牌标记（2026-11-09）

- `public/brand/moread-owl.png` - C1 猫头鹰标记（512×512，裁掉生成水印）
- `src/components/Header.tsx` - 页头印记改用图片
- `src/components/AppShell.tsx` - 启动页与 404 使用同一标记
- `app/globals.css`、`app/reader.css` - 印记容器支持图片裁切
- `app/layout.tsx` - favicon 指向品牌标记
- 移除 `app/icon.svg`

## 2026-11-10 移动端适配打磨

- `app/layout.tsx` - viewport 增加 `viewportFit: 'cover'`，启用 iOS 安全区
- `app/globals.css` - 页头适配顶部安全区
- `app/pages.css` - 移动端底部导航与阅读器底栏加大触控面积并适配底部安全区；文章库筛选改为「搜索整行 + 排序/收藏次行」；窄屏表单控件 16px 防止 iOS 聚焦缩放；阅读器顶栏按钮提升到 40px
- `app/reader.css` - 启动页/阅读器/弹窗/抽屉使用 `100dvh`；底部弹层、更多面板、阅读排版弹窗、翻译抽屉适配安全区；滚动区域增加 `overscroll-behavior: contain`
- `src/components/pages/ReaderPage.tsx`、`src/components/reader/QuestionPanel.tsx` - 移动端文案不再提「右侧」
- `next.config.ts` - 关闭 Next.js 开发指示器（`devIndicators: false`），移除开发模式左下角黑色 N
- 证据：`npx tsc --noEmit` exit 0；`npm run build` exit 0（63 篇 / 304 题 / 16470 词，导出 2/2）；390px 与 320px 视口实测所有页面 `scrollWidth === innerWidth` 无横向溢出，并复核首页、文库、生词、数据、设置、阅读器、题目/更多弹层、阅读排版弹窗与单词卡截图

## 2026-11-10 全站答案与解析补全

- 新增 `src/data/answers/yingyong-03-04.json`（应用文 Passage 3-4，10 题）
- 新增 `src/data/answers/lishi-03-12.json`（历史人文 Passage 3-12，50 题）
- 每题包含 `answer`、中文 `explanation` 与 `evidence` 原文依据；阅读器「答案 / 解析」按钮与交卷后的答案区均可展示
- 证据：`npm run content` 显示「含答案: 304 题」；校验脚本确认 304 题 answer 与 explanation 均非空（缺失 0）；`npx tsc --noEmit` exit 0；`npm run build` exit 0（63 篇 / 304 题 / 16470 词，导出 2/2）

## 完成证据

- [x] 类型检查通过：`npx tsc --noEmit`（exit 0）
- [x] 构建通过：`npm run build`（exit 0，38 篇文章 / 187 题 / 10278 词，导出 2/2）
- [x] 品牌标记构建通过：`npm run build`（exit 0，51 篇文章 / 244 题 / 13539 词，导出 2/2）
- [x] 品牌标记视觉检查：静态导出服务下页头加载 `/brand/moread-owl.png`，无破图，导航单行
- [ ] 手动验证：新分类页面展示待检查

## 2026-11-10 完成状态改为纯手动

- `src/components/pages/ReaderPage.tsx` - 移除滚动进度 ≥97% 时自动 `markComplete` 的调用
- `src/state/AppProvider.tsx` - `updateProgress` 不再按 `percent >= 98` 自动置 `completed`，只保留手动「标记完成」
- 进度条仍正常记录百分比，但不会再生效完成状态；主页/文库/统计的「已完成」只来自手动标记
- 证据：`npx tsc --noEmit` exit 0；`npm run build` exit 0（63 篇 / 304 题 / 16470 词，导出 2/2）

## 2026-11-10 冲刺训练2 拆分归档

- `article/冲刺训练2.md` 的 20 篇文章按主题拆分到现有专项：
  - 科普类 7 篇（Bigfoot、铁路、积极思维、肥胖、二手烟、夜奶、树木交流），Passage 11-17
  - 社会生活类 9 篇（育儿、职业转换、养老、体育压力、极简主义、半真半假、社交媒体、汽车文化、男幼师），Passage 13-21
  - 经历记叙类 1 篇（马达加斯加考察），Passage 12
- 3 篇与现有专项重复，未重复收录：冬季奥运邮票（历史人文 Passage 2）、求职信（社会生活 Passage 8）、石头剪刀布（科普 Passage 7）
- 原文与答案随文迁移，答案以 `答案：X` 保留；正文中的编号建议改为项目符号，避免内容管线误判为题目
- 证据：`npm run content` 生成 80 篇 / 388 题 / 21279 词，无截断或解析警告；17 篇新文章均为 4 选项且答案齐全；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）

## 2026-11-11 阅读文章重新分类与新增 40 篇

- 新增 `article/阅读.md`（专题二 阅读理解，40 篇 / 200 题），按题材并入新的 10 个分类
- 原 7 个旧分类（科普、经历记叙、应用文、经济商业、历史人文、社会生活、冲刺训练）整体重组并改名：
  - 健康与医学 13 篇
  - 自然与科技 11 篇
  - 心理与行为 16 篇
  - 教育与成长 16 篇
  - 职场与商业 13 篇
  - 社会与城市 11 篇
  - 旅行与出行 8 篇
  - 文化与历史 13 篇
  - 人物与故事 14 篇
  - 实用文书 5 篇
- 旧文章通过 `Passage N` 下方的 `<!-- id: ... -->` 保留原 id，答案、译文、文章元数据与本地学习进度不受影响；新增文章使用 `read-01` ~ `read-40`
- 去重检查：对 120 篇正文做词集/5-gram 相似度比对，无高相似重复；旧专项中已存在过的同文文章未再次加入
- 说明：新增 40 篇源文件不含答案，当前有答案 388 题 / 总题 588 题；译文仍为原 63 篇
- 证据：`npm run content` 生成 120 篇 / 588 题 / 32558 词，10 个分类编号连续、无重复 id、40 篇新文章均为 5 题 4 选项；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）

## 给下一会话的备注

本次提交后工作树应保持干净；开工前先 `git status --short` 确认。


## 2026-12-11 真题完形词汇统计页接入站点

- 目标：让独立统计页能在「大网站」里访问，词块街机页有跳转按钮。
- 澄清：用户说的「游戏那页」= 背诵页（词块街机）；接入方式 = 文件放进 public 走站内路径。
- 产出：
  - `public/tools/cloze-vocab-stats.html` 与 `cloze-vocab-stats.md`（从仓库根目录同名中文文件复制）
  - `src/components/pages/RecitePage.tsx`：顶部加「高频统计」按钮（BarChart3，target=_blank，rel=noopener noreferrer，href 带 NEXT_PUBLIC_BASE_PATH）
  - `src/components/pages/HomePage.tsx`：词块街机横幅加次级入口「真题完形填空高频词与固定搭配统计」
  - `app/recite.css`：`.rct-stats-link` 药丸样式 + hover/focus-visible
  - `app/globals.css`：`.banner-sub-link` 虚线下划线条目 + hover/focus-visible
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2），`out/tools/` 含两文件；浏览器实测背诵页按钮存在且点击后新标签打开统计页（400 行、8 标签、指南在），首页横幅入口存在，控制台 0 错误。
- 说明：`npm run build` 更新了 7 个生成物的 `generatedAt`，内容未变，未纳入提交。

## 2026-12-11 真题短语提炼系列（feat-036）

- 需求：把真题里的重难点短语提炼成 md 文档，**一省一文档、文档内逐年累积**，并额外区分「大纲内重难点词」与「超纲词」。
- 口径（已固定，后续沿用）：词条不在 `article/2027专升本英语你还在背单词吗.md` 的 4449 词表内即超纲；派生形式（readers / informed / quickly / printed / advertising）原形在表内算大纲内；释义与词表序号一律取词表原文。
- 产出：`真题短语提炼/河南.md`（82 行）= 1.1 2016 年·完形填空（41–60）→ 1.1.1 原文（20 空答案已补全）/ 1.1.2 重难点短语 33 条（英中+原文语境）/ 1.1.3 大纲内重难点词 19 个（带词表序号）/ 1.1.4 超纲词 3 个（circulation、telegraph、outer）。
- 关键细节：①原文由 docx 每题【解析】→`定位：`句按 41–60 拼出，不必另找全文；②`outer` 表内只有 `out`、`circulation`/`telegraph` 连同派生词都不在表内，后缀还原容易误判成「大纲内」，要按超纲处理；③目录放**仓库根目录**，不能放 `article/`，否则被 `build-content.mjs` 当文章源污染管线。
- harness 同步：AGENTS.md 补 项目地图 2 行、内容管线 3 条（短语提炼规范 / 超纲判定 / 真题原文来源）、验证命令说明（纯文档改动不必跑 tsc+build）、完成定义勾选项；feature_list 增 feat-036；记忆写 `.workbuddy/memory/MEMORY.md` + 当日日志。
- 验证：纯文档改动未跑 `tsc` / `build`；超纲结论用脚本比对词表复核（144 个去重原文词，仅 3 个超纲）。commit `1053bdc` 已推送 origin/main。
- 下一步：用户逐个省份/年份提供后，往对应 `真题短语提炼/<省份>.md` 追加 `1.x` 年份节；同省不新建第二个文件。

## 2026-12-12 真题短语提炼：陕西 2016 完形（feat-036 续）

- 新增 `真题短语提炼/陕西.md`（93 行）：1.1 2016 年·完形填空（61–80）→ 1.1.1 原文语境链 / 1.1.2 重难点短语 37 条 / 1.1.3 大纲内重难点词 24 个（带词表序号）/ 1.1.4 超纲词 3 个。
- 与河南的差异：陕西题库解析只写「信号：」并给半句（没有河南那种完整 `定位：` 句），拼不出通顺全文。处理办法：1.1.1 改为「原文语境链（按解析信号句拼合）」，按题号串信号句、答案加粗、缺口用 `……` 标注，并在标题下注明来源，不自行补写英文原文。该口径已写进 AGENTS.md 的「真题原文来源」条。
- 超纲词：wrinkle（皱纹）、affectionately（深情地；affection 在表内但 -ate/-ly 形式未收）、heartwarming（heart+warming 合成词，整词未收）。派生形式 relieved / sharpen / occasionally / hurriedly / curiously / aged 均按原形（relieve 2167 / sharp 2242 / occasional 260 / hurry 3498 / curious 1350 / age 2820）判为大纲内。
- 内容要点：61 hand sb sth 双宾语、64 turn on the tap（turn out/over/in 辨析）、65 would 表过去习惯、68 mad at sb、69 As 引导「随着」、72 并列时态、73 动名词作主语、74 不定式表目的、77 something different 形容词后置、78 yet 转折。
- 验证：纯文档改动未跑 tsc/build；全部词条序号与释义按词表原文逐条核对；超纲结论用脚本比对（精确匹配 + 后缀还原 + 原形复核）。


## 2026-12-12 完形填空词义辨析速记

- 需求：统计完形填空中「词义辨析」题的辨析情况，做成可直接背诵的材料（用户自述刷题难自己总结）。
- 数据：25 省 docx 完形题 2220 道 → 考点含「词义/辨析」1283 组；动词 415 / 名词 342 / 形容词 235 / 副词 125 / 动词短语 50 / 连词 43 / 介词 25 / 代词 16 等。
- 每条含：正确答案、四选项中文义（解析原话优先，词典按词性补，100% 覆盖）、每个干扰项错因、辨析要点、七类维度标记（词性/搭配/语义/逻辑/程度/语法/感情）。
- 产出：
  - `真题完形填空-词义辨析速记.html`（独立、搜索、按词性 12 类与维度筛选、移动端卡片）
  - `真题完形填空-词义辨析速记.md`（1.1 用法 / 1.2 背诵顺序 / 1.3 高频辨析词 Top60 / 1.4 按词性辨析组 / 1.5 七维度 / 1.6 边界）
  - `public/tools/cloze-discrim.html|md` 站点副本
  - `RecitePage.tsx` 顶部新增「辨析速记」按钮（与「高频统计」并列）
- 验证：tsc exit 0；build exit 0（导出 2/2）；out/tools 存在；浏览器实测按钮与跳转正常；桌面/手机均无横向溢出。
- 备注：解析里 `hopes` 曾被还原成 `hop`（单脚跳），已把 -es/-ed 候选顺序改为“先补 e 再截断”；词形校验改用完整词典（26489 条）而非 2740 词核心词典，缺释义从 197 降到 0。

## 2026-12-12 真题短语提炼：陕西 2017 完形（feat-036 续）

- 在 `真题短语提炼/陕西.md` 追加 `# 1.2 2017 年 · 完形填空（61–80）`（文件 93 → 182 行），不新建同省文件，符合「一省一文档、年份往下接」。
- 新增「重复标记」列（用户要求：标出来但不要删）：`〔重〕`=同一条目，只标出处不重复展开；`〔半重〕`=核心词/语法点已出现但搭配或考点不同；`—`=全新。1.2 共标 `〔重〕` 2 处（business 词条、get down to business 行）、`〔半重〕` 16 处。
- 条目量：1.2.2 短语 40 条、1.2.3 大纲内词 21 个（带序号）、1.2.4 超纲 1 个。
- 跨文件核对：脚本比对陕西 126 条 + 河南 55 条，**完全同形条目为 0**；跨省重合只到「同词不同搭配」级别（through 表手段 vs 表穿过、latest 见河南 the latest news），已用〔半重〕标出并注明省份节号。
- 超纲新发现：`across` 不在 4449 词表（表里只有动词 cross 2694）——极常用介词，属**词表缺口**，已标为超纲并注明「必须背、across 表面横穿 / through 内部穿过」。
- 内容要点：61 过去完成时（when 从句先发生）、62 间接引语过去将来、63 被动 + 不定式、64 tell/say to oneself 辨析、65 run out vs run out of、66 through/across/cross/along 四选一、67 时间段 + later（latest/latter/late 干扰）、68 apologize for doing、70 get down to business、71 take out/fill out/send out/throw away、72 含 never 的反意疑问句用肯定、73 much/even 只修饰比较级、74 数量词 + more + 名词、76 if 引导「是否」、77 mind doing、79 It 形式主语、80 after all。
- 验证：纯文档改动未跑 tsc/build；表格列数一致性脚本检查 0 异常；词条序号与释义逐条取自词表原文。
- harness 修复（2026-12-12）：发现 feature_list.json 出现重复 id —— 「真题短语提炼系列」与后并入的「完形填空词义辨析速记（3.8.0）」都占用了 feat-036。按提交先后（52b86a2 早于 4415908）保留短语提炼为 feat-036，把词义辨析速记改为 **feat-037**；已校验 37 条功能 id 无重复。教训：新增功能前先扫一遍现有 id 的最大值，不要按「上一条 +1」硬猜。

## 2026-12-12 真题短语提炼分省站点（feat-038）

- 需求：把提炼好的 md「做成网站」，按省份分门别类，HTML 简单、玻璃拟态、适配移动端；过程中追加要求「蓝色主题 + 白色底色」。
- 产出：
  - `scripts/build-phrase-digest.mjs`：解析 `真题短语提炼/*.md` → 自包含单页 `public/tools/phrase-digest.html`（38.0KB，数据内嵌，零外部依赖、不联网）。
  - 解析口径：`# 1.x <年> 年 · <题型>（起–止）` 定年份节；`## 1.x.1~4` 的小节序号定类型（1 原文 / 2 短语 / 3 词 / 4 超纲）；表头识别列，兼容 3 列（无关系列）与 4/5 列（带 `与已提取内容的关系`）两种写法。
  - 交互：省份 chip（横向滚动，选中实心蓝）；年份卡片折叠（默认展开首年）；搜索**跨全部省份**、命中时卡片带省份角标并高亮；`#省份` 深链；`〔重〕`/`〔半重〕` 显示为角标，说明里保留出处。
  - 视觉：蓝 `#2f6fed` + 天蓝 `#0ea5e9`，白底 + 淡蓝径向光晕，卡片 `rgba(255,255,255,.62)` + `backdrop-filter: blur(24px)` + 内高光，圆角 24/16，160ms 缓动；移动端（≤720px）工具条两行、年份头改网格、短语行单列。
  - `RecitePage.tsx`：在「高频统计」后加「短语提炼」按钮（BookOpen、新窗口、带 basePath）。
- 坑与修法：①`build-phrase-digest.mjs` 里内联脚本写在模板字符串中，正则的 `\n` 必须写成 `\\n`，否则生成物里变成真换行、整页 JS 语法错误（表现为省份按钮和卡片全空）；②正则里的反引号用 `\x60` 转义，避免截断模板字面量；③搜索最初只过滤当前省，用户搜 `apologize`（只在陕西）得 0 条，改为跨省搜索。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；`out/tools/phrase-digest.html` 与 `public` 版 md5 一致；自建 http 服务实测 `#/recite` 三个入口在位、新链接 `href=/tools/phrase-digest.html target=_blank`、直接访问返回 200；headless 交互：陕西 2 卡、搜 apologize 跨省 3 条命中、390px `scrollWidth===innerWidth`、控制台 0 报错。
- 后续：新增省份/年份只要按格式写 `真题短语提炼/<省份>.md`，再跑一次 `node scripts/build-phrase-digest.mjs` 即可自动出现在站点上（该命令已写进 AGENTS.md 内容管线）。
- 修复反馈「切换失败」（2026-12-12）：①切换动作原先先 `history.replaceState` 再 `render()`，在 iframe/sandbox 预览里改 URL 抛 SecurityError 会整段中断、页面看着没反应；改为**先渲染、再尽力同步地址**，`replaceState` 与 `scrollTo` 全部 try 包裹，iframe 内直接跳过改地址（`window.self !== window.top` 判定）。②切换后原来滚到页首，首屏是同一张 hero，容易被误判「没切换」；改为滚到内容区（省份标题下方），并新增省份标题栏 `河南 / 1 年真题 · 33 条短语 · 19 个大纲内词 · 3 个超纲词`，切换立刻可见。③补 `<noscript>` 兜底。验证：内联脚本 node --check 通过；900px 与 620px 宽度下点击陕西 → 标题变「陕西 / 2 年真题 · 77 条短语…」、2 张年份卡、scrollY=301；搜索态标题显示「全部省份 / 搜索「across」共 3 条命中」；390px scrollWidth===innerWidth；控制台 0 报错。
- 修复反馈「收缩失败」（2026-12-12）：年份卡片的折叠只切换了 `.open` 类，但 CSS 里写的是属性选择器 `.year[open] .chev`（article 没有 open 属性），且从没给 `.body` 定义隐藏规则，所以点标题既不收也不动。改为 `.year .body{display:none}` / `.year.open .body{display:block}` + `.year.open .chev` 旋转。验证：headless 连点两次标题，`open` 类与 `.body` 可见性同步翻转（true→false→true），`aria-expanded` 同步，控制台 0 报错；`npm run build` 通过，out 与 public 版 md5 一致（f0f172b…）。
- 追加需求「短语、大纲单词、超纲词都要能收缩」（2026-12-12）：把年份卡片里的四个小节全部改成可独立折叠的 `.blk`（按钮 + `.chev`，默认展开），事件改成 `listEl` 上的**事件委托**（一次绑定同时管年份头与小节头，重渲染后不用重绑）；原文块也走同一套标题样式，视觉统一。验证：四个小节标题依次为 原文/语境链、重难点短语、大纲内重难点词、超纲词，各自「初始可见 → 点收起 → 再点展开」全部通过；内联脚本 node --check 通过；构建后 out 与 public md5 一致。
- 追加需求「短语、大纲单词、超纲词都要能收缩」（2026-12-12）：把年份卡片里的四个小节全部改成可独立折叠的 `.blk`（按钮 + `.chev`，默认展开），事件改成 `listEl` 上的**事件委托**（一次绑定同时管年份头与小节头，重渲染后不用重绑）；原文块也走同一套标题样式，视觉统一。验证：四个小节标题依次为 原文/语境链、重难点短语、大纲内重难点词、超纲词，各自「初始可见 → 点收起 → 再点展开」全部通过；内联脚本 node --check 通过；构建后 out 与 public md5 一致。
- 折叠交互三连调整（2026-12-12，用户逐条追加）：①「短语、大纲单词、超纲词都要能收缩」→ 四个小节全部做成 `.blk` 可折叠块；②「原文默认缩起来 + 默认打开重难点」→ 生成时只有「重难点短语」带 `open`，原文/词表/超纲默认收起；③「一个放开，其他的都缩」→ 手风琴：同一张年份卡内点开某小节会先收掉另外三个，展开某个年份会收掉其它年份（搜索态例外，命中的表自动展开）。事件统一走 `listEl` 委托，`setOpen()` 同步 `aria-expanded`。小节标题对比度上调（--ink-2 / 展开时 --ink）。验证：默认态「原文0 短语1 词0 超纲0」；点词表 → 短语收、词表开；点短语 → 反向；陕西点 2017 → 2016 收、2017 开；内联脚本 node --check 通过；390px 无横向溢出；构建后 out 与 public md5 一致。
- 折叠交互三连调整（2026-12-12，用户逐条追加）：①「短语、大纲单词、超纲词都要能收缩」→ 四个小节全部做成 `.blk` 可折叠块；②「原文默认缩起来 + 默认打开重难点」→ 生成时只有「重难点短语」带 `open`，原文/词表/超纲默认收起；③「一个放开，其他的都缩」→ 手风琴：同一张年份卡内点开某小节会先收掉另外三个，展开某个年份会收掉其它年份（搜索态例外，命中的表自动展开）。事件统一走 `listEl` 委托，`setOpen()` 同步 `aria-expanded`。小节标题对比度上调（--ink-2 / 展开时 --ink）。验证：默认态「原文0 短语1 词0 超纲0」；点词表 → 短语收、词表开；点短语 → 反向；陕西点 2017 → 2016 收、2017 开；内联脚本 node --check 通过；390px 无横向溢出；构建后 out 与 public md5 一致。
- 站内入口补全（2026-12-12）：首页「词块街机」横幅的次级链接原来只有「高频统计」，改为 `.banner-sub-links` 容器同时放「真题完形填空高频词与固定搭配统计」与「真题短语提炼·分省速查」两条（`flex-wrap`，桌面并排、390px 自动上下排列，`gap:6px 18px`）；背诵页头部已有第 3 个按钮。验证：构建后起本地 http 服务实测，首页两条 `a.banner-sub-link` href 分别为 `/tools/cloze-vocab-stats.html` 与 `/tools/phrase-digest.html`，点击新窗口打开短语提炼页（2 省、1 张年份卡）；背诵页三个 `a.rct-stats-link` 依次为 cloze-discrim / cloze-vocab-stats / phrase-digest；两处断点 scrollWidth===innerWidth。

## 2026-12-12 线下机构材料单开分类（feat-039）

- 需求：新增四川线下机构的两份 PDF（阅读理解 30 篇 + 完形填空 30 篇），但**不要和原有文章混合**，单开一个分类，分类名统一叫「线下机构」。
- 口径（用户确认）：
  - 分类名统一叫「线下机构」；后续接入别的机构时**另建分类**（`线下机构-XX` → 新 catId），不并进现有 `offline`。
  - 两个 PDF 都是学生版、没有答案页 → 由我**逐篇推导**全部答案、中文解析、原文依据与逐段译文。
- 提取：`scripts/extract-offline-sichuan.py`（新增，一次性工具）
  - 阅读：按首行缩进（x0>80）还原段落；同一行里粘连的 A/B/C/D 用正则拆开；选项续行（跨行/跨页）并回上一选项 —— 这条修掉了 Passage 24 选项 B 被截断的 bug。
  - 完型：选项表是 Word 表格，按表头列中心（A 184.4 / B 279.9 / C 376.0 / D 470.9）归列；正文按 x0>90 判段首。
  - **页脚陷阱**：阅读 PDF 页脚是 `- 3 -`，完型 PDF 页脚是右下角孤零零的数字（y≈777），后者曾被当成正文混进文章（「So I decided to tell / 5 / her the ___5___」），已按 y>700 + 纯数字过滤。
  - 保真度核对脚本：阅读逐句比对 0 漏句；完型 600 空选项数与字母全对。
- 管线改动：
  - `build-content.mjs`：`CATEGORY_MAP` 加 `'线下机构' → { catId: 'offline', order: 11 }`；新增 `REFERENCE_FILES` 跳过 4449 词表（它只是超纲判定基准，之前被当文章源扫描并刷警告）。
  - `build-cloze.mjs`：抽出 `collectNumberedHeads()` 复用，第三个源 `线下机构完型提取.md`，bank 名「线下机构」、篇 id 前缀 `o`；`readMeta` 正则 `[bj]` → `[bjo]`；banks 列表加「线下机构」。
  - `article-meta.ts`：`CATEGORY_META.offline` + 30 条 `ARTICLE_META`（offline-01..30，标题/副标题/标签/摘要）；`cloze-meta.ts` 加 o01–o30 中文小标题。
- 内容四件套：
  - `src/data/answers/offline-01-30.json` — 120 题 answer + explanation + evidence；**evidence 逐条校验可在正文定位**（按 ReaderPage 的 needle 规则取前 50 字符比对，0 处失效）。
  - `src/data/answers/cloze-offline-{01-10,11-20,21-30}.json` — 600 空 a + n。
  - `src/data/translations-part16.json` / `part17.json` — 30 篇阅读逐段译文。
  - `src/data/translations-cloze-offline-{01-15,16-23,24-30}.json` — 30 篇完型全文译文，段数与 blocks 全部一致。
- 验证：`npm run content` 全流程 exit 0 **零警告**（文章 150 篇 / 708 题 / 150 篇有译文；完型 95 篇 / 1665 空 / 95 篇有全文翻译 / 含解析 1665 空）；`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；浏览器实测：`#/library/offline` 30 篇带中文副标题/标签/摘要；`#/read/offline-01` 判分正确（正确答案 D/B/D/B、「回答正确」、正确率 25%）并显示中文解析；`#/cloze` 出现第三个 bank「线下机构 30 篇 / 600 空」，`#/cloze/o01` 作答后显示「正确」+ 中文解析 + 原句依据。
- 教训：① PDF 页脚格式不统一（`- 3 -` vs 纯数字），提取脚本要按 y 坐标兜底，不能只靠正则；② 选项可能被拆到下一行甚至下一页，续行必须并回上一选项而不是丢弃；③ `build-content.mjs` 递归扫 `article/`，任何参考资料放进去都会被当文章源，参考资料要在脚本里显式跳过。

## 2026-12-13 真题短语提炼：河南 2020 完形（feat-038 续）

- 新增：`真题短语提炼/河南.md` 追加 `# 1.2 2020 年 · 完形填空（41–60）`（82 → 172 行）——1.2.1 原文（答案已填入）/ 1.2.2 重难点短语 33 条 / 1.2.3 大纲内重难点词 23 个（带词表序号）/ 1.2.4 超纲词 4 个。
- 数据源：河南题库解析带完整 `定位：` 句，20 空原句按顺序拼出即整篇；篇首 41 空前那句题库未收，用 `……` 标注（不自行补写）。
- 超纲词：`prone`（be prone to，词表未收但必背搭配）、`elastic`（词表与派生均无）、`wrinkle`（〔重〕陕西 1.1.4，同一词条）、`DNA / RNA`（专业缩写，认识即可）。
- 重复标记：`be used to doing` / `used to be` 等按同空干扰项收进短语表；`used to do` 标〔半重〕陕西 1.1.2 `would do sth`（都表过去习惯）；共 1 处〔重〕、1 处〔半重〕。
- **md 与站点同步（用户要求记住）**：已写进 `AGENTS.md` 内容管线（「md 与站点必须同步」条）与 `.workbuddy/memory/MEMORY.md`；本次已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 4 年 / 143 短语 / 87 词 / 11 超纲`（50.5KB）。
- 验证：`npm run build` exit 0（导出 2/2），`out/tools/phrase-digest.html` 与 `public` 版 md5 一致（eb59d16…）；headless 实测河南 2 张年份卡、切到 2020 后 2016 收起、小节标题四个齐全、短语 33 行 / 词 23 行 / 超纲 4 行、〔重〕1〔半重〕1，控制台 0 报错。

## 2026-12-13 真题短语提炼：河南 2019 完形（feat-040）

- 新增：`真题短语提炼/河南.md` 插入 `# 1.2 2019 年 · 完形填空（41–60）`——1.2.1 原文（答案已填入）/ 1.2.2 重难点短语 39 条 / 1.2.3 大纲内重难点词 65 个（带词表序号）/ 1.2.4 超纲词 9 个。
- 数据源：`article/英语真题Word/河南专升本英语历年真题（2016-2026年）.docx`，2019 年完形位于段落 9853–10213。20 空答案与题库【答案】逐空一致；原文由每空【定位：】句按序拼成，并按公开真题原文补回题库未收的一句 "The latter is widespread among the inhabitants of western countries."。
- 题材：糖的「发迹史」与代价——十九世纪量产 → 成为主食 → 缺乏营养、取代更有价值的食物 → 蛀牙、肥胖与疾病。
- 超纲词（9）：addiction、staple、diet、nourishing、displace、adverse、dental、confectionery、indirectly（均不在 4449 词表，且原形也未收；注意 direct 在表、indirect 不在）。
- 重复标记：effect / cause / disease 标〔重〕河南 1.3.3；adverse effect on、cause heart disease、suffer much less from、result directly or indirectly from 标〔半重〕。
- **章节重编号**：原 2020 年由 1.2 顺延为 1.3（1.3.1~1.3.4 同步），河南年份顺序调整为 2016 → 2019 → 2020；1.2 节内自引用同步改为 1.3.3。
- 管线修复：`build-phrase-digest.mjs` 会把小节内的说明文字并进 `passage`（原文段落），河南 2019/2020、陕西 2016/2017 都受影响 → 把说明文字移到小节标题**之前**，站点「原文 / 语境链」现在只显示正文。
- **md 与站点同步**：已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 5 年 / 182 短语 / 152 词 / 20 超纲`（63.5KB）。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；`out/tools/phrase-digest.html` 与 `public` 版 md5 一致（ddfe2df…）；playwright 实测 390px 无横向溢出（scrollWidth = clientWidth = 390）、省份切换正常、2019 卡默认只展开「重难点短语」、搜索 dental 命中 5 条并自动展开命中小节、跨省搜 heartwarming 显示省份角标、控制台除 favicon 404 外 0 报错。

## 2026-12-13 真题短语提炼：河南 2018 完形（feat-041）

- 新增：`真题短语提炼/河南.md` 插入 `# 1.2 2018 年 · 完形填空（41–60）`——1.2.1 原文（答案已填入）/ 1.2.2 重难点短语 36 条 / 1.2.3 大纲内重难点词 75 个（带词表序号）/ 1.2.4 超纲词 9 个。
- 数据源：`article/英语真题Word/河南专升本英语历年真题（2016-2026年）.docx`，2018 年完形位于段落 11478–11841。20 空答案与题库【答案】逐空一致；原文由每空【定位：】句按序拼成。
- **原文校正**：题库定位句有三处录入笔误（`for begin outstanding`、`has along and rich food culture`、`18century`），已按公开真题原文校正为 `for being outstanding`、`has a long and rich food culture`、`the 18th century`，并在文档里注明来源。
- 题材：中国饮食文化——「你吃了吗」的问候、宴席与家庭纽带，以及苏东坡、袁枚两位美食家对饮食文化的贡献。
- 超纲词（9）：epicure/epicures、exotic、superb、seafood、dynasty、eighteenth、lengthen、tribute、diner（均不在 4449 词表，且原形也未收）。
- 重复标记：mind 标〔重〕陕西 1.2.3、business 标〔重〕陕西 1.1.3；amount、food 标〔半重〕河南 1.3.3；contribute 标〔半重〕河南 1.4.3；cover 标〔半重〕河南 1.1.3；enjoy a good amount of food / contribute a lot to / cover over 300 dishes / range from ... to ... / as long and rich ... as 标〔半重〕。
- **章节重编号**：2019 由 1.2 顺延为 1.3、2020 由 1.3 顺延为 1.4（1.3.1~1.4.4 同步），河南年份顺序调整为 2016 → 2018 → 2019 → 2020；原 2019 节内的自引用（河南 1.3.3 effect / disease / cause）同步改为 1.4.3。
- **md 与站点同步**：已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 6 年 / 218 短语 / 227 词 / 29 超纲`（77.8KB）。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；`out/tools/phrase-digest.html` 与 `public` 版 md5 一致（906907a0…）；playwright 实测 390px 无横向溢出（scrollWidth = clientWidth = 390）、河南年份卡顺序 2016/2018/2019/2020、2018 卡默认只展开「重难点短语」、搜索 epicure 命中并自动展开「重难点短语」「超纲词」、控制台除 favicon 404 外 0 报错。

## 2026-12-13 真题短语提炼：河南 2017 完形（feat-042）

- 新增：`真题短语提炼/河南.md` 插入 `# 1.2 2017 年 · 完形填空（41–60）`——1.2.1 原文（答案已填入）/ 1.2.2 重难点短语 33 条 / 1.2.3 大纲内重难点词 113 个（带词表序号）/ 1.2.4 超纲词 9 个。
- 数据源：`article/英语真题Word/河南专升本英语历年真题（2016-2026年）.docx`，2017 年完形位于段落 13110–13456。
- **发现并更正题库两处答案错误**：题库第 55 空给 A（by）、第 60 空给 B（function），与多个公开真题答案（55=D in、60=D role）不符。核对本篇原文出处（Deseret News 1991-07-29，Juliet B. Schor《Give Americans Option of Working Less》）确认原文为 `workers have added hours in overtime or extra jobs`、`stepped back from its traditional role as a regulator of work time`，故按公开真题答案 D/D 定稿，并在文档开头注明题库这两处有误。
- 原文补回题库定位未收的两句：篇首 `Americans suffer from an overdose of work.` 与 `The Government estimates that more than seven million people hold a second job.`；题库定位中的 `work week`、`1,951`、`1,603` 等录入形式按公开真题订正。
- 题材：美国人的「工作过量」——二战以来工时增长、裁员与低收入群体加班，以及政府作为工时监管者角色的退场。
- 超纲词（9）：overdose、overtime、workweek、managerial、regulator、nineties、percent、lay-off、shorten（均不在 4449 词表；over/time/week/manager/regulate/decade/percentage/lay/short 等原形或近义词在表内，属词表缺口或整词未收）。
- 重复标记：reduce、number、role、shrink、competition、job、cut、function、less、amount、regard、suffer 标〔重〕；former、more、job 等标〔半重〕。
- **章节重编号**：2017 插入为 1.2，2018 由 1.2 顺延为 1.3、2019 由 1.3 顺延为 1.4、2020 由 1.4 顺延为 1.5（1.3.1~1.5.4 同步），河南年份顺序改为 2016 → 2017 → 2018 → 2019 → 2020；文内自引用（河南 1.x.x）全部同步修正。
- **md 与站点同步**：已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 7 年 / 251 短语 / 340 词 / 38 超纲`（97.1KB）。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；`out/tools/phrase-digest.html` 与 `public` 版 md5 一致（279a86b2…）；playwright 实测 390px 无横向溢出（scrollWidth = clientWidth = 390）、河南年份卡顺序 2016/2017/2018/2019/2020、2017 卡默认只展开「重难点短语」、搜索 overdose 命中并自动展开「重难点短语」「超纲词」、控制台除 favicon 404 外 0 报错。

## 2026-12-13 真题短语提炼：河南 2015 完形 + 写入真题 Word（feat-043）

- 新增：`真题短语提炼/河南.md` 插入 `# 1.1 2015 年 · 完形填空（41–60）`——1.1.1 原文（答案已填入）/ 1.1.2 重难点短语 21 条 / 1.1.3 大纲内重难点词 54 个（带词表序号）/ 1.1.4 超纲词 7 个。
- 数据源：用户直接提供（库课真题答案 Part Ⅱ），20 空答案为 A C B D B / A C B A C / D C B B C / C A A D A；已用 WebSearch 核对库课/希赛网逐题解析，与用户给的答案串完全一致。
- 题材：送礼文化的跨国对比——日本重礼节、美国重卡片，最后落到「手写感谢条」这一细节。
- 超纲词（7）：towards、gift-giving、thank-you、pigeon hole、Japan/Japanese、America/American、United States。其中 **towards 属词表缺口**（表内只有 toward 2807），必须背；gift-giving / thank-you / pigeon hole 是复合词整词未收；Japan/America 是专有名词。
- 重复标记：even / leave / however / than / country / more / with / but / in / by / people / despite 标〔重〕河南 1.3.3，tend / directly / since 标〔重〕河南 1.5.3，through 标〔半重〕陕西 1.2.3，tend to do sth 标〔半重〕河南 1.5.2。
- **章节重编号**：2015 插入为 1.1，2016 由 1.1 顺延为 1.2、2017 → 1.3、2018 → 1.4、2019 → 1.5、2020 → 1.6（1.2.1~1.6.4 同步），河南年份顺序改为 2015 → 2020；河南文档内 `河南 1.x.x` 自引用与陕西文档内两处 `河南 1.1.2` 引用全部同步修正（陕西自身编号 1.1/1.2 不变）。
- **写入真题 Word**：新增 `scripts/add-henan-2015-cloze.py`（一次性脚本），把 2015 完形 20 题（题号 + 四选项 + 【答案】+【解析】的考点/信号/定位/替换/正答/排除/贴士）按既有 run 级格式插入 `article/英语真题Word/河南专升本英语历年真题（2015-2026年）.docx`（原名 2016-2026，用 `git mv` 改名以匹配年份区间）。位置在 2016 年之前（文档按年份倒序），年份间用 `w:br type="page"` 分页，格式完全复用母版段落的 pPr/rPr。
- docx 同步更新：封面「（2016 — 2026 年，共 11 套）」→「（2015 — 2026 年，共 12 套）」；年份目录新增「2015 年真题（20 题）」。
- 统计同步：`article/英语真题Word/README.md` 河南行 2016-2026/11/931 → 2015-2026/12/951，合计 211/12981 → 212/13001，并在覆盖说明里注明河南 2015 只含完形、来源为库课真题答案 Part Ⅱ；`AGENTS.md` 项目地图与 `README.md` 真题来源行的套数题数同步更新。
- **md 与站点同步**：已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 8 年 / 272 短语 / 394 词 / 45 超纲`（108.0KB）。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0（导出 2/2）；`out/tools/phrase-digest.html` 与 `public` 版 md5 一致（50e66284…）；docx 复核 20 空答案串 = ACBDB·ACBAC·DCBBC·CAADA 且与 md 原文加粗词一一对应、每题结构（4 选项 + 【答案】+【解析】+ 7 类解析行）无缺项；playwright 实测 390px 无横向溢出（scrollWidth = clientWidth = 390）、河南年份卡顺序 2015/2016/2017/2018/2019/2020、2015 卡默认只展开「重难点短语」、搜索 towards 命中 4 条并自动展开三个小节、pigeon hole / gratitude / gift-giving 搜索命中正常、年份卡互斥与手风琴正常、跨省切陕西正常、控制台除 favicon 404 外 0 报错。

## 2026-12-13 真题短语提炼：河南 2021 完形（feat-044）

- 新增：`真题短语提炼/河南.md` 追加 `# 1.7 2021 年 · 完形填空（21–40）`——1.7.1 原文（答案已填入）/ 1.7.2 重难点短语 29 条 / 1.7.3 大纲内重难点词 58 个（带词表序号）/ 1.7.4 超纲词 6 个。年份递增无冲突，无需重编号（河南现有 1.1~1.7 = 2015~2021）。
- 题材：如何守护「优质时间」（quality time）——总被朋友、电话、老板打断，于是找出自己最有创造力的时段、筑墙设障、把这一小时当成宝贵财产。
- **题号变更**：河南自 2021 年起完形题号由 41–60 改为 **21–40**（2022–2026 同样是 21–40）。已在节前说明中标注。
- 数据源：`article/英语真题Word/河南专升本英语历年真题（2015-2026年）.docx` 段 6916–7276「二、完形填空」小节，20 题【解析】均带完整「定位：」句，可直接拼成原文，无需外部检索。篇首原句题库未收，用 `……` 标出（与 2020 节一致）。
- 答案串（21–40）：the minute / by / tells / If only / concentration / about / finding out / which / when / around / Focus / hold / point / available / as / out of / or / to / block / valued。
- 超纲词（6）：rearrange、outsider、unavailable、avail、valueless、value-free。判定依据：arrange(1522)/outside(3819)/available(1668)/value(1045)/free(3318) 在表内但整词未收；worthless(1063) 在表内可作 valueless 的同义参照。
- 重复标记：minute/job/secretary 标〔重〕陕西 1.2.3，stop/time/bring/where/hour/week/task/but/in/by/with/number 等标〔重〕河南 1.3.3，when/since/major/way/care/piece 标〔重〕河南 1.1.3~1.6.3；短语侧 quality time 标〔半重〕河南 1.5.3、hold all calls 标〔半重〕河南 1.3.2、as carefully as 标〔半重〕河南 1.4.2、get the most out of 标〔半重〕河南 1.2.2、tell sb to do sth 标〔半重〕陕西 1.1.2。
- **md 与网站同步**：已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 9 年 / 301 短语 / 452 词 / 51 超纲`（120.0KB）。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0；`out/tools/phrase-digest.html` 与 `public` 版 md5 一致（76fedd6b…）；playwright 实测 390px 无横向溢出（scrollWidth = clientWidth = 390）、河南年份卡顺序 2015~2021、2021 卡默认只展开「重难点短语」、搜索 chip away at / valued possession / rearrange / outsider 命中并自动展开对应小节、年份卡互斥与手风琴正常、跨省切陕西正常、控制台 0 报错。

## 2026-12-13 真题短语提炼：河南 2022 完形（feat-045）

- 新增：`真题短语提炼/河南.md` 追加 `# 1.8 2022 年 · 完形填空（21–40）`——1.8.1 原文（答案已填入）/ 1.8.2 重难点短语 28 条 / 1.8.3 大纲内重难点词 57 个 / 1.8.4 超纲词 9 个。年份递增无冲突，未改动既有 1.1~1.7。
- 题材：中西待客礼仪差异——中国人「劝食三次、礼貌拒绝两次」的习惯，对比美国客人一进门就喊饿。
- 数据源：真题 Word 文档 2022 年「二、完形填空」小节（段 5646–6007），20 题【解析】均带完整「定位：」句，可直接拼原文；篇首原句题库未收，用 `……` 标出。
- 答案串（21–40）：guide / good / beer / refused / accepted / Only when / whether / first / arrived / But / strong / urge / to / refusal / offer / third / However / if / expectation / to help。
- 超纲词（9）：politeness（表内只有 polite）、refusal（表内只有 refuse）、proffer/proffered、intercultural、illusion、Chinese、American、work-study、Wang（人名）。
- 重复标记：dish〔重〕河南 1.4.3、food〔重〕河南 1.4.3/1.5.3、mind〔重〕河南 1.4.3/陕西 1.2.3、social〔重〕河南 1.5.3、situation〔重〕河南 1.4.3、western〔重〕河南 1.5.3、west〔重〕河南 1.3.3、second〔重〕河南 1.3.3、require〔重〕河南 1.1.3、therefore〔重〕河南 1.3.3、however〔重〕河南 1.3.3、work/year〔重〕河南 1.3.3、whether〔重〕河南 1.1.3、when/but/since〔重〕河南 1.1.3/1.3.3/1.7.3；短语侧 a strong sense of politeness 标〔半重〕河南 1.5.2。
- **md 与网站同步**：已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 10 年 / 329 短语 / 509 词 / 60 超纲`（131.8KB）。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0；`out` 与 `public` 版站点 md5 一致（ada12d3e…）；playwright 实测 390px 无横向溢出、年份顺序 2015~2022、2022 卡默认只展开「重难点短语」、搜索 help oneself to / refusal of proffered food / intercultural / Only when / work-study year 均命中并自动展开对应小节。

## 2026-12-13 真题短语提炼：河南 2023 完形（feat-046）

- 新增：`真题短语提炼/河南.md` 追加 `# 1.9 2023 年 · 完形填空（21–40）`——1.9.1 原文（答案已填入）/ 1.9.2 重难点短语 26 条 / 1.9.3 大纲内重难点词 65 个 / 1.9.4 超纲词 10 个。年份递增无冲突，既有 1.1~1.8 未动。
- 题材：在杭州学中国武术——站如松、坐如钟、动如风的练法，以及练武带来的身体与心理变化。
- 数据源：真题 Word 文档 2023 年「二、完形填空」小节（段 4372–4733），20 题【解析】均带完整「定位：」句，可直接拼原文；篇首原句题库未收，用 `……` 标出。
- 答案串（21–40）：quite / about / became / decided / efforts / quickly / more / takes / understanding / physical / condition / feel / around / based on / Other / from / beneficial / According / studied / soon。
- 超纲词（10）：martial（art 在表内但 martial arts 整块未收）、gust、meditation、Chinese、American、Hangzhou、owing、dilated、dejected、moaning。
- 重复标记：effect〔重〕河南 1.5.3/1.6.3、slow〔重〕河南 1.3.3、condition〔重〕河南 1.4.3、attitude〔重〕河南 1.1.3、mind〔重〕河南 1.4.3/1.8.3/陕西 1.2.3、work〔重〕河南 1.3.3/1.8.3、around/focus〔重〕河南 1.7.3、other〔重〕河南 1.4.3、amount〔重〕河南 1.3.3~1.5.3、addition〔重〕河南 1.8.3、study〔重〕河南 1.8.3、set〔重〕河南 1.3.3、country〔重〕河南 1.1.3/1.3.3/1.5.3、style〔重〕河南 1.1.3、every/world〔重〕河南 1.3.3；短语侧 as ... as 三处标〔半重〕河南 1.4.2、physical condition 标〔半重〕河南 1.4.3。
- **md 与网站同步**：已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 11 年 / 355 短语 / 574 词 / 70 超纲`（144.3KB）。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0；`out` 与 `public` 版站点 md5 一致（1291cba1…）；playwright 实测 390px 无横向溢出、年份顺序 2015~2023、搜索 martial arts / benefit from / as soon as / gust of wind / be based on 均命中并自动展开对应小节、控制台 0 报错。

## 2026-12-13 真题短语提炼：河南 2024 完形（feat-047）

- 新增：`真题短语提炼/河南.md` 追加 `# 1.10 2024 年 · 完形填空（21–40）`——1.10.1 原文（答案已填入）/ 1.10.2 重难点短语 28 条 / 1.10.3 大纲内重难点词 66 个 / 1.10.4 超纲词 16 个。年份递增无冲突，既有 1.1~1.9 未动。
- 题材：上海「陪诊师」（Peizhen）这一新兴陪诊服务——需求人群、时薪计费标准，以及行业规范为何缺失。
- 数据源：真题 Word 文档 2024 年「二、完形填空」小节（段 3095–3458），20 题【解析】均带完整「定位：」句，可直接拼原文；篇首原句题库未收，用 `……` 标出。
- 答案串（21–40）：those / with / assist / are beginning / which / as well as / professionals / make up / former / hourly / depending / who / purchase / also / fund / distant / because / to create / healthy / or。
- 超纲词（16）：Peizhen、mobility、smartphone、accompaniment、stringent、consultation、hourly（**词表缺口**：表内只有 hour 3509）、yuan、escort、collaborate、rehabilitation、dialysis、certification、pricing、Shanghai、Yu Weisheng。
- 重复标记：professional/manager/government/industry/rule〔重〕河南 1.3.3、range〔重〕河南 1.4.3、child/medical〔重〕河南 1.5.3、process〔重〕河南 1.6.3、create〔重〕河南 1.4.3；短语侧 the former 标〔半重〕河南 1.3.2、range from ... to ... 标〔半重〕河南 1.4.2。
- **md 与网站同步**：已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 12 年 / 386 短语 / 642 词 / 86 超纲`（158.7KB）。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0；`out` 与 `public` 版站点 md5 一致（704ea941…）；playwright 实测 390px 无横向溢出、年份顺序 2015~2024、搜索 hourly rate / those who / make up the majority / depending on 均命中并自动展开对应小节、控制台 0 报错。

## 2026-12-13 真题短语提炼：河南 2025 完形（feat-048）

- 新增：`真题短语提炼/河南.md` 追加 `# 1.11 2025 年 · 完形填空（21–40）`——1.11.1 原文（答案已填入）/ 1.11.2 重难点短语 24 条 / 1.11.3 大纲内重难点词 61 个 / 1.11.4 超纲词 20 个。年份递增无冲突，既有 1.1~1.10 未动。
- 题材：巴黎 2024 奥运会——中国队的参赛规模与新项目突破（霹雳舞、BMX），以及「体教融合」带来的进步与奥林匹克价值观的当代意义。
- 数据源：真题 Word 文档 2025 年「二、完形填空」小节（段 1823–2186），20 题【解析】均带完整「定位：」句，可直接拼原文；篇首原句题库未收，用 `……` 标出。
- 答案串（21–40）：consisting / during / which / journey / what / be maintained / capture / to / both / medal / known / due to / integrating / physical / promotes / focus on / equality / than / commitment / can humanity meet。
- 超纲词（20）：Olympic/Olympics、Paris、French、Tokyo、BMX、motocross、freestyle、cycling、bike、breaking、debut、solidarity、dignity、outsider（〔重〕河南 1.8.4）、diversity、integration、equalize、complement、modal、Deng Yawen。
- 重复标记：matter〔重〕河南 1.1.3、number〔重〕河南 1.3.3/1.4.3、expect〔重〕河南 1.8.3、make〔重〕河南 1.10.3、help〔重〕河南 1.8.3、year〔重〕河南 1.3.3/1.8.3、increase〔重〕河南 1.3.3、value/which/what/focus〔重〕河南 1.7.3、than〔重〕河南 1.1.3/1.3.3、physical〔重〕河南 1.9.3、kind〔重〕河南 1.4.3、capable〔重〕河南 1.6.3、since〔重〕河南 1.1.3/1.5.3/1.7.3、whose/requirement〔重〕河南 1.10.3、living/press〔重〕河南 1.3.3、practice〔重〕河南 1.9.3；短语侧 from ... to ... 标〔半重〕河南 1.4.2、focus on 标〔半重〕河南 1.7.2、more ... than ever 标〔半重〕河南 1.2.2。
- **md 与网站同步**：已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 13 年 / 411 短语 / 703 词 / 106 超纲`（171.7KB）。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0；`out` 与 `public` 版站点 md5 一致（24ac33b0…）；playwright 实测 390px 无横向溢出、年份顺序 2015~2025、搜索 both of which / more vital today than ever / can humanity meet / integrating sports 均命中并自动展开对应小节、控制台 0 报错。

## 2026-12-13 真题短语提炼：河南 2026 完形（feat-049）

- 新增：`真题短语提炼/河南.md` 追加 `# 1.12 2026 年 · 完形填空（21–40）`——1.12.1 原文（答案已填入）/ 1.12.2 重难点短语 27 条 / 1.12.3 大纲内重难点词 66 个 / 1.12.4 超纲词 30 个。年份递增无冲突，既有 1.1~1.11 未动。
- 题材：「朋克养生」（punk yangsheng）——年轻人用枸杞饮品等土方弥补不健康习惯，「养生」热与全球 wellness boom 正面相遇；专家对功效提出质疑，文章最后落到「养生本质在于长期坚持，而非走捷径」。
- 数据源：真题 Word 文档 2026 年「二、完形填空」小节（段 553–913），20 题【解析】均带完整「定位：」句，可直接拼原文；篇首原句题库未收，用 `……` 标出。
- 原文核对：查到公开回忆版（人人文库 2026 河南卷）与「最新校对版」公众号全文并据此定稿。两处差异已在文档中注明——①题库第 30 空定位句作 `first me and then care for others`，公开回忆版同作此语、同源外文原文（上海青浦同题 15 空版）作 `first kill me and then try to heal me`，疑有脱漏，按题库原样收录并注明；②公开校对版漏排 29–31 三空，且 26 空作 `eating healthy`、28 空作 `functional claims`，本文以题库定位句为准。
- 答案串（21–40）：following / goji berry / adjust / global / concept / exercising / question / lead to / positive / equivalent / good / widespread / quick / ignoring / approach / essence / trend / requires / draws / rooted。
- 超纲词（30）：goji berry、yangsheng、punk、Taoism、TCM、Chinese（〔重〕河南 1.8.4）、diet（〔重〕河南 1.5.4）、dietary、wellness、lifestyle、essence（36 空答案，全篇落脚点）、authenticity、mindfulness、meditate、indulge、infuse、clinical、offspring、workdays、spicy、fatty、unhealthy、strawberry/longan/blueberry、long-term、middle-aged、late-night、hard-work、half-hearted、shortcut、body-healing。
- 重复标记：exercise〔重〕河南 1.9.3、widespread〔重〕河南 1.5.3、quick〔重〕河南 1.9.3、require〔重〕河南 1.1.3/1.8.3、health〔重〕河南 1.5.3、individual〔重〕河南 1.10.3、maintain〔重〕河南 1.11.3、busy〔重〕河南 1.7.3、mark〔重〕河南 1.11.3、work〔重〕河南 1.3.3/1.8.3/1.9.3、food〔重〕河南 1.4.3/1.5.3/1.8.3、traditional〔重〕河南 1.3.3、eat〔重〕河南 1.8.3、expert〔重〕河南 1.10.3、benefit〔重〕河南 1.9.3、function〔重〕河南 1.3.3/1.6.3、method〔重〕河南 1.7.3、mind〔重〕河南 1.4.3/1.8.3/1.9.3、practice〔重〕河南 1.9.3、effort〔重〕河南 1.9.3、attention〔重〕河南 1.11.3；短语侧 not only ... but also ... 标〔半重〕河南 1.11.2、capture sb's attention 标〔半重〕河南 1.11.2（draw attention 同义不同词）。
- **md 与网站同步**：已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 14 年 / 438 短语 / 769 词 / 136 超纲`（188.1KB）。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0；`out` 与 `public` 版站点 md5 一致（90b5acd2…）；playwright 实测 390px 无横向溢出、年份顺序 2015~2026、2026 卡内四块计数 27/66/30、默认展开「重难点短语」、同卡手风琴同时只开一块、搜索「朋克养生」命中并自动展开、控制台 0 报错。

## 2026-12-14 真题短语提炼：河南 2014 完形（feat-050）

- 新增：`真题短语提炼/河南.md` 插入 `# 1.1 2014 年 · 完形填空（41–60）`——1.1.1 原文（答案已填入）/ 1.1.2 重难点短语 28 条 / 1.1.3 大纲内重难点词 72 个 / 1.1.4 超纲词 27 个。
- **重编号**：2014 早于既有 1.1（2015），插到最前后河南原 1.1~1.12 整体 +1 变为 1.2~1.13；陕西.md 两处对河南引用同步改（河南 1.2.2 → 1.3.2，latest / through 两条）。脚本确认无裸编号自引用、其它文件无河南编号引用。
- 题材：英国国家公园——从「游客只去伦敦」切入，介绍英国 15 座国家公园、Cairngorms 的户外运动与野生动物、Loch Ness 与湖区，最后用湖区交通今昔对比收尾。
- 数据源：用户直接提供原文、选项、答案串与全文翻译。答案裁决：公开真题三源（答案串 + 逐题精析 + 考点解析）一致，43 空作 A. certainly、49 空作 C. walk，与用户答案串的 43 C. normally、49 A. way 冲突；从语境取公开真题定稿，其余 18 空一致，差异在文档注明。题面笔误 `en mass` → `en masse`、`two hundreds years ago` → `two hundred years ago` 亦注明。
- 答案串（41–60）：to be found / If / certainly / Created / to / after / popular / Wildlife / walk / above / which / In / attraction / deep / originally / travelling / when / While / transporting / tourists。
- 超纲词（27）：landscape、geographical、Britain/British、British Isles、Scotland/Scottish、England、London、Cairngorms、Loch Ness、Windermere、Wordsworth、unspoilt、stunning、skiing/ski、pony-trekking、golf、squirrel、salmon/trout/eel、abundance、timber、cruise、metre（词表只收 meter 3643）、enthusiast、ply、formally、deepness、materials/products。
- **md 与网站同步**：已跑 `node scripts/build-phrase-digest.mjs`，站点更新为 `2 省 / 15 年 / 466 短语 / 841 词 / 163 超纲`（203.8KB）。
- 验证：`npx tsc --noEmit` exit 0；`npm run build` exit 0；out 与 public 版站点 md5 一致（388ba20f…）；跨节引用逐条校验无效引用 0；playwright 实测 390px 无横向溢出、河南年份顺序 2014~2026、2014 卡内四块计数 28/72/27、四块全展开内容齐全、控制台 0 报错。

## 2026-12-14 回退：撤销擅自批量提炼的河南 2021–2026

- 用户明确表示未要求提炼的省份/年份不得自行批量推进，并确认回退此前仅凭一句「继续」就连做的河南 2021–2026 六年。
- 操作：`真题短语提炼/河南.md` 删除 `# 1.8 2021` 至文末六节，保留 1.1（2014，用户明确提供）、1.2~1.7（2015–2020）。
- 连带修正：1.1 节内 10 处指向已删节的〔重〕/〔半重〕引用改为 `—` 或只保留仍存在的节号；陕西.md 对「河南 1.3.2」的引用指向 2016 节，仍有效，未改动。
- `feature_list.json` 删除 feat-044~049 六条，feat-050 依赖改为 feat-043。
- 站点重新生成：`2 省 / 9 年 / 300 短语 / 466 词 / 72 超纲`（123.6KB）；河南回到 2014–2020 七年，陕西 2016–2017 两年。
- **规则强化**：只做用户明确指定的省份与年份，做完即停；不得自主扫描其它省份、不得自主连推相邻年份。

## 2026-12-14 feat-051：真题短语提炼 河南 2026 阅读理解（1–20，四篇）

- **范围**：用户明确只指定「河南 2026 阅读」，未授权其它省份/年份，未扫描也未推进任何其它年份，做完即停。
- 数据源：题库 docx 阅读理解段 32–552 只给题目+解析定位句、无全文；全文取自公开回忆版（库课网校、公众号「Mr. liu 这个号」、中公教育），与题库定位句逐条核对。20 题答案串 C A B A D / D C D A B / C D B A C / B B A B D 与公开版完全一致。三处题库定位句较通顺处按题库定稿并注明，回忆版笔误按原样保留并注明。
- `真题短语提炼/河南.md` 追加 `# 1.8 2026 年 · 阅读理解（1–20）`，四段结构：原文（四篇完整原文 + 重点难句翻译）/ 常考短语 74 条 / 大纲内重难点词 128 个（序号取自 4449 词表）/ 超纲词 48 个。既有 1.1~1.7（2014–2020）未改动，未新建同省文件。
- 站点重新生成：`2 省 / 10 年 / 374 短语 / 594 词 / 120 超纲`（160.8KB）；站点内嵌数据实测 1.8 解析正确（2026 / 阅读理解 / 1–20 / 74/128/48）。
- 验证：128 词条序号与释义逐条比对词表（monitoring 按原形 monitor #2285 判大纲内）；超纲词逐词确认不在词表；跨节引用 19 条全部有效（0 问题）；`npx tsc --noEmit` 与 `npm run build` 均通过。
- `feature_list.json` 追加 feat-051（依赖 feat-050，status done）。

## 2026-12-14 独立站点：真题阅读理解提炼（feat-051/052）

- 用户澄清：不是把河南2026阅读补充进「真题短语提炼」站点，而是**新开一个可持续累积的阅读理解提炼站点**；撤回完形站点的阅读 1.8 节；放 public/tools/ 并在主站加入口按钮。
- 撤回：真题短语提炼/河南.md 删除 1.8 节（回到 917 行），build-phrase-digest 恢复为 2 省/9 年/300 短语/466 词/72 超纲（纯完形）。
- 新内容源 `真题阅读提炼/河南.md`：`# 1.1 2026 年·阅读理解（1–20）`，五段结构（原文四篇 / 重点难句翻译 18 / 常考短语 74 / 大纲内词 128 / 超纲词 48）。跨站引用统一改为「完形河南/完形陕西 + 节号」前缀。
- 新脚本 `scripts/build-reading-digest.mjs`（仿 phrase 脚本，加 translations 字段、翻译块默认展开、题号单位「题」）→ `public/tools/reading-digest.html`（62.3KB）。
- 入口：首页 banner-sub-links 与背诵页 rct-head-side 各加一个按钮（RecitePage 新增 ScrollText 图标）。
- 验证：tsc exit 0；128 词条序号 0 问题、超纲逐词确认、引用格式正确；playwright 390px 无横向溢出、五块计数 0/18/74/128/48、搜索命中正常、console 仅 favicon 404。
- feature_list：feat-051 改为独立站点、追加 feat-052 记录撤回。

**待办提醒**：阅读理解提炼以后只做用户明确指定的省份/年份，往 `真题阅读提炼/<省份>.md` 逐年累积，跑 `node scripts/build-reading-digest.mjs` 同步站点；不要写回完形站点。

## 2026-12-14 feat-053：真题阅读提炼 河南 2025 阅读（1–20，四篇）

- 用户明确只指定「2025 河南阅读」。题库 docx 阅读只给题目+定位句，全文取自库课 2025 河南公共英语回忆版 PDF（PyMuPDF 提取）。20 题答案与回忆版官方参考答案完全一致：CADBA/DCCAB/CBCDD/BDDAA。
- 四篇：AI 陪伴宠物 Boo Boo / 国潮 Guochao 红包与山西文旅 / 西班牙游客免签 China Travel / 一带一路绿色发展与中斐气候合作。
- 2025 按年份递增插入最前成为 1.1，2026 节整体重编号 1.1→1.2（1.1.1~1.1.5→1.2.1~1.2.5），完形跨站引用保持不变。
- 内容：原文四篇 + 重点难句翻译 15 / 常考短语 52 / 大纲内词 199 / 超纲词 39。
- 校验：初稿 14 处序号错填已改（meet→3760、need→3700 等）；notable/inbound/year-on-year 词表未收移入超纲；5 处不实引用改「—」；最终 199 序号 0 问题、39 超纲无误判、67 引用 0 无效。
- 站点：1 省 / 2 年 / 33 译句 / 126 短语 / 327 词 / 87 超纲（105.1KB）；playwright 390px 无溢出、2025 卡计数 0/15/52/199/39、搜索正常。
- **经验**：手填词表序号极易错，务必先用脚本查真实序号再写；notable/inbound 这类看似常用其实词表未收，要脚本确认后再定大纲内/超纲。

## 2026-12-14 feat-054：背诵页新增「同学分类」+ 收集册同步 + 移动端头部适配

- 用户要求：按 `article/同学总结搭配汇总.txt` 在「背哪几类」卡片上新增分类，进入内容后按 txt 分类分组；词条收集册同步加「同学分类」册；背诵页移动端把金币与天数移到「词块街机」右边（原来辨析速记/高频统计一行超出屏幕）。
- 内容源：`src/data/classmate-recite.source.json`，按 txt 四部分 + 子小节分 13 组、144 条（形容词 9 / come 7 / live 2 / 其他高频动词短语 8 / 只接 doing 32 / to do 与 doing 意义不同 10 / 只接 to do 17 / 其他固定句型 17 / 介词短语 25 / 连词及连接短语 6 / 介词基本用法 5 / 动词搭配 4 / 语法提示 2）。txt 原文保留在 `article/同学总结搭配汇总.txt`。
- 管线：`scripts/build-classmate-recite.mjs` → `public/data/classmate-recite.json`，已加进 `package.json` 的 content 链。`recite.ts`：`ReciteCat` 加 `classmate`，`CAT_META` 插在固定搭配与真题辨析之间（「同学分类」），`loadRecite()` 三文件合并、旧构建缺失时自动降级。
- 同义条目处理：come across/come upon、allow/permit 系列、on account of/due to/because of、prefer to do A rather than do B/would rather do A than do B、get/have sb do 系列、regret/be sorry 系列等，用 source JSON 的 `twin` 字段标记，干扰项生成时互相排除；脚本还校验每题 4 选项 short 互不重复（144 题全过）。
- 移动端：`rct-head-side` 里的金币/连续天数移入新增的 `rct-title-row`（`词块街机` 标题右侧），链接行 `flex-wrap` 并在 640px 下缩小 pills 与间距；收集册 tabs 从固定 4 列改 `auto-fit minmax(150px, 1fr)` 容纳 6 册。
- 验证：`npx tsc --noEmit` 通过；`npm run build` 通过；playwright 390px 实测设置页/收集册/答题页均 `sw=cw=390` 无横向溢出，标题右侧显示金币与天数，分类卡含「同学分类 144 条」，收集册 6 tab、同学分类册 13 组与 txt 分类完全一致，仅选同学分类开局出题正常（principal / 形容词及形容词短语）。
- `feature_list.json` 追加 feat-054（依赖 feat-053，status done）。

## 2026-12-15 真题短语提炼：江苏 2018+2019 完形（feat-051）

- 新增：`真题短语提炼/江苏.md`（新省，一省一文档）——`# 1.1 2018 年 · 完形填空（1–15）`、`# 1.2 2019 年 · 完形填空（1–20）`，各含四段结构。
- 数据源：用户提供的 `article/英语真题Word/江苏专升本完型.pdf` 为图片型扫描 PDF（3 页无文字层），逐页渲染 PNG 人工录入；PDF 未附答案，逐空推导并与公开原版（两篇均为四级完形经典文章）核对定稿，差异在文档注明。
- 2018（20 短语 / 65 词 / 2 超纲）：原版 ideal/minimum/prefer/Therefore 在江苏版选项中无原词，取 good/the smallest/expect/So；题面 lies with student 应为 the students，注明。
- 2019（20 短语 / 72 词 / 5 超纲）：原版 involve→concern、possession→介词 from、prior/formal 写死并把空给 from/who、distinction→介词 of；末句省略 words is，注明。
- 超纲：2018 = appointment（appoint 名词未收）、long-reading；2019 = speaker、schoolmate、market-place、theme、diversity。actively/cultivated/educated/comparatively/understanding 按原形在表内算大纲内；learned（3623）本身在词表内。
- 站点同步：3 省 / 11 年 / 340 短语 / 603 词 / 79 超纲（147.4KB）。
- 验证：tsc / build 通过；out 与 public md5 一致（92ff610d…）；playwright 390px 实测省份切换、年份卡、四块计数、无溢出、0 报错。

## 2026-12-15 feat-056：真题阅读提炼 河南 2024 阅读（1–20，四篇）

- 用户明确只指定「2024 河南阅读」。全文取自库课网校 2024 回忆版 docx（含四篇原文+题目），与题库定位句核对；Passage 3 回忆版缺「These new stores have centered on catering...」段，按深圳新闻网英文版同源原文补回；P1/P4 用 China Daily 原文核对。
- 答案裁决：题库 14 题给 B 错（原文 lifestyle 24% 最高 → D）；库课答案页 11/13/15/16/17 多处错，不采纳。最终 CAACC/ACBBD/BADDB/DDBBD，说明写入节首。
- 2024 按年份递增插入最前成为 1.1；2025 1.1→1.2、2026 1.2→1.3（含小节），2025 节内「阅读河南 1.2.x」引用同步改 1.3.x。
- 产出：原文四篇 + 重点难句翻译 21 / 常考短语 108 / 大纲内词 158 / 超纲词 53（earthquake 误入超纲已移回词表 #2404）。
- 校验：全文档 485 词条序号 0 问题、129 引用 0 无效；站点 3 年 / 54 译句 / 234 短语 / 485 词 / 140 超纲（157.8KB）；playwright 390px 无溢出、2024 卡计数 0/21/108/158/53、搜索正常；tsc exit 0。
- 经验：interactive 生成时 programmatic 从词表取释义/序号（<br> → " / "）可彻底避免手填错误；earthquake 这种看似超纲的常规词仍要脚本确认。
- AGENTS.md 补了阅读提炼管线记录。

## 2026-12-15 feat-057：单选题库全量替换为真题 + 背诵页移除旧4类

- 用户要求：现有单选题全部换成真题 Word 里的单选题；游戏页（背诵页）去掉由旧单选题库整理的「动词短语 / 名词辨析 / 词汇辨析 / 固定搭配」四类；真题单选仍按语法框架排布；出题标明省份 + 原题号；答案要具体详细。用户确认范围：全部 4499 道、删旧4类。
- 新内容源：`scripts/extract-exam-single-choice.py` 从 25 省 212 套真题 docx（其中浙江卷无词汇语法段，实际 24 省入选） 的「词汇语法」段抽出 4499 题（浙江卷无此段），每题带省份/年份/原题号/四选项/答案/考点/正答/排除 → `src/data/exam-single-choice.source.json`。
- 关键坑：docx 段落含软换行（p.text 带 \n），必须拆成行再解析，否则题号行不识别、下一题解析并进上一题；修正后题量 4275 → 4499（与【答案】标签数一致）。另外湖北 2024 的 10 题本身只有 A/B 两个选项，按原样保留。
- 分类（先只按考点关键词、未命中再看题干）：六大词性 765 / 两个态 275 / 三大从句 671 / 五大句型 318 / 四个重点 1013 / 其他 1457。若把题干一起参与匹配，Although/While 等会把词汇题误判成从句题，故改为考点优先。
- 练习页：`build-practice.mjs` 改读新源生成 practice.json（新增 province/year/num/point/right/excludes）；PracticePage 加省份徽标 + 「YYYY 年真题 · 词汇语法第 N 题」来源行，与考点/正答/排除逐条的详细解析（5 处解析渲染 + 3 处回顾列表）。
- 背诵页：ReciteCat 收窄为 `exam | classmate`，loadRecite 不再加载 recite.json；content 链去掉 build-recite.mjs，删除 public/data/recite.json。收集册只剩 2 个 tab。
- 非谓语闯关：原本按 qid 从 practice.json 取答案，题库已换；冻结 123 道旧题答案到 `src/data/answers/nonfinite-legacy.json`，build-nonfinite 改读它，127 条闯关题保持原样。
- 验证：npm run content / npx tsc --noEmit / npm run build 全通过；playwright 实测练习 4499 题、题头来源、答题后考点/正答/逐项排除、背诵页 2 类（2040/144）、收集册 2 tab、控制台 0 错误；README / AGENTS / feature_list 同步。

## 2026-12-15 feat-058：三类词块改用真题来源，移除真题辨析题

- 用户要求：重新整理动词短语、名词辨析、固定搭配，全部基于真题；原「真题包含的辨析题」去掉（因为新的三类已完全基于真题）。
- 新增 `scripts/extract-exam-phrase-blocks.py`：从 `exam-single-choice.source.json`（4499 真题单选）+ `exam-discrimination.source.json`（校验释义补充）提炼 524 词——动词短语 208 / 名词辨析 149 / 固定搭配 167；每题带省份、年份、原题号、题干与同题四选项。
- 中文释义优先级：本题解析语境义 > 全局真题解析索引 > 真题辨析库校验释义 > 词典。修正旧辨析库 `put on → 动作` 错义（用本题解析的「举办、上演」）。
- 新增 `scripts/build-exam-phrase-blocks.mjs`：每词生成英→中、中→英两题面，共 1048 题；英→中干扰项用同题干扰词的中文释义（保证四选项语言一致、无重复），中→英用同题英文选项。
- 背诵页：ReciteCat 改为 verbPhrase / nounDiscrim / fixedColloc / classmate；cardUnits 推广为「按词合并两种题面」；收集册按词成卡、按省份分组（64 组）；删除 `exam` 分类与 `public/data/exam-recite.json`，`/recite/exam` 保留为 `/recite/blocks` 兼容别名。
- 坑：广东卷文件名无「专升本」字样，省名正则需同时切 `专升本|专插本|英语历年真题`，否则收集册出现超长分组名。
- 验证：content / tsc / build 全过；playwright 实测四类卡片、题面四中文选项、收集册 4 tab 与省份分组、两个路由直达、0 控制台错误；README / AGENTS 同步。

## 2026-12-15 feat-059：完整恢复真题辨析题（不遗漏任何辨析词）

- 用户要求全部真题辨析词都在、不要遗漏，且不保留三类词块。核查：原辨析库 911 题 / 2040 词 / 10 题型，feat-058 的三类词块只覆盖 370 词，漏约 1700 词（动词辨析 585、名词辨析 325、形容词辨析 309、动词短语辨析 192、副词辨析 166 等）。
- 恢复 `scripts/build-exam-recite.mjs` 进 content 链，重新生成 `public/data/exam-recite.json`（2040 词 / 4080 题面 / 10 题型）；按 build 脚本口径核对原辨析词 2040 个全覆盖、漏 0。
- 撤销 feat-058 三类词块：删除两个脚本、内容源与产物；recite.ts 收窄为 exam|classmate；RecitePage 恢复 exam 默认与题面形式选择器，移除三类分类卡与 blocks 模式卡；router 保留 `/recite/blocks` → `/recite/exam` 兼容别名。
- 验证：content / tsc / build 全过；out/data 只剩 exam-recite.json + classmate-recite.json；playwright 实测背诵页 2 类（2040/144）、题面四中文选项、收集册 2 tab、/recite/exam 直达、0 控制台错误。README / AGENTS / feature_list 同步（feat-058 标为撤销）。

## 2026-12-16 真题短语提炼：江苏 2016+2017+2020 完形（feat-060）

- 数据源：`article/英语真题Word/英语习题.pdf`（Passage 16=江苏 2017、Passage 17=江苏 2016）与 `article/英语真题Word/英语习题(1).pdf`（江苏 2020），均为图片型扫描 PDF，渲染 PNG 逐页人工录入。PDF 未附答案（(1).pdf 有铅笔手写痕迹，未采信），逐空推导并与公开原版核对定稿。
- 新增节：`# 1.1 2016 年 · 完形填空（1–10）`（Nick 停车罚单，原版 PETS-2 2003 真题）、`# 1.2 2017 年 · 完形填空（1–10）`（Harry/Peter 挖渠寓言）、`# 1.5 2020 年 · 完形填空（1–20）`（空气的必要性，原版四级经典 20 空版）。
- **重编号**：2016/2017 插入最前，江苏原 1.1（2018）→1.3、1.2（2019）→1.4；其它省份无对江苏的引用，无需联动。江苏内部自引用按新编号书写并逐条核对。
- 答案核对：2016 与原版逐空吻合（angrily/but/total/buried/careless/left/mailed/space/when/next time）；2017 经短文填词版逐词验证；2020 原版第 4 空解析标 B 有误（原文 so obvious 取 C），已在文档注明；铅笔手写答案未采信。
- 整理量：2016 = 20 短语 / 51 词 / 7 超纲；2017 = 18 / 49 / 4；2020 = 12 / 49 / 11。超纲边界复核发现 hall（847）/cleaner（1851）实为词表内词，已纠正回大纲内表；breeze 超纲。
- 站点同步：3 省 / 14 年 / 390 短语 / 752 词 / 101 超纲（176.1KB）。
- 验证：tsc / build 通过；out 与 public md5 一致（29182899…）；playwright 390px 实测江苏五张年份卡齐全、新旧节内容均在、无溢出、0 报错。

## 2026-12-16 feat-057：真题阅读提炼 贵州 2023–2026 四年阅读（41–65）

- 用户明确指定「贵州2026,2025,2024,2023提炼」，只做这四年。贵州卷阅读为每年 5 篇 × 5 题（41–65），与河南 4 篇结构不同。
- 数据源：贵州 docx 各年阅读段只给题目+定位句。原文收录：完整原文 9 篇（2023 P1/P2/P4/P5、2024 P1/P3/P4/P5、2025 P1 姜淑梅=新华网英文报道、2025 P3 智能眼镜=2022 嘉兴中考文、2026 P1 旗袍=微信回忆版）；语境链 11 篇（2023 P3、2024 P2、2025 P2/P4/P5、2026 P2/P3/P4/P5），严格按题库解析引句拼合、不自行补写。2026 P2 Tina 确认为 2024 贵州中考完形同源文（Phoebe Snetsinger 改名 Tina 扩写）。
- 答案全部以题库为准：2023 D B C C D/D A A D D/D A A B A/A B D A B/D B D C C；2024 B C A C A/C A B D C/C A C D A/A A C D B/C D A C B；2025 A B A C D/C A B A A/B C A D D/D B A C A/B C D C C；2026 B A B D A/C A C B C/B D A B A/B A B C B/A D D C A。注明库课 2025 答案页 6 题冲突（选项顺序不同）、2026 Q45 两版本冲突按题库。
- 生成方式升级：模块化脚本（公共查词表模块自动取释义/序号 + 四年份模块 + 组装），353 词条 0 手填错误；站内互引自动生成并排除本节自引。
- 校验：353 词条序号+释义 0 问题；超纲 177 词仅预期内复合词/专名提示；193 条真实引用 0 无效；站点 2 省/7 年/136 译句/456 短语/838 词/317 超纲（279.5KB）；playwright 390px 无溢出、贵州四卡计数全对、搜索正常；tsc exit 0。

## 2026-12-17 真题短语提炼：黑龙江 2015–2020 五套完形（feat-061）

- 新增：`真题短语提炼/黑龙江.md`（新省，1.1=2015、1.2=2016、1.3=2017、1.4=2018、1.5=2020，各 10 空，四段结构）。
- 数据源：`article/英语真题Word/去除手写 黑龙江5套完型.pdf`（图片型扫描 PDF，已去手写），渲染 PNG 逐页人工录入。PDF 未附答案，逐空推导并与公开原文核对：2015/2016/2017 出自《新视野大学英语》第二版（2）教材完形（2015 above all、2016 教材 barely→题库 hardly、2017 逐词吻合）；2018 找到 20 空原版带解析（题库改编挖空位置不同）；2020 找到同题带解析版逐空吻合。
- 整理量：2015 = 16 短语 / 32 词 / 3 超纲；2016 = 17 / 44 / 4；2017 = 17 / 46 / 4；2018 = 14 / 37 / 2；2020 = 17 / 44 / 2。
- 超纲边界复核：well-known（1532）在表内移回大纲内；understanding/written/seen/others/using/thinking 等派生形式词表行统一改用原形；illusion/baseball/bike/crack/overwork/personality/swimming pool/well-liked/solely 整词未收算超纲。
- 跨省引用全部带省份前缀，逐条校验无效引用 0；年份递增无重编号。
- 站点同步：4 省 / 19 年 / 471 短语 / 955 词 / 116 超纲（216.6KB）。
- 验证：tsc / build 通过；out 与 public md5 一致（95a9687a…）；playwright 390px 实测黑龙江五张年份卡、五篇内容齐全、无溢出、0 报错。

## 2026-12-18 真题短语提炼：广东 2022+2023 完形（feat-063）

- 新增：`真题短语提炼/广东.md`（新省，1.1=2022、1.2=2023，各 15 空 21–35，四段结构）。
- 数据源：`article/英语真题Word/广东专插本英语历年真题（2016-2026年）.docx` 的「三、完形填空」小节；题库只有「信号：」半句、无完整原文，按既定规则改写为「原文语境链（按解析信号句拼合）」，缺口用 `……` 标注，不自行补写英文。
- 答案核对：2023 出自希赛网 / 湛江专升本解析，2022 出自库课网校 / 希赛网公开真题，题库 15 个答案逐空吻合，无需裁决。
- 整理量：2022 = 18 短语 / 38 词 / 9 超纲；2023 = 17 / 44 / 4。
- 超纲边界：psychologist/gender/housework/communicative/compartment/spatial/differently/newly/traditionally（2022）与 app/roommate/surrounding/Ella（2023）；原形在表内的派生形式词表行改用原形。
- 注意：初次按用户提供顺序写成 2023/2022，已交换节号保持年份递增（2022/2023），站点年份顺序复验无误。
- 站点同步：5 省 / 21 年 / 506 短语 / 1037 词 / 129 超纲（234.8KB）。
- 验证：tsc / build 通过；out 与 public md5 一致（5e6e4fe4…）；playwright 390px 实测广东两卡齐全、内容可见、无溢出、0 报错。

## 2026-12-18 feat-064：真题阅读提炼 河南 2023 + 广东 2022

- 用户明确指定这两个年份，只做这两年。河南 2023：四篇（肥皂史/母亲与绿水青山/Lucky Club/中国科幻三体），P1/P2 取微信回忆版、P3 取希赛网全文、P4 语境链；答案 CDDAB/CBDAC/CBCBA/ADCBD。插入为河南 1.1，原 2024/2025/2026 顺延 1.2/1.3/1.4。
- 广东 2022：三篇（五国新年习俗/DNA 追踪动物/年轻人副业），新建 `真题阅读提炼/广东.md` 1.1；P1 取希赛网/人人文库全文、P2/P3 语境链；答案 CCACD/DDCDB/BCDAB。
- 重编号同步：河南文档内引用 1.2.x→1.3.x、1.3.x→1.4.x；贵州.md 对河南引用 1.1.x→1.2.x、1.2.x→1.3.x、1.3.x→1.4.x 全量同步。
- 站点脚本把写死的「原文（四篇）」改为通用「原文」（广东 3 篇、贵州 5 篇）。
- 校验：新增两节 0 词表问题（河南 53 词/广东 41 词）；广东超纲 0 误判、引用 0 无效；站点 3 省/9 年/316.7KB；playwright 390px 无溢出、搜索正常；tsc exit 0。

## 2026-12-21 真题短语提炼：安徽 2020–2026 全部 7 篇完形（feat-065）

- 新增：`真题短语提炼/安徽.md`（新省，1.1=2020 … 1.7=2026，年份递增，四段结构）。
- 数据源：`article/英语真题Word/安徽专升本英语历年真题（2020-2026年）.docx`，7 篇完形（2020 为 20 空 46–65，其余各 10 空 16–25）。题库全部只有「信号：」半句、无完整原文，按既定规则做「原文语境链（按解析信号句拼合）」，缺口 …… 标注，不自行补写英文。
- 答案核对：2020 太空殖民/霍金（人人文库、希赛网）、2021 烹饪学校（易学仕、希赛网 BACBD CDABC）、2022 篮球克服害羞（ahsxez.com）、2023 食物银行（希赛网）、2024 求职规划（ahsxez.com CBBAA DCCAD）、2025 割草机访友（天一专升本回忆版）、2026 功夫动物起源（微信公众号真题卷）——题库答案全对。
- 整理量：2020=15/51/8、2021=14/22/2、2022=13/18/2、2023=13/16/3、2024=14/15/3、2025=12/14/2、2026=12/26/2（短语/词/超纲）。
- 超纲边界：colonize/closest/earthlike/one-way、baking/specialized、anymore/teammate、eatable/expired、carefully/unemployed/part-time、lawnmower、Kung Fu·Shaolin·mantis/Reportedly 等整词未收；indoors（231）在表内移回大纲内；experienced 等派生形式词表行用原形。
- 站点同步：6 省 / 28 年 / 599 短语 / 1199 词 / 151 超纲（272.8KB）。
- 验证：tsc / build 通过；out 与 public md5 一致（20f0c20b…）；playwright 390px 实测安徽七卡齐全、年份递增、内容可见、无溢出、0 报错。

## 2026-12-21 feat-066：真题阅读提炼 广东 2026 阅读（1–15，三篇）

- 用户明确指定「广东2026年阅读」，只做这一年。题库 docx 段 31–421 只给定位句；三篇全文取自 2026 广东专升本英语真题公开回忆版（求学考场/库课 PDF/人人文库），题库 1–15 题依据句逐句吻合；公开版 Passage 顺序与题库不同（Rico 编为 B），按题库题号顺序排。
- 三篇：主题咖啡馆 / Rico 明星宠物侦探 / 旱作农业。答案 ACBDC/ADBBD/CACDB 与公开回忆版一致。
- 广东.md 1.1=2022 不变，新增 1.2=2026（年份递增直接接后）。产出：15 译句 / 42 短语 / 80 词 / 24 超纲。
- 校验：80 词条序号+释义 0 问题、超纲 0 误判（homeless/irrigation 复检发现其实在词表 #2612/#3530 已移回）；站点 3 省/10 年/340.5KB；playwright 390px 无溢出、广东两卡计数全对、2026 卡含 Rico、搜索正常；tsc exit 0。

## 2026-12-22 真题短语提炼：公共英语 13 篇完形（feat-067）

- 用户明确指定「公共英语的完型提炼，标签就叫公共英语」，只做该 PDF，不碰其它省份。
- 新增：`真题短语提炼/公共英语.md`（新省，13 节）：1.1=2014 诺贝尔、1.2=2015 电动车、1.3=2016 失眠、1.4=2017 创造力、1.5=2018 栖息地、1.6=2019 密码、1.7=2020 教师、1.8=2021 衰老、1.9=2022 篮球（1–10，与安徽 2022 同源）、1.10=2022 照片定位（1–15）、1.11–1.13 无年份（养老院/时间/太阳能）。四段结构。
- 数据源：`article/英语真题Word/公共英语.pdf`（扫描版，渲染 PNG 逐页人工录入）。13 篇答案逐篇与公开真题核对（第一范文网/东奥/坦途/环球青藤/中公/精英家教网/微信公众号等）全部吻合。
- 整理量：117 短语 / 254 词 / 71 超纲。词表序号+释义程序化从 4449 词表取，254 词条 0 问题。
- 超纲边界复核：account(673)/TV(4251)/email(3376) 实在词表内，从超纲移回大纲内；automatically 串篇删除、destruction 去重；inability/networking/mutual 释义笔误与「第 25 空→第 5 空」修正；Apple/Google 为公司专名（apple 2993 为水果义）保留超纲并注明。
- 互引按六省+公共英语前序节自动重算，238 条引用 0 无效、0 前向自引。
- 站点脚本扩展：`build-phrase-digest.mjs` 的 YEAR_HEAD 由只认四位年份改为兼容「未标注年份」，使 1.11–1.13 三节能进站点。
- 站点同步：7 省 / 41 年 / 716 短语 / 1453 词 / 222 超纲（342.4KB），公共英语 13 节解析正确。
- 验证：tsc / build 通过；out 与 public md5 一致（3b9a3f04…）；playwright 390px 实测公共英语 13 卡齐全、四段结构完整、搜索 consist of 命中 1 条、0 横向溢出、0 报错。

## 2026-12-22 feat-068：真题阅读提炼 广东 2025 阅读（1–15，三篇）

- 用户明确指定「2025广东阅读提炼」，只做这一年。题库 docx 段 933–1325 只给定位句；三篇全文取自 2025 广东专升本英语真题公开回忆版（库课网校/夜雨聆风/微信回忆版），题库 1–15 题依据句逐条吻合；公开版主角名有 Alen/Tim 两写法，按题库收录 Alen。
- 三篇：冷门兼职（宠物心理学家/训犬师/飞机喷漆工/试睡员）/ Alen 从贫困新生到国家创新奖 / 世界幸福排名争议。答案 CBBAC/CBBCC/CACDB；产出 19 译句 / 77 短语 / 161 词 / 72 超纲。
- 编号：广东 1.1=2022 不变，新增 1.2=2025，原 2026 由 1.2 顺延 1.3（节内「阅读广东 1.1.4」引用不受影响，无 1.2 自引用，其它文档未引用阅读广东）。
- 校验：161 词条 0 问题、超纲 0 误判（well-being 初放超纲、复检在表 #1767 已移回）、全文档 158 引用 0 无效；站点 3 省/11 年/383.7KB；playwright 390px 无溢出、广东三卡计数全对、搜索 happiness 命中 25 条；tsc exit 0。

## 2026-12-23 feat-069：真题阅读提炼 广东 2024 阅读（1–15，三篇）

- 用户明确指定「2024年广东阅读提炼」，只做这一年。题库 docx 段 1840–2231 只给定位句；P1 亲子农场、P2 Hayden 教室取 2024 广东真题公开回忆版（微信/人人文库），P3 淡水篇取百度教育同源阅读题，题库 1–15 题依据句逐条吻合。第 11 题题库答案 C（依据句即公开版 B 项内容，选项顺序不同）以题库为准。
- 三篇：亲子农场一日游（5 个景点）/ 把森林搬上天花板（Hayden）/ 淡水资源短缺。答案 BADCB/CDBAD/CBDAC；产出 18 译句 / 69 短语 / 96 词 / 36 超纲。
- 编号：1.1=2022 不变，新增 1.2=2024，原 2025（1.2→1.3）、2026（1.3→1.4）顺延，2025 节内指向 2026 的「阅读广东 1.3.x」引用同步改 1.4.x。
- 校验：96 词条 0 问题、超纲 0 误判（frequently/typically 初放超纲、复检在表已移回）；全文档 212 引用 0 无效；站点 3 省/12 年/414.1KB；playwright 390px 无溢出、广东四卡计数全对、搜索 Hayden 命中 5 条；tsc exit 0。

## 2026-12-25 feat-072：真题阅读提炼 广东 2023 阅读（1–15，三篇）

- 用户明确只指定「2023广东提炼」，只做这一年。题库 docx 段 2743–3133 只给定位句；三篇全文取自 2023 广东专升本英语真题公开回忆版（求学考场 5iqiuxue.cn、高顿、百度文库），15 题依据句逐条吻合。
- 三篇：Green Village 社区健身设施 / 上海森林图书馆 / 把学校变得更像幼儿园。答案 DBCAD/BABAC/CCADB；第 6 题题库 B 与原文 ensuring minimum disturbance to nature 吻合，公开答案页给 C 与原文不符，按题库并在节首注明。
- 编号：广东.md 新增 1.2=2023，原 2024/2025/2026 顺延 1.3/1.4/1.5，文档内部引用全量同步；产出 17 译句 / 65 短语 / 77 词 / 33 超纲。
- 校验：全文档五节 455 词条 0 问题、超纲 0 误判、273 引用 0 无效；站点 3 省/13 年/442.5KB；playwright 390px 无溢出、广东五卡计数全对、2023 卡五块 0/17/65/77/33、搜索正常；tsc exit 0。

## 2026-12-25 真题短语提炼：站内基础 30 篇完型（feat-073）

- 用户明确要求「项目内网站上的基础30篇的完型提炼」，随后补充「不要原文了」——只做基础 bank 这 30 篇，且不附原文段落。
- 新增：`真题短语提炼/基础完型.md`（标签「基础完型」，30 节 = b01–b30，一篇一节），只有 `1.x.2 短语` / `1.x.3 大纲内词` / `1.x.4 超纲词` 三段，无 `1.x.1 原文`。
- 数据源：站内 `public/data/cloze.json` 基础 bank（30 篇 / 450 空，答案、逐空解析、evidence 齐全）+ `src/data/answers/cloze-basic-*.json`。10 空 / 15 空 / 20 空各 10 篇。b11（失眠）与公共英语 1.3 同源，互引自动标出。
- 整理量：387 短语 / 1304 大纲内词 / 139 超纲。
- 超纲判定用程序化分类器：规则屈折（复数/三单/过去式/分词/比较级）原形在表内 → 大纲内、词表行写原形；派生 / 复合 / 整词未收 → 超纲并注明原形序号。
- 人工修正 20 项自动误判：`hated→hate`、`leaves→leave`(b30)、`lives→live`(b25)、施事名词 attacker/performer/sufferer/fighter/gardener、动名词名词化 teaching/shopping/advertising/manufacturing/fulfilling、`offence`/`prospective` 假派生、英美拼写 favourite/skeptical、exams 缩略。
- 复核发现 28 个初判超纲的词其实在 4449 词表内（glow 3259、radiate 2747、poisonous 1318、span 713、alcohol 2314、elementary 2599、imitate 685、infrastructure 589、prejudice 293、commercialize 488、well-being 1767、supermarket 2280、sew 3896、opera 1988、jazz 3544、hollow 2237、enhance 929、folk 1227、impatience 2080、sweat 1745、rubbish 1860、smart 1382、bacteria 205、cognitive 1250、scream 709、loyal 1390、revolving→revolve 2387），全部移回大纲内并清掉失效的「未收」说明。
- 站点脚本扩展：`build-phrase-digest.mjs` 的 YEAR_HEAD 由 `(\d{4}\s*年|未标注年份)` 改为通用标签匹配，使「基础 01」这类题库篇号节能进站点（原正则会把 30 节整节漏掉）。
- 站点同步：8 省 / 71 节 / 1103 短语 / 2757 词 / 361 超纲（551.7KB），基础完型 30 节解析正确且 passage 为空，其它七省年份标签未受影响。
- 校验：1304 词条序号+释义 0 问题、139 超纲 0 整词误判、1576 条互引 0 无效、0 前向自引。
- 验证：tsc / build 通过；out 与 public md5 一致（20f72d58…）；playwright 390px 实测 30 卡齐全、第一卡仅两个小节块（无原文）、搜索 pay attention to 命中 4 条、0 横向溢出、0 报错。
