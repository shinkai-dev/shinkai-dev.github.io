// ---------------------------------------------------------------------------
// コードフェンスの言語指定を正規化する remark プラグイン。
//
// 記事のコードフェンスには、Qiita の原文のまま Shiki が知らない言語指定が
// ある（`pyhthon` のような typo、`python:main.py` のようにファイル名が
// 付いたもの、`python：xxx.py` のように全角コロンが入ったものなど）。
// そのままだとビルド時に Shiki の警告が出るため、ビルド時に正規化する。
//
// Markdown ファイル自体は原文のままにして、ビルド時に変換する。同期
// スクリプト（npm run sync）が本文を上書きしても影響を受けない。
//
// 正規化の規則:
//   - 言語文字列を `:` または `：`（全角コロン）で分割し、最初の部分だけ
//     を取る（`python:main.py` → `python`、`html:サイト１` → `html`）。
//   - 小文字化する。
//   - typo を置き換える（`pyhthon` / `pyhton` → `python`）。
//   - 空になったら言語指定を外す（Shiki の plaintext 扱いになる）。
//
// 注意: remark-directive は登録しない（remark-qiita-note.mjs の
// コメント参照）。
// ---------------------------------------------------------------------------

import { visit } from 'unist-util-visit';

// よくある typo の置き換え表（小文字化した後の文字列がキー）。
const TYPO_MAP = {
  pyhthon: 'python',
  pyhton: 'python',
};

export default function remarkCodeLang() {
  return (tree) => {
    visit(tree, 'code', (node) => {
      if (!node.lang) return;
      // `:` / `：` で分割して最初の部分だけを取り、小文字化する。
      let lang = node.lang.split(/[:：]/)[0].trim().toLowerCase();
      lang = TYPO_MAP[lang] ?? lang;
      node.lang = lang === '' ? null : lang;
    });
  };
}
