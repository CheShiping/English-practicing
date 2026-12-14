#!/usr/bin/env node
/**
 * 真题短语提炼 → 单页站点（蓝色主题 / 白底 / 玻璃拟态 / 移动端适配）
 * 读取 真题短语提炼/*.md（一省一文档、文档内逐年累积），生成自包含的
 * public/tools/reading-digest.html（内嵌数据、零外部依赖）。
 *
 * 用法：node scripts/build-reading-digest.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, '真题阅读提炼');
const OUT = path.join(ROOT, 'public', 'tools', 'reading-digest.html');

const YEAR_HEAD = /^#\s+(\d+\.\d+)\s+(\d{4})\s*年\s*·\s*(.+?)（\s*(\d+\s*[–—-]\s*\d+)\s*）\s*$/;
const SUB_HEAD = /^##\s+(\d+\.\d+)\.(\d)\s*(.*)$/;

const norm = (s) => s.replace(/\u00a0/g, ' ').trim();

function parseTable(lines) {
  const rows = lines.filter((l) => l.trim().startsWith('|'));
  if (!rows.length) return { head: [], body: [] };
  const cells = (l) =>
    l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(norm);
  const head = cells(rows[0]);
  const body = rows
    .slice(1)
    .filter((l) => !/^\|[\s:|-]+\|$/.test(l.trim()))
    .map(cells)
    .filter((c) => c.length > 1);
  return { head, body };
}

function parseFile(file, province) {
  const lines = fs.readFileSync(file, 'utf-8').split(/\r?\n/);
  const years = [];
  let cur = null;
  let intro = [];
  let block = null;

  const pushBlock = () => {
    if (!cur || !block) return;
    const { no, lines: bl } = block;
    if (no === '1') {
      cur.passage = bl.filter((l) => l && !l.startsWith('|')).join('\n');
    } else {
      const { head, body } = parseTable(bl);
      const relIdx = head.findIndex((h) => h.includes('与已提取'));
      if (no === '2') {
        // 重点难句翻译：英文原句 / 中文参考译文 / 考点提示
        cur.translations = body.map((c) => ({
          en: c[0] || '',
          zh: c[1] || '',
          note: c[2] || '',
        }));
      } else if (no === '3') {
        cur.phrases = body.map((c) => ({
          en: c[0] || '',
          zh: c[1] || '',
          note: c[2] || '',
          rel: relIdx > -1 ? c[relIdx] || '' : '',
        }));
      } else if (no === '4') {
        const numIdx = head.findIndex((h) => h.includes('序号'));
        cur.words = body.map((c) => ({
          en: c[0] || '',
          pos: c[1] || '',
          note: c[2] || '',
          num: numIdx > -1 ? c[numIdx] || '' : '',
          rel: relIdx > -1 ? c[relIdx] || '' : '',
        }));
      } else {
        cur.extra = body.map((c) => ({
          en: c[0] || '',
          zh: c[1] || '',
          note: c[2] || '',
          rel: relIdx > -1 ? c[relIdx] || '' : '',
        }));
      }
    }
    block = null;
  };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    const ym = line.match(YEAR_HEAD);
    if (ym) {
      pushBlock();
      cur = {
        id: ym[1],
        year: ym[2],
        type: ym[3].trim(),
        span: ym[4].replace(/\s+/g, ''),
        intro: '',
        passage: '',
        translations: [],
        phrases: [],
        words: [],
        extra: [],
      };
      years.push(cur);
      intro = [];
      continue;
    }
    const sm = line.match(SUB_HEAD);
    if (sm && cur) {
      pushBlock();
      block = { no: sm[2], lines: [] };
      continue;
    }
    if (!cur) continue;
    if (block) {
      if (line.trim()) block.lines.push(line.trim());
      continue;
    }
    if (line.trim() && !line.startsWith('#')) intro.push(line.trim());
    if (!cur.intro && intro.length) cur.intro = intro.join(' ');
  }
  pushBlock();

  return {
    province,
    years: years.map((y) => ({ ...y, intro: y.intro.replace(/^题材：/, '') })),
  };
}

const files = fs.existsSync(SRC_DIR)
  ? fs.readdirSync(SRC_DIR).filter((f) => f.endsWith('.md') && !/^readme/i.test(f))
  : [];
if (!files.length) {
  console.error(`找不到可用的源文档：${SRC_DIR}`);
  process.exit(1);
}
const data = files
  .map((f) => parseFile(path.join(SRC_DIR, f), path.basename(f, '.md')))
  .filter((p) => p.years.length)
  .sort((a, b) => a.province.localeCompare(b.province, 'zh'));

const stats = data.reduce(
  (a, p) => {
    a.provinces += 1;
    for (const y of p.years) {
      a.years += 1;
      a.translations += y.translations.length;
      a.phrases += y.phrases.length;
      a.words += y.words.length;
      a.extra += y.extra.length;
    }
    return a;
  },
  { provinces: 0, years: 0, translations: 0, phrases: 0, words: 0, extra: 0 },
);

const json = JSON.stringify(data).replace(/</g, '\\u003c');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>真题阅读理解提炼 · 分省速查</title>
<style>
:root{
  --ink:#16233c;--ink-2:#4c5a75;--ink-3:#8593a9;
  --blue:#2f6fed;--blue-soft:#e8f0fe;--blue-deep:#1d4ed8;
  --sky:#0ea5e9;--sky-soft:#e9f6fd;
  --rose:#d8617f;--rose-soft:#fdeef2;
  --glass:rgba(255,255,255,.62);--glass-2:rgba(255,255,255,.46);
  --edge:rgba(255,255,255,.92);--line:rgba(208,222,244,.85);
  --r-lg:24px;--r-md:16px;
  --sh:0 10px 34px rgba(31,64,124,.09);--sh-sm:0 4px 16px rgba(31,64,124,.07);
  --t:160ms cubic-bezier(.2,.7,.3,1);
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;color:var(--ink);line-height:1.6;
  font-family:"PingFang SC","Microsoft YaHei","Segoe UI",system-ui,sans-serif;
  background:#ffffff;
  background-image:
    radial-gradient(820px 560px at 50% -10%, rgba(47,111,237,.11), transparent 68%),
    radial-gradient(520px 420px at -6% 4%, rgba(14,165,233,.09), transparent 70%),
    radial-gradient(560px 460px at 104% 96%, rgba(47,111,237,.08), transparent 70%),
    radial-gradient(620px 500px at 98% 8%, rgba(29,78,216,.06), transparent 72%),
    radial-gradient(680px 560px at 6% 92%, rgba(14,165,233,.06), transparent 72%);
  background-attachment:fixed}
.wrap{max-width:1080px;margin:0 auto;padding:30px 18px 90px}

.glass{background:var(--glass);border:1px solid var(--edge);
  -webkit-backdrop-filter:blur(24px) saturate(170%);backdrop-filter:blur(24px) saturate(170%);
  box-shadow:var(--sh), inset 0 1px 0 rgba(255,255,255,.95);border-radius:var(--r-lg)}

.hero{padding:28px 26px 24px;position:relative;overflow:hidden}
.hero:before{content:"";position:absolute;right:-60px;top:-70px;width:240px;height:240px;border-radius:50%;
  background:radial-gradient(circle,rgba(47,111,237,.16),transparent 68%)}
.hero:after{content:"";position:absolute;left:-70px;bottom:-100px;width:250px;height:250px;border-radius:50%;
  background:radial-gradient(circle,rgba(14,165,233,.14),transparent 68%)}
.hero>*{position:relative}
.hero h1{margin:0 0 8px;font-size:26px;letter-spacing:.2px}
.hero .sub{margin:0;color:var(--ink-2);font-size:14px;max-width:640px}
.stats{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.kpi{background:var(--glass-2);border:1px solid var(--line);border-radius:999px;padding:6px 14px;
  font-size:12.5px;color:var(--ink-2);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.kpi b{font-size:15px;color:var(--ink);margin-right:4px;font-variant-numeric:tabular-nums}
.kpi.blue{background:rgba(232,240,254,.86);border-color:rgba(198,218,250,.95)}
.kpi.sky{background:rgba(233,246,253,.86);border-color:rgba(196,228,247,.95)}

.legend{margin-top:16px;font-size:12.5px;color:var(--ink-2);display:flex;flex-wrap:wrap;gap:14px;align-items:center}
.legend .tag{font-size:11px;padding:2px 8px;border-radius:999px;border:1px solid;font-weight:600}

.bar{position:sticky;top:0;z-index:20;margin:18px 0 16px;padding:9px 11px;
  background:rgba(255,255,255,.55);border:1px solid var(--edge);border-radius:18px;
  -webkit-backdrop-filter:blur(26px) saturate(180%);backdrop-filter:blur(26px) saturate(180%);
  box-shadow:var(--sh-sm), inset 0 1px 0 rgba(255,255,255,.95);
  display:flex;align-items:center;gap:12px}
.provs{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;flex:1 1 auto;min-width:0;padding-bottom:2px}
.provs::-webkit-scrollbar{display:none}
.provs button{flex:none;font:inherit;font-size:13.5px;color:var(--ink-2);background:var(--glass-2);
  border:1px solid var(--line);border-radius:999px;padding:8px 16px;cursor:pointer;
  transition:background var(--t),color var(--t),border-color var(--t)}
.provs button:hover{background:rgba(255,255,255,.9);border-color:rgba(47,111,237,.28)}
.provs button[aria-current="true"]{background:var(--blue);border-color:var(--blue);color:#fff;font-weight:600}
.provs .n{font-size:11px;opacity:.72;margin-left:5px}
.tools{display:flex;gap:10px;align-items:center;flex:0 1 300px}
.tools input[type=search]{flex:1;min-width:0;font:inherit;font-size:14px;padding:9px 14px;
  border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.85);outline:none;
  transition:border-color var(--t),background var(--t)}
.tools input[type=search]:focus{border-color:var(--blue);background:#fff}
.tools .hit{font-size:12.5px;color:var(--ink-3);white-space:nowrap;font-variant-numeric:tabular-nums}

.year{margin-bottom:16px;overflow:hidden}
.year>.head{width:100%;display:flex;align-items:center;gap:12px;padding:16px 20px;
  font:inherit;text-align:left;background:none;border:0;cursor:pointer;color:inherit;
  transition:background var(--t)}
.year>.head:hover{background:rgba(232,240,254,.55)}
.year .yy{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:.3px}
.year .yt{font-size:13.5px;color:var(--blue-deep);background:var(--blue-soft);
  border:1px solid rgba(198,218,250,.95);border-radius:999px;padding:3px 10px}
.year .yr{font-size:12.5px;color:var(--ink-3);font-variant-numeric:tabular-nums}
.year .pv{font-size:11.5px;color:#16699b;background:rgba(233,246,253,.92);
  border:1px solid rgba(190,220,246,.95);border-radius:999px;padding:2px 9px;font-weight:600}
.year .sum{margin-left:auto;font-size:12px;color:var(--ink-3);white-space:nowrap}
.year .chev{flex:none;width:24px;height:24px;border-radius:50%;background:#fff;
  border:1px solid var(--line);display:flex;align-items:center;justify-content:center;
  font-size:11px;color:var(--ink-2);transition:transform var(--t)}
.year.open .chev{transform:rotate(180deg)}
.year .body{display:none;padding:2px 20px 22px}
.year.open .body{display:block}
.year .intro{margin:0 0 14px;color:var(--ink-2);font-size:13.5px}

h3{font-size:13px;letter-spacing:.4px;color:var(--ink-3);font-weight:600;margin:20px 0 10px;
  display:flex;align-items:center;gap:8px}
h3 .cnt{font-size:11px;color:var(--ink-3);background:#fff;border:1px solid var(--line);
  border-radius:999px;padding:1px 8px;font-weight:500}

.passage{margin:0;font-size:14.5px;line-height:1.95;color:#25304a;
  background:rgba(255,255,255,.7);border:1px solid var(--line);border-radius:var(--r-md);padding:16px 18px}
.passage strong{color:var(--blue);font-weight:700}
.passage code{font-family:"SFMono-Regular",Consolas,monospace;font-size:12.5px;color:var(--ink-2);
  background:rgba(47,111,237,.07);border-radius:5px;padding:1px 5px}

.rows{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.row{display:grid;grid-template-columns:minmax(150px,230px) minmax(120px,1fr) minmax(0,1.25fr);
  gap:6px 18px;align-items:start;padding:11px 14px;border-radius:var(--r-md);
  background:rgba(255,255,255,.68);border:1px solid var(--line);
  transition:background var(--t),border-color var(--t),transform var(--t)}
.row:hover{background:#fff;border-color:rgba(47,111,237,.26);transform:translateY(-1px)}
.row .en{font-weight:600;font-size:14px;color:var(--ink);word-break:break-word}
.row .zh{font-size:13.5px;color:var(--ink-2)}
.row .note{font-size:12.5px;color:var(--ink-3);line-height:1.7}
.row .num{font-size:11px;color:var(--ink-3);font-variant-numeric:tabular-nums;
  background:var(--blue-soft);border:1px solid rgba(198,218,250,.9);border-radius:999px;
  padding:1px 7px;margin-left:6px;white-space:nowrap}
.row.words{grid-template-columns:minmax(130px,200px) minmax(140px,1fr) minmax(0,1.2fr)}
.row.extra{grid-template-columns:minmax(130px,200px) minmax(120px,1fr) minmax(0,1.3fr)}
.tag{display:inline-block;font-size:10.5px;line-height:1.5;padding:1px 7px;border-radius:999px;
  border:1px solid;margin-left:6px;vertical-align:1px;white-space:nowrap;font-weight:600}
.tag.dup{color:#b8405f;background:rgba(253,238,242,.95);border-color:rgba(240,190,205,.95)}
.tag.half{color:#16699b;background:rgba(233,246,253,.95);border-color:rgba(190,220,246,.95)}

.provhead{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin:2px 0 10px;padding:0 4px;
  font-size:13px;color:var(--ink-2)}
.provhead b{font-size:16px;color:var(--ink);letter-spacing:.3px}
.provhead .sep{color:var(--line)}
.provhead .muted{color:var(--ink-3);font-size:12px}
.blk{margin:16px 0 0}
.blk>.btitle{width:100%;display:flex;align-items:center;gap:8px;padding:7px 2px;
  font:inherit;font-size:13.5px;font-weight:600;letter-spacing:.3px;color:var(--ink-2);
  background:none;border:0;cursor:pointer;text-align:left;border-radius:8px;
  transition:color var(--t),background var(--t)}
.blk.open>.btitle{color:var(--ink)}
.blk>.btitle:hover{color:var(--blue);background:rgba(232,240,254,.45)}
.blk>.btitle .cnt{font-size:11px;color:var(--ink-3);background:#fff;border:1px solid var(--line);
  border-radius:999px;padding:1px 8px;font-weight:500}
.blk>.btitle .chev{margin-left:auto;flex:none;width:20px;height:20px;border-radius:50%;background:#fff;
  border:1px solid rgba(176,196,236,.7);display:flex;align-items:center;justify-content:center;
  font-size:10px;color:var(--ink-2);transition:transform var(--t)}
.blk.open>.btitle .chev{transform:rotate(180deg)}
.blk>.rows,.blk>.blkbody{display:none}
.blk.open>.rows{display:grid}
.blk.open>.blkbody{display:block}
.empty{padding:40px 20px;text-align:center;color:var(--ink-3);font-size:14px}
.foot{margin-top:26px;text-align:center;font-size:12px;color:var(--ink-3);line-height:2}
.foot code{background:#fff;border:1px solid var(--line);border-radius:5px;padding:1px 6px}
mark{background:rgba(47,111,237,.16);color:inherit;border-radius:4px;padding:0 2px}

@media (max-width:720px){
  .wrap{padding:18px 12px 80px}
  .hero{padding:22px 18px 20px;border-radius:20px}
  .hero h1{font-size:21px}
  .hero .sub{font-size:13px}
  .stats{gap:6px;margin-top:14px}
  .kpi{font-size:11.5px;padding:5px 11px}
  .legend{font-size:12px;gap:10px}
  .bar{top:0;border-radius:16px;padding:8px 10px;gap:8px;flex-direction:column;align-items:stretch}
  .tools{flex:1 1 auto}
  .tools .hit{display:none}
  .provhead{font-size:12.5px;margin:0 0 8px;padding:0 2px}
  .provhead b{font-size:15px}
  .year{border-radius:18px}
  .year>.head{padding:14px;gap:4px 8px;display:grid;
    grid-template-columns:auto auto auto 1fr;align-items:center}
  .year .yy{font-size:17px}
  .year .sum{display:none}
  .year .chev{grid-column:4;justify-self:end}
  .year .body{padding:0 14px 18px}
  .passage{font-size:14px;line-height:1.9;padding:13px 14px}
  .row,.row.words,.row.extra{grid-template-columns:1fr;gap:4px;padding:11px 12px}
  .row .en{font-size:14.5px}
  .row .zh{font-size:13px}
  .row .note{font-size:12px}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</head>
<body>
<div class="wrap">

  <section class="hero glass">
    <h1>真题阅读理解提炼</h1>
    <p class="sub">按省份分门别类，收录专升本真题阅读理解里的重点难句翻译、常考短语与重难点词汇。一省一档、逐年累积；每条词都标了是否超出 4449 词大纲。</p>
    <div class="stats">
      <span class="kpi blue"><b>${stats.provinces}</b>省份</span>
      <span class="kpi"><b>${stats.years}</b>年份真题</span>
      <span class="kpi sky"><b>${stats.translations}</b>句重点翻译</span>
      <span class="kpi blue"><b>${stats.phrases}</b>条短语</span>
      <span class="kpi sky"><b>${stats.words}</b>个大纲内词</span>
      <span class="kpi"><b>${stats.extra}</b>个超纲词</span>
    </div>
    <div class="legend">
      <span><span class="tag dup">〔重〕</span> 与完形提炼站点同一条目，标「完形河南/完形陕西 + 节号」</span>
      <span><span class="tag half">〔半重〕</span> 核心词或考点出现过，搭配不同</span>
    </div>
  </section>

  <div class="bar">
    <nav class="provs" id="provs" aria-label="选择省份"></nav>
    <div class="tools">
      <input id="q" type="search" placeholder="搜短语、单词、中文或提示…" autocomplete="off" aria-label="搜索">
      <span class="hit" id="hit"></span>
    </div>
  </div>

  <div class="provhead" id="provhead" aria-live="polite"></div>

  <main id="list"></main>

  <noscript><div class="glass empty">这个页面靠脚本渲染内容，请在允许运行 JavaScript 的浏览器里打开。</div></noscript>

  <p class="foot">
    数据源：<code>真题阅读提炼/&lt;省份&gt;.md</code> · 由 <code>node scripts/build-reading-digest.mjs</code> 生成<br>
    超纲判定：词条不在《2027专升本英语你还在背单词吗》4449 词表内即为超纲，派生形式按原形判断
  </p>
</div>

<script id="data" type="application/json">${json}</script>
<script>
(function(){
  var DATA = JSON.parse(document.getElementById('data').textContent);
  var listEl = document.getElementById('list');
  var provsEl = document.getElementById('provs');
  var qEl = document.getElementById('q');
  var hitEl = document.getElementById('hit');
  var cur = 0;
  var query = '';

  var AMP = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' };
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return AMP[c]; }); }
  function inline(s){
    return esc(s)
      .replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>')
      .replace(/\\x60([^\\x60]+)\\x60/g, '<code>$1</code>');
  }
  function hi(html, q){
    if(!q) return html;
    return html.split(/(<[^>]+>)/g).map(function(seg){
      if(seg.charAt(0) === '<') return seg;
      var i = seg.toLowerCase().indexOf(q.toLowerCase());
      if(i < 0) return seg;
      return seg.slice(0,i) + '<mark>' + seg.slice(i, i + q.length) + '</mark>' + seg.slice(i + q.length);
    }).join('');
  }
  function relFilled(rel){ return !!rel && rel !== '—'; }
  function relTag(rel){
    if(!relFilled(rel)) return '';
    var isDup = rel.indexOf('〔重〕') > -1;
    return '<span class="tag ' + (isDup ? 'dup' : 'half') + '">' + (isDup ? '〔重〕' : '〔半重〕') + '</span>';
  }
  function relText(rel){
    var t = (rel || '').replace(/〔重〕|〔半重〕/g, '').replace(/^[；;\\s]+/, '').trim();
    return /^[—–-]+$/.test(t) ? '' : t;
  }
  function noteOf(obj){
    var extra = relText(obj.rel);
    if(!extra) return obj.note || '';
    return obj.note ? obj.note + '（' + extra + '）' : extra;
  }
  function match(text, q){ return !q || text.toLowerCase().indexOf(q.toLowerCase()) > -1; }

  function row(item, q, cls){
    var hay = [item.en, item.zh, item.pos, item.note, relText(item.rel)].join(' ');
    if(!match(hay, q)) return '';
    var num = item.num ? '<span class="num">#' + esc(item.num) + '</span>' : '';
    return '<li class="row ' + (cls || '') + '">' +
      '<div class="en">' + hi(inline(item.en), q) + num + relTag(item.rel) + '</div>' +
      '<div class="zh">' + hi(inline(item.zh || item.pos || ''), q) + '</div>' +
      '<div class="note">' + hi(inline(noteOf(item)), q) + '</div>' +
    '</li>';
  }

  function btitle(title, total, open){
    var isOpen = open !== false;
    return '<button class="btitle" type="button" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
      '<span>' + title + '</span>' +
      (total === '' || total == null ? '' : '<span class="cnt">' + total + '</span>') +
      '<span class="chev">▾</span></button>';
  }
  function block(title, total, rows, open){
    if(!rows.length) return '';
    var on = open !== false;
    return '<section class="blk' + (on ? ' open' : '') + '">' + btitle(title, total, on) +
      '<ul class="rows">' + rows.join('') + '</ul></section>';
  }
  // 原文默认收起（用户要求：先看短语，需要时再展开上下文）
  function blockRaw(title, inner){
    if(!inner) return '';
    return '<section class="blk">' + btitle(title, '', false) +
      '<div class="blkbody">' + inner + '</div></section>';
  }

  function yearCard(y, idx, provName, showProv){
    var tr = (y.translations || []).map(function(x){ return row(x, query, 'trans'); }).filter(Boolean);
    var ph = y.phrases.map(function(x){ return row(x, query, ''); }).filter(Boolean);
    var wd = y.words.map(function(x){ return row(x, query, 'words'); }).filter(Boolean);
    var ex = y.extra.map(function(x){ return row(x, query, 'extra'); }).filter(Boolean);
    var n = tr.length + ph.length + wd.length + ex.length;
    if(query && !n) return { html: '', n: 0 };
    var open = query ? true : idx === 0;
    var sum = (y.translations || []).length + ' 译句 · ' + y.phrases.length + ' 短语 · ' + y.words.length + ' 词' +
      (y.extra.length ? ' · ' + y.extra.length + ' 超纲' : '');
    return {
      n: n,
      html: '<article class="year glass' + (open ? ' open' : '') + '">' +
        '<button class="head" aria-expanded="' + (open ? 'true' : 'false') + '">' +
          '<span class="yy">' + esc(y.year) + '</span>' +
          '<span class="yt">' + esc(y.type) + '</span>' +
          '<span class="yr">' + esc(y.span) + ' 题</span>' +
          (showProv ? '<span class="pv">' + esc(provName) + '</span>' : '') +
          '<span class="sum">' + sum + '</span>' +
          '<span class="chev">▾</span>' +
        '</button>' +
        '<div class="body">' +
          (y.intro ? '<p class="intro">' + hi(inline(y.intro), query) + '</p>' : '') +
          blockRaw('原文（四篇）', y.passage
            ? '<p class="passage">' + hi(inline(y.passage.replace(/\\n/g, ' ')), query) + '</p>'
            : '') +
          block('重点难句翻译', tr.length || (y.translations || []).length, tr, true) +
          block('常考短语', ph.length || y.phrases.length, ph, !!query) +
          block('大纲内重难点词', wd.length || y.words.length, wd, !!query) +
          block('超纲词', ex.length || y.extra.length, ex, !!query) +
        '</div>' +
      '</article>'
    };
  }

  function render(){
    var total = 0;
    var html = '';
    if(query){
      DATA.forEach(function(pr){
        pr.years.forEach(function(y, i){
          var r = yearCard(y, i, pr.province, true);
          if(r.n){ total += r.n; html += r.html; }
        });
      });
    } else if(DATA[cur]){
      html = DATA[cur].years.map(function(y, i){
        var r = yearCard(y, i, DATA[cur].province, false);
        total += r.n;
        return r.html;
      }).join('');
    }
    listEl.innerHTML = html ||
      '<div class="glass empty">' + (query ? '没有匹配「' + esc(query) + '」的条目' : '暂无数据') + '</div>';
    hitEl.textContent = query ? (total + ' 条匹配') : '';
    renderProvHead(total);
  }

  // 事件委托 + 手风琴：同一张卡片里同时只开一个小节；展开某个年份时收掉其它年份
  function setOpen(el, on){
    if(!el) return;
    el.classList.toggle('open', on);
    var t = el.querySelector('.btitle, .head');
    if(t) t.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  listEl.addEventListener('click', function(ev){
    var btn = ev.target && ev.target.closest ? ev.target.closest('.btitle, .year>.head') : null;
    if(!btn || !listEl.contains(btn)) return;
    var box = btn.parentNode;
    var wasOpen = box.classList.contains('open');
    if(btn.classList.contains('btitle')){
      var card = box.closest ? box.closest('.year') : null;
      if(card){
        card.querySelectorAll('.blk').forEach(function(b){ setOpen(b, false); });
      }
      setOpen(box, !wasOpen);
    } else {
      if(wasOpen){ setOpen(box, false); return; }
      listEl.querySelectorAll('.year').forEach(function(y){ setOpen(y, false); });
      setOpen(box, true);
    }
  });

  // 预览面板里页面常被塞进 iframe / 带 sandbox，改 URL 会抛 SecurityError，
  // 所以切换动作里先渲染、再「尽力」更新地址，并且整段包 try。
  var embedded = false;
  try { embedded = window.self !== window.top; } catch(e){ embedded = true; }

  function syncHash(){
    if(embedded) return;
    try { history.replaceState(null, '', '#' + encodeURIComponent(DATA[cur].province)); } catch(e){}
  }

  var provHeadEl = document.getElementById('provhead');
  function renderProvHead(total){
    if(!provHeadEl) return;
    if(query){
      provHeadEl.innerHTML = '<b>全部省份</b><span class="sep">/</span><span class="muted">搜索「' +
        esc(query) + '」共 ' + (total || 0) + ' 条命中，已跨省合并显示</span>';
      return;
    }
    var pr = DATA[cur];
    if(!pr){ provHeadEl.innerHTML = ''; return; }
    var tr = 0, ph = 0, wd = 0, ex = 0;
    pr.years.forEach(function(y){ tr += (y.translations || []).length; ph += y.phrases.length; wd += y.words.length; ex += y.extra.length; });
    provHeadEl.innerHTML = '<b>' + esc(pr.province) + '</b><span class="sep">/</span>' +
      '<span>' + pr.years.length + ' 年真题</span><span class="sep">·</span>' +
      '<span>' + tr + ' 句翻译</span><span class="sep">·</span>' +
      '<span>' + ph + ' 条短语</span><span class="sep">·</span>' +
      '<span>' + wd + ' 个大纲内词</span>' +
      (ex ? '<span class="sep">·</span><span>' + ex + ' 个超纲词</span>' : '');
  }

  function scrollToContent(){
    var bar = document.querySelector('.bar');
    var head = document.getElementById('provhead');
    if(!head) return;
    var target = head.getBoundingClientRect().top + window.scrollY - (bar ? bar.offsetHeight : 0) - 6;
    window.scrollTo({ top: Math.max(target, 0), behavior: 'smooth' });
  }

  function buildProvs(){
    provsEl.innerHTML = DATA.map(function(p, i){
      return '<button type="button" role="tab" aria-current="' + (i === cur) + '" data-i="' + i + '">' +
        esc(p.province) + '<span class="n">' + p.years.length + '</span></button>';
    }).join('');
    provsEl.querySelectorAll('button').forEach(function(b){
      b.addEventListener('click', function(){
        cur = Number(b.dataset.i);
        qEl.value = '';
        query = '';
        provsEl.querySelectorAll('button').forEach(function(x){
          x.setAttribute('aria-current', String(x === b));
        });
        render();
        syncHash();
        try { scrollToContent(); } catch(e){}
        try { provsEl.scrollLeft = 0; } catch(e){}
      });
    });
  }

  qEl.addEventListener('input', function(){
    query = qEl.value.trim();
    render();
  });

  (function initFromHash(){
    try {
      var h = decodeURIComponent(location.hash.replace(/^#/, ''));
      if(!h) return;
      var idx = DATA.findIndex(function(p){ return p.province === h; });
      if(idx > -1) cur = idx;
    } catch(e){}
  })();

  buildProvs();
  render();
})();
</script>
</body>
</html>
`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, html, 'utf-8');
console.log(
  `已生成 ${path.relative(ROOT, OUT)}：${stats.provinces} 省 / ${stats.years} 年 / ` +
    `${stats.translations} 译句 / ${stats.phrases} 短语 / ${stats.words} 词 / ${stats.extra} 超纲 · ${(html.length / 1024).toFixed(1)} KB`,
);
