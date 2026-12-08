// Qiita / Zenn から記事を取得し、src/content/blog/ 用の Markdown を作る共通処理。
// Node.js の fetch のみで動く（外部依存なし）。認証トークン不要。
import { readdir, readFile, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';

export const QIITA_USER = 'shinkai_';
export const ZENN_USER = 'shinkai_m';
export const BLOG_DIR = new URL('../../src/content/blog/', import.meta.url).pathname;

export const NOTE_LINES = {
  qiita: '> 本記事は [Qiita](https://qiita.com/shinkai_) に投稿されています。',
  zenn: '> 本記事は [Zenn](https://zenn.dev/shinkai_m) に投稿されています。',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, tries = 3) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'shinkai-dev.github.io-sync' } });
    if (res.ok) return await res.json();
    lastErr = new Error(`HTTP ${res.status} ${url}`);
    // レート制限(429 / 403)なら少し待って再試行する
    if (res.status === 429 || res.status === 403) await sleep(5000 * (i + 1));
    else break;
  }
  throw lastErr;
}

// ---------- Qiita ----------
// 一覧 API のレスポンスには body（全文Markdown）が含まれているため、
// 74件の本文取得も一覧1リクエストで済む（認証なしのレート制限 60件/時を回避できる）。
export async function fetchQiitaArticles() {
  const items = await fetchJson(
    `https://qiita.com/api/v2/users/${QIITA_USER}/items?per_page=100`,
  );
  return items
    .filter((it) => !it.private)
    .map((it) => ({
      source: 'qiita',
      id: it.id,
      slug: it.id,
      title: it.title,
      body: it.body ?? '',
      tags: (it.tags ?? []).map((t) => t.name),
      publishedDate: it.created_at.slice(0, 10), // 公開日（執筆日）そのまま
      url: it.url,
    }))
    .sort((a, b) => (a.publishedDate < b.publishedDate ? 1 : -1));
}

export async function fetchQiitaArticle(id) {
  const it = await fetchJson(`https://qiita.com/api/v2/items/${id}`);
  return {
    source: 'qiita',
    id: it.id,
    slug: it.id,
    title: it.title,
    body: it.body ?? '',
    tags: (it.tags ?? []).map((t) => t.name),
    publishedDate: it.created_at.slice(0, 10),
    url: it.url,
  };
}

// ---------- Zenn ----------
// Zenn の API は body_markdown を返さないため、body_html を Markdown に変換する。
// （詳細は htmlToMarkdown を参照）
export async function fetchZennArticles() {
  const list = await fetchJson(
    `https://zenn.dev/api/articles?username=${ZENN_USER}&order=latest`,
  );
  const articles = list.articles ?? [];
  const out = [];
  for (const a of articles) {
    const detail = await fetchJson(`https://zenn.dev/api/articles/${a.slug}`);
    const art = detail.article;
    out.push({
      source: 'zenn',
      id: art.slug,
      slug: art.slug,
      title: art.title,
      body: htmlToMarkdown(art.body_html ?? ''),
      tags: (art.topics ?? []).map((t) => (typeof t === 'string' ? t : t.name)),
      publishedDate: art.published_at.slice(0, 10),
      url: `https://zenn.dev/${ZENN_USER}/articles/${art.slug}`,
    });
  }
  return out.sort((a, b) => (a.publishedDate < b.publishedDate ? 1 : -1));
}

export async function fetchZennArticle(slug) {
  const detail = await fetchJson(`https://zenn.dev/api/articles/${slug}`);
  const art = detail.article;
  return {
    source: 'zenn',
    id: art.slug,
    slug: art.slug,
    title: art.title,
    body: htmlToMarkdown(art.body_html ?? ''),
    tags: (art.topics ?? []).map((t) => (typeof t === 'string' ? t : t.name)),
    publishedDate: art.published_at.slice(0, 10),
    url: `https://zenn.dev/${ZENN_USER}/articles/${art.slug}`,
  };
}

