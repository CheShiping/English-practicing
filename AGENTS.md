# AGENTS.md

墨读英语（Moread）：Next.js 15 + React 19 + TypeScript 的纯静态英语精读站点，`output: 'export'` 导出到 `out/` 并部署 GitHub Pages。无后端，学习数据全部存 localStorage。

## 启动工作流

开始写代码前，按顺序完成：

1. **确认工作目录**：`pwd`，应为仓库根目录。
2. **读完本文件与 `README.md`**。
3. **检查仓库状态**：`git status --short` 与 `git log --oneline -5`。未提交改动可能属于用户，不要擅自回滚。
4. **运行验证**：Windows 用 `powershell -ExecutionPolicy Bypass -File .\init.ps1`；Bash 环境用 `bash init.sh`。
5. **读 `feature_list.json` 与 `progress.md`**，确认当前功能与下一步。

基线验证失败时，先修复基线，不要叠加新功能。

## 项目地图

| 路径 | 作用 |
|---|---|
| `app/` | App Router 入口与全局样式（`globals.css` / `pages.css` / `reader.css`） |
| `src/components/pages/` | 十个页面：首页、文章库、阅读器、单选练习、完型填空、语法速查、生词本、统计、设置、导入 |
| `src/components/reader/` | 阅读器子组件（正文、题目、批注、翻译抽屉、计时器等） |
| `src/state/AppProvider.tsx` | 全局状态与 localStorage 持久化 |
| `src/lib/` | 词典、Markdown 解析、路由、存储、翻译、类型定义 |
| `src/data/article-meta.ts` | 文章标题/副标题/标签/摘要与分类文案（按文章 id 索引） |
| `article/阅读/*.md` | 阅读文章与题目源文件（唯一内容源，10 个题材分类 + 线下机构） |
| `article/单选/*.md` | 旧单选题库（2774 题，已不进单选练习；仅作为非谓语闯关的题干来源保留） |
| `article/完型/` | 完型填空题源：`完形填空_题目提取.md`（基础 30 篇）、`完型填空_PDF提取.md`（进阶 35 篇，脚本提取）、`线下机构完型提取.md`（线下机构 30 篇，脚本提取）、原始 PDF 存档 |
| `scripts/build-content.mjs` | 内容管线：解析文章 → `src/data/articles.generated.json` |
| `scripts/build-cloze.mjs` | 完型管线：解析三份完型 md + `answers/cloze*.json` → `public/data/cloze.json` |
| `scripts/extract-cloze-pdf.py` | 一次性工具：把 `article/完型/*.pdf` 提取成 markdown（需 PyMuPDF，产物需人工校对） |
| `scripts/extract-offline-sichuan.py` | 一次性工具：把四川线下机构两份 PDF（阅读 + 完型）提取成 markdown（需 PyMuPDF，产物需人工校对） |
| `article/英语真题Word/*.docx` | 25 省专升本真题源（13,001 题），不进入文章管线；河南 2015 完形为后期补充收录 |
| `scripts/extract-exam-single-choice.py` | 一次性工具：只读解析真题 docx 的全部「词汇语法」单选 → `src/data/exam-single-choice.source.json`（4499 题，按语法框架分类，带省份/年份/原题号与考点/正答/排除） |
| `src/data/exam-single-choice.source.json` | 新单选题库的唯一内容源（由上面脚本生成，勿手改） |
| `scripts/extract-exam-discrimination.py` | 一次性工具：只读解析真题 docx，抽出辨析类单选 → `src/data/exam-discrimination.source.json` |
| `src/data/exam-discrimination.source.json` | 真题辨析词内容源（题源、四个选项词与中文释义） |
| `scripts/build-exam-recite.mjs` | 真题辨析游戏管线：内容源 → `public/data/exam-recite.json`（2040 词 × 两种题面，10 种题型） |
| `article/同学总结搭配汇总.txt` | 同学分类原始素材（四部分：形容词 / 动词短语 / 非谓语动词 / 连词介词），不进内容管线 |
| `src/data/classmate-recite.source.json` | 同学分类内容源：按 txt 四部分 + 子小节分 13 组，每条 front/back/tip，`twin` 标记同义条目 |
| `scripts/build-classmate-recite.mjs` | 同学分类管线：内容源 → `public/data/classmate-recite.json`（144 条英→中题面） |
| `非谓语用法分类-to do与doing.md` | 非谓语闯关唯一内容源：三类表格「词条 / 提示 / 规则 / 题库例句 / 题号」 |
| `scripts/build-nonfinite.mjs` | 非谓语管线：解析上述 md + `answers/nonfinite-legacy.json`（冻结的旧题答案）→ `public/data/nonfinite.json` |
| `src/data/answers/nonfinite-legacy.json` | 旧单选题库 123 道题的答案文本，专供非谓语闯关例句反馈 |
| `src/data/answers/*.json` | 阅读题答案、解析、原文依据；`danxuan.json` 为旧单选题库答案（历史保留）；`cloze-*.json` 为完型逐空答案与解析 |
| `src/data/cloze-meta.ts` | 完型中文小标题（英文标题由管线取首句生成） |
| `src/data/translations-cloze*.json` | 完型逐段中文译文，空格按正确答案翻译 |
| `src/data/translations-part*.json` | 逐段中文译文，数组下标对应 `blocks` 索引 |
| `public/data/practice.json` | 真题单选练习题库 4499 题（生成产物，按需 fetch；带 province/year/num 与 point/right/excludes） |
| `public/data/cloze.json` | 完型填空题库（生成产物，按需 fetch） |
| `public/data/nonfinite.json` | 非谓语闯关题库（生成产物，按需 fetch） |
| `public/data/classmate-recite.json` | 同学分类题库（生成产物，按需 fetch） |
| `public/dict/` | 离线词典块（生成产物，勿手改） |
| `真题短语提炼/<省份>.md` | 真题重难点短语/词汇提炼文档：一省一文档、逐年累积；纯交付物，不进内容管线 |
| `scripts/build-phrase-digest.mjs` | 短语提炼站点管线：解析上述 md → `public/tools/phrase-digest.html`（自包含单页，蓝色主题/白底/玻璃拟态/移动端适配） |
| `public/tools/phrase-digest.html` | 真题短语提炼·分省速查页（生成产物，勿手改；背诵页「短语提炼」按钮直达） |
| `真题阅读提炼/<省份>.md` | 阅读理解提炼文档：一省一文档、逐年累积；纯交付物，不进内容管线 |
| `scripts/build-reading-digest.mjs` | 阅读提炼站点管线：解析上述 md → `public/tools/reading-digest.html`（五段：原文/重点难句翻译/常考短语/大纲内词/超纲词） |
| `public/tools/reading-digest.html` | 真题阅读理解提炼·分省速查页（生成产物，勿手改；首页/背诵页「阅读提炼」按钮直达） |
| `article/作文/` | 老师课堂作文模板源（应用文 / 议论文两大类，16 份 docx + 同名 pdf 存档）；**只读 docx**，不进入文章管线 |
| `scripts/extract-writing-docx.py` | 作文提取脚本：只读解析 `article/作文/**/*.docx` → `public/data/writing.json` + `public/writing/img/*`（仅内联正文插图）；逐段保真校验，不增删改写文字 |
| `scripts/build-writing.mjs` | 作文管线入口（随 `npm run content` 调用上面的 Python 脚本；缺 Python 时沿用现有产物并提示） |
| `public/data/writing.json` | 作文模板数据（生成产物，勿手改；`#/writing` 按需 fetch） |
| `src/components/pages/WritingPage.tsx` | 作文模块页：左侧分类目录（原文件夹结构）+ 右侧正文阅读区；移动端目录收进底部抽屉 |
| `article/2027专升本英语你还在背单词吗.md` | 4449 词大纲词表：判定「超纲」的唯一基准 |

