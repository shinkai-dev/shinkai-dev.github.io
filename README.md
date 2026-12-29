# 個人ポートフォリオ＆技術ブログ

Astro + TypeScript（strict）+ Tailwind CSS + Shiki で構築した、個人ポートフォリオ＆技術ブログのハブサイト。GitHub Pages + GitHub Actions で自動デプロイします。

- トップ: Hero / Profile ＋ 公開しているプロダクト（5件）＋ 最新記事（5件）
- `/works`・`/works/[slug]`: 個人開発プロダクト一覧・詳細
- `/blog`・`/blog/[slug]`: 記事一覧（タグ絞り込み・掲載元バッジ）・詳細（自動生成 ToC・canonical・元記事リンク）
- `/about`: プロフィール
- `/rss.xml`（`@astrojs/rss`）、サイトマップ（`@astrojs/sitemap`）、ダークモードのみのミニマルなデザイン（切替なし、控えめなフェードイン・ホバーアニメーション付き）

## セットアップ

```bash
npm install
npm run dev      # http://localhost:4321 でプレビュー
npm run build    # 型チェック（astro check）＋静的HTML生成
npm run preview  # ビルド成果物のプレビュー
```

Node.js 20 以上を推奨します。

ブログ一覧の全文検索は Pagefind を使います。`npm run build` の後に自動で索引を生成します（`postbuild` で `dist/_pagefind/` に出力）。検索対象はブログ記事のみです。

## 記事の追加方法

このサイトは自分専用のブログ兼ポートフォリオです。記事は Qiita / Zenn の実記事を**全文転記**して載せます。本文の先頭には目立たない注記（「本記事はQiitaに投稿されています」）を入れ、元記事へのリンク（「Qiitaで読む」「Zennで読む」）も残します。canonical は元記事URLのままです。

追加する方法は3つあります。ふだんは **同期（`npm run sync`）** か **個別追加（`npm run add-article`）** を使います。手動でファイルを作る方法も残しています。

### 方法1: 同期する（`npm run sync`）

Qiita / Zenn の公開記事をすべて取得して `src/content/blog/` を同期します。

```bash
npm run sync
```

- Qiita 全件＋Zenn 全件が対象です（2026-12-29 時点で計87件）。
- 新しい記事はファイルを作成し、既存の記事は本文を全文で更新します。
- 公開が取り下げられた Qiita / Zenn 記事のファイルは削除します（何を削除したかログに出ます）。手書きの original 記事は触りません。
- **注意: 既存ファイルの手書き編集は同期で上書きされます。** 手書きの変更を残したい記事は `source: original` にするか、同期対象外にしてください。

### 方法2: 1件だけ追加する（`npm run add-article`）

Qiita / Zenn の記事URLを1つ指定して、その記事だけを追加します。

```bash
npm run add-article -- https://qiita.com/shinkai_/items/003029234e387db00e45
npm run add-article -- https://zenn.dev/shinkai_m/articles/91a1635539453e
```

- すでに同じ記事のファイルがある場合は上書きせず、「既に存在します」と出して終了します。

### 方法3: 手動でファイルを作る

1. `src/content/blog/` に新しい Markdown ファイルを作る。ファイル名は `YYYY-MM-DD-slug.md`（日付は元記事の公開日＝執筆日、slug は Qiita の記事IDまたは Zenn の slug）。同日に2件ある場合は slug で区別する。
2. 既存の記事ファイルを1つコピーして書き換えるのが確実。Frontmatter は下の通り。
3. 本文の先頭に注記を1行入れ、そのあとに全文を転記する。
4. `npm run dev` で `http://localhost:4321` を開き、一覧と詳細を確認する。
5. `npm run build` が成功することを確認する。
6. コミットして `main` へ push する。push すると GitHub Actions が自動でビルド・デプロイする（約1〜2分）。

```bash
git add src/content/blog/
git commit -m "docs: add new article"
git push origin main
```

### 記事の Frontmatter

