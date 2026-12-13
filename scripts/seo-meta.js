'use strict';

/**
 * 动态生成列表页的 <title> 与 <meta description>
 *
 * 问题：Hexo 的归档/分类/标签/分页页面默认都套用站点 description，
 * 导致 50+ 个页面的元描述完全一样、标题也偏短（Bing 站长工具会报警告）。
 *
 * 这里在渲染完成后按页面路径重写标题与描述，让每个页面都有独立的、
 * 带具体范围和相关关键词的文案。
 */

const SITE = 'TT清沫ukの博客';
const SITE_DESC =
  'TT清沫uk 的个人博客，记录 Linux 命令、网络安全攻防、Minecraft 客户端与读书笔记，分享技术与日常随笔。';

const esc = (value) =>
  String(value == null ? '' : value).replace(
    /[&<>"]/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]
  );

function postCount(page) {
  try {
    const posts = page && page.posts;
    if (!posts) return null;
    if (typeof posts.length === 'number') return posts.length;
    if (typeof posts.count === 'number') return posts.count;
  } catch (e) {
    // ignore
  }
  return null;
}

function resolve(path, page) {
  const p = String(path || '').replace(/\\/g, '/').replace(/^\/+/, '');
  const total = postCount(page);
  const countText = total != null ? `共 ${total} 篇` : '';

  // 固定页面：标题太短或描述需要定制的
  if (p === 'music/index.html') {
    return {
      title: `音乐馆 – 网易云热歌歌单在线收听 | ${SITE}`,
      desc: 'TT清沫uk 的音乐馆，在线收听网易云热歌歌单，页面背景随专辑封面自动变化，支持滚动歌词、播放列表抽屉与全站常驻音乐胶囊。'
    };
  }

  // 首页与分页
  let m = p.match(/^(?:page\/(\d+)\/)?index\.html$/);
  if (m) {
    const n = m[1] ? Number(m[1]) : 1;
    return n === 1
      ? {
          title: `${SITE} – Linux · 网络安全 · Minecraft 笔记`,
          desc: SITE_DESC
        }
      : {
          title: `${SITE} 第 ${n} 页 – 全部文章列表`,
          desc: `${SITE} 的文章列表第 ${n} 页，收录 Linux 命令、网络安全、Minecraft 客户端、读书笔记与生活随笔等主题的文章。`
        };
  }

  // 归档（总/年/月，含分页）
  m = p.match(/^archives\/(?:(\d{4})(?:\/(\d{2}))?\/)?(?:page\/(\d+)\/)?index\.html$/);
  if (m) {
    const year = m[1];
    const month = m[2];
    const pageNo = m[3];
    let scope = '全部文章';
    if (year && month) scope = `${year} 年 ${Number(month)} 月`;
    else if (year) scope = `${year} 年`;
    const rangeText = pageNo ? `${scope}（第 ${pageNo} 页）` : scope;
    return {
      title: `${rangeText}归档${countText ? ' – ' + countText : ''} | ${SITE}`,
      desc: `${SITE} 的文章归档 – ${rangeText}${countText ? '，' + countText : ''}，涵盖 Linux 命令、网络安全、Minecraft、读书笔记与日常随笔。`
    };
  }

  // 分类
  m = p.match(/^categories\/(?:([^/]+)\/)?(?:page\/(\d+)\/)?index\.html$/);
  if (m) {
    const name = m[1] ? decodeURIComponent(m[1]) : '';
    if (!name) {
      return {
        title: `全部分类 – 按主题浏览文章 | ${SITE}`,
        desc: `${SITE} 的全部文章分类：网络安全、Linux、物理、游戏、读书笔记、社会心理与日常随笔，按主题快速找到感兴趣的内容。`
      };
    }
    const scope = countText ? `（${countText}）` : '';
    const head = total != null ? `共 ${total} 篇文章` : '全部文章';
    return {
      title: `${name} 分类 – ${head} | ${SITE}`,
      desc: `浏览「${name}」分类下的全部文章${scope}。${SITE} 是一个记录 Linux 命令、网络安全、Minecraft 与读书笔记的个人博客。`
    };
  }

  // 标签
  m = p.match(/^tags\/(?:([^/]+)\/)?(?:page\/(\d+)\/)?index\.html$/);
  if (m) {
    const name = m[1] ? decodeURIComponent(m[1]) : '';
    if (!name) {
      return {
        title: `全部标签 – 按关键词查找文章 | ${SITE}`,
        desc: `${SITE} 的全部标签云，按关键词快速找到 Linux、Kali、DDoS、MC、Hexo、心理学、读书笔记等主题的文章。`
      };
    }
    const scope = countText ? `（${countText}）` : '';
    const head = total != null ? `共 ${total} 篇文章` : '全部文章';
    return {
      title: `${name} 标签 – ${head} | ${SITE}`,
      desc: `浏览带有「${name}」标签的全部文章${scope}。${SITE} 是一个记录 Linux 命令、网络安全、Minecraft 与读书笔记的个人博客。`
    };
  }

  return null;
}

hexo.extend.filter.register(
  'after_render:html',
  function (str, data) {
    if (typeof str !== 'string' || !/<title>/.test(str)) return str;

    const page = (data && data.page) || {};
    const path = (data && (data.path || page.path)) || '';
    const meta = resolve(path, page);
    if (!meta) return str;

    let html = str;
    html = html.replace(
      /<title>[\s\S]*?<\/title>/,
      `<title>${esc(meta.title)}</title>`
    );
    html = html.replace(
      /(<meta name="description" content=")[^"]*(")/,
      `$1${esc(meta.desc)}$2`
    );
    html = html.replace(
      /(<meta property="og:description" content=")[^"]*(")/,
      `$1${esc(meta.desc)}$2`
    );
    html = html.replace(
      /(<meta name="twitter:description" content=")[^"]*(")/,
      `$1${esc(meta.desc)}$2`
    );
    return html;
  },
  21
);
