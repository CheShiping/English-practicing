'use client';

// 非谓语闯关：从题库真题里归纳的 127 条用法，三选一判断「只接 to do / 只接 doing / 两者都可」。
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Flame,
  Heart,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { hrefFor } from '@/lib/router';
import { KEYS, readJson, writeJson } from '@/lib/storage';

type Cat = 'to' | 'ing' | 'both';
type Phase = 'loading' | 'setup' | 'play' | 'result' | 'reference' | 'error';

interface NfItem {
  id: string;
  cat: Cat;
  section: string;
  word: string;
  hint: string;
  rule: string;
  example: string;
  qid: string;
  answer: string;
}

interface NfData {
  generatedAt: string;
  total: number;
  counts: Record<Cat, number>;
  items: NfItem[];
}

interface NfRecord {
  right: number;
  wrong: number;
  lastAt: number;
}

type NfProgress = Record<string, NfRecord>;

interface NfSession {
  ids: string[];
  index: number;
  right: number;
  wrong: number;
  combo: number;
  maxCombo: number;
  hearts: number;
  wrongIds: string[];
}

const CAT_META: { key: Cat; label: string; note: string }[] = [
  { key: 'to', label: '只接 to do', note: 'want / manage / 不定式句型' },
  { key: 'ing', label: '只接 doing', note: 'enjoy / avoid / 介词后动名词' },
  { key: 'both', label: '两者都可', note: 'remember / stop / 含义有别' },
];

const ROUND = 12;
const HEARTS = 3;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function blanked(example: string): React.ReactNode {
  const parts = example.split(/_{3,}/);
  if (parts.length === 1) return example;
  return (
    <>
      {parts[0]}
      <span className="nf-blank">______</span>
      {parts.slice(1).join('______')}
    </>
  );
}

function completed(example: string, answer: string): string {
  return example.replace(/_{3,}/, answer || '（答案）');
}

