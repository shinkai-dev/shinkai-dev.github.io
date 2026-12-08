---
title: "CSV Workbench S"
description: "CSV / TSVファイルをVS Codeで表として開く拡張機能。検索・フィルタ・並べ替えができ、元のファイルは変更しません。Shift_JIS対応、完全オフライン。"
featured: true
order: 5
tags: ["JavaScript", "HTML", "VS Code Extension", "CSV"]
repoUrl: "https://github.com/shinkai-dev/csv-workbench-s"
marketplaceUrl: "https://marketplace.visualstudio.com/items?itemName=Shinkai.csv-workbench-s"
thumbnail: "https://raw.githubusercontent.com/shinkai-dev/cdn/main/vscode-extensions/csv-workbench-s/csv-workbench.gif"
demoTitle: "Table View, Search, and Filtering"
demoCaption: "CSV / TSVを表で開き、検索・フィルタ・並べ替えを行う"
---

## 概要

CSV / TSVファイルをVS Codeの中で表として開くための拡張機能です。検索、Excelライクな列フィルタ、並べ替えを中心に、元のファイルを変更せずにデータを確認・整理できます。一時的なセルの編集と、タイムスタンプ付きのエクスポートにも対応しています。

## 主な機能

- 表表示：CSV / TSVファイルを表として開く（先頭行をヘッダーまたはデータとして扱う、列幅の変更、長いセルの折り返し、先頭ゼロや日付に見える値も文字列のまま扱う、大きなファイルはスクロールに合わせて分割表示）
- 検索・フィルタ・並べ替え：全列の検索、値のチェックボックスによる列フィルタ、Excelライクなテキスト・数値のフィルタ条件、2条件のAND / OR組み合わせ、ヘッダークリックによる1列の並べ替え、フィルタと並べ替えの個別解除
- 文字コードと区切り文字：Shift_JISの自動検出（UTF-8として不正なバイトの場合）、UTF-8 / UTF-8 BOM / Shift_JIS / CP932 / EUC-JP / ISO-2022-JP / UTF-16 LE・BE / Windows-1252の手動選択、カンマ・タブ・セミコロン・パイプの区切り文字に対応、元のファイルが変更されたら表を再読み込み
- 一時的な編集とエクスポート：セルのダブルクリックで一時編集（編集済みセルは黄色で表示、編集済み列をヘッダーで表示、右クリックで元の値に戻す）、表示中の行をタイムスタンプ付きの新しいファイルとしてエクスポート、元のファイルを上書きしない
- 表示とプライバシー：英語・日本語インターフェース、ダーク・ライト・ハイコントラストのテーマ、3段階のフォントサイズ、ファイルの内容はVS Code内でローカルに処理し、外部サーバーやアカウントは不要

## 公開先

- [GitHub](https://github.com/shinkai-dev/csv-workbench-s)
- [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=Shinkai.csv-workbench-s)
