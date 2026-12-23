'use client';

import type { ComponentType } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock3,
  Feather,
  FileText,
  Flame,
  GraduationCap,
  HeartPulse,
  Landmark,
  Leaf,
  NotebookPen,
  Plane,
  Users,
} from 'lucide-react';
import { useApp } from '@/state/AppProvider';
import { useAllArticles } from '@/lib/use-articles';
import { CATEGORIES, getCategory } from '@/lib/data';
import { hrefFor } from '@/lib/router';
import { todayKey } from '@/lib/utils';

const CAT_ICONS: Record<string, ComponentType<{ size?: number; strokeWidth?: number }>> = {
  health: HeartPulse,
  nature: Leaf,
  mind: Brain,
  education: GraduationCap,
  career: Briefcase,
  society: Users,
  travel: Plane,
  culture: Landmark,
  story: Feather,
  practical: FileText,
  offline: Building2,
};

export default function HomePage() {
  const articles = useAllArticles();
  const { progress, settings, stats, readingStreak, vocab, lastRead, recent } = useApp();

  const today = stats[todayKey()] || { minutes: 0, questions: 0, words: 0, correct: 0, articles: 0 };
  const totalWords = articles.reduce((s, a) => s + a.wordCount, 0);
  const totalQuestions = articles.reduce((s, a) => s + a.questions.length, 0);

  const continueArticle =
    articles.find((a) => a.id === lastRead) ||
    articles.find((a) => recent.includes(a.id)) ||
    articles.find((a) => !progress[a.id]?.completed) ||
    articles[0];

  const continueProgress = continueArticle ? progress[continueArticle.id] : undefined;

  const categoryStats = CATEGORIES.map((c) => {
    const list = articles.filter((a) => a.catId === c.id);
    const done = list.filter((a) => progress[a.id]?.completed).length;
    return { ...c, total: list.length, done };
  });

  const recentArticles = [...articles]
    .sort((a, b) => {
      const pa = progress[a.id]?.updatedAt || 0;
      const pb = progress[b.id]?.updatedAt || 0;
      return pb - pa || a.number - b.number;
    })
    .slice(0, 6);

  const goalMinutes = 30;
  const goalPct = Math.min(100, Math.round((today.minutes / goalMinutes) * 100));

  return (
    <div className="home page">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Read deeply · 精读训练</span>
          <h1>
            把每一篇阅读，
            <br />
            读成自己的<em>语感</em>。
          </h1>
          <p className="hero-lead">
            点词查义、划句翻译、随手批注，做完题立刻看解析。把“读过”变成“读懂”，
            把每一次阅读都沉淀成可复习的词汇与笔记。
          </p>
          <div className="hero-actions">
            {continueArticle && (
              <a className="btn primary" href={hrefFor(`/read/${continueArticle.id}`)}>
                <BookOpen size={16} />
                {continueProgress && continueProgress.percent > 0 ? '继续阅读' : '开始第一篇'}
                <ArrowRight size={15} />
              </a>
            )}
            <a className="btn" href={hrefFor('/library')}>
              浏览文章库 <ArrowUpRight size={15} />
            </a>
            <a className="btn ghost" href={hrefFor('/practice')}>
              <GraduationCap size={15} /> 2774 道单选练习
            </a>
          </div>
          <div className="hero-note">
            <span>
              已收录 <b style={{ color: 'var(--ink-2)' }}>{articles.length}</b> 篇阅读 ·{' '}
              <b style={{ color: 'var(--ink-2)' }}>{totalQuestions}</b> 道阅读题
            </span>
          </div>
        </div>

        <div className="hero-paper" aria-hidden="true">
          <div className="hero-stamp">精读</div>
          <div className="hero-paper-label">PASSAGE · 01</div>
          <h3>Why the Body Needs Sleep</h3>
          <div className="hero-paper-sub">健康与医学 · 194 words · 5 题</div>
          <p className="hero-paper-text">
            After a busy day of work and play, the body needs to rest.{' '}
            <span className="hl">Sleep is necessary for good health.</span> During this time, the
            body recovers from the activities of the previous day. The rest that you get while
            sleeping makes it possible for your body to{' '}
            <span className="w-note">prepare itself</span> for the next day.
          </p>
          <div className="hero-float">
            <b>prepare</b> /prɪˈpeə(r)/ · v. 准备
            <div style={{ marginTop: 4, color: 'var(--muted)' }}>+ 加入生词本</div>
          </div>
        </div>
      </section>

      <section className="cloze-banner" aria-label="3.0 新增完型填空">
        <div>
          <span className="eyebrow">New in 3.0 · Cloze</span>
          <h2>完型填空上线：基础 + 进阶两档题库</h2>
          <p>先通读全文，再逐空选词。每选一空立刻判定对错，并给出中文解析与原句依据。</p>
        </div>
        <a className="btn primary" href={hrefFor('/cloze')}>
          进入完型题库 <ArrowRight size={15} />
        </a>
      </section>

      <section className="cloze-banner recite-banner" aria-label="3.3 新增词块街机">
        <div>
          <span className="eyebrow">New in 3.3 · Word arcade</span>
          <h2>词块街机上线：三分钟一局，把词块背成条件反射</h2>
          <p>动词短语、名词辨析、词汇辨析、固定搭配共 1264 条。连击翻倍、三颗心、到点结算，答错的题下一局优先找你。</p>
          <div className="banner-sub-links">
            <a
              className="banner-sub-link"
              href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/tools/cloze-vocab-stats.html`}
              target="_blank"
              rel="noopener noreferrer"
            >
              真题完形填空高频词与固定搭配统计 <ArrowUpRight size={14} />
            </a>
            <a
              className="banner-sub-link"
              href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/tools/phrase-digest.html`}
              target="_blank"
              rel="noopener noreferrer"
            >
              真题短语提炼·分省速查 <ArrowUpRight size={14} />
            </a>
            <a
              className="banner-sub-link"
              href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/tools/reading-digest.html`}
              target="_blank"
              rel="noopener noreferrer"
            >
              真题阅读理解提炼·分省速查 <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
        <a className="btn primary" href={hrefFor('/recite')}>
          开一局 <ArrowRight size={15} />
        </a>
      </section>

      <section className="cloze-banner recite-banner" aria-label="3.5 新增非谓语闯关">
        <div>
          <span className="eyebrow">New in 3.5 · Non-finite verbs</span>
          <h2>非谓语闯关上线：to do 还是 doing，三选一判断</h2>
          <p>从题库真题归纳 127 条用法：只接 to do、只接 doing、两者都可（含义有别）。答错的下一轮优先出现。</p>
        </div>
        <a className="btn primary" href={hrefFor('/recite/nonfinite')}>
          去闯关 <ArrowRight size={15} />
        </a>
      </section>

      <section className="cloze-banner writing-banner" aria-label="新增作文模板">
        <div>
          <span className="eyebrow">New · Writing templates</span>
          <h2>作文模板上线：老师课堂讲义原样收录</h2>
          <p>应用文（书信 / 演讲稿 / 通知）与议论文六大类，共 16 份模板。按原文档结构分门别类，正文未做增删改写。</p>
        </div>
        <a className="btn primary" href={hrefFor('/writing')}>
          <NotebookPen size={15} /> 进入作文模板 <ArrowRight size={15} />
        </a>
      </section>

      <section className="cloze-banner stats-banner" aria-label="学习数据入口">
        <div>
          <span className="eyebrow">Learning stats</span>
          <h2>学习数据：看看这段时间的积累</h2>
          <p>阅读时长、完成篇目、答题正确率、连续天数与近 14 天学习柱状图，都在这里。</p>
        </div>
        <a className="btn" href={hrefFor('/stats')}>
          <BarChart3 size={15} /> 查看学习数据 <ArrowRight size={15} />
        </a>
      </section>

      <section className="stat-strip" aria-label="学习概览">
        <div className="stat-cell">
          <b>{articles.length}</b>
          <span>篇阅读</span>
        </div>
        <div className="stat-cell">
          <b>{totalQuestions}</b>
          <span>道阅读题</span>
        </div>
        <div className="stat-cell">
          <b>{totalWords.toLocaleString('en-US')}</b>
          <span>总词数</span>
        </div>
        <div className="stat-cell">
          <b>{vocab.length}</b>
          <span>生词本词汇</span>
        </div>
      </section>

      <section className="home-section" style={{ marginTop: 0 }}>
        <div className="home-section-head">
          <div>
            <span className="eyebrow">Pick up where you left</span>
            <h2 className="section-title" style={{ marginTop: 10 }}>
              今天，从这一篇开始
            </h2>
          </div>
          <a className="btn small ghost" href={hrefFor('/stats')}>
            查看学习数据 <ArrowRight size={14} />
          </a>
        </div>

        <div className="continue-grid">
          {continueArticle && (
            <a className="continue-card" href={hrefFor(`/read/${continueArticle.id}`)}>
              <div>
                <div className="continue-top">
                  <span>{continueArticle.catName}</span>
                  <span className="divider-dot" />
                  <span>{continueArticle.difficulty}</span>
                  {continueProgress?.completed && (
                    <span className="chip green" style={{ marginLeft: 'auto' }}>
                      <CheckCircle2 size={14} /> 已完成
                    </span>
                  )}
                </div>
                <h3>{continueArticle.title}</h3>
                <div className="continue-meta">
                  {continueArticle.subtitle || `Passage ${continueArticle.number}`} ·{' '}
                  {continueArticle.wordCount} words · {continueArticle.questions.length} 题
                </div>
              </div>
              <div>
                <div className="continue-bottom">
                  <div className="progress-bar" style={{ flex: 1 }}>
                    <i style={{ width: `${continueProgress?.percent || 0}%` }} />
                  </div>
                  <span className="continue-meta" style={{ whiteSpace: 'nowrap' }}>
                    {continueProgress?.percent || 0}%
                  </span>
                  <span className="btn small primary">
                    阅读 <ArrowRight size={14} />
                  </span>
                </div>
              </div>
            </a>
          )}

          <div className="today-card">
            <div>
              <div className="today-top">
                <span>今日</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Flame size={14} /> {readingStreak} 天连续
                </span>
              </div>
              <h3>
                {today.minutes > 0
                  ? `今天已读 ${Math.round(today.minutes)} 分钟，还差 ${Math.max(
                      0,
                      goalMinutes - Math.round(today.minutes)
                    )} 分钟到目标`
                  : '今天还没有开始阅读'}
              </h3>
            </div>
            <div>
              <div className="today-stats">
                <div>
                  <b>{Math.round(today.minutes)}</b>
                  <span>分钟</span>
                </div>
                <div>
                  <b>{today.questions}</b>
                  <span>道题</span>
                </div>
                <div>
                  <b>{today.words}</b>
                  <span>生词</span>
                </div>
              </div>
              <div style={{ marginTop: 18 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 11,
                    color: 'rgba(246,239,227,.55)',
                    marginBottom: 6,
                  }}
                >
                  <span>今日目标 · {goalMinutes} 分钟</span>
                  <span>{goalPct}%</span>
                </div>
                <div className="progress-bar" style={{ background: 'rgba(255,255,255,.14)' }}>
                  <i
                    style={{
                      width: `${goalPct}%`,
                      background: 'linear-gradient(90deg,#e6b17e,#e07a5f)',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-head">
          <div>
            <span className="eyebrow">By category</span>
            <h2 className="section-title" style={{ marginTop: 10 }}>
              按题材训练
            </h2>
            <p className="section-sub">
              不同题材有不同的出题逻辑。先从你最想突破的一类开始。
            </p>
          </div>
        </div>

        <div className="category-grid">
          {categoryStats.map((c, i) => {
            const Icon = CAT_ICONS[c.id] || BookOpen;
            return (
              <a
                key={c.id}
                className="category-card"
                href={hrefFor(`/library/${c.id}`)}
              >
                <span className="category-index">{String(i + 1).padStart(2, '0')}</span>
                <span className="category-icon">
                  <Icon size={18} strokeWidth={1.5} />
                </span>
                <h3>
                  <span className="cat-dot" style={{ background: c.color }} />
                  {c.name}
                </h3>
                <p>{c.description}</p>
                <div className="category-foot">
                  <span>
                    <b>{c.total}</b> 篇 · 完成 {c.done}
                  </span>
                  <ArrowUpRight size={16} />
                </div>
              </a>
            );
          })}
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-head">
          <div>
            <span className="eyebrow">Fresh from the desk</span>
            <h2 className="section-title" style={{ marginTop: 10 }}>
              最近可以读的
            </h2>
          </div>
          <a className="btn small ghost" href={hrefFor('/library')}>
            全部文章 <ArrowRight size={14} />
          </a>
        </div>

        <div className="article-list">
          {recentArticles.map((a, index) => {
            const p = progress[a.id];
            const cat = getCategory(a.catId);
            return (
              <a key={a.id} className="article-row" href={hrefFor(`/read/${a.id}`)}>
                <span className="article-row-num">{String(index + 1).padStart(2, '0')}</span>
                <div className="article-row-main">
                  <div className="article-row-title">{a.title}</div>
                  <div className="article-row-sub">
                    <span className="cat-name">
                      <span className="cat-dot" style={{ background: cat?.color }} />
                      {a.catName}
                    </span>
                    <span className="divider-dot" />
                    <span>{a.subtitle || `Passage ${a.number}`}</span>
                    <span className="divider-dot" />
                    <span>
                      <Clock3 size={12} style={{ display: 'inline', verticalAlign: -1 }} />{' '}
                      {Math.max(3, Math.round(a.wordCount / 150))} 分钟
                    </span>
                  </div>
                </div>
                <div className="article-row-side">
                  <span>{a.questions.length} 题</span>
                  <div className="article-row-progress">
                    <div className="progress-bar">
                      <i style={{ width: `${p?.percent || 0}%` }} />
                    </div>
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                    {p?.percent || 0}%
                  </span>
                  <ArrowRight size={16} />
                </div>
              </a>
            );
          })}
        </div>
      </section>

      <section className="quote-banner">
        <blockquote>
          “Read not to contradict and confute, nor to believe and take for granted,
          <br />
          but to <span>weigh and consider</span>.”
        </blockquote>
        <cite>— Francis Bacon</cite>
      </section>
    </div>
  );
}