// ---------- URL からの個別取得 ----------
export async function fetchArticleByUrl(rawUrl) {
  const url = new URL(rawUrl);
  const qiita = url.pathname.match(/^\/[^/]+\/items\/([0-9a-f]{20})$/);
  if (url.hostname === 'qiita.com' && qiita) return fetchQiitaArticle(qiita[1]);
  const zenn = url.pathname.match(/^\/[^/]+\/articles\/([0-9a-f]+)$/);
  if (url.hostname === 'zenn.dev' && zenn) return fetchZennArticle(zenn[1]);
  throw new Error(`対応していないURLです: ${rawUrl}（Qiita / Zenn の記事URLを指定してください）`);
}

// ---------- ファイル名・Frontmatter ----------
export function fileNameFor(article) {
  return `${article.publishedDate}-${article.slug}.md`;
}

function yamlStr(value) {
  return JSON.stringify(value);
}

export function makeDescription(body) {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    // Qiita の :::note 記法や Zenn の :::message 記法のフェンスを除く。
    .replace(/^:::[a-z]+[^\n]*/gm, ' ')
    .replace(/^:::\s*$/gm, ' ')
    .replace(/!?\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*`\-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > 120 ? text.slice(0, 120) + '…' : text;
}

export function renderFile(article, existingFrontmatter = null) {
  // 既存ファイルがある場合は Frontmatter（title / description / pubDate / tags /
  // source / sourceUrl / draft）をそのまま残し、本文だけを全文に置き換える。
  // 新規ファイルは API の情報をもとに Frontmatter を作る。
  const fm = existingFrontmatter ?? {
    title: article.title,
    description: makeDescription(article.body),
    pubDate: article.publishedDate,
    tags: article.tags,
    source: article.source,
    sourceUrl: article.url,
    draft: false,
  };
  const lines = [
    '---',
    `title: ${yamlStr(fm.title)}`,
    `description: ${yamlStr(fm.description)}`,
    `pubDate: ${fm.pubDate}`,
  ];
  if (fm.updatedDate) lines.push(`updatedDate: ${fm.updatedDate}`);
  lines.push(`tags: ${yamlStr(fm.tags ?? [])}`);
  lines.push(`source: ${yamlStr(fm.source)}`);
  lines.push(`sourceUrl: ${yamlStr(fm.sourceUrl)}`);
  lines.push(`draft: ${fm.draft ? 'true' : 'false'}`);
  lines.push('---', '');
  // 本文先頭の目立たない注記 + 全文。本文末尾の「Qiitaで読む / Zennで読む」
  // リンクは PostLayout がヘッダーに出すため、ここでは重複させない。
  return lines.join('\n') + `${NOTE_LINES[article.source]}\n\n${article.body.trim()}\n`;
}

// ---------- 既存ファイルの読み取り ----------
const FM_RE = /^---\n([\s\S]*?)\n---\n?/;

export function parseFrontmatter(content) {
  const m = content.match(FM_RE);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    const [, key, raw] = kv;
    try {
      fm[key] = JSON.parse(raw);
    } catch {
      fm[key] = raw.replace(/^"(.*)"$/, '$1');
    }
  }
  return fm;
}

export async function listExistingFiles() {
  const names = (await readdir(BLOG_DIR)).filter((n) => n.endsWith('.md'));
  const out = [];
  for (const name of names) {
    const content = await readFile(join(BLOG_DIR, name), 'utf8');
    out.push({ name, frontmatter: parseFrontmatter(content) });
  }
  return out;
}

export async function writeArticle(article) {
  const name = fileNameFor(article);
  const existing = await listExistingFiles();
  const same = existing.find((f) => f.name === name);
  const byUrl = existing.find((f) => f.frontmatter?.sourceUrl === article.url);
  const fm = same?.frontmatter ?? byUrl?.frontmatter ?? null;
  // 既に同じ記事のファイルがある場合はファイル名を維持する
  const target = byUrl && byUrl.name !== name ? byUrl.name : name;
  const content = renderFile(article, fm);
  await writeFile(join(BLOG_DIR, target), content, 'utf8');
  return { name: target, created: !same && !byUrl };
}

export async function deleteFile(name) {
  await unlink(join(BLOG_DIR, name));
}

// ---------- Zenn body_html → Markdown ----------
// 小さな HTML パーサ + 変換器。Zenn の body_html に現れる要素だけを扱う。
// （p / h1-h4 / strong / em / code / pre（Shiki） / a / img / ul・ol・li /
//  table / hr / br / blockquote / msg メッセージブロック / 埋め込み iframe / KaTeX）

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'source', 'track', 'wbr', 'iframe',
]);

function decodeEntities(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, '&');
}

function parseHtml(html) {
  const root = { tag: 'root', children: [] };
  const stack = [root];
  const tokenRe = /<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+/g;
  let m;
  while ((m = tokenRe.exec(html)) !== null) {
    const token = m[0];
    if (token.startsWith('<!--')) continue;
    if (token.startsWith('</')) {
      const tag = token.slice(2, -1).trim().toLowerCase();
      // 対応する開始タグまでスタックを戻す（閉じタグなしの iframe 等に耐える）
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    if (token.startsWith('<')) {
      const inner = token.slice(1, -1).trim();
      const selfClosing = inner.endsWith('/');
      const parts = inner.replace(/\/$/, '').match(/^([^\s]+)([\s\S]*)$/);
      const tag = parts[1].toLowerCase();
      const attrs = {};
      const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:="([^"]*)"|='([^']*)')?/g;
      let am;
      while ((am = attrRe.exec(parts[2] || '')) !== null) {
        attrs[am[1].toLowerCase()] = decodeEntities(am[2] ?? am[3] ?? '');
      }
      const node = { tag, attrs, children: [] };
      stack[stack.length - 1].children.push(node);
      if (!VOID_TAGS.has(tag) && !selfClosing) stack.push(node);
      continue;
    }
    stack[stack.length - 1].children.push({ tag: '#text', text: token });
  }
  return root;
}

function textOf(node) {
  if (node.tag === '#text') return decodeEntities(node.text);
  return (node.children ?? []).map(textOf).join('');
}

function inlineMd(node) {
  if (node.tag === '#text') return decodeEntities(node.text).replace(/\s+/g, ' ');
  const kids = (node.children ?? []).map(inlineMd).join('');
  switch (node.tag) {
    case 'strong':
    case 'b':
      return kids.trim() ? `**${kids.trim()}**` : '';
    case 'em':
    case 'i':
      return kids.trim() ? `*${kids.trim()}*` : '';
    case 'code': {
      const raw = textOf(node);
      return raw.includes('`') ? ` `` ${raw} `` ` : `\`${raw}\``;
    }
    case 'a': {
      if ((node.attrs.class ?? '').includes('header-anchor-link')) return '';
      const href = node.attrs.href;
      const text = kids.trim();
      return href && text ? `[${text}](${href})` : text;
    }
    case 'img': {
      const alt = node.attrs.alt ?? '';
      const src = node.attrs.src ?? '';
      return src ? `![${alt}](${src})` : '';
    }
    case 'br':
      return '  \n';
    case 'span':
    case 'embed-katex':
      return kids;
    default:
      return kids;
  }
}

