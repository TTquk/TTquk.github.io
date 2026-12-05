/**
 * Mermaid 渲染初始化
 *
 * 背景：主题在 body 里直接写了 `mermaid.run()`，但 mermaid 本身是 defer 加载的，
 * 那行内联脚本先执行，于是每次都会抛 `ReferenceError: mermaid is not defined`，
 * 结果全站流程图都渲染不出来。
 *
 * 这里自己接管渲染：等库加载好 → 初始化 → 渲染所有未处理的 .mermaid，
 * 同时支持 Pjax 切换页面和深浅色切换后重新渲染。
 */
(function () {
  var POLL_MS = 250;
  var MAX_TRIES = 60;

  var busy = false;
  var booted = false;

  function themeName() {
    var attr = document.documentElement.getAttribute('data-theme');
    return attr === 'dark' ? 'dark' : 'default';
  }

  function setup() {
    var m = window.mermaid;
    if (!m || typeof m.initialize !== 'function') return;

    try {
      m.initialize({
        startOnLoad: false,
        theme: themeName(),
        securityLevel: 'loose',
        fontFamily: 'inherit',
        flowchart: { useMaxWidth: true, htmlLabels: true },
        sequence: { useMaxWidth: true },
        gantt: { useMaxWidth: true }
      });
    } catch (e) {
      // 初始化失败也不中断，run() 会用默认配置兜底
    }
    booted = true;
  }

  function unprocessed() {
    return Array.prototype.slice.call(
      document.querySelectorAll('.mermaid:not([data-processed])')
    );
  }

  function render() {
    var m = window.mermaid;
    if (!m || typeof m.run !== 'function') return false;
    if (busy) return true;

    var nodes = unprocessed();
    if (!nodes.length) {
      if (!booted) setup();
      return true;
    }

    if (!booted) setup();

    // 记住源码，暗色/亮色切换后可以按新主题重画
    nodes.forEach(function (node) {
      if (!node.getAttribute('data-mermaid-src')) {
        node.setAttribute('data-mermaid-src', node.textContent);
      }
    });

    busy = true;
    var done = function () {
      busy = false;
    };

    try {
      var p = m.run({ nodes: nodes });
      if (p && typeof p.then === 'function') p.then(done, done);
      else done();
    } catch (e) {
      busy = false;
      if (window.console) console.warn('[solitude] mermaid 渲染失败：', e);
    }
    return true;
  }

  function boot(tries) {
    if (render()) return;
    if (tries >= MAX_TRIES) return;
    setTimeout(function () {
      boot(tries + 1);
    }, POLL_MS);
  }

  function rerender() {
    if (!window.mermaid) return;
    var nodes = document.querySelectorAll('.mermaid[data-mermaid-src]');
    if (!nodes.length) return;
    Array.prototype.forEach.call(nodes, function (node) {
      node.textContent = node.getAttribute('data-mermaid-src');
      node.removeAttribute('data-processed');
    });
    booted = false;
    boot(0);
  }

  function watchTheme() {
    var html = document.documentElement;
    var current = html.getAttribute('data-theme');
    if (typeof MutationObserver !== 'function') return;

    new MutationObserver(function () {
      var next = html.getAttribute('data-theme');
      if (next === current) return;
      current = next;
      rerender();
    }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function start() {
    boot(0);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  document.addEventListener('pjax:complete', function () {
    boot(0);
  });

  watchTheme();
})();
