import type { WritingData, WritingDoc, WritingTreeNode } from '@/lib/types';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

let cache: Promise<WritingData> | null = null;

export function loadWriting(): Promise<WritingData> {
  if (!cache) {
    cache = fetch(`${BASE_PATH}/data/writing.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`加载作文模板失败（${r.status}）`);
        return r.json() as Promise<WritingData>;
      })
      .catch((e) => {
        cache = null;
        throw e;
      });
  }
  return cache;
}

/** 按分类树顺序摊平全部文档，用于上一篇 / 下一篇 */
export function flattenDocs(tree: WritingTreeNode[]): WritingDoc[] {
  const out: WritingDoc[] = [];
  const walk = (nodes: WritingTreeNode[]) => {
    for (const n of nodes) {
      out.push(...n.docs);
      walk(n.children);
    }
  };
  walk(tree);
  return out;
}

/** 文档 id → 面包屑（原文件夹路径，不含文件名） */
export function docPathMap(tree: WritingTreeNode[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  const walk = (nodes: WritingTreeNode[], trail: string[]) => {
    for (const n of nodes) {
      const here = [...trail, n.name];
      for (const d of n.docs) map.set(d.id, here);
      walk(n.children, here);
    }
  };
  walk(tree, []);
  return map;
}

/** 文档正文纯文本（搜索用） */
export function docText(doc: WritingDoc): string {
  return doc.blocks.map((b) => b.runs.map((r) => r.t).join('')).join('\n');
}