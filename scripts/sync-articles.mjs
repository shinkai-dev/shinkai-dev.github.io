// Qiita / Zenn の公開記事をすべて取得し、src/content/blog/ と同期する。
//   npm run sync
// 対象: Qiita 全件 + Zenn 全件（2026-12-06 時点で計80件）。
// 新規記事はファイルを作成し、既存記事は本文を全文で更新する。
// 公開が取り下げられた Qiita / Zenn 記事のファイルは削除する（何を削除したかログに出す）。
// 手書きの original 記事（source: original）は触らない。
// 注意: 既存ファイルの手書き編集はこの同期で上書きされます。
// 手書きの変更を残したい記事は source: original にするか、同期対象外にしてください。
import {
  BLOG_DIR,
  fetchQiitaArticles,
  fetchZennArticles,
  listExistingFiles,
  writeArticle,
  deleteFile,
} from './lib/articles.mjs';

const qiita = await fetchQiitaArticles();
console.log(`Qiita: ${qiita.length}件を取得`);
const zenn = await fetchZennArticles();
console.log(`Zenn: ${zenn.length}件を取得`);

const articles = [...qiita, ...zenn];
// 実際に書き出したファイル名を集める。既存ファイルは sourceUrl で照合して
// 従来のファイル名のまま更新される場合があるため、fileNameFor だけでは
// 期待ファイル名を決められない（決め打ちすると既存ファイルが誤削除される）。
const written = new Set();

let created = 0;
let updated = 0;
for (const article of articles) {
  const { name, created: isNew } = await writeArticle(article);
  written.add(name);
  if (isNew) {
    created++;
    console.log(`+ 作成: ${name}`);
  } else {
    updated++;
  }
}

// 公開が取り下げられた記事のファイルを削除する（original は対象外）
const existing = await listExistingFiles();
for (const file of existing) {
  const source = file.frontmatter?.source;
  if ((source === 'qiita' || source === 'zenn') && !written.has(file.name)) {
    await deleteFile(file.name);
    console.log(`- 削除: ${file.name}（公開が取り下げられたため）`);
  }
}

console.log(`\n完了: 新規 ${created}件 / 更新 ${updated}件 / 合計 ${articles.length}件`);
console.log(`同期先: ${BLOG_DIR}`);
console.log('注意: 既存ファイルの手書き編集は同期で上書きされます。');
