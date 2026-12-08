import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import remarkQiitaNote from './src/plugins/remark-qiita-note.mjs';
import remarkCodeLang from './src/plugins/remark-code-lang.mjs';
import remarkLinkCard from './src/plugins/remark-link-card.mjs';

// ---------------------------------------------------------------------------
// 公開URL（解決済み: Shinkai / shinkai-dev）
//   - ユーザーサイト（shinkai-dev.github.io リポジトリ）の場合:
//       site: 'https://shinkai-dev.github.io/'
//   - プロジェクトサイト（https://shinkai-dev.github.io/<repo>/）の場合:
//       site: 'https://shinkai-dev.github.io/'
//       base: '/<repo>'
//   - 独自ドメインの場合: site を独自ドメインにし、public/CNAME を追加する。
//     詳しくは README.md を参照。
// ---------------------------------------------------------------------------
export default defineConfig({
  site: 'https://shinkai-dev.github.io/',
  // base はユーザーサイトのため不要（ルートで公開）
  integrations: [
    tailwind(),
    sitemap({
      // 内部運用ページ（/sync/）は検索エンジンに出さない。
      filter: (page) => !page.endsWith('/sync/'),
    }),
  ],
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
      wrap: true,
    },
    // Qiita の :::note 記法と Zenn の :::message 記法をコールアウトに変換する。
    // コードフェンスの言語指定を正規化する（Shiki の警告を出さないため）。
    // remark-directive は登録しない。`:::note warn` のような名前の後に種類が
    // 平文で続く書き方を解釈できないうえ、本文中の `:Work...` のような
    // コロン付きの語を textDirective として解釈して文字を欠落させるため
    // （例: `re:Work自身が書いています` が `re<div></div>` になる）。
    // 自作プラグインが段落フェンスとして両方の記法を扱う。
    // 裸URLの段落をリンクカードに変換する（ビルド時にタイトルを取得。
    // 取得に失敗しても URL 表示のカードにフォールバックし、ビルドは止めない）。
    remarkPlugins: [remarkCodeLang, remarkQiitaNote, remarkLinkCard],
  },
});