## 内容管线

- **新增/修改文章**：只改 `article/阅读/*.md`，然后跑 `npm run content`；不要手改 `src/data/articles.generated.json`。
- **目录边界**：`build-content.mjs` 递归扫描 `article/`，但跳过 `语法框架` / `单选` / `完型` / `英语真题Word`。
- **单选练习（真题）**：单选题库唯一内容源是 `src/data/exam-single-choice.source.json`，由 `python scripts/extract-exam-single-choice.py` 从 `article/英语真题Word/*.docx` 的「词汇语法」段落抽取（4499 题，24 省（浙江卷无词汇语法单选段），按考点关键词归入六大词性/两个态/三大从句/五大句型/四个重点/其他六类及细分）。`node scripts/build-practice.mjs` 生成 `public/data/practice.json`。**不要改 `article/单选/*.md` 指望它影响练习页**——那是旧题库，已停用。题面标注「省份 + 年份 + 原题号」，答案解析用题库自带的考点/正答/排除结构化字段，练习页逐条展示。重抽真题后必须重跑抽取脚本 + `npm run content`。
- **文件名决定分类**：映射表在 `scripts/build-content.mjs` 顶部的 `CATEGORY_MAP`；新增分类还需同步 `src/data/article-meta.ts` 的 `CATEGORY_META`。
- **线下机构分类**：线下培训机构的自编讲义与题册**单开一类**，不与 10 个题材分类混排。当前 `CATEGORY_MAP` 里是 `'线下机构' → { catId: 'offline', order: 11 }`，源文件 `article/阅读/线下机构.md`；完型侧对应 `article/完型/线下机构完型提取.md`（bank 名 `线下机构`，篇 id 前缀 `o`）。后续接入别的机构时**另建分类**（如 `线下机构-XX` → 新 catId），不要并进现有 `offline`。
- **4449 词表不是文章源**：`article/2027专升本英语你还在背单词吗.md` 只是「超纲」判定基准，`build-content.mjs` 已用 `REFERENCE_FILES` 跳过它，不要把参考资料放进 `article/` 顶层。
- **答案与解析**：写 `src/data/answers/*.json`，按文章 id 与题号 `num` 合并；每项含 `answer`、`explanation`、`evidence`（可定位的英文原句）。
- **译文**：写 `src/data/translations-part*.json`，键为文章 id，值为按 `blocks` 顺序排列的译文数组，长度必须与 `blocks` 一致。
- **内容四件套**：新增文章时，题目的 answer/explanation/evidence、逐段译文、`ARTICLE_META` 标题/副标题/标签/摘要必须一并补齐；缺任何一项都算未完成。
- **完型填空**：改 `article/完型/*.md`（空格写 `___N___`，选项写 `N. A. … B. … C. … D. …`），答案与解析写 `src/data/answers/cloze-*.json`，中文小标题写 `src/data/cloze-meta.ts`，然后跑 `npm run content` 生成 `public/data/cloze.json`；PDF 原件用 `python scripts/extract-cloze-pdf.py` 重新提取，产物必须逐篇校对空格与选项。
- **完型答案完整性**：每篇每个空都要有 `a`（A-D）与 `n`（中文解析），管线会逐空报「无答案 / 选项数不对」；交卷页的「原句」由管线自动从正文截取。
- **完型全文翻译**：写 `src/data/translations-cloze*.json`（键为篇 id，值为与 `blocks` 等长的译文数组），空格处按正确答案翻译、不要跳过；「全文翻译」抽屉里英文行会用正确答案补全并标绿。段数不一致时管线会报警。
- **完型标注**：复用阅读器的批注存储（`moread.annotations.v1`），`articleId` 用 `cloze:<篇 id>`，偏移以整段 `blocks` 文本为坐标、空格按 `___N___` 宽度计；渲染时按空格胶囊切段，注意一条标注会被切成多段，小圆点只在标注末尾输出一次。
- **非谓语闯关**：只改根目录 `非谓语用法分类-to do与doing.md` 的三个一级章节（1.1 只接 to / 1.2 只接 doing / 1.3 两者都可）与五列表格，然后跑 `npm run content` 生成 `public/data/nonfinite.json`；题号必须能在 `src/data/answers/nonfinite-legacy.json` 中找到（该文件冻结了旧单选题库 123 道题的答案文本，因单选练习已换成真题），同一词条不能跨类重复，否则管线报错。
- **真题辨析速记**：重抽真题用 `python scripts/extract-exam-discrimination.py`（只读 docx，生成 `src/data/exam-discrimination.source.json`），再跑 `npm run content` 生成 `public/data/exam-recite.json`；分类 `exam` 覆盖真题全部 2040 个辨析词（10 种题型，无任何遗漏），每个词自动生成英→中 / 中→英两种题面，中文释义取自本地词典与真题解析。选项保留各自拼写（adopt / adopted / adopting 分开收录），只合并完全相同的拼写；双空选项用 `；` 拆开；收集册按拼写去重，同一拼写的英→中与中→英共用一张卡与点亮档，搜索只匹配词条与释义。背诵页只有 `exam` 与 `classmate` 两类，`/recite/blocks` 是 `/recite/exam` 的兼容别名。
- **同学分类（feat-054）**：内容源 `src/data/classmate-recite.source.json`（整理自 `article/同学总结搭配汇总.txt`），跑 `npm run content` 生成 `public/data/classmate-recite.json`；新分类 `classmate`（CAT_META 显示「同学分类」）挂在 `recite.ts` 的 `loadRecite()` 里与 exam 并列合并，旧构建产物缺失时自动降级。分组按 txt 四部分 + 子小节共 13 组；同义条目（如 due to / because of / on account of）用 `twin` 字段标记，生成干扰项时互相排除，避免同义选项同题出现。改内容只改 source JSON 再跑脚本，不要手改生成产物。
- **真题短语提炼**：写在仓库根目录 `真题短语提炼/<省份>.md`，**一省一文档、文档内逐年累积**（新整理的年份往下接，不要给同省建第二个文件）。每节结构固定：`# 1.x <年份> 年 · <题型>（题号）` → `## 1.x.1 原文（答案已填入）` / `## 1.x.2 重难点短语（英中对照）` / `## 1.x.3 大纲内重难点词` / `## 1.x.4 超纲词`。**不要放进 `article/`**：`build-content.mjs` 会把 `article/` 顶层 md 当文章源，放进去会污染文章管线。
- **短语站点**：改完任何 `<省份>.md` 后跑 `node scripts/build-phrase-digest.mjs`，重新生成 `public/tools/phrase-digest.html`；不要手改该 HTML。页面把四类小节解析成数据内嵌，按 `## 1.x.1~4` 的小节序号识别类型，新省份/新年份只要按格式写 md 就会自动出现；`与已提取内容的关系` 列会被识别成 `〔重〕`/`〔半重〕` 角标。
- **md 与站点必须同步（用户明确要求）**：一次提炼交付包含两份产物——`真题短语提炼/<省份>.md` 与重新生成的 `public/tools/phrase-digest.html`。只改 md、不跑生成脚本视为未完成；提交时两者一起进同一个 commit。
- **阅读理解提炼**：独立于完形站点，写在 `真题阅读提炼/<省份>.md`（**不要补进 `真题短语提炼/`**）。每节 `# 1.x <年份> 年 · 阅读理解（1–20）` → `## 1.x.1 原文（四篇完整原文）` / `## 1.x.2 重点难句翻译`（英文原句/中文译文/考点提示）/ `## 1.x.3 常考短语` / `## 1.x.4 大纲内重难点词` / `## 1.x.5 超纲词`；改完跑 `node scripts/build-reading-digest.mjs` 重新生成 `public/tools/reading-digest.html`。阅读原文题库只有定位句、没有全文，需取公开回忆版（库课 docx/PDF 等）与题库定位句核对；答案与题库冲突时按原文裁决并在节首注明；跨站引用写「完形河南 1.x.x」或「完形陕西 1.x.x」，同站点引用写「阅读河南 1.x.x」。新增更早年份插入最前并整体重编号（后续年份小节 +1，同站点年份引用同步 +1）。
- **超纲判定**：词条不在 `article/2027专升本英语你还在背单词吗.md` 的 4449 词表内即超纲；派生形式（readers / informed / quickly / printed / advertising）只要原形在表内算大纲内。释义与词表序号一律从词表原文取，不要自行意译。注意 `outer`（表内只有 out）、`circulation`、`telegraph` 这类「前后缀还原能命中、但精确词条不存在」的词，要按超纲处理。
- **真题原文来源**：同省 `article/英语真题Word/*.docx` 每题【解析】里的 `定位：` 句就是该空所在原句，按题号顺序拼起来即完整原文，不必另找全文。若该省题库只写「信号：」并给半句（如陕西），拼不出通顺全文时，`1.x.1` 改写为「原文语境链（按解析信号句拼合）」：按题号顺序串信号句、答案加粗、段落衔接缺口用 `……` 标注，并在标题下注明来源，**不要自行补写英文原文**。
- **作文模块（用户明确要求）**：只读 `article/作文/**/*.docx`（**不访问 PDF**），原样提取已有文字，**不添加、改写、摘要、补全或编造任何正文、说明、示例或分类名称**。分类目录 = 原文件夹结构（应用文/书信/建议信…、议论文/利弊型…），文档标题 = docx 首段原文。标题层级按文档自身强调映射：首段居中大字 → h1；整段加粗段按本文档字号从大到小排名 → h2–h6（无显式字号的加粗段为最末级）。保留加粗/下划线/斜体/字色（渲染端按色相映射主题色，夜间自动提亮）、对齐、首行缩进、Word 编号列表与段内制表符。内嵌图只取「内联且宽高 ≥24px」的正文插图（图片图表类 4 张），微小批注残迹跳过。改 docx 后跑 `python scripts/extract-writing-docx.py`（或 `npm run content`）重新生成 `public/data/writing.json`，脚本末尾逐段保真校验，不一致即中止。新增文档需在脚本 `DOC_IDS` 登记 id。作文页在导航末尾（替换原「学习数据」入口），学习数据页保留、首页有按钮进入。
- **词典**：`npm run dict:split` 重建 `public/dict/`，成本高，非必要不跑。
- `articles.generated.json` 每次生成都会更新 `generatedAt` 时间戳，该文件出现 diff 属正常。

