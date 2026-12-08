import { visit, EXIT } from 'unist-util-visit';

// ---------------------------------------------------------------------------
// Qiita の :::note 記法と Zenn の :::message 記法を、コールアウト（注釈ボックス）
// に変換する remark プラグイン。
//
// Markdown ファイル自体は原文のまま（:::note を残す）にして、ビルド時に
// 変換する。同期スクリプト（npm run sync）が本文を上書きしても影響を受けない。
//
// 背景: remark-directive は `:::note warn` のように名前の後に種類が
// 平文で続く書き方をディレクティブとして解釈しない（`:::note[warn]` の
// ような角括弧つきでないとダメ）。そのため `:::note info` / `:::note warn`
// は通常の段落としてパースされてしまう。さらに remark-directive を
// 登録すると、本文中の `:Work...` のようなコロン付きの語まで
// textDirective として解釈して文字を欠落させるため、登録していない。
// そこでこのプラグインは `:::note <種類>` / `:::message` を段落フェンス
// として扱う。containerDirective を扱う分岐は、将来ディレクティブ形式
// が使われた場合の保険として残してある。
// ---------------------------------------------------------------------------

const TYPES = new Set(['info', 'warn', 'alert']);

const LABELS = {
  info: 'NOTE',
  warn: '注意',
  alert: '警告',
};

function normalizeType(value) {
  return TYPES.has(value) ? value : 'info';
}

function makeLabelNode(type) {
  return {
    type: 'paragraph',
    data: {
      hName: 'span',
      hProperties: { className: ['callout-label'] },
    },
    children: [{ type: 'text', value: LABELS[type] }],
  };
}

function makeCalloutNode(type, children) {
  return {
    type: 'div',
    data: {
      hName: 'div',
      hProperties: { className: ['callout', `callout-${type}`] },
    },
    children: [makeLabelNode(type), ...children],
  };
}

// テキストノードのうち空文字列だけのものを除く。段落が空になったら
// null を返す（呼び出し側で取り除く）。
function cleanParagraph(paragraph) {
  paragraph.children = (paragraph.children ?? []).filter(
    (child) => !(child.type === 'text' && child.value === ''),
  );
  return paragraph.children.length > 0 ? paragraph : null;
}

// Zenn のメッセージブロック変換時に残る、先頭の "!" だけの行
//（元はアイコン要素）を除く。
function stripLeadingBang(children) {
  const first = children[0];
  if (!first || first.type !== 'paragraph') return;
  const text = first.children?.[0];
  if (!text || text.type !== 'text') return;
  if (/^!\n/.test(text.value)) {
    text.value = text.value.replace(/^!\n/, '');
  } else if (text.value === '!') {
    text.value = '';
  }
  const cleaned = cleanParagraph(first);
  if (!cleaned) children.shift();
}

// 兄弟ノードを文書順に走査し、終了フェンス `:::` を含む最初のテキスト
// ノードを探す。終了フェンスの直前に空行がない場合、フェンスは直前の
// リスト項目や引用の段落に「遅延継続行」として吸い込まれるため、
// 子孫のテキストまで見る必要がある。
function findClosingFence(siblings, fromIndex) {
  for (let j = fromIndex; j < siblings.length; j++) {
    let found = null;
    visit(siblings[j], (node) => {
      if (
        node.type === 'text' &&
        /(^|\n):::\s*$/.test(node.value)
      ) {
        found = node;
        return EXIT;
      }
    });
    if (found) return { endIndex: j, endText: found };
  }
  return null;
}
function transformContainerDirectives(tree) {
  visit(tree, (node, index, parent) => {
    if (!parent || index == null) return;
    if (node.type !== 'containerDirective') return;
    if (node.name !== 'note' && node.name !== 'message') return;

    const type = normalizeType(node.label);
    const children = [...(node.children ?? [])];
    if (node.name === 'message') stripLeadingBang(children);
    parent.children[index] = makeCalloutNode(type, children);
  });
}

// 段落として残った `:::note <種類>` ... `:::` のフェンスを変換する。
// 空行を含む注記は複数の段落に分かれるため、開始フェンスの段落から
// 終了フェンスを含む段落までをまとめて1つの div にする。
function transformFencedNotes(tree) {
  visit(tree, (node) => {
    const children = node.children;
    if (!Array.isArray(children)) return;

    for (let i = 0; i < children.length; i++) {
      const start = children[i];
      if (start.type !== 'paragraph') continue;
      const firstText = start.children?.[0];
      if (!firstText || firstText.type !== 'text') continue;

      const open = firstText.value.match(
        /^:::(note|message)(?:\s+(info|warn|alert))?\s*\n?/,
      );
      if (!open) continue;
      const [, name, kind] = open;
      const type = normalizeType(kind);

      // 開始フェンスを除去する。
      firstText.value = firstText.value.slice(open[0].length);

      // 終了フェンス `:::` を含む段落を探す。リスト項目や引用の中に
      // 吸い込まれている場合もあるため、子孫のテキストまで見る。
      const found = findClosingFence(children, i);

      // 終了フェンスが見つからなければ、開始フェンスを元に戻して
      // そのままにしておく。
      if (!found) {
        firstText.value = open[0] + firstText.value;
        continue;
      }
      const { endIndex, endText } = found;

      // 終了フェンスを除去する。
      endText.value = endText.value
        .replace(/(^|\n):::\s*$/, '$1')
        .replace(/\s+$/, '');

      // 開始〜終了の範囲を集め、空になった段落を取り除く。
      const inner = [];
      for (let j = i; j <= endIndex; j++) {
        const child = children[j];
        if (child.type === 'paragraph') {
          const cleaned = cleanParagraph(child);
          if (cleaned) inner.push(cleaned);
        } else {
          inner.push(child);
        }
      }
      if (name === 'message') stripLeadingBang(inner);

      children.splice(i, endIndex - i + 1, makeCalloutNode(type, inner));
    }
  });
}

export default function remarkQiitaNote() {
  return (tree) => {
    transformContainerDirectives(tree);
    transformFencedNotes(tree);
  };
}
