// Qiita / Zenn の記事URLを1つ指定し、その記事だけを追加する。
//   npm run add-article -- <記事URL>
// すでに同じ記事のファイルがある場合は上書きせず、その旨を出して終了する。
import {
  fetchArticleByUrl,
  listExistingFiles,
  writeArticle,
  fileNameFor,
} from './lib/articles.mjs';

const url = process.argv[2];
if (!url) {
  console.error('使い方: npm run add-article -- <Qiita または Zenn の記事URL>');
  process.exit(1);
}

const article = await fetchArticleByUrl(url);
const name = fileNameFor(article);
const existing = await listExistingFiles();
const dup =
  existing.find((f) => f.name === name) ??
  existing.find((f) => f.frontmatter?.sourceUrl === article.url);

if (dup) {
  console.log(`既に存在します: ${dup.name}（${article.url}）`);
  process.exit(0);
}

const { name: created } = await writeArticle(article);
console.log(`作成しました: ${created}`);
console.log(`  ${article.title}`);
