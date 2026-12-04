'use strict';

/**
 * 构建期 KaTeX 公式渲染
 *
 * 主题只带了 KaTeX 的样式，不带渲染。这里在 markdown 渲染前把
 *   $$...$$  →  块级公式
 *   $...$    →  行内公式
 * 替换成占位符（避免被 marked 把 _ ^ 等字符当成强调语法吃掉），
 * 渲染完成后再替换回 KaTeX 生成的 HTML。
 *
 * 代码块（``` / ~~~）与行内代码（`...`）内的 $ 不会被处理。
 */

let katex = null;
try {
  katex = require('katex');
} catch (e) {
  console.warn('[katex-filter] 未安装 katex，公式渲染已跳过');
}

const TOKEN_PREFIX = 'KATEXPLACEHOLDER';

function renderMath(tex, displayMode, tokens) {
  const html = katex.renderToString(tex, {
    displayMode: displayMode,
    throwOnError: false,
    output: 'html',
    strict: 'ignore'
  });
  tokens.push(html);
  return `${TOKEN_PREFIX}${tokens.length - 1}END`;
}

hexo.extend.filter.register('before_post_render', function (data) {
  if (!katex || !data || typeof data.content !== 'string') return data;

  const tokens = [];
  // 按代码块 / 行内代码 / Hexo 内部占位切分：奇数下标是受保护内容，跳过处理
  const segments = data.content.split(
    /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`|<escape>[\s\S]*?<\/escape>|\{%\s*(?:codeblock|mermaid|chart)[\s\S]*?%\})/g
  );

  data.content = segments
    .map(function (segment, index) {
      if (index % 2 === 1) return segment;

      return segment
        .replace(/\$\$([\s\S]+?)\$\$/g, function (match, tex) {
          return renderMath(tex, true, tokens);
        })
        .replace(/\$([^\n$]+?)\$/g, function (match, tex) {
          return renderMath(tex, false, tokens);
        });
    })
    .join('');

  if (tokens.length) {
    data.__katexTokens = tokens;
  }

  return data;
}, 5); // priority 5：必须早于 Hexo 内置的 backtick_code_block(9)

hexo.extend.filter.register('after_post_render', function (data) {
  const tokens = data && data.__katexTokens;
  if (!tokens || !tokens.length) return data;

  const pattern = new RegExp(TOKEN_PREFIX + '(\\d+)END', 'g');
  const restore = (str) =>
    typeof str === 'string'
      ? str.replace(pattern, function (match, i) {
          return tokens[Number(i)] || match;
        })
      : str;

  data.content = restore(data.content);
  if (data.excerpt) data.excerpt = restore(data.excerpt);
  if (data.more) data.more = restore(data.more);

  delete data.__katexTokens;
  return data;
});
