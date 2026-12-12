import { readdirSync, readFileSync } from 'node:fs';
import { posix as path } from 'node:path';

const config = '.vitepress/config.mts';
const redirects = 'assets/_redirects';
const repoOnly = new Set(['README.md', 'CONTRIBUTING.md']);
const exceptions = new Set(['index.md']); // 首页通过站点标题进入

function filesIn(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    if (entry.name === 'node_modules' || (entry.name.startsWith('.') && !file.startsWith('assets/'))) return [];
    return entry.isDirectory() ? filesIn(file) : entry.isFile() ? [file] : [];
  });
}

const files = [...filesIn('.'), config, ...filesIn('.vitepress/theme')];
const assets = new Set(files.filter(f => f.startsWith('assets/') && f !== redirects));
const pages = new Map();
const linked = new Set();
const used = new Set();
const errors = [];

// VitePress 的 slugify：保留中文，数字开头加下划线，重名标题从 -1 开始。
function slugify(text) {
  return text.normalize('NFKD').replace(/[\u0300-\u036f\u0000-\u001f]/g, '')
    .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g, '-')
    .replace(/^-+|-+$/g, '').replace(/^(\d)/, '_$1').toLowerCase();
}

function anchors(file, text) {
  const ids = new Set();
  for (const [, heading] of text.matchAll(/^ {0,3}#{1,6}[ \t]+(.+)$/gm)) {
    const title = heading.replace(/\s+#+\s*$/, '').trim();
    const custom = title.match(/\{#([^\s}]+)\}$/)?.[1];
    const base = custom ?? slugify(title.replace(/\[([^\]]*)\]\([^)]+\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1').replace(/\*\*|~~/g, ''));
    let id = base;
    if (custom && ids.has(id)) errors.push(`${file}: 重复标题 ID: ${id}`);
    for (let i = 1; ids.has(id); i++) id = `${base}-${i}`;
    ids.add(id);
  }
  return ids;
}

function check(file, url, kind = '链接') {
  if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(url)) return;
  const [pathname, ...fragment] = url.split('#');
  let local, hash;
  try {
    local = decodeURIComponent(pathname.split('?')[0]);
    hash = decodeURIComponent(fragment.join('#'));
  } catch {
    errors.push(`${file}: 无效编码 ${url}`);
    return;
  }
  const target = !local ? file : local.startsWith('/')
    ? path.normalize(local).slice(1) : path.join(path.dirname(file), local);
  // assets 是 Vite 的 publicDir，/logo.svg 和相对路径 ./assets/logo.svg 指向同一文件。
  const asset = local.startsWith('/') ? `assets/${target}` : target;
  if (assets.has(asset) && kind !== '导航') {
    if (!repoOnly.has(file)) used.add(asset);
    return;
  }
  // 仓库说明可以链接 LICENSE 等不属于站点的文件。
  if (repoOnly.has(file) && !target.endsWith('.md') && files.includes(target)) return;
  const name = target.replace(/\.html$/, '.md');
  const page = [name, `${name}.md`, path.join(name, 'index.md')].find(f => pages.has(f));
  if (!page || kind === '图片' || (repoOnly.has(page) && !repoOnly.has(file))) {
    errors.push(`${file}: ${kind}不存在 ${url}`);
    return;
  }
  if (kind === '导航') linked.add(page);
  if (hash && !pages.get(page).has(hash)) errors.push(`${file}: 锚点不存在 ${url}`);
}

const sources = new Map();
const privatePath = /\/Users\/|\/home\/(?!(?:you|me|user|username)(?![\p{L}\p{N}_.-]))[\p{L}\p{N}_.-]+|project[-]harven/iu;
for (const file of files) {
  if (privatePath.test(`/${file}`)) errors.push(`${file}: 私人路径`);
  if (file !== redirects && !/\.(md|html|vue|css|[cm]?[jt]sx?|json|svg|txt)$/.test(file)) continue;
  let text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  text.split('\n').forEach((line, i) => {
    if (privatePath.test(line)) errors.push(`${file}:${i + 1}: 私人路径`);
  });
  if (file.endsWith('.md')) {
    text = text.replace(/^ {0,3}(`{3,}|~{3,}).*\n[\s\S]*?^ {0,3}\1[ \t]*$/gm, '')
      .replace(/<!--[\s\S]*?-->/g, '');
    const ids = anchors(file, text);
    text = text.replace(/(`+)[^\n]*?\1/g, '');
    for (const [, id] of text.matchAll(/<[^>]+\sid=["']([^"']+)["']/g)) ids.add(id);
    pages.set(file, ids);
  }
  sources.set(file, text);
}

for (const [file, text] of sources) {
  if (pages.has(file)) {
    for (const [, image, wrapped, url] of text.matchAll(/(!?)\[[^\]\n]*\]\(\s*(?:<([^>]+)>|((?:[^\s()]|\([^)]*\))+))/g)) {
      check(file, wrapped ?? url, image ? '图片' : '链接');
    }
    for (const [, url] of text.matchAll(/^ {0,3}\[[^\]]+\]:\s*<?([^\s>]+)/gm)) check(file, url);
    const frontmatter = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
    for (const [, key, url] of frontmatter.matchAll(/^\s*(link|src):\s*['"]?([^'"\s]+)/gm)) {
      check(file, url, key === 'src' ? '图片' : '链接');
    }
  }
  if (file === config) {
    // 本站 nav 和 sidebar 均使用静态 link 字段。
    const active = text.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, url] of active.matchAll(/\blink\s*:\s*['"`]([^'"`]+)['"`]/g)) check(file, url, '导航');
  }
  if (file === redirects) {
    for (const [, url] of text.matchAll(/^\/\S+\s+(\S+)/gm)) check(file, url, '重定向');
  }
  for (const [, attr, url] of text.matchAll(/<[^>]*?\b(href|src)\s*=\s*["']([^"']+)["']/gi)) {
    check(file, url, attr === 'src' ? '图片' : '链接');
  }
  if (file.startsWith('.vitepress/') || /\.(css|html)$/.test(file)) {
    for (const [, url] of text.matchAll(/url\(\s*['"]?([^'"\s)]+)/g)) check(file, url);
    for (const [, url] of text.matchAll(/["'`]((?:\/|\.\.?\/)[^'"`\s]+\.(?:png|jpe?g|svg|webp|gif|ico|woff2?))["'`]/gi)) check(file, url);
  }
}

for (const file of pages.keys()) {
  if (!repoOnly.has(file) && !linked.has(file) && !exceptions.has(file)) errors.push(`导航未收录: ${file}`);
}
for (const file of assets) if (!used.has(file)) errors.push(`未使用资源: ${file}`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`检查通过：${pages.size} 份 Markdown，${linked.size} 个导航页面，${assets.size} 个资源。`);
}
