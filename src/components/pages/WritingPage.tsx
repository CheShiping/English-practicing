'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  FileText,
  List,
  NotebookPen,
  Search,
  X,
} from 'lucide-react';
import type { WritingBlock, WritingData, WritingDoc, WritingRun, WritingTreeNode } from '@/lib/types';
import { docPathMap, docText, flattenDocs, loadWriting } from '@/lib/writing';
import { navigate } from '@/lib/router';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** 原文字色（hex）→ 主题色变量：夜间模式自动提亮，纸感/纯白保持原色调。
 *  按色相归类：红 / 橙 / 绿 / 蓝 / 紫，避免把蓝、紫误判成红。 */
function colorVar(hex?: string): string | undefined {
  if (!hex) return undefined;
  const h = hex.toUpperCase();
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d < 0.12) return undefined; // 近灰/黑，不着色
  let hue = 0;
  if (max === r) hue = ((g - b) / d) % 6;
  else if (max === g) hue = (b - r) / d + 2;
  else hue = (r - g) / d + 4;
  hue = (hue * 60 + 360) % 360;
  if (hue < 18 || hue >= 345) return 'var(--accent)'; // 红
  if (hue < 48) return 'var(--gold)'; // 橙
  if (hue < 170) return 'var(--green)'; // 绿
  if (hue < 258) return 'var(--blue)'; // 蓝
  if (hue < 345) return 'var(--pink)'; // 紫
  return undefined;
}

function RunText({ run }: { run: WritingRun }) {
  const style = colorVar(run.c) ? { color: colorVar(run.c) } : undefined;
  let node: React.ReactNode = run.t;
  if (run.u) node = <u>{node}</u>;
  if (run.i) node = <em>{node}</em>;
  if (run.b) node = <strong>{node}</strong>;
  if (style) node = <span style={style}>{node}</span>;
  return <>{node}</>;
}

function BlockView({ block }: { block: WritingBlock }) {
  const cls = [
    'wr-block',
    `wr-${block.tag}`,
    block.align === 'center' ? 'wr-center' : '',
    block.align === 'right' ? 'wr-right' : '',
    block.align === 'both' ? 'wr-justify' : '',
    block.indent ? 'wr-indent' : '',
    block.num ? 'wr-list' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const inner = (
    <>
      {block.num && <span className="wr-num">{block.num}</span>}
      <span className="wr-text">
        {block.runs.map((r, i) => (
          <RunText key={i} run={r} />
        ))}
      </span>
      {block.images.map((im, i) => (
        <img
          key={i}
          className="wr-img"
          src={`${BASE_PATH}${im.src}`}
          alt=""
          loading="lazy"
          style={{ maxWidth: `min(100%, ${im.w}px)` }}
        />
      ))}
    </>
  );

  switch (block.tag) {
    case 'h1':
      return <h1 className={cls}>{inner}</h1>;
    case 'h2':
      return <h2 className={cls}>{inner}</h2>;
    case 'h3':
      return <h3 className={cls}>{inner}</h3>;
    case 'h4':
      return <h4 className={cls}>{inner}</h4>;
    case 'h5':
      return <h5 className={cls}>{inner}</h5>;
    case 'h6':
      return <h6 className={cls}>{inner}</h6>;
    default:
      return <p className={cls}>{inner}</p>;
  }
}

/** 分类树（桌面侧栏与移动端抽屉共用） */
function TreeNav({
  tree,
  activeId,
  collapsed,
  onToggle,
  onPick,
}: {
  tree: WritingTreeNode[];
  activeId: string | null;
  collapsed: Set<string>;
  onToggle: (key: string) => void;
  onPick: (id: string) => void;
}) {
  const renderNodes = (nodes: WritingTreeNode[], trail: string[], depth: number): React.ReactNode =>
    nodes.map((node) => {
      const key = [...trail, node.name].join('/');
      const isOpen = !collapsed.has(key);
      const hasKids = node.children.length > 0 || node.docs.length > 0;
      const count = countDocs(node);
      return (
        <div key={key} className="wr-tree-node">
          <button
            type="button"
            className="wr-tree-folder"
            style={{ paddingLeft: 10 + depth * 14 }}
            aria-expanded={isOpen}
            onClick={() => onToggle(key)}
          >
            {hasKids ? (
              isOpen ? (
                <ChevronDown size={13} className="wr-tree-chev" />
              ) : (
                <ChevronRight size={13} className="wr-tree-chev" />
              )
            ) : (
              <span className="wr-tree-chev" />
            )}
            <span className="wr-tree-name">{node.name}</span>
            <span className="wr-tree-count">{count}</span>
          </button>
          {isOpen && (
            <div className="wr-tree-children">
              {node.docs.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className="wr-tree-doc"
                  style={{ paddingLeft: 24 + depth * 14 }}
                  data-active={activeId === d.id ? 'true' : undefined}
                  onClick={() => onPick(d.id)}
                >
                  <FileText size={13} />
                  <span>{d.title}</span>
                </button>
              ))}
              {renderNodes(node.children, [...trail, node.name], depth + 1)}
            </div>
          )}
        </div>
      );
    });

  return <nav className="wr-tree">{renderNodes(tree, [], 0)}</nav>;
}

function countDocs(node: WritingTreeNode): number {
  return node.docs.length + node.children.reduce((s, c) => s + countDocs(c), 0);
}

