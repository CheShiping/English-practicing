// 作文模块内容管线入口（随 npm run content / npm run build 执行）：
// 调用 scripts/extract-writing-docx.py 从 article/作文/**/*.docx 原样提取文字，
// 生成 public/data/writing.json 与 public/writing/img/*（仅内联正文插图）。
//
// 提取依赖 python-docx（与仓库其它提取脚本一致）。若本机缺少 Python / python-docx，
// 且已有生成产物，则沿用现有产物并给出提示，不阻断整站构建；产物缺失时才报错。
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'public', 'data', 'writing.json');
const SCRIPT = path.join(ROOT, 'scripts', 'extract-writing-docx.py');

function findPython() {
  for (const cmd of ['python', 'python3', 'py']) {
    const r = spawnSync(cmd, ['--version'], { encoding: 'utf8' });
    if (r.status === 0) return cmd;
  }
  return null;
}

const py = findPython();
if (!py) {
  if (fs.existsSync(OUT)) {
    console.warn('⚠ 未找到 Python，作文模板沿用现有 public/data/writing.json（如需重新提取请安装 Python + python-docx）');
    process.exit(0);
  }
  console.error('✗ 缺少 Python 且无作文模板产物，无法生成 public/data/writing.json');
  process.exit(1);
}

const r = spawnSync(py, [SCRIPT], { stdio: 'inherit', cwd: ROOT });
if (r.status !== 0) {
  if (fs.existsSync(OUT)) {
    console.warn('⚠ 作文提取脚本执行失败（可能缺少 python-docx），沿用现有 public/data/writing.json');
    process.exit(0);
  }
  console.error('✗ 作文提取失败且无现有产物。请安装依赖：pip install python-docx');
  process.exit(1);
}