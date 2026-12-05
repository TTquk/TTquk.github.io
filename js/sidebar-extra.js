/**
 * 侧边栏自定义卡片：日历 / 进度 / 归档
 * 数据来源：/post-dates.json（由 scripts/post-dates.js 生成）
 */
(function () {
  'use strict';

  var WEEK_LABEL = ['日', '一', '二', '三', '四', '五', '六'];

  // 春节（农历正月初一）日期，用于倒计时
  var CNY = {
    2026: '2026-02-17',
    2027: '2027-02-06',
    2028: '2028-01-26',
    2029: '2029-02-13',
    2030: '2030-02-03',
    2031: '2031-01-23',
    2032: '2032-02-11',
    2033: '2033-01-31',
    2034: '2034-02-19',
    2035: '2035-02-08'
  };

  var datesPromise = null;

  function pad(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function fmt(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function dayOfYear(d) {
    var start = new Date(d.getFullYear(), 0, 0);
    return Math.floor((d - start) / 86400000);
  }

  function daysInYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365;
  }

  function daysInMonth(y, m) {
    return new Date(y, m + 1, 0).getDate();
  }

  function loadDates() {
    if (!datesPromise) {
      datesPromise = fetch('/post-dates.json')
        .then(function (res) {
          return res.ok ? res.json() : { dates: [] };
        })
        .then(function (json) {
          return (json.dates || []).slice();
        })
        .catch(function () {
          return [];
        });
    }
    return datesPromise;
  }

  /* ---------------- 日历 ---------------- */

  function renderCalendar(list) {
    var root = document.getElementById('aside-calendar');
    if (!root) return;

    var now = new Date();
    var y = now.getFullYear();
    var m = now.getMonth();
    var todayKey = fmt(now);
    var postSet = {};
    list.forEach(function (d) {
      postSet[d] = true;
    });

    var monthPrefix = y + '-' + pad(m + 1) + '-';
    var monthCount = list.filter(function (d) {
      return d.indexOf(monthPrefix) === 0;
    }).length;

    var firstWeekday = new Date(y, m, 1).getDay();
    var total = daysInMonth(y, m);

    var cells = '';
    for (var i = 0; i < firstWeekday; i++) {
      cells += '<span class="aside-cal__cell is-empty"></span>';
    }
    for (var d = 1; d <= total; d++) {
      var k = monthPrefix + pad(d);
      var cls = 'aside-cal__cell';
      if (postSet[k]) cls += ' has-post';
      if (k === todayKey) cls += ' is-today';
      cells += '<span class="' + cls + '" title="' + k + '">' + d + '</span>';
    }

    var weekRow = '';
    WEEK_LABEL.forEach(function (w) {
      weekRow += '<span>' + w + '</span>';
    });

    var weekNo = Math.ceil((dayOfYear(now) + 1) / 7);

    root.innerHTML =
      '<div class="aside-cal__head">' +
      '<span class="aside-cal__ym">' + y + ' 年 ' + (m + 1) + ' 月</span>' +
      '<span class="aside-cal__today">今天 ' + now.getDate() + ' · 周' + WEEK_LABEL[now.getDay()] + '</span>' +
      '</div>' +
      '<div class="aside-cal__weekrow">' + weekRow + '</div>' +
      '<div class="aside-cal__grid">' + cells + '</div>' +
      '<div class="aside-cal__foot">第 ' + weekNo + ' 周 · 本月 <b>' + monthCount + '</b> 篇 · 共 <b>' + list.length + '</b> 篇</div>';
  }

  /* ---------------- 进度 ---------------- */

  function progressRow(label, percent, left) {
    return (
      '<div class="aside-sch__row">' +
      '<div class="aside-sch__label"><span>' + label + '</span><b>' + percent + '</b></div>' +
      '<div class="aside-sch__track"><i style="width:' + percent + '"></i></div>' +
      '<div class="aside-sch__sub">' + left + '</div>' +
      '</div>'
    );
  }

  function renderSchedule() {
    var root = document.getElementById('aside-schedule');
    if (!root) return;

    var now = new Date();
    var y = now.getFullYear();

    var yTotal = daysInYear(y);
    var yPassed = dayOfYear(now);
    var yPercent = ((yPassed / yTotal) * 100).toFixed(1);

    var mTotal = daysInMonth(y, now.getMonth());
    var mPassed = now.getDate();
    var mPercent = ((mPassed / mTotal) * 100).toFixed(1);

    // 下一个春节
    var festival = '';
    for (var year = y; year <= 2035; year++) {
      if (!CNY[year]) continue;
      var target = new Date(CNY[year] + 'T00:00:00');
      if (target >= new Date(y, now.getMonth(), now.getDate())) {
        var days = Math.round((target - new Date(y, now.getMonth(), now.getDate())) / 86400000);
        festival =
          '<div class="aside-sch__festival">距离 ' + year + ' 春节还有 <b>' + days + '</b> 天</div>';
        break;
      }
    }

    root.innerHTML =
      progressRow('今年', yPercent + '%', '还剩 ' + (yTotal - yPassed) + ' 天') +
      progressRow('本月', mPercent + '%', '还剩 ' + (mTotal - mPassed) + ' 天') +
      festival;
  }

  /* ---------------- 归档 ---------------- */

  function renderArchives(list) {
    var root = document.getElementById('aside-archives');
    if (!root) return;

    var groups = {};
    list.forEach(function (d) {
      var k = d.slice(0, 7);
      groups[k] = (groups[k] || 0) + 1;
    });

    var keys = Object.keys(groups).sort().reverse();
    if (!keys.length) {
      root.innerHTML = '<div class="aside-cal__loading">暂无文章</div>';
      return;
    }

    var html = '';
    keys.forEach(function (k) {
      var parts = k.split('-');
      html +=
        '<li><a href="/archives/' + parts[0] + '/' + parts[1] + '/">' +
        '<span class="aside-arc__name">' + parts[0] + ' 年 ' + parseInt(parts[1], 10) + ' 月</span>' +
        '<em class="aside-arc__count">' + groups[k] + '</em>' +
        '</a></li>';
    });
    root.innerHTML = '<ul class="aside-arc__list">' + html + '</ul>';
  }

  /* ---------------- 启动 ---------------- */

  function init() {
    var hasCalendar = document.getElementById('aside-calendar');
    var hasSchedule = document.getElementById('aside-schedule');
    var hasArchives = document.getElementById('aside-archives');
    if (!hasCalendar && !hasSchedule && !hasArchives) return;

    if (hasSchedule) renderSchedule();

    loadDates().then(function (list) {
      if (hasCalendar) renderCalendar(list);
      if (hasArchives) renderArchives(list);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  document.addEventListener('pjax:complete', init);

  /* ---------------- 文章表格：窄屏横向滚动，避免挤压/溢出 ---------------- */

  // 列数较多的表格在窄屏上会被压成一条条竖线，甚至撑出文章区域，
  // 这里给它们套一层可横向滚动的容器
  function enhanceTables() {
    var tables = document.querySelectorAll('.article-container > table');
    Array.prototype.forEach.call(tables, function (table) {
      if (table.parentElement && table.parentElement.classList.contains('table-scroll')) return;

      var cols = table.rows && table.rows[0] ? table.rows[0].cells.length : 0;
      var wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      if (cols >= 4) wrap.classList.add('table-scroll-wide');

      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceTables);
  } else {
    enhanceTables();
  }
  document.addEventListener('pjax:complete', enhanceTables);

  /* ---------------- 音乐馆：移动端播放列表抽屉 ---------------- */

  function getMusicList() {
    return document.querySelector('#Music-page .aplayer-list');
  }

  function hideMusicList() {
    var meting = document.querySelector('#Music-page meting-js');
    var aplayer = meting && meting.aplayer;
    if (aplayer && aplayer.list && typeof aplayer.list.hide === 'function') {
      aplayer.list.hide();
      return;
    }
    var list = getMusicList();
    if (list) list.classList.add('aplayer-list-hide');
  }

  function foldMusicList() {
    // 只在窄屏处理：宽屏时列表是常驻侧栏，不需要折叠
    if (window.innerWidth > 798) return;
    hideMusicList();
  }

  // 主题里收起抽屉的唯一入口是「点击歌词」，但抽屉展开后会盖住右上角的列表开关，
  // 手机上等于打不开也关不掉，所以这里补一个关闭按钮 + 点击抽屉外部收起
  function setupMusicListClose() {
    var list = getMusicList();
    if (!list) return false;
    if (list.dataset.closeReady === '1') return true;
    list.dataset.closeReady = '1';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'music-list-close';
    btn.setAttribute('aria-label', '收起播放列表');
    btn.innerHTML = '<i class="fas fa-times"></i>';
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      hideMusicList();
    });
    list.appendChild(btn);

    if (!document.documentElement.dataset.musicOutsideBound) {
      document.documentElement.dataset.musicOutsideBound = '1';
      document.addEventListener('click', function (e) {
        if (window.innerWidth > 798) return;
        var sheet = getMusicList();
        if (!sheet || sheet.classList.contains('aplayer-list-hide')) return;
        if (sheet.contains(e.target)) return;
        // 列表开关交给 APlayer 自己处理，避免和它重复切换
        if (e.target.closest && e.target.closest('.aplayer-icon-menu')) return;
        hideMusicList();
      });
    }
    return true;
  }

  // 首屏没有封面时主题不会给 #Music-bg 设置背景，页面会变成一块灰色；
  // 另外 meting 返回的封面往往只有 90×90，铺满背景会糊成一片，
  // 这里：封面够大就用封面，否则用站点横幅图兜底
  function applyMusicBg() {
    var bg = document.getElementById('Music-bg');
    var pic = document.querySelector('#Music-page .aplayer-pic');
    if (!bg || !pic) return false;
    if (bg.dataset.musicBgDone === '1') return true;

    var raw = pic.style.backgroundImage;
    if (!raw || raw === 'none') return false;

    var match = /url\(["']?([^"')]+)["']?\)/.exec(raw);
    var coverUrl = match ? match[1] : '';
    var fallback = '/image/banner.jpg';

    function use(src) {
      bg.style.backgroundImage = 'url("' + src + '")';
      bg.style.backgroundSize = 'cover';
      bg.style.backgroundPosition = 'center center';
      bg.style.backgroundColor = 'transparent';
      bg.className = 'show';
    }

    if (!coverUrl) {
      use(fallback);
    } else {
      var probe = new Image();
      probe.onload = function () {
        use(probe.naturalWidth >= 200 ? coverUrl : fallback);
      };
      probe.onerror = function () {
        use(fallback);
      };
      probe.src = coverUrl;
    }

    bg.dataset.musicBgDone = '1';
    return true;
  }

  function initMusic() {
    if (!document.querySelector('#Music-page')) return;

    var tries = 0;
    var bgDone = false;
    var foldDone = false;
    var closeDone = false;

    (function wait() {
      var meting = document.querySelector('#Music-page meting-js');

      if (meting && meting.aplayer && !foldDone) {
        foldMusicList();
        foldDone = true;
      }
      if (!closeDone) {
        if (meting && meting.aplayer) closeDone = setupMusicListClose();
      }
      if (!bgDone) {
        bgDone = applyMusicBg();
      }
      if ((foldDone && bgDone && closeDone) || tries++ > 60) return;
      setTimeout(wait, 300);
    })();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMusic);
  } else {
    initMusic();
  }
  document.addEventListener('pjax:complete', initMusic);
})();