```yaml
---
title: "記事タイトル"
description: "記事の要約（一覧カードおよびOGPのdescriptionに使用）"
pubDate: 2026-12-06          # 元記事の公開日（執筆日）そのまま
updatedDate: 2026-12-07       # 任意
tags: ["TypeScript", "Astro", "VSCode"]
source: "zenn"                  # "qiita" | "zenn" | "note" | "original"
sourceUrl: "https://zenn.dev/..." # 外部記事URL（sourceがoriginal以外の場合に設定）
draft: false                    # trueの場合は本番ビルドから除外
---
```

転載記事（`source` が `original` 以外）の場合、`sourceUrl` が `<link rel="canonical">` として出力されます。

本文の形式は次の通りです。本文末尾の「Qiitaで読む / Zennで読む」リンクは記事ページのヘッダーに自動で出るため、本文には書きません。

```markdown
> 本記事は [Qiita](https://qiita.com/shinkai_) に投稿されています。

（ここから記事本文の全文）
```

### 掲載ルール（2026-12-07時点）

`src/content/blog/` にはサンプルではなく実記事を載せています。

- Qiita の全79件（https://qiita.com/shinkai_）＋ Zenn の全8件（https://zenn.dev/shinkai_m）の計87件すべてを載せています。
- 各記事の投稿日（`pubDate`）は元記事の公開日（執筆日）そのままです。記事本文は全文を転記します。
- 画像は元記事の外部URLのまま参照します（ローカルには落としません）。

### 制作物の Frontmatter

```yaml
---
title: "プロダクト名"
description: "一言で伝えるプロダクトの概要"
featured: true                  # trueのものをトップページに優先表示
order: 1                        # 表示順制御用
tags: ["JavaScript", "VS Code Extension"]
repoUrl: "https://github.com/..." # 任意
marketplaceUrl: "https://marketplace.visualstudio.com/items?itemName=..." # VS Code拡張機能の場合（任意）
demoUrl: "https://..."            # 外部URLまたはサイト内デモパス（任意）
thumbnail: "/images/works/xxx.png" # ローカル画像または外部URL（拡張機能はREADME掲載のデモGIFの外部URLを参照）
demoTitle: "Interactive Table"   # デモの英語タイトル（任意）
demoCaption: "固定ヘッダー付きの表で、即時フィルタと列の並べ替えを行う" # デモの日本語キャプション（任意）
---
```

### 制作物の新規追加

1. `src/content/works/<slug>.md` を新規作成する。既存の4件の VS Code 拡張機能（`markdown-workbench-s.md` など）をコピーして書き換えるのが確実。
2. Frontmatter にタイトル・説明・`featured`・`order`・タグ・リンク（`repoUrl` / `marketplaceUrl`）・デモ（`thumbnail` に代表GIFのURL、`demoTitle` / `demoCaption`）を入れる。本文は「概要」「主な機能」「デモ（2枚目のGIF）」「公開先」の構成にする。
3. `npm run dev` でトップ・`/works`・詳細ページを確認し、`npm run build` が成功することを確認する。
4. コミットして `main` へ push する（公開の流れは記事と同じ）。

### トップページのプロダクト差し替え

- トップページには `featured: true` の制作物だけが、`order` の小さい順に表示されます。`/works` 一覧には `featured` に関係なく全件表示されます。
- 差し替えるには、外す制作物の `featured` を `false` にし、載せる制作物の `featured` を `true` にして、`order` を 1, 2, 3… と振り直します。ファイルの削除は不要です。
- 順番だけ変えたい場合は `order` の数字だけを変えます。

静的デモは `public/demos/<project-name>/` に置くと `/demos/<project-name>/` で公開されます。

## 技術スタック（バージョン）

Astro 5系で動作確認済み（2026-12-06）。主要バージョンは以下の通り。

