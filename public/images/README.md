# 画像置き場（プレースホルダ説明）

このディレクトリには実際の画像ファイルは含まれていません。以下のファイルを差し替えてください。

| ファイル | 用途 | 推奨サイズ |
| --- | --- | --- |
| `avatar.png` | トップページ Hero のアイコン（`src/pages/index.astro` で参照） | 256×256px 以上、正方形 |
| `ogp.png` | OGP 画像（`src/layouts/BaseLayout.astro` のデフォルト） | 1200×630px |

制作物のサムネイルは、各拡張機能の README に掲載されているデモ GIF（`shinkai-dev/cdn` 配下の外部 URL）を `thumbnail` として参照しているため、ローカル画像は不要です。
