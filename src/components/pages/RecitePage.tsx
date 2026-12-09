'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Coins,
  Flame,
  Heart,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { hrefFor } from '@/lib/router';
import { useApp } from '@/state/AppProvider';
import {
  CAT_META,
  DAILY_GOAL,
  HEARTS,
  SESSION_SECONDS,
  SESSION_SIZE,
  applyAnswer,
  clearSession,
  dueCount,
  freshCount,
  getProgress,
  getReciteStats,
  getSession,
  loadRecite,
  makeQuestion,
  pickItems,
  saveSession,
  settleSession,
  streakOf,
  todayCount,
  type Question,
  type ReciteCat,
  type ReciteData,
  type ReciteStats,
  type ReciteSession,
} from '@/lib/recite';
import { lastNDays, percent } from '@/lib/utils';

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

export default function RecitePage() {
  const { toast } = useApp();
  const [data, setData] = useState<ReciteData | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState('');
  const [cats, setCats] = useState<ReciteCat[]>(['phrase']);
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

  const byId = useMemo(() => {
    const map = new Map<string, Question['item']>();
    data?.items.forEach((it) => map.set(it.id, it));
    return map;
  }, [data]);

  const progress = useMemo(() => getProgress(), [phase]);

  const start = useCallback(
    (list: ReciteCat[]) => {
      if (!data) return;
      const pickedItems = pickItems(data.items, getProgress(), list, SESSION_SIZE);
      if (pickedItems.length < 4) {
        toast('这个分类的题量太少，换一个分类试试');
        return;
      }
      const now = Date.now();
      const next: ReciteSession = {
        ids: pickedItems.map((i) => i.id),
        index: 0,
        hearts: HEARTS,
        combo: 0,
        maxCombo: 0,
        right: 0,
        wrong: 0,
        coins: 0,
        startedAt: now,
        deadline: now + SESSION_SECONDS * 1000,
        wrongIds: [],
        finished: false,
      };
      setSession(next);
      setSummary(null);
      setPicked(null);
      setGain(0);
      setQuestion(makeQuestion(pickedItems[0]));
      saveSession(next);
      clearInterval(advanceTimer.current ?? undefined);
      setPhase('play');
    },
    [data, toast],
  );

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
    if (phase !== 'play' || !session) return;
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
      if (s.hearts <= 0) {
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
      const coins = correct ? Math.round(10 * multiplierOf(session.combo)) : 0;
      const next: ReciteSession = {
        ...session,
        hearts: correct ? session.hearts : session.hearts - 1,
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

  if (phase === 'setup' && data) {
    const done = stats ? todayCount(stats) : 0;
    const streak = stats ? streakOf(stats) : 0;
    const due = data ? dueCount(data.items, progress, cats) : 0;
    const fresh = data ? freshCount(data.items, progress, cats) : 0;
    const goalRatio = Math.min(1, done / DAILY_GOAL);
    return (
      <div className="page rct-page">
        <div className="page-head">
          <div>
            <span className="eyebrow">Vocabulary arcade</span>
            <h1 className="section-title" style={{ marginTop: 12 }}>
              词块街机
            </h1>
            <p className="section-sub">
              连击翻倍、三颗心、三分钟一局。答错的题会在下一局自己找上门，直到你记住为止。
            </p>
          </div>
          <div className="rct-head-side">
            <div className="rct-coin">
              <Coins size={15} /> {stats?.coins || 0}
            </div>
            <div className="rct-streak">
              <Flame size={15} /> {streak} 天
            </div>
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
              <span>正确</span>
              <b>
                {session.right}/{session.right + session.wrong}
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
    const answered = s.right + s.wrong;
    const acc = percent(s.right, Math.max(1, answered));
    const missed = s.wrongIds
      .map((id) => questions.find((q) => q.item.id === id))
      .filter((q): q is Question => Boolean(q));
    return (
      <div className="page rct-page rct-result">
        <div className="rct-result-head">
          <span className="eyebrow">Session settled</span>
          <h1 className="section-title">{s.hearts > 0 ? '本局结算' : '心用完了'}</h1>
          <p className="section-sub">
            {answered === 0
              ? '这一局还没作答就结束了，下次先把 15 题走完。'
              : `答对 ${s.right} 题，最大连击 ${s.maxCombo}，今天累计 ${stats ? todayCount(stats) : 0} 条。`}
          </p>
        </div>

        <div className="rct-score-grid">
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
        </div>

        {missed.length > 0 && (
          <section className="rct-missed">
            <div className="rct-missed-head">
              <b>这些已经回到复仇池</b>
              <span>下一局会优先出现</span>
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
          <button className="btn primary" onClick={() => start(cats)}>
            <Play size={15} /> 再来一局
          </button>
          <button className="btn" onClick={() => setPhase('setup')}>
            <Layers size={15} /> 换分类
          </button>
          <a className="btn ghost" href={hrefFor('/stats')}>
            看学习数据 <ArrowRight size={14} />
          </a>
        </div>
      </div>
    );
  }

  return null;
}
