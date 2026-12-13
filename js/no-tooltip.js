/**
 * 去掉悬停提示小方块
 *
 * 站上有两种悬停提示：
 *   1. 浏览器原生的 title 属性提示（白底小方块，无法用 CSS 控制，只能删属性）
 *   2. 主题自定义的 .custom-tooltip（读取 heotip 属性渲染的白色圆角框，CSS 已隐藏）
 *
 * 这里负责清掉全部 title 属性，并用 MutationObserver 兜住动态插入的内容
 * （Pjax 切页、友链卡片、评论区等渲染后设置的 title 也会被清掉）。
 */
(function () {
  function stripTitles(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var nodes = scope.querySelectorAll('[title]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].removeAttribute('title');
    }
  }

  function start() {
    stripTitles(document);

    // Pjax 换页后重新清理
    document.addEventListener('pjax:complete', function () {
      stripTitles(document);
    });

    if (typeof MutationObserver !== 'function' || !document.body) return;

    new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        if (m.type === 'attributes') {
          if (m.target.hasAttribute('title')) m.target.removeAttribute('title');
          continue;
        }
        if (!m.addedNodes) continue;
        for (var j = 0; j < m.addedNodes.length; j++) {
          var node = m.addedNodes[j];
          if (node.nodeType !== 1) continue;
          if (node.hasAttribute && node.hasAttribute('title')) {
            node.removeAttribute('title');
          }
          stripTitles(node);
        }
      }
    }).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['title']
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
