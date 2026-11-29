'use strict';

/**
 * 顶部横幅
 *
 * 首页、归档、关于、朋友、所有文章页在 <main> 前插入全宽横幅，
 * 图片：source/image/banner.jpg / banner-mobile.jpg
 */

const PAGES = {
  'index.html': {
    title: null, // 使用站点标题
    subtitle: '记录瞬间，分享思考。'
  },
  'archives/index.html': {
    title: '文章归档',
    subtitle: '记录每一段时光。'
  },
  'about.html': {
    title: '关于本人',
    subtitle: '一个对世界充满好奇的普通人。'
  },
  'friends.html': {
    title: '我的朋友',
    subtitle: '隔壁串门永远是件开心的事。'
  }
};

const escapeHtml = (value) =>
  String(value || '').replace(
    /[&<>"']/g,
    (ch) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[ch]
  );

hexo.extend.filter.register('after_render:html', function (str, data) {
  const path = (data && (data.path || (data.page && data.page.path))) || '';
  const pageData = (data && data.page) || {};
  let page = PAGES[path];
  let isPost = false;

  // 文章页：用文章信息生成同款横幅
  if (!page && pageData.layout === 'post') {
    const category =
      pageData.categories && pageData.categories.length
        ? pageData.categories.first().name
        : '';
    const date =
      pageData.date && typeof pageData.date.format === 'function'
        ? pageData.date.format(hexo.config.date_format || 'YYYY-MM-DD')
        : '';

    page = {
      title: pageData.title,
      subtitle: date,
      hello: category || 'ARTICLE'
    };
    isPost = true;
  }

  if (!page) return str;
  if (str.includes('class="home-hero"')) return str;

  const title = escapeHtml(page.title || hexo.config.title);
  const subtitle = escapeHtml(page.subtitle || hexo.config.description || '');
  const hello = escapeHtml(page.hello || 'WELCOME TO MY BLOG');
  const headingTag = path === 'index.html' || isPost ? 'h1' : 'p';

  const banner = `
<section class="home-hero" aria-label="页面横幅">
  <div class="home-hero__inner">
    <p class="home-hero__hello">${hello}</p>
    <${headingTag} class="home-hero__title">${title}</${headingTag}>
    <p class="home-hero__subtitle">${subtitle}</p>
  </div>
</section>`;

  const marker = '<main class="layout';
  const index = str.indexOf(marker);
  if (index === -1) return str;

  return str.slice(0, index) + banner + str.slice(index);
});

