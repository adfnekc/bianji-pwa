/* 便记 · Framework7 v9 首页视觉预览（示例数据，仅用于确认视觉方向） */
(function () {
  'use strict';

  var app = new Framework7({
    el: '#app',
    theme: 'ios',
    name: '便记',
    navbar: {
      hideOnScroll: false,
      scrollTopOnTitleClick: true,
    },
  });

  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function applyColorScheme() {
    var dark = darkQuery.matches;
    document.documentElement.classList.toggle('dark', dark);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#000000' : '#efeff4');
  }

  applyColorScheme();
  if (darkQuery.addEventListener) darkQuery.addEventListener('change', applyColorScheme);
  else if (darkQuery.addListener) darkQuery.addListener(applyColorScheme);

  // ---------- 示例数据 ----------
  var now = new Date();
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var clock = function (d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var daysAgo = function (n, hour, minute) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, hour, minute);
  };
  var minutesAgo = function (m) { return new Date(now.getTime() - m * 60000); };

  function dateLabel(d) {
    var base = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    var diff = Math.round((base - target) / 86400000);
    if (diff === 0) return '今天';
    if (diff === 1) return '昨天';
    if (base - target < 7 * 86400000) {
      return '周' + ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
    }
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  var samples = [
    {
      type: 4, name: '光滑香肠状', at: minutesAgo(55), color: '棕色', hex: '#8b5e3c', amount: '中等',
      symptoms: ['费力'], note: '下午腹胀，稍微费力',
    },
    {
      type: 4, name: '光滑香肠状', at: minutesAgo(185), color: '棕色', hex: '#8b5e3c', amount: '中等',
      symptoms: [], note: '晨起，顺畅',
    },
    {
      type: 6, name: '糊状', at: daysAgo(1, 19, 30), color: '黄色', hex: '#c9a227', amount: '较多',
      symptoms: ['急迫'], note: '晚餐后偏稀',
    },
    {
      type: 4, name: '光滑香肠状', at: daysAgo(1, 8, 10), color: '棕色', hex: '#8b5e3c', amount: '中等',
      symptoms: [], note: '',
    },
    {
      type: 3, name: '裂痕香肠状', at: daysAgo(2, 7, 45), color: '棕色', hex: '#8b5e3c', amount: '中等',
      symptoms: ['费力'], note: '',
    },
  ];

  // 顶部日期：与设备本地日期一致
  var weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  var heroDate = document.getElementById('heroDate');
  if (heroDate) {
    heroDate.textContent = (now.getMonth() + 1) + '月' + now.getDate() + '日 ' + weekdays[now.getDay()];
  }

  var lastText = document.getElementById('lastText');
  if (lastText) {
    var mins = Math.max(1, Math.round((now.getTime() - samples[0].at.getTime()) / 60000));
    lastText.textContent = mins >= 60 ? Math.floor(mins / 60) + ' 小时前' : mins + ' 分钟前';
  }

  // ---------- 最近记录列表（标准 F7 media-list 结构） ----------
  function recordItem(record) {
    var subtitleDay = dateLabel(record.at);
    var metaParts = [subtitleDay, record.color, record.amount].join(' · ');
    var detail = [];
    if (record.symptoms.length) detail.push('症状：' + record.symptoms.join('、'));
    if (record.note) detail.push(record.note);
    return (
      '<li>' +
        '<a class="item-link item-content" role="button" tabindex="0" data-preview="record" data-name="' + record.name + '">' +
          '<div class="item-media"><div class="record-badge">' + record.type + '</div></div>' +
          '<div class="item-inner">' +
            '<div class="item-title-row">' +
              '<div class="item-title">' + record.name + '</div>' +
              '<div class="item-after">' + clock(record.at) + '</div>' +
            '</div>' +
            '<div class="item-subtitle"><span class="stool-dot" style="background:' + record.hex + '"></span>' + metaParts + '</div>' +
            (detail.length ? '<div class="item-text">' + detail.join(' · ') + '</div>' : '') +
          '</div>' +
        '</a>' +
      '</li>'
    );
  }

  var list = document.getElementById('recordList');
  if (list) list.innerHTML = samples.map(recordItem).join('');

  // ---------- 预览交互：用 F7 Toast 说明这是视觉预览 ----------
  function showPreviewToast(text) {
    app.toast.create({
      text: text,
      position: 'bottom',
      closeTimeout: 2200,
    }).open();
  }

  function handleActivate(event) {
    var target = event.target.closest ? event.target.closest('[data-preview]') : null;
    if (!target) return;
    var kind = target.getAttribute('data-preview');
    if (kind === 'add') {
      event.preventDefault();
      showPreviewToast('这是首页视觉预览，「新增记录」将在完整改造后制作');
    } else if (kind === 'record') {
      event.preventDefault();
      showPreviewToast('这是首页视觉预览，「' + (target.getAttribute('data-name') || '记录') + '」详情将在完整改造后制作');
    } else if (kind === 'tab') {
      event.preventDefault();
      var label = target.getAttribute('data-label') || '';
      showPreviewToast('预览仅展示首页，' + label + '页将在完整改造后制作');
    }
  }

  document.addEventListener('click', handleActivate);
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    var target = event.target.closest ? event.target.closest('[data-preview]') : null;
    if (!target) return;
    event.preventDefault();
    target.click();
  });

  // 供本地验收脚本读取
  window.__bianjiPreview = { app: app, samples: samples };
})();