export default function NonfiniteArena() {
  const [data, setData] = useState<NfData | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState('');
  const [cats, setCats] = useState<Cat[]>(['to', 'ing', 'both']);
  const [progress, setProgress] = useState<NfProgress>({});
  const [session, setSession] = useState<NfSession | null>(null);
  const [picked, setPicked] = useState<Cat | null>(null);
  const [query, setQuery] = useState('');
  const advance = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    const base = process.env.NEXT_PUBLIC_BASE_PATH || '';
    fetch(`${base}/data/nonfinite.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`题库加载失败（${r.status}）`);
        return r.json() as Promise<NfData>;
      })
      .then((d) => {
        if (!alive) return;
        setData(d);
        setProgress(readJson<NfProgress>(KEYS.nonfinite, {}));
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
    const map = new Map<string, NfItem>();
    data?.items.forEach((it) => map.set(it.id, it));
    return map;
  }, [data]);

  const item = session ? byId.get(session.ids[session.index]) : undefined;

  const mastered = useMemo(
    () => Object.values(progress).filter((r) => r.right > r.wrong && r.right >= 1).length,
    [progress],
  );
  const tried = Object.keys(progress).length;

  const toggleCat = (key: Cat) => {
    setCats((prev) => {
      if (prev.includes(key)) return prev.length === 1 ? prev : prev.filter((c) => c !== key);
      return [...prev, key];
    });
  };

  const finish = useCallback((s: NfSession) => {
    if (advance.current) {
      window.clearTimeout(advance.current);
      advance.current = null;
    }
    setSession(s);
    setPicked(null);
    setPhase('result');
  }, []);

  const start = useCallback(() => {
    if (!data) return;
    const pool = data.items.filter((i) => cats.includes(i.cat));
    if (pool.length < 4) return;
    const ranked = shuffle(pool).sort((a, b) => {
      const score = (i: NfItem) => {
        const r = progress[i.id];
        if (!r) return 0;
        return r.wrong > r.right ? 2 : 1;
      };
      return score(b) - score(a);
    });
    const next: NfSession = {
      ids: ranked.slice(0, Math.min(ROUND, pool.length)).map((i) => i.id),
      index: 0,
      right: 0,
      wrong: 0,
      combo: 0,
      maxCombo: 0,
      hearts: HEARTS,
      wrongIds: [],
    };
    setSession(next);
    setPicked(null);
    setPhase('play');
  }, [cats, data, progress]);

  const nextQuestion = useCallback(
    (s: NfSession) => {
      if (!byId.size) return;
      if (s.hearts <= 0) {
        finish(s);
        return;
      }
      if (s.index + 1 >= s.ids.length) {
        finish(s);
        return;
      }
      const next = { ...s, index: s.index + 1 };
      setSession(next);
      setPicked(null);
    },
    [byId.size, finish],
  );

  const answer = useCallback(
    (choice: Cat) => {
      if (!session || !item || picked) return;
      const correct = choice === item.cat;
      const next: NfSession = {
        ...session,
        right: session.right + (correct ? 1 : 0),
        wrong: session.wrong + (correct ? 0 : 1),
        combo: correct ? session.combo + 1 : 0,
        maxCombo: Math.max(session.maxCombo, correct ? session.combo + 1 : session.maxCombo),
        hearts: correct ? session.hearts : session.hearts - 1,
        wrongIds: correct ? session.wrongIds : [...session.wrongIds, item.id],
      };
      const record = progress[item.id] || { right: 0, wrong: 0, lastAt: 0 };
      const updated: NfProgress = {
        ...progress,
        [item.id]: {
          right: record.right + (correct ? 1 : 0),
          wrong: record.wrong + (correct ? 0 : 1),
          lastAt: Date.now(),
        },
      };
      setProgress(updated);
      writeJson(KEYS.nonfinite, updated);
      setPicked(choice);
      setSession(next);
      if (correct) {
        advance.current = window.setTimeout(() => {
          advance.current = null;
          nextQuestion(next);
        }, 900);
      }
    },
    [item, nextQuestion, picked, progress, session],
  );

  useEffect(() => {
    if (phase !== 'play') return;
    const onKey = (e: KeyboardEvent) => {
      if (!item) return;
      const idx = ['1', '2', '3'].indexOf(e.key);
      if (idx >= 0 && !picked) {
        answer(CAT_META[idx].key);
        return;
      }
      if ((e.key === ' ' || e.key === 'Enter') && picked && session) {
        e.preventDefault();
        nextQuestion(session);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answer, item, nextQuestion, phase, picked, session]);

  const reference = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.items.filter(
      (i) =>
        !q ||
        i.word.toLowerCase().includes(q) ||
        i.hint.includes(q) ||
        i.rule.toLowerCase().includes(q) ||
        i.example.toLowerCase().includes(q),
    );
  }, [data, query]);

  if (phase === 'loading') {
    return (
      <div className="page nf-page">
        <div className="rct-loading">
          <Sparkles size={18} /> 正在整理非谓语…
        </div>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="page nf-page">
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
    return (
      <div className="page nf-page">
        <div className="rct-subhead">
          <a className="rct-back" href={hrefFor('/recite')}>
            <ArrowLeft size={16} /> 返回街机
          </a>
          <div>
            <span className="eyebrow">Non-finite verbs</span>
            <h1 className="section-title" style={{ marginTop: 8 }}>
              非谓语闯关
            </h1>
            <p className="section-sub">
              从题库真题里归纳的 {data.total} 条用法：判断后面该接 to do、doing，还是两者都可。
            </p>
          </div>
        </div>

        <section className="nf-hero">
          <div className="nf-hero-text">
            <b>答对一次，记牢一类</b>
            <span>
              已挑战 {tried} / {data.total} 条 · 掌握 {mastered} 条 · 答错的会在下一轮优先出现
            </span>
          </div>
          <button className="btn primary" onClick={start}>
            <Play size={15} /> 开始闯关（{Math.min(ROUND, data.items.filter((i) => cats.includes(i.cat)).length)} 题）
          </button>
        </section>

        <section className="nf-cats" aria-label="选择题型">
          {CAT_META.map((c) => {
            const on = cats.includes(c.key);
            return (
              <button
                key={c.key}
                className={on ? 'nf-cat on' : 'nf-cat'}
                aria-pressed={on}
                onClick={() => toggleCat(c.key)}
              >
                <span className="nf-cat-label">{c.label}</span>
                <b>{data.counts[c.key]} 条</b>
                <span className="nf-cat-note">{c.note}</span>
                {on && <Check size={14} className="nf-cat-tick" />}
              </button>
            );
          })}
        </section>

        <div className="nf-links">
          <button className="nf-link" onClick={() => setPhase('reference')}>
            <BookOpen size={16} />
            <span>
              <b>三类速查表</b>
              <small>按词条查规则与真题例句</small>
            </span>
            <ArrowRight size={15} />
          </button>
          <a className="nf-link" href={hrefFor('/practice')}>
            <Target size={16} />
            <span>
              <b>去刷单选题</b>
              <small>2774 道真题即时判分</small>
            </span>
            <ArrowRight size={15} />
          </a>
        </div>

        <section className="rct-rules">
          <div>
            <Target size={16} />
            <b>12 题一轮</b>
            <span>三选一，答完即结算</span>
          </div>
          <div>
            <Heart size={16} />
            <b>3 颗心</b>
            <span>答错扣一颗，扣完收工</span>
          </div>
          <div>
            <Flame size={16} />
            <b>连击</b>
            <span>连续答对，结算看最高连击</span>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'play' && session && item) {
    const correct = picked === item.cat;
    return (
      <div className="page nf-page nf-play">
        <div className="rct-hud">
          <button
            className="rct-quit"
            onClick={() => finish(session)}
            title="结束本轮并结算"
          >
            <X size={16} />
          </button>
          <span className="rct-count">
            {session.index + 1} / {session.ids.length}
          </span>
          <div className="rct-progress">
            <div
              className="rct-progress-bar"
              style={{ width: `${((session.index + 1) / session.ids.length) * 100}%` }}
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
          <div className={session.combo >= 3 ? 'rct-combo hot' : 'rct-combo'}>
            {session.combo > 0 ? `连击 ${session.combo}` : '连击 0'}
          </div>
        </div>

        <div className="nf-stage">
          <div className="nf-card" key={item.id}>
            <div className="nf-card-top">
              <span className="rct-tag">{item.section}</span>
              <span className="rct-kind">{item.hint}</span>
            </div>
            <div className="nf-word">{item.word}</div>
            <p className="nf-question">这个动词 / 结构后面该接哪种形式？</p>
            <blockquote className="nf-example">{blanked(item.example)}</blockquote>
            <div className="nf-options">
              {CAT_META.map((c, i) => {
                const isAnswer = c.key === item.cat;
                const isPicked = c.key === picked;
                const state = !picked ? '' : isAnswer ? 'correct' : isPicked ? 'wrong' : 'dim';
                return (
                  <button
                    key={c.key}
                    className={`nf-option ${state}`}
                    disabled={Boolean(picked)}
                    onClick={() => answer(c.key)}
                  >
                    <span className="rct-option-letter">{i + 1}</span>
                    <b>{c.label}</b>
                    {picked && isAnswer && <Check size={16} className="rct-option-icon" />}
                    {picked && isPicked && !isAnswer && <X size={16} className="rct-option-icon" />}
                  </button>
                );
              })}
            </div>

            {picked && (
              <div className={correct ? 'nf-feedback ok' : 'nf-feedback bad'}>
                <div className="nf-feedback-head">
                  {correct ? (
                    <>
                      <Check size={15} /> 答对了
                    </>
                  ) : (
                    <>
                      <X size={15} /> 正确答案：{CAT_META.find((c) => c.key === item.cat)?.label}
                    </>
                  )}
                </div>
                <p className="nf-rule">{item.rule}</p>
                <p className="nf-answer-line">真题答案：{completed(item.example, item.answer)}</p>
                <button className="btn small" onClick={() => nextQuestion(session)}>
                  {session.hearts <= 0 ? '查看结算' : '下一题'} <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
          <aside className="rct-side">
            <div className="rct-side-item">
              <span>正确</span>
              <b>
                {session.right}/{session.right + session.wrong}
              </b>
            </div>
            <div className="rct-side-item">
              <span>当前连击</span>
              <b>{session.combo}</b>
            </div>
            <div className="rct-side-item">
              <span>快捷键</span>
              <b>1-3 选，空格继续</b>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  if (phase === 'result' && session) {
    const answered = session.right + session.wrong;
    const acc = answered ? Math.round((session.right / answered) * 100) : 0;
    const wrongItems = session.wrongIds.map((id) => byId.get(id)).filter(Boolean) as NfItem[];
    return (
      <div className="page nf-page nf-result">
        <div className="rct-result-head">
          <span className="eyebrow">Round settled</span>
          <h1 className="section-title">
            {session.hearts <= 0 ? '心用完了' : '本轮结束'}
          </h1>
          <p className="section-sub">
            答对 {session.right} / {answered} 题，最大连击 {session.maxCombo}。累计掌握 {mastered} / {data?.total ?? 0} 条。
          </p>
        </div>
        <div className="rct-score-grid">
          <div>
            <span>正确率</span>
            <b>{acc}%</b>
          </div>
          <div>
            <span>最大连击</span>
            <b>{session.maxCombo}</b>
          </div>
          <div>
            <span>答错</span>
            <b>{session.wrong}</b>
          </div>
          <div>
            <span>已掌握</span>
            <b>{mastered}</b>
          </div>
        </div>

        {wrongItems.length > 0 && (
          <section className="nf-missed">
            <div className="rct-missed-head">
              <b>这几类下次会优先出现</b>
              <span>答对一次就会出池</span>
            </div>
            <ul>
              {wrongItems.map((i) => (
                <li key={i.id}>
                  <b>{i.word}</b>
                  <span>{i.rule}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="rct-result-actions">
          <button className="btn primary" onClick={start}>
            <RotateCcw size={15} /> 再来一轮
          </button>
          <button className="btn" onClick={() => setPhase('setup')}>
            <Target size={15} /> 换题型
          </button>
          <button className="btn" onClick={() => setPhase('reference')}>
            <BookOpen size={15} /> 速查表
          </button>
          <a className="btn ghost" href={hrefFor('/recite')}>
            回街机 <ArrowRight size={14} />
          </a>
        </div>
      </div>
    );
  }

  if (phase === 'reference' && data) {
    return (
      <div className="page nf-page nf-ref">
        <div className="rct-subhead">
          <button className="rct-back" onClick={() => setPhase('setup')}>
            <ArrowLeft size={16} /> 返回
          </button>
          <div>
            <span className="eyebrow">Quick reference</span>
            <h1 className="section-title" style={{ marginTop: 8 }}>
              三类用法速查
            </h1>
            <p className="section-sub">全部来自题库真题，点开即可看规则与原题答案。</p>
          </div>
        </div>
        <label className="nf-search">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜动词、结构或例句，如 enjoy / 介词 / remember"
          />
          <span>{reference.length} 条</span>
        </label>
        {CAT_META.map((c) => {
          const rows = reference.filter((i) => i.cat === c.key);
          if (!rows.length) return null;
          return (
            <section key={c.key} className="nf-ref-group">
              <h2>
                <Trophy size={16} /> {c.label}
                <span>{rows.length} 条</span>
              </h2>
              <div className="nf-ref-list">
                {rows.map((i) => (
                  <details key={i.id} className="nf-ref-row">
                    <summary>
                      <b>{i.word}</b>
                      <span>{i.hint}</span>
                    </summary>
                    <p className="nf-rule">{i.rule}</p>
                    <p className="nf-ref-example">{blanked(i.example)}</p>
                    <p className="nf-answer-line">答案：{completed(i.example, i.answer)}</p>
                    <small>题源 {i.qid}</small>
                  </details>
                ))}
              </div>
            </section>
          );
        })}
        {reference.length === 0 && <div className="rct-empty">没有找到相关条目，换个词试试。</div>}
      </div>
    );
  }

  return null;
}
