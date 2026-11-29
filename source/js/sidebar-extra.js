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
})();