- `astro` ^5.18.2
- `@astrojs/rss` ^4.0.20
- `@astrojs/sitemap` ^3.7.7（Astro 5系向け。Astro 4系との組み合わせではサイトマップ生成が失敗するため、5系へのアップグレードで解決）
- `@astrojs/tailwind` ^6.0.2（`tailwindcss` ^3.4.14）
- `@astrojs/check` ^0.9.12、`typescript` ^5.6.3

なお `@astrojs/tailwind` 6系では旧バージョンのような Tailwind 設定の自動生成が行われないため、`tailwind.config.mjs`（`content` の glob と `darkMode: 'class'` を明示）をプロジェクト直下に置いている。これが無いとユーティリティクラスが出力されず、サイトがほぼ無装飾になる。

## GitHub Pages 設定手順

1. このリポジトリを GitHub に push する（リポジトリ名を `shinkai-dev.github.io` にするとユーザーサイトとして `https://shinkai-dev.github.io/` で公開できます）。
2. GitHub の `Settings > Pages > Build and deployment > Source` を **GitHub Actions** に設定する。
3. `main` ブランチへ push すると自動デプロイされる。初回は Actions タブでワークフローの成功を確認してください。

## 本人情報の反映状況（解決済み）

表示名・各アカウントは Shinkai / shinkai-dev で解決済みです。以前の `Shinkawa` / `<username>` プレースホルダはすべて置き換え済みです。

- 表示名: **Shinkai**
- 公開サイト: https://shinkai-dev.github.io/
- GitHub: https://github.com/shinkai-dev
- Qiita: https://qiita.com/shinkai_
- Zenn: https://zenn.dev/shinkai_m
- VS Code Marketplace publisher: https://marketplace.visualstudio.com/publishers/Shinkai（About の連絡先・SNS欄、MD Helper の制作物詳細、VS Code 拡張機能の記事でリンク済み）

## 残りの差し替え箇所（サンプル内容の実物化）

| 箇所 | 内容 |
| --- | --- |
| `astro.config.mjs` の `site` | `https://shinkai-dev.github.io/` で解決済み。プロジェクトサイト（`https://shinkai-dev.github.io/<repo>/`）の場合は `base: '/<repo>'` のコメントアウトも外すこと。独自ドメインの場合は `site` を独自ドメインにし、`public/CNAME` を追加すること |
| `src/pages/index.astro` | Hero の名前・SNS リンクは解決済み（GitHub / Qiita / Zenn / VS Code Marketplace）。note / X のアカウントは載せない方針。肩書きは「システムエンジニア」、自己紹介文は本人の回答をもとにした下書きで反映済み（2026-12-06）。 |
| `src/pages/about.astro` | SNS リンクは解決済み。経歴は一旦非掲載で対応済み（2026-12-06）。自己紹介文は下書き（本人が直す予定）。肩書きは「システムエンジニア」、スキルは TypeScript / Python / C# / Java・AWS / Azure、居住地は東京で反映済み |
| `src/content/blog/*.md` | 実記事を全文転記済み（2026-12-29）。Qiita 全79件＋Zenn 全8件の計87件。投稿日は元記事の公開日。`npm run sync` で同期、`npm run add-article -- <URL>` で個別追加できる。note / X のアカウントリンクはサイトに載せない方針 |
| `src/content/works/*.md` | Logical Forest（思考の森）＋ VS Code 拡張機能4つ（Markdown / Log / Note / CSV Workbench S）＋ QUADRA ARCANA（クアドラ・アルカナ）＋ブラウザ版 offline 4件の計10件。代表GIF（トップ・一覧）＋2枚目のGIF（詳細ページ）は各 README 掲載のもの（`shinkai-dev/cdn` 配下の外部URL、ローカル同梱なし）を参照 |
| `public/images/` | `avatar.png`（Hero アイコン）、`ogp.png`（OGP 画像）を実画像に差し替え（詳しくは `public/images/README.md`）。制作物サムネイルは外部デモGIF参照のためローカル画像は不要 |
| `public/favicon.svg` | `S` の文字・色は仮のものです。好みのアイコンに差し替え可 |
