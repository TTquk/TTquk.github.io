/**
 * 悬停提示处理
 *
 * 站上有两种悬停提示，都会弹出白色小方块：
 *   1. 浏览器原生的 title 属性提示（无法用 CSS 控制，只能删属性）
 *   2. 主题自定义的 .custom-tooltip（读取 heotip 属性渲染，已在 CSS 中 display:none）
 *
 * 但 title 同时还承担「无障碍名称 / SEO 语义」的作用，直接删掉会让纯图标按钮
 * （深浅色切换、返回顶部、社交图标等）失去可识别文本。
 *
 * 所以这里不是简单删除，而是**转成 aria-label**：
 *   - 视觉上不会出现任何提示框（aria-label 不触发原生 tooltip）
 *   - 读屏软件和搜索引擎的无障碍树仍能拿到名称
 *   - 只给「没有可见文字」的元素加，避免覆盖按钮上已有的文字
 */
(function () {
  // APlayer 自带的播放按钮既没有文字也没有 title，这里补上可识别名称
  const APLAYER_LABELS = {
    'aplayer-icon-back': '上一首',
    'aplayer-icon-play': '播放 / 暂停',
    'aplayer-icon-forward': '下一首',
    'aplayer-icon-order': '顺序播放',
    'aplayer-icon-loop': '循环播放',
    'aplayer-icon-menu': '播放列表',
    'aplayer-icon-lrc': '歌词',
    'aplayer-icon-volume-down': '音量',
    'aplayer-icon-volume-up': '音量',
    'aplayer-icon-list': '播放列表',
    'aplayer-miniswitcher': '展开或收起播放器'
  };

  function labelAplayer(el) {
    if (el.nodeType !== 1 || el.hasAttribute('aria-label')) return;
    const cls = (el.className || '').toString();
    const parentCls =
      el.parentElement && el.parentElement.className
        ? el.parentElement.className.toString()
        : '';
    const haystack = cls + ' ' + parentCls;
    for (const key in APLAYER_LABELS) {
      if (haystack.indexOf(key) !== -1) {
        el.setAttribute('aria-label', APLAYER_LABELS[key]);
        return;
      }
    }
  }

  function labelize(el) {
    if (!el || el.nodeType !== 1) return;

    var raw = el.getAttribute('title') || el.getAttribute('heotip') || '';
    var label = raw.replace(/\s+/g, ' ').trim();
    var hasVisibleText = (el.textContent || '').trim().length > 0;

    if (label && !hasVisibleText && !el.hasAttribute('aria-label')) {
      el.setAttribute('aria-label', label);
    }
    if (el.hasAttribute('title')) {
      el.removeAttribute('title');
    }

    labelAplayer(el);
  }

  function scan(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var nodes = scope.querySelectorAll(
      '[title], [heotip], [class*="aplayer-icon"], .aplayer-miniswitcher'
    );
    for (var i = 0; i < nodes.length; i++) {
      labelize(nodes[i]);
    }
  }

  function start() {
    scan(document);

    document.addEventListener('pjax:complete', function () {
      scan(document);
    });

    if (typeof MutationObserver !== 'function' || !document.body) return;

    new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        if (m.type === 'attributes') {
          labelize(m.target);
          continue;
        }
        if (!m.addedNodes) continue;
        for (var j = 0; j < m.addedNodes.length; j++) {
          var node = m.addedNodes[j];
          if (node.nodeType !== 1) continue;
          labelize(node);
          scan(node);
        }
      }
    }).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['title', 'heotip']
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