function blockMd(node, ctx = { listDepth: 0 }) {
  const kids = node.children ?? [];
  switch (node.tag) {
    case 'root':
    case 'div':
    case 'section': {
      // Zenn のメッセージブロック
      if ((node.attrs?.class ?? '').split(' ').includes('msg')) {
        const inner = kids.map((c) => blockMd(c, ctx)).join('').trim();
        return inner ? `:::message\n${inner}\n:::\n\n` : '';
      }
      // 埋め込みブロック（iframe の data-content が元の URL）
      if ((node.attrs?.class ?? '').includes('embed-block')) {
        const link = findEmbedUrl(node);
        return link ? `[埋め込みリンク](${link})\n\n` : '';
      }
      // KaTeX（数式ブロック）
      if ((node.attrs?.class ?? '').includes('zenn-katex')) {
        const tex = textOf(node).trim();
        return tex ? `$$\n${tex}\n$$\n\n` : '';
      }
      return kids.map((c) => blockMd(c, ctx)).join('');
    }
    case 'aside': {
      if ((node.attrs?.class ?? '').split(' ').includes('msg')) {
        const inner = kids.map((c) => blockMd(c, ctx)).join('').trim();
        return inner ? `:::message\n${inner}\n:::\n\n` : '';
      }
      return kids.map((c) => blockMd(c, ctx)).join('');
    }
    case 'p': {
      const text = kids.map(inlineMd).join('').trim();
      return text ? `${text}\n\n` : '';
    }
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6': {
      const level = Number(node.tag[1]);
      const text = kids.map(inlineMd).join('').trim();
      return text ? `${'#'.repeat(level)} ${text}\n\n` : '';
    }
    case 'hr':
      return '---\n\n';
    case 'ul':
    case 'ol': {
      const items = kids.filter((c) => c.tag === 'li');
      return (
        items
          .map((li, i) => listItemMd(li, node.tag, i + 1, ctx.listDepth))
          .join('') + '\n'
      );
    }
    case 'pre': {
      const code = textOf(node).replace(/\n$/, '');
      return `\`\`\`\n${code}\n\`\`\`\n\n`;
    }
    case 'table': {
      const rows = [];
      const collect = (n) => {
        if (n.tag === 'tr') rows.push(n);
        (n.children ?? []).forEach(collect);
      };
      collect(node);
      if (rows.length === 0) return '';
      const cells = (tr) =>
        tr.children
          .filter((c) => c.tag === 'th' || c.tag === 'td')
          .map((c) => inlineMd({ tag: 'span', children: c.children }).replace(/\|/g, '\\|').trim());
      const header = cells(rows[0]);
      const sep = header.map(() => '---');
      const body = rows.slice(1).map((r) => cells(r));
      const fmt = (cs) => `| ${cs.join(' | ')} |`;
      return [fmt(header), fmt(sep), ...body.map(fmt)].join('\n') + '\n\n';
    }
    case 'blockquote': {
      const inner = kids.map((c) => blockMd(c, ctx)).join('').trim();
      return inner
        ? inner.split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n') + '\n\n'
        : '';
    }
    case 'iframe': {
      const raw = node.attrs['data-content'];
      const link = raw ? decodeURIComponent(raw) : node.attrs.src;
      return link ? `[埋め込みリンク](${link})\n\n` : '';
    }
    case 'a':
    case 'span':
    case 'strong':
    case 'em':
    case 'code':
    case 'img': {
      const text = inlineMd(node).trim();
      return text ? `${text}\n\n` : '';
    }
    case 'details': {
      const summary = kids.find((c) => c.tag === 'summary');
      const title = summary ? textOf(summary).trim() : '';
      const rest = kids
        .filter((c) => c.tag !== 'summary')
        .map((c) => blockMd(c, ctx))
        .join('')
        .trim();
      return `:::details ${title}\n${rest}\n:::\n\n`;
    }
    default:
      return kids.map((c) => blockMd(c, ctx)).join('');
  }
}

