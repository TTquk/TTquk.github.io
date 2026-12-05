'use strict';

/**
 * 把 Markdown 里的 ```mermaid 围栏代码块转成主题的 {% mermaid %} 标签。
 *
 * 不转换的话，hexo-renderer-marked + highlight.js 会把它当成普通代码块处理，
 * 页面上只会显示一段 mermaid 源码（<figure class="highlight plaintext">），
 * 永远不会画出流程图。
 *
 * 优先级 4：必须早于 scripts/katex-math.js（优先级 5）的区块保护逻辑，
 * 这样转换出的 {% mermaid %} 会被它视作受保护内容，里面的 $ 不会被 KaTeX 处理。
 */

const MERMAID_FENCE =
  /(^|\n)([ \t]*)(`{3,}|~{3,})[ \t]*mermaid[ \t]*\r?\n([\s\S]*?)\r?\n?[ \t]*\3[ \t]*(?=\r?\n|$)/g;

hexo.extend.filter.register(
  'before_post_render',
  function (data) {
    if (typeof data.content !== 'string') return data;
    if (data.content.indexOf('mermaid') === -1) return data;

    data.content = data.content.replace(MERMAID_FENCE, function (match, lead, indent, fence, body) {
      const code = body.replace(/\s+$/, '');
      return lead + indent + '{% mermaid %}\n' + code + '\n{% endmermaid %}';
    });

    return data;
  },
  4
);
