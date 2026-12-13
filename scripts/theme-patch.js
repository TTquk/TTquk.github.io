'use strict';

/**
 * 主题补丁（构建时执行，替代 patch-package）
 *
 * 原来用 patches/hexo-theme-solitude+4.0.0.patch 走 patch-package，
 * 但 Netlify 这类 CI 会复用 node_modules 缓存，缓存里的文件已经是打过补丁的状态，
 * patch-package 再按「原始内容」去匹配就会失败，直接导致 npm install 报错、构建中止。
 *
 * 这里改成构建时按需修改，天然幂等：
 *   - 文件里已经是目标内容 → 跳过
 *   - 是原始内容 → 替换
 *   - 既不是原始也不是目标（主题升级换了写法）→ 打印警告但不中断构建
 */

const fs = require('fs');
const path = require('path');

const THEME = 'hexo-theme-solitude';

const PATCHES = [
  {
    file: 'layout/includes/inject/body.pug',
    desc: 'mermaid 脚本在库加载前执行会抛 ReferenceError，加守卫',
    from: '        mermaid.run();',
    to: '        if (window.mermaid && typeof window.mermaid.run === \'function\') window.mermaid.run();'
  },
  {
    file: 'layout/includes/widgets/post/postInfo.pug',
    desc: '文章日期显示为 date_xml 原始格式，改为可读格式',
    from: '                    time(datetime=date_xml(page.date))= date_xml(page.date)',
    to: '                    time(datetime=date_xml(page.date))= date(page.date, config.date_format)'
  },
  {
    file: 'layout/includes/widgets/post/postInfo.pug',
    desc: '更新日期同上',
    from: '                    time(datetime=date_xml(page.updated))= date_xml(page.updated)',
    to: '                    time(datetime=date_xml(page.updated))= date(page.updated, config.date_format)'
  },
  {
    file: 'layout/includes/widgets/nav/menu.pug',
    desc: '一级菜单链接去掉 heotip：文字本来就在旁边，悬停再弹一个白色浮块很碍眼',
    from: '                    a.site-page(href=url_for(value), title=label, heotip=label)',
    to: '                    a.site-page(href=url_for(value), title=label)'
  },
  {
    file: 'layout/includes/widgets/nav/menu.pug',
    desc: '分组菜单父级同理',
    from: '                    a.site-page(href="javascript:void(0);", title=label, heotip=label)',
    to: '                    a.site-page(href="javascript:void(0);", title=label)'
  },
  {
    file: 'layout/includes/widgets/nav/menu.pug',
    desc: '二级菜单项同理',
    from: "data-solitude-prevent=isTravelling ? 'true' : null, title=childLabel, heotip=childLabel)",
    to: "data-solitude-prevent=isTravelling ? 'true' : null, title=childLabel)"
  }
];

function applyPatch(themeDir, patch) {
  const file = path.join(themeDir, patch.file);
  if (!fs.existsSync(file)) return 'missing';

  const content = fs.readFileSync(file, 'utf8');
  if (content.includes(patch.to)) return 'already';
  if (!content.includes(patch.from)) return 'mismatch';

  fs.writeFileSync(file, content.replace(patch.from, patch.to), 'utf8');
  return 'applied';
}

function run() {
  const themeDir = path.join(process.cwd(), 'node_modules', THEME);
  if (!fs.existsSync(themeDir)) return;

  PATCHES.forEach((patch) => {
    const result = applyPatch(themeDir, patch);
    if (result === 'applied') {
      console.log(`[theme-patch] 已应用：${patch.file} — ${patch.desc}`);
    } else if (result === 'mismatch') {
      console.warn(`[theme-patch] 跳过（内容不匹配，可能主题已升级）：${patch.file} — ${patch.desc}`);
    }
  });
}

// 模块加载时就执行一次（hexo 启动阶段），再挂到 before_generate 兜底
run();
if (typeof hexo !== 'undefined' && hexo.extend) {
  hexo.extend.filter.register('before_generate', run, 1);
}
