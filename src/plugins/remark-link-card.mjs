// ---------------------------------------------------------------------------
// 記事本文中の裸URL（段落がURL1つだけからなるもの）をリンクカードに変換
// する remark プラグイン（Qiita の URL カード表示のような見た目）。
//
// Markdown ファイル自体は原文のままにして、ビルド時に変換する。同期
// スクリプト（npm run sync）が本文を上書きしても影響を受けない。
//
// 仕組み:
//   - 段落の子が1つだけで、それが「テキスト == href のリンク」または
//     「URLだけのテキスト」の場合に変換対象とする。
//   - ビルド時にその URL を fetch し、og:title（なければ <title>、
//     取得できなければ URL そのもの）をカードのタイトルにする。
//     og:description / meta description があれば説明文として表示する。
//   - fetch は 5 秒でタイムアウトし、失敗してもビルドは止めない
//     （URL そのものをタイトルにしたカードにフォールバックする）。
//   - 同じ URL は1回のビルドで1回だけ取得する（キャッシュ）。
//   - 並行取得は 5 件までに制限する（77件の裸URLがあっても
//     ビルド時間が大きく伸びないようにする）。
//   - 画像・PDF・ZIP などへの直リンクはカード化せず、そのままにする。
//
// 注意: remark-directive は登録しない。`:::note warn` のような名前の
// 後に種類が平文で続く書き方を解釈できないうえ、本文中の `:Work...`
// のようなコロン付きの語を textDirective として解釈して文字を欠落
// させるため（remark-qiita-note.mjs のコメント参照）。
// ---------------------------------------------------------------------------

import { visit } from 'unist-util-visit';

const FETCH_TIMEOUT_MS = 5000;
const MAX_BODY_BYTES = 256 * 1024;
const DEFAULT_CONCURRENCY = 5;

// カード化しない直リンク（メディアやファイルへのリンクはそのまま表示）
const SKIP_PATH_RE = /\.(gif|png|jpe?g|webp|svg|avif|ico|bmp|pdf|zip|gz|tgz|mp3|mp4|mov)$/i;

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCodePoint(parseInt(code, 16)));
}

function pickMeta(html, attr, value) {
  // <meta property="og:title" content="..."> と
  // <meta content="..." property="og:title"> の両方の書き方に対応する。
  const re1 = new RegExp(
    `<meta[^>]+${attr}=["']${value}["'][^>]*content=["']([^"']+)["']`,
    'i',
  );
  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]*${attr}=["']${value}["']`,
    'i',
  );
  return html.match(re1)?.[1] ?? html.match(re2)?.[1] ?? null;
}

// URL 先の HTML からタイトルと説明文を抜く。取得できなければ null。
async function fetchMeta(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; shinkai-dev-blog/1.0)',
        accept: 'text/html,application/xhtml+xml',
      },
    });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') || '';
    if (!type.includes('html')) return null;

    // 先頭 256KB だけ読む（head 部分にタイトルがあるため十分）。
    let html = '';
    if (res.body?.getReader) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          html += decoder.decode(value, { stream: true });
          if (html.length >= MAX_BODY_BYTES) break;
        }
      } finally {
        try {
          await reader.cancel();
        } catch {
          // すでに閉じている場合は無視する
        }
      }
    } else {
      html = await res.text();
    }

    const ogTitle = pickMeta(html, 'property', 'og:title');
    const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim();
    const ogDesc = pickMeta(html, 'property', 'og:description');
    const metaDesc = pickMeta(html, 'name', 'description');
    const title = ogTitle || titleTag || null;
    const description = ogDesc || metaDesc || null;
    if (!title && !description) return null;
    return {
      title: title ? decodeEntities(title).trim() : null,
      description: description ? decodeEntities(description).trim() : null,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function makeCardNode(url, meta) {
  let hostname = url;
  try {
    hostname = new URL(url).hostname;
  } catch {
    // URL のパースに失敗した場合は URL 全体をドメイン表示にする
  }
  const children = [
    {
      type: 'paragraph',
      data: {
        hName: 'span',
        hProperties: { className: ['link-card-title'] },
      },
      children: [{ type: 'text', value: meta?.title || url }],
    },
  ];
  if (meta?.description) {
    children.push({
      type: 'paragraph',
      data: {
        hName: 'span',
        hProperties: { className: ['link-card-desc'] },
      },
      children: [{ type: 'text', value: meta.description }],
    });
  }
  children.push({
    type: 'paragraph',
    data: {
      hName: 'span',
      hProperties: { className: ['link-card-domain'] },
    },
    children: [{ type: 'text', value: hostname }],
  });
  return {
    type: 'paragraph',
    data: {
      hName: 'a',
      hProperties: {
        className: ['link-card'],
        href: url,
        target: '_blank',
        rel: 'noopener noreferrer',
      },
    },
    children,
  };
}

// 並行数を制限しながら非同期処理を回す（p-limit 相当の簡易実装）。
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return results;
}

export default function remarkLinkCard(options = {}) {
  const cache = new Map();
  const concurrency = options.concurrency ?? DEFAULT_CONCURRENCY;

  return async (tree) => {
    const targets = [];
    visit(tree, 'paragraph', (node) => {
      if (node.children.length !== 1) return;
      const child = node.children[0];
      let url = null;
      if (
        child.type === 'link' &&
        child.children.length === 1 &&
        child.children[0].type === 'text' &&
        child.children[0].value === child.url
      ) {
        url = child.url;
      } else if (child.type === 'text' && /^https?:\/\/\S+$/.test(child.value.trim())) {
        url = child.value.trim();
      }
      if (!url) return;
      try {
        if (SKIP_PATH_RE.test(new URL(url).pathname)) return;
      } catch {
        return;
      }
      targets.push({ node, url });
    });

    if (targets.length === 0) return;

    const metas = await mapLimit(targets, concurrency, async ({ url }) => {
      if (!cache.has(url)) {
        const meta = await fetchMeta(url);
        cache.set(url, meta);
        // 取得に失敗しても警告は出さない。URL表示のカードにフォールバックする。
      }
      return cache.get(url);
    });

    const replacements = new Map();
    targets.forEach(({ node, url }, i) => {
      replacements.set(node, makeCardNode(url, metas[i]));
    });

    visit(tree, 'paragraph', (node, index, parent) => {
      if (!parent || index == null) return;
      const replacement = replacements.get(node);
      if (replacement) parent.children[index] = replacement;
    });
  };
}

// 件数の集計は dist 側で数える（カード化した件数と、タイトル取得に
// 失敗して URL 表示になった件数）。Astro のビルドは process.exit()
// で終わるため、ここに beforeExit の集計ログは置かない。