function listItemMd(li, listTag, index, depth) {
  const indent = '  '.repeat(depth);
  const marker = listTag === 'ol' ? `${index}. ` : '- ';
  const parts = [];
  for (const child of li.children ?? []) {
    if (child.tag === 'ul' || child.tag === 'ol') {
      parts.push(blockMd(child, { listDepth: depth + 1 }));
    } else if (child.tag === 'p') {
      parts.push(inlineMd(child).trim());
    } else {
      parts.push(blockMd(child, { listDepth: depth + 1 }).trim());
    }
  }
  const text = parts.filter(Boolean).join('\n');
  const lines = text.split('\n');
  const first = lines[0] ?? '';
  const rest = lines.slice(1).map((l) => (l ? `${indent}  ${l}` : l));
  return `${indent}${marker}${first}\n${rest.join('\n')}${rest.length ? '\n' : ''}`;
}

function findEmbedUrl(node) {
  if (node.tag === 'iframe' && node.attrs['data-content']) {
    return decodeURIComponent(node.attrs['data-content']);
  }
  for (const c of node.children ?? []) {
    const found = findEmbedUrl(c);
    if (found) return found;
  }
  return null;
}

export function htmlToMarkdown(html) {
  const root = parseHtml(html ?? '');
  const md = blockMd(root).replace(/\n{3,}/g, '\n\n').trim();
  return md;
}
