# 会话交接

## 当前目标

- 目标：网站 3.2 已上线——阅读与完型自动计时（feat-026）；3.7.4 完形词汇统计页、3.8 真题短语提炼系列（feat-036）已落地
- 当前状态：120 篇 / 588 题阅读、2774 道单选、65 篇 / 1065 空完型；阅读进入即自动计时、换篇不中断、退出弹结算框；完型一次一篇、进篇自动计时、未完成退出弹提示、答完自动交卷；旧的手动正计时 / 倒计时 / 悬浮卡已移除；版本号 3.2.0；`npm run content`、`npx tsc --noEmit`、`npm run build` 全通过，headless Chrome 18 项断言全 PASS；已提交推送（`f1e7728`，`34aa250..f1e7728  main -> main`）
- 并行在跑的文档线：`真题短语提炼/<省份>.md`（一省一文档、逐年累积；超纲以 4449 词表为准）；当前只有 `河南.md`（2016 完形），后续按用户指定的省份/年份往下接
- 分支 / 提交：`main`

## 本次会话已完成

- [x] 真题短语提炼系列（feat-036）：新建 `真题短语提炼/河南.md`，一省一文档、逐年累积；每节四段（原文 / 重难点短语英中对照 / 大纲内重难点词带词表序号 / 超纲词）；确立「不在 4449 词表内即超纲、派生形式按原形判断」的口径，并写进 AGENTS.md 与项目记忆
- [x] 全局自动计时会话：`StudySession` / `startSession` / `syncSession` / `endSession` / `sessionRecap` 替换 `TimerState` 手动计时；页面不可见时挂起，回来续走
- [x] 阅读：进篇自动开始；上一篇 / 下一篇（含地址栏换篇）继续计时并累计篇数；退出阅读弹「本次阅读结束」结算框，展示时长与连续篇数，随后清零，下次进入重新开始；顶栏胶囊与侧栏「数据」实时显示本次用时
- [x] 完型：进篇自动开始、换篇重开；题库返回 / 浏览器返回 / 切到其它页面按未完成结算，弹「本篇没做完」并说明计时已停止、已答 X / Y 空；手动交卷与自动交卷不弹框，时间只出现在结果页
- [x] 答完自动交卷：本次作答填满最后一个空后 900ms 自动进结果页并 toast；重进已答完的篇不会闪退，可继续复盘
- [x] 清理：删除 `src/components/reader/Timer.tsx` 与 `app/reader.css` 的 224 行 `.timer-*` 样式；`KEYS.timer` 仅保留用于导出 / 清理旧数据
- [x] 版本与文档：`package.json` 3.2.0；README 计时说明改为自动计时；feature_list / progress / 本交接同步

## 历史会话已完成

- [x] `src/data/answers/read-01-20.json`、`read-21-40.json`：新增 40 篇 200 题的答案、中文解析与原文依据
- [x] `src/data/translations-part13.json`、`translations-part14.json`：新增 40 篇 / 172 段译文
- [x] `src/data/article-meta.ts`：新增 40 条标题、副标题、标签、摘要
- [x] `src/data/translations-part15.json`：17 篇旧文章 / 89 段译文
- [x] `src/data/answers/legacy-11-21.json`：17 篇旧文章 / 84 题的解析与原文依据（答案沿用源文件并逐题核对）
- [x] 21 道旧题补 `evidence`，588 题三字段齐全
- [x] 源文件清理：9 处 `## Exercise N` 选项污染、7 处空行断句、read-05 截词、read-11 缺谓语
- [x] 文档同步：README 增加分类表与规模说明，AGENTS 补译文/元数据/完成定义，feat-002 ~ feat-005 收口
- [x] `src/data/article-meta.ts` 补齐剩余 29 条元数据，120 篇全部有自定义标题/摘要，文库不再出现 `Passage N` 回退
- [x] 用 headless Chromium 重拍 5 张 README 截图（首页 / 阅读器 / 文库 / 练习答题卡 / 移动端答题卡），新增练习存档面板图并更新 README 引用
- [x] 同步 `article/语法框架/六大词性.md` 的知识点更新：`scripts/build-grammar.mjs` 增加压平导出还原与文字保真校验，`src/lib/grammar-md.ts` 支持 `rgb()` 颜色并跳过空段落（feat-021）

## 验证证据

