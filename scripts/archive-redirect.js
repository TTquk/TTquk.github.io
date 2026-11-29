'use strict';

/**
 * 旧归档页跳转
 *
 * Kira 时代 /archive.html 是主题布局页；Solitude 使用 /archives/ 归档。
 * 这里保留 /archive.html 并 302 式跳转，避免旧链接与搜索引擎索引 404。
 */
hexo.extend.generator.register('archive_redirect', function () {
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <title>文章归档</title>
    <link rel="canonical" href="/archives/">
    <meta http-equiv="refresh" content="0; url=/archives/">
  </head>
  <body>
    <p>正在跳转到 <a href="/archives/">文章归档</a>…</p>
  </body>
</html>`;

  return {
    path: 'archive.html',
    data: html
  };
});