## 验证命令

必须运行的检查：

- `npx tsc --noEmit` — TypeScript 类型检查
- `npm run build` — 内容生成 + 静态导出（产物在 `out/`）

说明：

- `npm run lint` 当前不可用：仓库没有 ESLint 配置，`next lint` 会进入交互式初始化。不要把它当作验证门槛。
- UI 改动需手动确认：`npm run dev` 后打开 http://localhost:3000。
- 纯文档类改动（`真题短语提炼/` 下的 md）不改源码、不进管线：**不必**跑 `tsc` / `build`，但必须核对每条词的超纲结论与词表序号是否与词表原文一致。

## 完成定义

功能只有满足全部条件才算完成：

- [ ] 目标行为已实现，且只改了相关文件
- [ ] `npx tsc --noEmit` 与 `npm run build` 均通过
- [ ] 证据（命令 + 结果）写入 `feature_list.json` 的 `evidence` 或 `progress.md`
- [ ] 内容类改动已跑 `npm run content`，生成文件与源文件一致
- [ ] 内容类改动已核对四件套：每题 `answer` / `explanation` / `evidence` 非空，所有 `block` 有 `translation`，`ARTICLE_META` 有对应条目
- [ ] 真题短语提炼：一省一文档、年份只往下接；每条词都标注了是否超纲，释义与序号取自 4449 词表原文
- [ ] 线下机构材料：独立分类（阅读 `offline` / 完型 bank `线下机构`），不与题材分类或基础·进阶两档混排
- [ ] 仓库仍可从干净状态按启动路径恢复
- [ ] 验证通过后直接 commit 并 push，无需等待用户手动提交或推送

## 范围边界

- **一次只做一个功能**：从 `feature_list.json` 挑一个 `in-progress`，或首个依赖已满足的 `not-started` 功能。
- **不改生成物**：`src/data/articles.generated.json`、`src/data/grammar.generated.json`、`public/data/practice.json`、`public/data/exam-recite.json`、`public/data/classmate-recite.json`、`public/dict/`、`.next/`、`out/`、`node_modules/`。
- **不回滚用户改动**：已有的未提交修改可能属于用户，只做加法或明确要求的修改。
- **架构/需求不清**：先查 `README.md` 与 `src/lib/types.ts`；仍不明确就问用户。
- **范围模糊**：回到 `feature_list.json` 的完成定义收敛。

## 结束会话

1. 更新 `progress.md`：当前状态、已完成、下一步、阻塞。
2. 更新 `feature_list.json` 的状态与 `evidence`。
3. 记录未解决风险；跨会话的大改动写 `session-handoff.md`。
4. 验证通过后直接 `git commit` 并 `git push`，不要等用户手动提交或推送。不要提交 `.next/`、`out/`、`node_modules/`。
5. 确认下一会话可直接运行 `init.ps1` / `init.sh`。

仓库应始终保持可随时重启的干净状态。