| 检查项 | 命令 | 结果 | 备注 |
|---|---|---|---|
| 内容生成 | `npm run content` | 通过 | 120 篇 / 588 题 / 32568 词；2774 单选；语法 5 分区（130/176/273/185/312 行） |
| 文章数据不变 | 生成物比对 | 通过 | `articles.generated.json` / `practice.json` 除 `generatedAt` 外与 HEAD 完全一致 |
| 答案与解析 | 校验脚本 | 通过 | 588 题 answer / explanation / evidence 均非空 |
| 译文覆盖 | 校验脚本 | 通过 | 全站 582 个 block 均有 translation，缺失 0 |
| 类型检查 | `npx tsc --noEmit` | 通过 | exit 0 |
| 元数据覆盖 | 校验脚本 | 通过 | ARTICLE_META 120 条，missing 0 / extra 0 |
| 截图资产 | headless Chromium | 通过 | 1440×900 五张 + 390×844 一张，引用路径与尺寸逐一核对 |
| 静态构建 | `npm run build` | 通过 | 静态导出 2/2 |
| 语法页渲染 | headless Chrome `#/grammar` | 通过 | 5 个分区 / 16 张表格 / 1 条 hr / 1 个 callout / 38 处彩色标注，五分区可见文字与源文逐一一致 |
| 完型内容 | `npm run content` | 通过 | 65 篇 / 1065 空，含解析 1065 空，无警告 |
| 完型作答 | headless Chrome `#/cloze` → `#/cloze/b01` | 通过 | 65 张卡片；10 空格 + 10 小题；选 D 即时判对、胶囊变绿、`moread.cloze.v1` 写入、刷新恢复；答满后结果 4/10 · 40% + 6 条错题 |
| 完型直链 / 答题卡 | headless Chrome `#/cloze/j17` | 通过 | 20 空篇直达；答题卡 20 格，点第 5 格跳到第 5 空；交卷「未答 10 空」；重做后标记清零 |
| 完型移动端 | headless Chrome 390px | 通过 | 题库/答题页 `scrollWidth === clientWidth`，底部 6 个 tab |
| 完型作答布局 | headless Chrome 1440 / 390 | 通过 | 桌面 744+356 双栏、右侧面板随空格切换；移动端面板隐藏、底部弹层作答、锁定背景滚动 |
| 完型全文翻译 | headless Chrome `#/cloze/b01` / `b13` | 通过 | 桌面 3 段 / 10 个补全词；移动 6 段；无 `___` 残留，无横向溢出 |
| 完型划线批注 | headless Chrome `#/cloze/b01` | 通过 | 标黄生成 4 段 mark、写入 `cloze:b01/0/0-336/yellow`、刷新保留、点圆点打开批注、翻译弹窗正文按答案补全 |
| 单选背题 | headless Chrome `#/practice` | 通过 | 切「背题」后主按钮变「开始背题（2774 题）」、进入即显示 4 个选项且正确项高亮、显示正确答案+解析+考点标签、无翻开按钮与自评按钮；翻页答案常驻、存档 `recite:全部:全部`；结果页为「背题完成」 |
| 完型无背题 | headless Chrome `#/cloze/b01` | 通过 | 顶部按钮回到「题库 / 答题卡 / 交卷」、侧栏标题「答题」、正文空格仍为题号、`.cloze-inline.recite` 计数 0 |
| 背题本移除 | headless Chrome `#/recite` | 通过 | 路由返回 404 页、Header 导航回到 6 项、首页横幅按钮指向 `#/practice` |
| 背题响应式 | headless Chrome 390 / 1280 / 1100 | 通过 | 移动端四页 `scrollWidth === clientWidth`；桌面导航 7 项单行不换行 |
| 阅读自动计时 | headless Chrome `#/read/kepu-01` | 通过 | 2.2s 后 00:03；点「下一篇」00:03→00:05 不清零；侧栏「本次阅读」00:05；退出到文库弹「本次阅读结束 · 00:05 / 连续阅读 2 篇」；重进从 00:01 开始；停留 <3s 不弹结算；地址栏换篇也不清零 |
| 完型自动计时 | headless Chrome `#/cloze/b01` | 通过 | 进入 00:02→00:04；答 1 空后返回题库弹「本篇没做完 · 00:04 / 已答 1 / 10 空」；1.8s 后读数不变且页面已无 `.practice-clock`；重进 00:00 |
| 完型自动交卷 | headless Chrome `#/cloze/b01` | 通过 | 连答 10 空后 900ms 自动进结果页、显示「本次用时 00:03」；交卷与离开结果页均不再弹结算框 |
| 计时响应式 | headless Chrome 390×844 | 通过 | 阅读器与完型页 `scrollWidth === innerWidth`，计时胶囊可见 |

## 文件变更

