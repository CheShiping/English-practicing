'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  Coins,
  Flame,
  Heart,
  Layers,
  ListChecks,
  Lock,
  Play,
  RotateCcw,
  ScrollText,
  Search,
  Shield,
  Sparkles,
  Target,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { hrefFor } from '@/lib/router';
import { useApp } from '@/state/AppProvider';
import {
  BADGE_RATIO,
  CAT_META,
  DAILY_GOAL,
  HEARTS,
  REVENGE_COIN,
  SESSION_SECONDS,
  SESSION_SIZE,
  applyAnswer,
  cardUnits,
  catSummary,
  clearSession,
  dueCount,
  freshCount,
  getProgress,
  getReciteStats,
  getSession,
  groupProgress,
  loadRecite,
  makeQuestion,
  pickItems,
  pickRevenge,
  poolSize,
  saveSession,
  settleSession,
  streakOf,
  todayCount,
  unitTier,
  type Question,
  type ReciteCat,
  type ReciteData,
  type ReciteItem,
  type ReciteStats,
  type ReciteSession,
  type SessionMode,
} from '@/lib/recite';
import { lastNDays, percent } from '@/lib/utils';
import NonfiniteArena from '@/components/NonfiniteArena';

type Phase = 'loading' | 'setup' | 'play' | 'result' | 'error';

const LETTERS = ['A', 'B', 'C', 'D'];

function multiplierOf(combo: number): number {
  if (combo >= 8) return 3;
  if (combo >= 5) return 2;
  if (combo >= 3) return 1.5;
  return 1;
}

function clock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function itemTitle(item: ReciteItem): string {
  return item.front || item.answer || (item.options || [])[0] || '';
}

function itemSub(item: ReciteItem): string {
  if (item.front) return item.short || item.back || item.note || '';
  return [item.prompt, item.short || item.back].filter(Boolean).join('　');
}

function itemScore(item: ReciteItem, query: string, catLabel: string): number {
  const title = itemTitle(item).toLowerCase();
  if (title === query) return 100;
  if (title.startsWith(query)) return 80;
  if (title.includes(query)) return 60;
  if (itemHaystack(item, catLabel).includes(query)) return 40;
  return 0;
}

