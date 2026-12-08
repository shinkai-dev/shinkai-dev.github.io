/** @type {import('tailwindcss').Config} */
export default {
  // Astro 5 + @astrojs/tailwind 6系では、旧バージョンのように
  // content の自動設定が行われないため、明示的に指定する。
  // 無いと Tailwind のユーティリティクラスが一切出力されない。
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  // ダークモードのみ: <html class="dark"> を常に付ける（BaseLayout.astro）。
  // 切替UI・切替ロジックは廃止したため 'class' のままでよい。
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 落ち着いた青〜シアン系のアクセント1色
        accent: '#38bdf8',
      },
      fontFamily: {
        // 英数字は Inter、日本語は Noto Sans JP。読めなければシステムフォントへ。
        sans: ['Inter', '"Noto Sans JP"', 'system-ui', '-apple-system', '"Hiragino Kaku Gothic ProN"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