- `scripts/extract-cloze-pdf.py`（新增）、`scripts/build-cloze.mjs`（新增）
- `article/完型/完型填空_PDF提取.md`（生成）、`article/完型/完形填空_题目提取.md`（补 1 处缺失空格）
- `src/data/answers/cloze-*.json`（新增 11 个）、`src/data/cloze-meta.ts`（新增）
- `src/lib/cloze.ts`（新增）、`src/components/pages/ClozePage.tsx`（新增）
- `src/lib/types.ts`、`src/lib/router.ts`、`src/lib/storage.ts`、`src/components/AppShell.tsx`、`src/components/Header.tsx`、`src/components/MobileTabBar.tsx`、`src/components/pages/HomePage.tsx`
- `src/components/SessionClock.tsx`（新增）、`src/components/SessionRecap.tsx`（新增）；删除 `src/components/reader/Timer.tsx`
- `src/state/AppProvider.tsx`（自动会话）、`src/lib/types.ts`（StudySession / SessionRecap）、`src/lib/cloze.ts`（记录用时）、`src/components/pages/ReaderPage.tsx`、`src/components/pages/ClozePage.tsx`、`src/components/reader/ReaderBar.tsx`、`src/components/reader/ReaderRail.tsx`、`app/reader.css`、`app/pages.css`（计时胶囊与结算框）
- `app/pages.css`（完型样式）、`app/globals.css`（3.0 横幅）
- `package.json`（3.0.0 + content 脚本串入完型）
- `article/语法框架/*.md`（5 个，用户更新）
- `article/` 目录重组：10 个分类文件移入 `阅读/`，单选源移入 `单选/`，新增 `完型/`（3 份 PDF + 提取的 md）与一份高频词组 PDF
- `scripts/build-content.mjs`（递归扫描 + 目录跳过）、`scripts/build-practice.mjs`（双路径 + 容错）
- `src/lib/grammar-md.ts`（分割线支持）、`app/pages.css`（hr 样式）
- `src/data/grammar.generated.json`（生成）
- `README.md`、`AGENTS.md`（源文件路径、目录结构与管线边界）
- `feature_list.json`、`progress.md`、`session-handoff.md`

## 已做出的决策

- 答案与解析统一按「文章 id → 题号」写入 `src/data/answers/*.json`，不手改生成物
- 译文按 block 索引写入 `translations-part*.json`，与正文段落严格一一对应
- 旧文章补解析时保留源文件答案，仅在发现明显矛盾时才校订（本次 84 题答案全部经复核，未改动）
- 元数据标题风格对齐既有 80 篇：英文标题 + 中文副标题 + 2~3 个标签 + 一句话摘要
- 语法框架 md 保持笔记软件导出的原样，结构化还原统一放在 `scripts/build-grammar.mjs`：仅检测到「单个超长行 + 多个内联标题或内联表格」时启用，还原后做去空白逐字保真校验；不手改源文件、不手改生成物
- 内容源按题型分目录：文章管线递归扫描 `article/`，但显式跳过 `语法框架` / `单选` / `完型`；单选源用候选路径并在缺失时保留现有 `practice.json`，避免源文件移动导致部署失败
- 完型答案按「篇 id → 空号」写入 `src/data/answers/cloze-*.json`，解析写中文、原句由管线自动截取；PDF 提取脚本只做排版还原，缺空格/编号笔误用脚本内 `PATCHES` 定点修补，不手改生成物
- 背题自评与背题本已按用户反馈整体撤销：单选背题只做「直接显示答案」的过题式复习，不留标记、不存自评数据
- 计时改为「会话制」而非「手动开关」：阅读一次进入算一段会话，换篇只在 `passages` 上加一，退出才结算；完型一篇一局，换篇即重置
- 结算耗时取「页面可见时间」：`visibilitychange` 隐藏时把已走时累加进 `accumulated` 并把 `startedAt` 置空，回到前台再继续，挂机时间不计入
- 计时读数由 `SessionClock` 各自每秒刷新，不把 `now` 放进全局 context，避免整页树跟着时钟重渲染
- 结算框只在「阅读退出」与「完型未完成退出」出现；交卷（手动 / 自动）走 `silent`，用时改在结果页展示，避免弹两次
- 停留不足 3 秒不弹结算，防止误点进入阅读页时被弹框打断
- 完型自动交卷只由本次作答的最后一空触发（`canAutoFinish` ref），重进已答完的篇不会直接跳到结果页，保留复盘入口

## 阻塞 / 风险

- 生成物时间戳仍会造成 diff，属正常现象

## 下一会话启动

1. 阅读 `AGENTS.md`。
2. 阅读 `feature_list.json` 与 `progress.md`。
3. 查看本交接文档。
4. 编辑前运行 `powershell -ExecutionPolicy Bypass -File .\init.ps1`（或 `bash init.sh`）。

## 下一步建议

- 例行检查：改动后跑 `npm run content`，确认「含答案 588 题 · 含译文 120 篇」且无警告
- 语法框架再更新时：看 `npm run content` 日志是否标注「已还原压平导出」、有无保真校验报错，再用 `out/` + headless Chrome 打开 `#/grammar` 复核标题、表格与彩色标注
- 完型第 22/23/37/38/40 篇 PDF 内没有选项，暂未收录；补到 PDF 后重跑 `python scripts/extract-cloze-pdf.py`，再补 `cloze-*.json` 答案即可
- 完型的错题与标记目前按篇独立保存，没有并入单选的错题本 / 标记本；若要统一，可把完型空号（如 `j17-8`）也写进 `practiceWrong` / `practiceMark`
- 若再次调整界面，用 `out/` 静态产物 + headless Chromium 按 1440×900 / 390×844 两档重拍 `assets/readme/` 截图，练习图需先真实答几题以呈现绿对 / 红错 / 金框标记