function itemHaystack(item: ReciteItem, catLabel: string): string {
  return [
    itemTitle(item),
    item.front,
    item.answer,
    item.prompt,
    item.short,
    item.back,
    item.groupLabel,
    catLabel,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

type Panel = 'setup' | 'book' | 'revenge' | 'nonfinite';

export default function RecitePage({
  view,
}: {
  view?: 'book' | 'revenge' | 'nonfinite' | 'exam';
}) {
  const { toast } = useApp();
  const [data, setData] = useState<ReciteData | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState('');
  const [cats, setCats] = useState<ReciteCat[]>(view === 'exam' ? ['exam'] : ['phrase']);
  const [examForm, setExamForm] = useState<'all' | 'en2cn' | 'cn2en'>('all');
  const [session, setSession] = useState<ReciteSession | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [gain, setGain] = useState(0);
  const [stats, setStats] = useState<ReciteStats | null>(null);
  const [left, setLeft] = useState(SESSION_SECONDS * 1000);
  const [resume, setResume] = useState<ReciteSession | null>(null);
  const [summary, setSummary] = useState<{ session: ReciteSession; questions: Question[] } | null>(
    null,
  );
  const [panel, setPanel] = useState<Panel>(
    view === 'book' ? 'book' : view === 'revenge' ? 'revenge' : view === 'nonfinite' ? 'nonfinite' : 'setup',
  );
  const [bookCat, setBookCat] = useState<ReciteCat>('phrase');
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [bookQuery, setBookQuery] = useState('');
  const [bookScopeAll, setBookScopeAll] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);
  const advanceTimer = useRef<number | null>(null);
  const advanceRef = useRef<number | null>(null);

  // 载入题库 + 本地进度
  useEffect(() => {
    let alive = true;
    loadRecite()
      .then((d) => {
        if (!alive) return;
        setData(d);
        setStats(getReciteStats());
        const live = getSession();
        if (live) setResume(live);
        setPhase('setup');
      })
      .catch((e: Error) => {
        if (!alive) return;
        setError(e.message);
        setPhase('error');
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (phase === 'play') return;
    if (view === 'exam') setCats(['exam']);
    setPanel(
      view === 'book'
        ? 'book'
        : view === 'revenge'
          ? 'revenge'
          : view === 'nonfinite'
            ? 'nonfinite'
            : 'setup',
    );
  }, [view, phase]);

  const byId = useMemo(() => {
    const map = new Map<string, Question['item']>();
    data?.items.forEach((it) => map.set(it.id, it));
    return map;
  }, [data]);

  const progress = useMemo(() => getProgress(), [phase, panel, session?.index]);

  const begin = useCallback(
    (list: ReciteSession['ids'], mode: SessionMode, hearts: number, seconds: number) => {
      const now = Date.now();
      const next: ReciteSession = {
        mode,
        ids: list,
        index: 0,
        hearts,
        combo: 0,
        maxCombo: 0,
        right: 0,
        wrong: 0,
        coins: 0,
        startedAt: now,
        deadline: seconds > 0 ? now + seconds * 1000 : 0,
        wrongIds: [],
        finished: false,
      };
      const first = byId.get(list[0]);
      if (!first) return;
      setSession(next);
      setSummary(null);
      setPicked(null);
      setGain(0);
      setQuestion(makeQuestion(first));
      saveSession(next);
      setPhase('play');
    },
    [byId],
  );

  const start = useCallback(
    (list: ReciteCat[]) => {
      if (!data) return;
      const pool = data.items.filter(
        (i) => i.cat !== 'exam' || examForm === 'all' || i.kind === examForm,
      );
      const pickedItems = pickItems(pool, getProgress(), list, SESSION_SIZE);
      if (pickedItems.length < 4) {
        toast('这个分类的题量太少，换一个分类试试');
        return;
      }
      begin(pickedItems.map((i) => i.id), 'arcade', HEARTS, SESSION_SECONDS);
    },
    [begin, data, examForm, toast],
  );

  const startRevenge = useCallback(() => {
    if (!data) return;
    const pickedItems = pickRevenge(data.items, getProgress());
    if (!pickedItems.length) {
      toast('复仇池已经空了，去开一局新的吧');
      return;
    }
    begin(pickedItems.map((i) => i.id), 'revenge', 99, 0);
  }, [begin, data, toast]);

  // 计时：到点即结算
  const finish = useCallback(
    (s: ReciteSession) => {
      const settled = settleSession(s);
      const questions = s.ids
        .slice(0, s.index + (s.finished ? 0 : 1))
        .map((id) => byId.get(id))
        .filter(Boolean)
        .map((it) => makeQuestion(it!));
      setStats(settled);
      setSummary({ session: { ...s, finished: true }, questions });
      clearSession();
      setSession(null);
      setQuestion(null);
      clearInterval(advanceTimer.current ?? undefined);
      setPhase('result');
    },
    [byId],
  );

  useEffect(() => {
    if (phase !== 'play' || !session || session.mode !== 'arcade') return;
    const tick = () => {
      const remaining = session.deadline - Date.now();
      setLeft(remaining);
      if (remaining <= 0) {
        toast('时间到，本局结算');
        finish({ ...session, finished: false });
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    advanceTimer.current = id;
    return () => window.clearInterval(id);
  }, [phase, session, finish, toast]);

  const goNext = useCallback(
    (s: ReciteSession) => {
      if (!data) return;
      if (advanceRef.current) {
        window.clearTimeout(advanceRef.current);
        advanceRef.current = null;
      }
      if (s.mode === 'arcade' && s.hearts <= 0) {
        toast('三颗心用完了，本局结束');
        finish({ ...s, finished: false });
        return;
      }
      if (s.index + 1 >= s.ids.length) {
        finish({ ...s, finished: false });
        return;
      }
      const nextIndex = s.index + 1;
      const nextItem = byId.get(s.ids[nextIndex]);
      if (!nextItem) {
        finish({ ...s, finished: false });
        return;
      }
      const next = { ...s, index: nextIndex };
      setSession(next);
      setPicked(null);
      setGain(0);
      setQuestion(makeQuestion(nextItem));
      saveSession(next);
    },
    [byId, data, finish, toast],
  );

  const answer = useCallback(
    (choice: string) => {
      if (!session || !question || picked) return;
      const correct = choice === question.answer;
      const combo = correct ? session.combo + 1 : 0;
      const revenge = session.mode === 'revenge';
      const coins = correct
        ? revenge
          ? REVENGE_COIN
          : Math.round(10 * multiplierOf(session.combo))
        : 0;
      const next: ReciteSession = {
        ...session,
        hearts: correct || revenge ? session.hearts : session.hearts - 1,
        combo,
        maxCombo: Math.max(session.maxCombo, combo),
        right: session.right + (correct ? 1 : 0),
        wrong: session.wrong + (correct ? 0 : 1),
        coins: session.coins + coins,
        wrongIds: correct ? session.wrongIds : [...session.wrongIds, question.item.id],
      };
      applyAnswer(question.item.id, correct);
      setPicked(choice);
      setGain(coins);
      setSession(next);
      saveSession(next);
      if (advanceRef.current) window.clearTimeout(advanceRef.current);
      advanceRef.current = window.setTimeout(() => {
        advanceRef.current = null;
        if (correct) goNext(next);
      }, 780);
    },
    [goNext, picked, question, session],
  );

  // 键盘：1-4 选项，空格继续
  useEffect(() => {
    if (phase !== 'play') return;
    const onKey = (e: KeyboardEvent) => {
      if (!question) return;
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx >= 0 && question.options[idx] && !picked) {
        answer(question.options[idx]);
        return;
      }
      if ((e.key === ' ' || e.key === 'Enter') && picked && session) {
        e.preventDefault();
        goNext(session);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answer, goNext, phase, picked, question, session]);

  const toggleCat = (key: ReciteCat) => {
    setCats((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== key);
      }
      return [...prev, key];
    });
  };

  if (phase === 'loading') {
    return (
      <div className="page rct-page">
        <div className="rct-loading">
          <Sparkles size={18} /> 正在洗牌…
        </div>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="page rct-page">
        <div className="rct-error">
          <b>题库没能加载</b>
          <p>{error}</p>
          <button className="btn" onClick={() => location.reload()}>
            重试
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'setup' && panel === 'nonfinite') {
    return <NonfiniteArena />;
  }

  if (phase === 'setup' && data && panel === 'book') {
    const sum = catSummary(data.items, progress, bookCat);
    const list = data.groups.filter((g) => g.cat === bookCat);
    const catLabel = (cat: ReciteCat) => CAT_META.find((c) => c.key === cat)?.label || '';
    const q = bookQuery.trim().toLowerCase();
    const scope = bookScopeAll ? data.items : data.items.filter((i) => i.cat === bookCat);
    const units = cardUnits(scope);
    const matched = q
      ? units
          .map((u) => ({ unit: u, score: itemScore(u.item, q, catLabel(u.item.cat)) }))
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .map((x) => x.unit)
      : [];
    const shown = matched.slice(0, 80);
    const locate = (item: ReciteItem) => {
      setBookCat(item.cat);
      setOpenGroup(item.group);
      setBookQuery('');
      setFocusId(item.id);
      window.setTimeout(() => {
        document.getElementById(`book-item-${item.id}`)?.scrollIntoView({
          block: 'center',
          behavior: 'smooth',
        });
      }, 120);
      window.setTimeout(() => setFocusId(null), 2600);
    };
    return (
      <div className="page rct-page rct-book">
        <div className="rct-subhead">
          <a className="rct-back" href={hrefFor('/recite')}>
            <ArrowLeft size={16} /> 返回
          </a>
          <div>
            <span className="eyebrow">Collection</span>
            <h1 className="section-title" style={{ marginTop: 8 }}>
              词条收集册
            </h1>
            <p className="section-sub">
              每条词块答对 3 次点亮；一个语义场点亮 {Math.round(BADGE_RATIO * 100)}% 收徽章。
            </p>
          </div>
        </div>

        <div className="rct-book-tabs">
          {CAT_META.map((c) => {
            const cs = catSummary(data.items, progress, c.key);
            return (
              <button
                key={c.key}
                className={bookCat === c.key ? 'on' : ''}
                onClick={() => {
                  setBookCat(c.key);
                  setOpenGroup(null);
                  setBookQuery('');
                  setFocusId(null);
                }}
              >
                <b>{c.label}</b>
                <span>
                  {cs.lit} / {cs.total}
                </span>
              </button>
            );
          })}
        </div>

        <div className="rct-book-search">
          <Search size={16} />
          <input
            value={bookQuery}
            onChange={(e) => setBookQuery(e.target.value)}
            placeholder="搜词条或释义，点结果一键定位"
            aria-label="搜索词条"
          />
          {bookQuery && (
            <button className="rct-search-clear" aria-label="清空搜索" onClick={() => setBookQuery('')}>
              <X size={14} />
            </button>
          )}
          <span className="rct-scope-label">范围</span>
          <button
            className={bookScopeAll ? 'rct-scope on' : 'rct-scope'}
            aria-pressed={bookScopeAll}
            onClick={() => setBookScopeAll((v) => !v)}
          >
            {bookScopeAll ? '全部分类' : '当前分类'}
          </button>
        </div>

        <div className="rct-book-sum">
          {q
            ? `在${bookScopeAll ? '全部分类' : `「${catLabel(bookCat)}」`}中搜到 ${matched.length} 条${matched.length > shown.length ? `，先显示前 ${shown.length} 条` : ''}`
            : `当前这一册点亮 ${sum.lit} / ${sum.total} 条，已收徽章 ${sum.badge} / ${sum.groups.length} 个`}
        </div>

        {q ? (
          <div className="rct-search-results">
            {shown.map(({ item: i, ids }) => {
              const tier = unitTier(ids, progress);
              return (
                <button key={i.id} className="rct-search-row" onClick={() => locate(i)}>
                  <span className="rct-search-main">
                    <b>{itemTitle(i)}</b>
                    <span>{itemSub(i) || '—'}</span>
                  </span>
                  <span className="rct-search-meta">
                    {catLabel(i.cat)} · {i.groupLabel.replace(/^\d+\.\s*/, '')}
                  </span>
                  <span className="rct-carditem-dots" aria-label={`点亮 ${tier} / 3`}>
                    {[1, 2, 3].map((n) => (
                      <i key={n} className={n <= tier ? 'on' : ''} />
                    ))}
                  </span>
                  <ArrowRight size={14} />
                </button>
              );
            })}
            {matched.length === 0 && (
              <div className="rct-empty">
                <Search size={24} />
                <b>没有找到这个词</b>
                <p>换个拼写或释义试试；也可以切到「全部分类」再搜。</p>
              </div>
            )}
          </div>
        ) : (
        <div className="rct-groups">
          {list.map((g) => {
            const gp = groupProgress(data.items, progress, g.id);
            const open = openGroup === g.id;
            return (
              <div
                key={g.id}
                id={`book-group-${g.id}`}
                className={gp.badge ? 'rct-group badge' : 'rct-group'}
              >
                <button
                  className="rct-group-head"
                  aria-expanded={open}
                  onClick={() => setOpenGroup(open ? null : g.id)}
                >
                  <span className="rct-group-badge">
                    {gp.badge ? <Trophy size={14} /> : <Lock size={14} />}
                  </span>
                  <b>{g.label.replace(/^\d+\.\s*/, '')}</b>
                  <span className="rct-group-count">
                    {gp.lit} / {gp.total}
                  </span>
                  <span className="rct-group-bar">
                    <i style={{ width: `${Math.round(gp.ratio * 100)}%` }} />
                  </span>
                </button>
                {open && (
                  <div className="rct-cards">
                    {cardUnits(data.items.filter((i) => i.group === g.id)).map(({ item: i, ids }) => {
                        const tier = unitTier(ids, progress);
                        return (
                          <div
                            key={i.id}
                            id={`book-item-${i.id}`}
                            className={`rct-carditem t${tier}${focusId === i.id ? ' focus' : ''}`}
                            title={i.back || i.note}
                          >
                            <b>{itemTitle(i)}</b>
                            <span>{itemSub(i) || '—'}</span>
                            <span className="rct-carditem-dots" aria-label={`点亮 ${tier} / 3`}>
                              {[1, 2, 3].map((n) => (
                                <i key={n} className={n <= tier ? 'on' : ''} />
                              ))}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        )}
      </div>
    );
  }

  if (phase === 'setup' && data && panel === 'revenge') {
    const pool = pickRevenge(data.items, progress);
    const total = poolSize(data.items, progress);
    return (
      <div className="page rct-page rct-revenge">
        <div className="rct-subhead">
          <a className="rct-back" href={hrefFor('/recite')}>
            <ArrowLeft size={16} /> 返回
          </a>
          <div>
            <span className="eyebrow">Revenge</span>
            <h1 className="section-title" style={{ marginTop: 8 }}>
              复仇关
            </h1>
            <p className="section-sub">
              这里只出你答错过的词条。不扣心、不限时，答对一条清一条；再答错，就继续留着。
            </p>
          </div>
        </div>

        {pool.length === 0 ? (
          <div className="rct-empty">
            <Shield size={26} />
            <b>复仇池是空的</b>
            <p>答错过的题都已经被你清掉了。去开一局新的，制造点新仇。</p>
            <a className="btn primary" href={hrefFor('/recite')}>
              去开一局 <ArrowRight size={15} />
            </a>
          </div>
        ) : (
          <>
            <div className="rct-revenge-head">
              <div>
                <b>{total} 条待清算</b>
                <span>本次最多出 {pool.length} 条，答对即清</span>
              </div>
              <button className="btn primary" onClick={startRevenge}>
                <Play size={15} /> 开始清算
              </button>
            </div>
            <ul className="rct-revenge-list">
              {pool.map((i) => (
                <li key={i.id}>
                  <span className="rct-revenge-word">{i.front || i.answer}</span>
                  <span className="rct-revenge-note">{i.short || i.back || i.note}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    );
  }

  if (phase === 'setup' && data) {
    const done = stats ? todayCount(stats) : 0;
    const streak = stats ? streakOf(stats) : 0;
    const due = data ? dueCount(data.items, progress, cats) : 0;
    const fresh = data ? freshCount(data.items, progress, cats) : 0;
    const goalRatio = Math.min(1, done / DAILY_GOAL);
    const pool = poolSize(data.items, progress);
    const litTotal = cardUnits(data.items).filter((u) => unitTier(u.ids, progress) >= 3).length;
    return (
      <div className="page rct-page">
        <div className="page-head">
          <div>
            <span className="eyebrow">Vocabulary arcade</span>
            <div className="rct-title-row">
              <h1 className="section-title" style={{ marginTop: 12 }}>
                词块街机
              </h1>
              <div className="rct-title-side">
                <div className="rct-coin">
                  <Coins size={15} /> {stats?.coins || 0}
                </div>
                <div className="rct-streak">
                  <Flame size={15} /> {streak} 天
                </div>
              </div>
            </div>
            <p className="section-sub">
              连击翻倍、三颗心、三分钟一局。答错的题会在下一局自己找上门，直到你记住为止。
            </p>
          </div>
          <div className="rct-head-side">
            <a
              className="rct-stats-link"
              href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/tools/cloze-discrim.html`}
              target="_blank"
              rel="noopener noreferrer"
              title="真题完形填空词义辨析速记（新窗口打开）"
            >
              <ListChecks size={15} /> 辨析速记
            </a>
            <a
              className="rct-stats-link"
              href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/tools/cloze-vocab-stats.html`}
              target="_blank"
              rel="noopener noreferrer"
              title="真题完形填空高频词汇与固定搭配统计（新窗口打开）"
            >
              <BarChart3 size={15} /> 高频统计
            </a>
            <a
              className="rct-stats-link"
              href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/tools/phrase-digest.html`}
              target="_blank"
              rel="noopener noreferrer"
              title="真题短语提炼·分省速查（新窗口打开）"
            >
              <BookOpen size={15} /> 短语提炼
            </a>
            <a
              className="rct-stats-link"
              href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/tools/reading-digest.html`}
              target="_blank"
              rel="noopener noreferrer"
              title="真题阅读理解提炼·分省速查（新窗口打开）"
            >
              <ScrollText size={15} /> 阅读提炼
            </a>
          </div>
        </div>

        <section className="rct-today">
          <div className="rct-ring" style={{ ['--p' as string]: `${goalRatio * 100}%` }}>
            <b>{done}</b>
            <span>/ {DAILY_GOAL}</span>
          </div>
          <div className="rct-today-text">
            <b>{done >= DAILY_GOAL ? '今日目标已完成' : '今日还差 ' + (DAILY_GOAL - done) + ' 条'}</b>
            <span>
              题库共 {data.total} 条 · 当前分类未背 {fresh} 条 · 到期 {due} 条
            </span>
          </div>
          <button className="btn primary" onClick={() => start(cats)}>
            <Play size={15} /> 开始一局
          </button>
        </section>

        {resume && (
          <button
            className="rct-resume"
            onClick={() => {
              const item = byId.get(resume.ids[resume.index]);
              if (!item) {
                clearSession();
                setResume(null);
                return;
              }
              setSession(resume);
              setQuestion(makeQuestion(item));
              setPhase('play');
            }}
          >
            <RotateCcw size={15} />
            继续上一局：第 {resume.index + 1} / {resume.ids.length} 题，剩 {clock(resume.deadline - Date.now())}
          </button>
        )}

        <section className="rct-picker">
          <div className="rct-picker-head">
            <b>背哪几类</b>
            <span>可多选，默认只背动词短语</span>
          </div>
          <div className="rct-cats">
            {CAT_META.map((c) => {
              const on = cats.includes(c.key);
              const count = data.counts[c.key] || 0;
              const d = dueCount(data.items, progress, [c.key]);
              return (
                <button
                  key={c.key}
                  className={on ? 'rct-cat on' : 'rct-cat'}
                  aria-pressed={on}
                  onClick={() => toggleCat(c.key)}
                >
                  <span className="rct-cat-name">{c.label}</span>
                  <span className="rct-cat-count">{count} 条</span>
                  <span className="rct-cat-note">{d > 0 ? `${d} 条到期` : c.note}</span>
                  {on && <Check size={14} className="rct-cat-tick" />}
                </button>
              );
            })}
          </div>
        </section>

        {cats.includes('exam') && (
          <section className="nf-form-picker" aria-label="真题辨析题面形式">
            <b>真题辨析题面</b>
            <div>
              {(
                [
                  { key: 'all', label: '两种都练' },
                  { key: 'en2cn', label: '只看英→中' },
                  { key: 'cn2en', label: '只看中→英' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  className={examForm === f.key ? 'on' : ''}
                  aria-pressed={examForm === f.key}
                  onClick={() => setExamForm(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span>选中的形式只影响「真题包含的辨析题」，其他分类照常出题</span>
          </section>
        )}

        <section className="rct-modes">
          <a className="rct-mode" href={hrefFor('/recite/revenge')}>
            <span className="rct-mode-icon">
              <Shield size={17} />
            </span>
            <span className="rct-mode-text">
              <b>复仇关</b>
              <span>{pool > 0 ? `${pool} 条等着你清算` : '暂时没有错题，干净'}</span>
            </span>
            <ArrowRight size={15} />
          </a>
          <a className="rct-mode" href={hrefFor('/recite/book')}>
            <span className="rct-mode-icon">
              <Trophy size={17} />
            </span>
            <span className="rct-mode-text">
              <b>词条收集册</b>
              <span>
                已点亮 {litTotal} / {data.total} 条
              </span>
            </span>
            <ArrowRight size={15} />
          </a>
          <a className="rct-mode" href={hrefFor('/recite/exam')}>
            <span className="rct-mode-icon">
              <Target size={17} />
            </span>
            <span className="rct-mode-text">
              <b>真题包含的辨析题</b>
              <span>
                {data.counts.exam || 0} 条 · 英→中 / 中→英两种形式
              </span>
            </span>
            <ArrowRight size={15} />
          </a>
          <a className="rct-mode" href={hrefFor('/recite/nonfinite')}>
            <span className="rct-mode-icon">
              <BookOpen size={17} />
            </span>
            <span className="rct-mode-text">
              <b>非谓语闯关</b>
              <span>只接 to do / doing / 两者都可，三选一判断</span>
            </span>
            <ArrowRight size={15} />
          </a>
        </section>

        <section className="rct-heatwrap">
          <div className="rct-heat-head">
            <b>最近 30 天</b>
            <span>今天已经背了 {done} 条</span>
          </div>
          <div className="rct-heat" role="img" aria-label="最近 30 天背诵条数">
            {lastNDays(30).map((d) => {
              const n = stats?.days[d] || 0;
              return (
                <i
                  key={d}
                  title={`${d} · ${n} 条`}
                  className={n === 0 ? 'l0' : n < 10 ? 'l1' : n < 20 ? 'l2' : n < 30 ? 'l3' : 'l4'}
                />
              );
            })}
          </div>
        </section>

        <section className="rct-rules">
          <div>
            <Timer size={16} />
            <b>3 分钟</b>
            <span>整局限时，单题不限，够你想清楚</span>
          </div>
          <div>
            <Heart size={16} />
            <b>3 颗心</b>
            <span>答错扣一颗，扣完本局结束</span>
          </div>
          <div>
            <Target size={16} />
            <b>连击加倍</b>
            <span>连对 3 / 5 / 8 题，金币 ×1.5 / ×2 / ×3</span>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'play' && session && question) {
    const total = session.ids.length;
    const mult = multiplierOf(session.combo);
    const remain = left;
    const urgent = remain < 30000;
    return (
      <div className="page rct-page rct-play">
        <div className="rct-hud">
          <button className="rct-quit" onClick={() => finish(session)} title="结束本局并结算">
            <X size={16} />
          </button>
          <span className="rct-count">
            {session.index + 1} / {total}
          </span>
          <div className="rct-progress">
            <div
              className="rct-progress-bar"
              style={{ width: `${((session.index + 1) / total) * 100}%` }}
            />
          </div>
          {session.mode === 'arcade' ? (
            <>
              <div className="rct-hearts" aria-label={`剩余 ${session.hearts} 颗心`}>
                {Array.from({ length: HEARTS }).map((_, i) => (
                  <Heart
                    key={i}
                    size={16}
                    className={i < session.hearts ? 'on' : 'off'}
                    fill={i < session.hearts ? 'currentColor' : 'none'}
                  />
                ))}
              </div>
              <div className={urgent ? 'rct-timer urgent' : 'rct-timer'}>
                <Timer size={15} /> {clock(remain)}
              </div>
            </>
          ) : (
            <div className="rct-revenge-tag">
              <Shield size={14} /> 复仇关 · 不扣心
            </div>
          )}
          <div className={session.combo >= 3 ? 'rct-combo hot' : 'rct-combo'}>
            {session.combo > 0 ? `连击 ${session.combo}` : '连击 0'}
            {mult > 1 && <b>×{mult}</b>}
          </div>
        </div>

        <div className="rct-stage">
          <div className="rct-card" key={session.index}>
            <div className="rct-card-top">
              <span className="rct-tag">{question.item.groupLabel.replace(/^\d+\.\s*/, '')}</span>
              <span className="rct-kind">{question.hint}</span>
            </div>
            <div className={question.kind === 'en2cn' ? 'rct-front en' : 'rct-front cn'}>
              {question.prompt}
            </div>
            <div className="rct-options">
              {question.options.map((opt, i) => {
                const isAnswer = opt === question.answer;
                const isPicked = opt === picked;
                const state = !picked
                  ? ''
                  : isAnswer
                    ? 'correct'
                    : isPicked
                      ? 'wrong'
                      : 'dim';
                return (
                  <button
                    key={opt + i}
                    className={`rct-option ${state}`}
                    disabled={Boolean(picked)}
                    onClick={() => answer(opt)}
                  >
                    <span className="rct-option-letter">{LETTERS[i]}</span>
                    <span className="rct-option-text">{opt}</span>
                    {picked && isAnswer && <Check size={16} className="rct-option-icon" />}
                    {picked && isPicked && !isAnswer && <X size={16} className="rct-option-icon" />}
                  </button>
                );
              })}
            </div>

            {picked && (
              <div className={picked === question.answer ? 'rct-feedback ok' : 'rct-feedback bad'}>
                <div className="rct-feedback-head">
                  {picked === question.answer ? (
                    <>
                      <Check size={15} /> 答对了
                      <span className="rct-gain">+{gain} 金币</span>
                    </>
                  ) : (
                    <>
                      <X size={15} /> 正确答案：{question.answer}
                    </>
                  )}
                </div>
                <p>{question.note}</p>
                <button className="btn small" onClick={() => goNext(session)}>
                  下一题 <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>

          <aside className="rct-side">
            <div className="rct-side-item">
              <span>金币</span>
              <b>{session.coins}</b>
            </div>
            <div className="rct-side-item">
              <span>{session.mode === 'revenge' ? '已清掉' : '正确'}</span>
              <b>
                {session.mode === 'revenge'
                  ? `${session.right} 条`
                  : `${session.right}/${session.right + session.wrong}`}
              </b>
            </div>
            <div className="rct-side-item">
              <span>快捷键</span>
              <b>1-4 选，空格继续</b>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  if (phase === 'result' && summary) {
    const { session: s, questions } = summary;
    const revenge = s.mode === 'revenge';
    const answered = s.right + s.wrong;
    const acc = percent(s.right, Math.max(1, answered));
    const rest = data ? poolSize(data.items, getProgress()) : 0;
    const missed = s.wrongIds
      .map((id) => questions.find((q) => q.item.id === id))
      .filter((q): q is Question => Boolean(q));
    return (
      <div className="page rct-page rct-result">
        <div className="rct-result-head">
          <span className="eyebrow">Session settled</span>
          <h1 className="section-title">
            {revenge ? '清算结束' : s.hearts > 0 ? '本局结算' : '心用完了'}
          </h1>
          <p className="section-sub">
            {revenge
              ? answered === 0
                ? '一条都没清掉，复仇池原样留着。'
                : `清掉 ${s.right} 条，复仇池还剩 ${rest} 条。`
              : answered === 0
                ? '这一局还没作答就结束了，下次先把 15 题走完。'
                : `答对 ${s.right} 题，最大连击 ${s.maxCombo}，今天累计 ${stats ? todayCount(stats) : 0} 条。`}
          </p>
        </div>

        <div className="rct-score-grid">
          {revenge ? (
            <>
              <div>
                <span>已清掉</span>
                <b>{s.right}</b>
              </div>
              <div>
                <span>池子剩余</span>
                <b>{rest}</b>
              </div>
              <div>
                <span>本局金币</span>
                <b>+{s.coins}</b>
              </div>
              <div>
                <span>还是没记住</span>
                <b>{s.wrong}</b>
              </div>
            </>
          ) : (
            <>
              <div>
                <span>正确率</span>
                <b>{acc}%</b>
              </div>
              <div>
                <span>最大连击</span>
                <b>{s.maxCombo}</b>
              </div>
              <div>
                <span>本局金币</span>
                <b>+{s.coins}</b>
              </div>
              <div>
                <span>错题</span>
                <b>{s.wrongIds.length}</b>
              </div>
            </>
          )}
        </div>

        {missed.length > 0 && (
          <section className="rct-missed">
            <div className="rct-missed-head">
              <b>{revenge ? '这几条还留在池里' : '这些已经回到复仇池'}</b>
              <span>{revenge ? '下一轮继续清' : '下一局会优先出现'}</span>
            </div>
            <ul>
              {missed.map((q) => (
                <li key={q.item.id}>
                  <span className="rct-missed-front">{q.item.front || q.item.answer}</span>
                  <span className="rct-missed-note">{q.item.back || q.item.note}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="rct-result-actions">
          {revenge ? (
            <>
              <button className="btn primary" onClick={startRevenge}>
                <Shield size={15} /> 再清一轮
              </button>
              <a className="btn" href={hrefFor('/recite/book')}>
                <Trophy size={15} /> 收集册
              </a>
              <a className="btn ghost" href={hrefFor('/recite')}>
                回街机 <ArrowRight size={14} />
              </a>
            </>
          ) : (
            <>
              <button className="btn primary" onClick={() => start(cats)}>
                <Play size={15} /> 再来一局
              </button>
              <button className="btn" onClick={() => setPhase('setup')}>
                <Layers size={15} /> 换分类
              </button>
              <a className="btn ghost" href={hrefFor('/recite/book')}>
                <Trophy size={14} /> 收集册
              </a>
            </>
          )}
          <a className="btn ghost" href={hrefFor('/stats')}>
            看学习数据 <ArrowRight size={14} />
          </a>
        </div>
      </div>
    );
  }

  return null;
}
