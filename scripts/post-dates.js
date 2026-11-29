/**
 * 生成 /post-dates.json
 * 供侧边栏「日历 / 归档」卡片使用：仅包含发布日期，体积很小
 */
hexo.extend.generator.register('post-dates', function (locals) {
  const posts = locals.posts.sort('-date').toArray();
  const dates = posts.map((post) => post.date.format('YYYY-MM-DD'));
  return {
    path: 'post-dates.json',
    data: JSON.stringify({ total: dates.length, dates: dates })
  };
});
