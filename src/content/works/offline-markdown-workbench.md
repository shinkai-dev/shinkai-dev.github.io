---
title: "Offline Markdown Workbench"
description: "完全オフラインで動くローカルMarkdownビューアー。Chrome / Edgeで index.html を開くだけで起動し、Mermaidや表の操作、検索、目次、テーマ切替ができます。"
featured: false
order: 6
tags: ["HTML", "JavaScript", "Markdown"]
repoUrl: "https://github.com/shinkai-dev/offline-markdown-workbench"
---

## 概要

完全オフラインで動作する、ローカルMarkdownファイル向けの高機能ビューアーです。サーバーは不要で、Chrome / Microsoft Edgeで `index.html` を開くだけで起動します。実行時にCDN・Google Fonts・外部API・外部JavaScript・外部CSSへはアクセスしません。

## 主な機能

- Markdown表示：GFM相当のMarkdownを表示（見出し・太字・斜体・取り消し線・リスト・タスクリスト・引用・リンク・画像・コードブロック・表など）。生成されるHTMLはサニタイズされ、危険なHTMLやJavaScriptは実行されません
- 目次：見出しから自動生成（階層表示、クリックによる移動、現在位置の表示、目次検索、サイドバーの開閉）
- 表の操作：先頭行・先頭列の固定、列幅の変更、表全体のサイズ変更、列のソート、列の絞り込み、表全体のコピー、CSVとしての保存
- Mermaid：ローカルで動作し、Markdown内のMermaidコードブロックを図として表示（flowchart・sequenceDiagram・classDiagram・gantt・pie・mindmapなど）。拡大・縮小・再描画・SVGのコピー・保存に対応
- コードブロック：言語名表示、コピー、横スクロール、折り返し切り替え、折りたたみ
- 文書内検索：`Ctrl + F` で独自の検索を開く（件数表示、前後の結果移動、現在の結果の強調、表やコードブロック内も対象）
- テーマ・表示設定：Light / Dark / High Contrast / Systemのテーマ、フォントサイズ・行間・本文幅・目次表示・コード折り返しの変更。設定はLocalStorageに保存されます（Markdown本文は保存しません）
- キーボードショートカット：`Ctrl + O` でファイルを開く、`Ctrl + F` で検索、`Ctrl + Shift + F` で目次検索など

## 使い方

1. ZIPファイルを任意の場所へ展開します。
2. 展開したフォルダ内の `index.html` をダブルクリックします。
3. 上部の「開く」ボタンからMarkdownファイルを選択するか、ファイルを画面へドラッグ＆ドロップします。

対応ブラウザは Google Chrome と Microsoft Edge です。対応ファイルは `.md` / `.markdown` / `.mdown` / `.mkdn` / `.txt` です。

## 公開先

- [GitHub](https://github.com/shinkai-dev/offline-markdown-workbench)