export default function WritingPage({ docId }: { docId?: string }) {
  const [data, setData] = useState<WritingData | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    loadWriting()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, []);

  const ordered = useMemo(() => (data ? flattenDocs(data.tree) : []), [data]);
  const pathMap = useMemo(() => (data ? docPathMap(data.tree) : new Map<string, string[]>()), [data]);

  const active: WritingDoc | null = useMemo(() => {
    if (!data) return null;
    return data.docs.find((d) => d.id === docId) || ordered[0] || null;
  }, [data, docId, ordered]);

  const activeIndex = active ? ordered.findIndex((d) => d.id === active.id) : -1;
  const prev = activeIndex > 0 ? ordered[activeIndex - 1] : null;
  const next = activeIndex >= 0 && activeIndex < ordered.length - 1 ? ordered[activeIndex + 1] : null;

  // 切换文档后回到正文顶部
  useEffect(() => {
    bodyRef.current?.scrollTo?.({ top: 0 });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [active?.id]);

  // 移动端抽屉：Escape 关闭 + 锁滚动
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false);
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [drawer]);

  const searchHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !data) return null;
    return ordered.filter((d) => `${d.title}\n${docText(d)}`.toLowerCase().includes(q));
  }, [query, data, ordered]);

  const toggleFolder = (key: string) =>
    setCollapsed((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  const pick = (id: string) => {
    setDrawer(false);
    setQuery('');
    navigate(`/writing/${id}`);
  };

  if (error) {
    return (
      <div className="page writing-page">
        <div className="wr-empty">
          <NotebookPen size={28} />
          <h3>作文模板加载失败</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!data || !active) {
    return (
      <div className="page writing-page">
        <div className="wr-empty">
          <NotebookPen size={28} />
          <h3>正在展开作文模板…</h3>
        </div>
      </div>
    );
  }

  const crumbs = pathMap.get(active.id) || [];
  const totalDocs = ordered.length;

  const treePanel = (
    <>
      <label className="search-box wr-search">
        <Search size={15} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索模板内容，如：邀请、道歉、利弊…"
          aria-label="搜索作文模板"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="清除搜索">
            ×
          </button>
        )}
      </label>
      {searchHits ? (
        <div className="wr-hits">
          <p className="wr-hits-count">命中 {searchHits.length} 份模板</p>
          {searchHits.map((d) => (
            <button
              key={d.id}
              type="button"
              className="wr-tree-doc wr-hit"
              data-active={active.id === d.id ? 'true' : undefined}
              onClick={() => pick(d.id)}
            >
              <FileText size={13} />
              <span>
                {d.title}
                <em>{(pathMap.get(d.id) || []).join(' / ')}</em>
              </span>
            </button>
          ))}
          {searchHits.length === 0 && <p className="wr-hits-none">没有找到包含该关键词的模板，换个词试试。</p>}
        </div>
      ) : (
        <TreeNav tree={data.tree} activeId={active.id} collapsed={collapsed} onToggle={toggleFolder} onPick={pick} />
      )}
    </>
  );

  return (
    <div className="page writing-page">
      <div className="page-head wr-head">
        <div>
          <span className="eyebrow">Writing templates · 课堂作文模板</span>
          <h1 className="section-title" style={{ marginTop: 12 }}>
            作文
          </h1>
          <p className="section-sub">
            老师课堂使用的作文模板原样收录：应用文与议论文两大类，按原文档结构分门别类，正文未做任何增删改写。
          </p>
        </div>
        <button type="button" className="btn wr-catalog-btn" onClick={() => setDrawer(true)}>
          <List size={15} /> 目录（{totalDocs}）
        </button>
      </div>

      <div className="wr-layout">
        <aside className="wr-aside" aria-label="作文模板目录">
          <div className="wr-aside-inner">{treePanel}</div>
        </aside>

        <div className="wr-main" ref={bodyRef}>
          <div className="wr-doc-head">
            <nav className="wr-crumbs" aria-label="当前位置">
              {crumbs.map((c, i) => (
                <span key={i}>
                  {i > 0 && <ChevronRight size={12} />}
                  {c}
                </span>
              ))}
            </nav>
            <span className="wr-doc-count">
              {activeIndex + 1} / {totalDocs}
            </span>
          </div>

          <article className="wr-doc">
            {active.blocks.map((b, i) => (
              <BlockView key={i} block={b} />
            ))}
          </article>

          <div className="wr-pager">
            {prev ? (
              <button type="button" className="btn wr-pager-btn" onClick={() => pick(prev.id)}>
                <ArrowLeft size={15} />
                <span>
                  <em>上一篇</em>
                  {prev.title}
                </span>
              </button>
            ) : (
              <span />
            )}
            {next ? (
              <button type="button" className="btn wr-pager-btn wr-pager-next" onClick={() => pick(next.id)}>
                <span>
                  <em>下一篇</em>
                  {next.title}
                </span>
                <ArrowRight size={15} />
              </button>
            ) : (
              <span />
            )}
          </div>
        </div>
      </div>

      {drawer && (
        <div className="wr-drawer-mask" onClick={() => setDrawer(false)}>
          <div
            className="wr-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="作文模板目录"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="wr-drawer-grip" />
            <div className="wr-drawer-head">
              <span className="wr-drawer-title">
                <List size={15} /> 模板目录（{totalDocs}）
              </span>
              <button type="button" className="icon-btn" onClick={() => setDrawer(false)} aria-label="关闭目录">
                <X size={17} />
              </button>
            </div>
            <div className="wr-drawer-body">{treePanel}</div>
          </div>
        </div>
      )}
    </div>
  );
}