import * as D from './domain.js';
import { BianjiStore } from './store.js';

const appEl = document.getElementById('app');
const toastEl = document.getElementById('toast');
const store = new BianjiStore(window.localStorage);
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const state = {
  tab: 'home',
  calendarMonth: D.startOfLocalMonth(Date.now()),
  calendarSelectedKey: D.localDateKey(Date.now()),
  statsKind: 'week',
  statsAnchor: D.getCurrentPeriodStart('week', Date.now()),
  statsSelectedKey: null,
  editor: null,
  sheet: null,
  confirm: null,
  reminderDismissedSession: false,
};

let renderedTab = null;
let wasEditor = false;
let lastMainScroll = 0;
let toastTimer = 0;
let eventsBound = false;

// ---------- 图标与分型示意 ----------

const ICON_PATHS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  home: '<path d="M4 10.7 12 4l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="3.2"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/><path d="M8.5 14h.01M12 14h.01M15.5 14h.01"/>',
  chart: '<path d="M5 19v-6M10 19V6M15 19v-9M20 19V9"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.3 14.7a1.7 1.7 0 0 0 .34 1.87l.06.06-2.42 2.42-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56v.09h-3.42v-.09a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06-2.42-2.42.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03h-.09v-3.42h.09a1.7 1.7 0 0 0 1.56-1.03 1.7 1.7 0 0 0-.34-1.87l-.06-.06 2.42-2.42.06.06a1.7 1.7 0 0 0 1.87.34h.01A1.7 1.7 0 0 0 10 3.66V3.6h3.42v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06 2.42 2.42-.06.06a1.7 1.7 0 0 0-.34 1.87v.01a1.7 1.7 0 0 0 1.56 1.03h.09v3.42h-.09a1.7 1.7 0 0 0-1.56 1.04Z"/>',
  chevronLeft: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  chevronRight: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.4"/>',
  download: '<path d="M12 4v11M8 11l4 4 4-4M5 20h14"/>',
  upload: '<path d="M12 16V5M8 9l4-4 4 4M5 20h14"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4M6 12v7a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-7"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2.2-.9 2.2-2 0-.6-.3-1-.6-1.4-.3-.4-.5-.8-.5-1.2 0-1 .8-1.9 2.1-1.9h1.4a3.9 3.9 0 0 0 4-3.9c-.2-4-4-6.6-8.6-6.6Z"/><circle cx="7.7" cy="11.7" r=".9" fill="currentColor" stroke="none"/><circle cx="10.3" cy="8" r=".9" fill="currentColor" stroke="none"/><circle cx="14.4" cy="8" r=".9" fill="currentColor" stroke="none"/><circle cx="17" cy="11" r=".9" fill="currentColor" stroke="none"/>',
  note: '<path d="M6 4.5h9l3 3V20H6z"/><path d="M15 4.5V8h3M9 12h6M9 15.5h4.5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  sparkle: '<path d="M12 3.5c.7 4.6 2.4 6.3 7 7-4.6.7-6.3 2.4-7 7-.7-4.6-2.4-6.3-7-7 4.6-.7 6.3-2.4 7-7Z"/><path d="M19 16.5c.3 1.8.9 2.4 2.7 2.7-1.8.3-2.4.9-2.7 2.7-.3-1.8-.9-2.4-2.7-2.7 1.8-.3 2.4-.9 2.7-2.7Z"/>',
};

function icon(name, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
}

const GLYPH_SHAPES = {
  1: [[9, 9, 9], [24, 6, 10], [39, 12, 8.5], [15, 23, 10], [32, 25, 9], [44, 27, 6]],
  2: [[5, 18, 11], [12, 13, 12], [21, 16, 11], [29, 10, 12], [37, 15, 11], [44, 19, 10], [25, 22, 10]],
  5: [[7, 16, 14], [18, 11, 15], [31, 15, 14], [38, 23, 12], [20, 23, 13], [29, 26, 9]],
  6: [[5, 19, 12, 0.82], [12, 11, 17, 0.82], [23, 6, 16, 0.82], [32, 10, 16, 0.82], [40, 18, 13, 0.82], [31, 22, 17, 0.82], [19, 23, 14, 0.82], [1, 11, 4, 0.6], [50, 10, 3.6, 0.6], [48, 31, 2.8, 0.5]],
};

function bristolGlyph(type) {
  let shapes = '';
  if (type === 3) {
    shapes = '<rect x="5" y="12" width="46" height="16" rx="8"/><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".4"><path d="M16 13l2.5 9M28 14l-2 11M39 13l2.5 9"/></g>';
  } else if (type === 4) {
    shapes = '<rect x="5" y="12" width="46" height="16" rx="8"/><path d="M12 16.5c9-1 20-1 30-.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity=".3"/>';
  } else if (type === 7) {
    shapes = '<ellipse cx="28" cy="24.5" rx="25" ry="7.5" opacity=".78"/><ellipse cx="20" cy="20" rx="12" ry="8" opacity=".7"/><ellipse cx="37.5" cy="17.5" rx="8.5" ry="6.5" opacity=".66"/><ellipse cx="19" cy="7" rx="2" ry="3" opacity=".55" transform="rotate(18 19 7)"/><ellipse cx="9.5" cy="5.5" rx="1.5" ry="2.3" opacity=".5"/><circle cx="41.8" cy="32.8" r="1.8" opacity=".4"/>';
  } else {
    shapes = (GLYPH_SHAPES[type] || []).map(([x, y, d, o]) =>
      `<circle cx="${(x + d / 2).toFixed(2)}" cy="${(y + d / 2).toFixed(2)}" r="${(d / 2).toFixed(2)}"${o ? ` opacity="${o}"` : ''}/>`).join('');
  }
  return `<svg class="glyph" viewBox="0 0 56 40" fill="currentColor" aria-hidden="true">${shapes}</svg>`;
}

// ---------- 工具 ----------

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function nowMs() {
  return Date.now();
}

function isStandalone() {
  return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}

function effectiveTheme() {
  const mode = store.settings.themeMode;
  if (mode === 'light' || mode === 'dark') return mode;
  return darkQuery.matches ? 'dark' : 'light';
}

function applyTheme() {
  const theme = effectiveTheme();
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#17110c' : '#f4ece3');
}

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function snapshotDraft(draft) {
  return JSON.stringify({
    occurredAt: draft.occurredAt,
    bristolType: draft.bristolType,
    color: draft.color,
    amount: draft.amount,
    symptoms: [...draft.symptoms].sort(),
    note: draft.note,
  });
}

function hasUnsavedChanges() {
  return Boolean(state.editor) && snapshotDraft(state.editor.draft) !== state.editor.initialSnapshot;
}

// ---------- 记录卡片与通用片段 ----------

function recordCard(record, now) {
  const info = D.BRISTOL_INFO[record.bristolType] || D.BRISTOL_INFO[4];
  const color = D.COLOR_BY_KEY[record.color] || D.COLORS[0];
  const amount = D.AMOUNT_BY_KEY[record.amount] || D.AMOUNTS[1];
  const isToday = D.localDateKey(record.occurredAt) === D.localDateKey(now);
  const symptoms = record.symptoms.map((key) => D.SYMPTOM_BY_KEY[key]?.label).filter(Boolean).join('、');
  const labelParts = [
    isToday ? '今天' : D.formatShortDateCN(record.occurredAt, now),
    D.formatClock(record.occurredAt),
    `${record.bristolType} 型 ${info.name}`,
    color.label, amount.label,
    symptoms ? `症状：${symptoms}` : '没有记录症状',
    record.note ? `备注：${record.note}` : '',
  ].filter(Boolean);
  return `<button class="record-card" type="button" data-action="open-record" data-id="${esc(record.id)}" aria-label="${esc(labelParts.join('，'))}，点按编辑">
    <span class="record-time"><strong>${D.formatClock(record.occurredAt)}</strong><span>${isToday ? '今天' : esc(D.formatShortDateCN(record.occurredAt, now))}</span></span>
    <span class="record-main">
      <span class="record-title"><span class="record-type-dot">${record.bristolType}</span><span class="record-title-text">${esc(info.name)}</span></span>
      <span class="record-meta"><span class="dot" style="background:${color.swatch}"></span>${esc(color.label)} · ${esc(amount.label)}</span>
      ${symptoms ? `<span class="record-symptoms">症状：${esc(symptoms)}</span>` : ''}
      ${record.note ? `<span class="record-note">${esc(record.note)}</span>` : ''}
    </span>
    <span class="record-chevron">${icon('chevronRight', 18)}</span>
  </button>`;
}

function emptyState({ iconName = 'info', title, description = '', action = '' }) {
  return `<div class="empty glass">
    <div class="empty-icon">${icon(iconName, 30)}</div>
    <h3>${esc(title)}</h3>
    ${description ? `<p>${esc(description)}</p>` : ''}
    ${action}
  </div>`;
}

// ---------- 首页、日历、统计 ----------

function renderHome() {
  const now = nowMs();
  const summary = D.getHomeSummary(store.records, now);
  const lastLabel = summary.lastRecord ? D.formatRelativeLastRecord(summary.lastRecord.occurredAt, now) : '暂无记录';
  const showReminder = !state.reminderDismissedSession && store.shouldShowInAppReminder(now);
  const reminderBanner = showReminder ? `<div class="reminder-banner" role="status">
    <span class="reminder-icon">${icon('bell', 19)}</span>
    <span class="reminder-copy"><strong>每日提醒</strong><span>今天还没有记录，花几秒记一下吧。</span></span>
    <button class="icon-plain" type="button" data-action="dismiss-reminder" aria-label="关闭今日站内提醒">${icon('close', 18)}</button>
  </div>` : '';
  const hero = `<section class="hero" aria-label="今日记录概览">
    <div class="hero-top"><span class="hero-eyebrow">今日</span><span class="hero-date">${esc(D.formatDayHeaderCN(now))}</span></div>
    <div class="hero-count-row"><span class="hero-count">${summary.todayCount}</span><span class="hero-unit">次</span></div>
    <div class="hero-rule"></div>
    <div class="hero-meta">
      <div><div class="meta-label">上次</div><div class="meta-value">${esc(lastLabel)}</div></div>
      <div><div class="meta-label">本周已记录</div><div class="meta-value">${summary.weekCount} 次</div></div>
    </div>
  </section>`;
  let body;
  if (summary.recent.length === 0) {
    body = emptyState({
      iconName: 'note',
      title: '还没有记录',
      description: '点右上角的「+」记下第一次。所有记录只保存在这台设备。',
      action: `<button class="glass-btn primary" type="button" data-action="new-record">${icon('plus', 18)} 记录一次</button>`,
    });
  } else {
    body = `<div class="section-head"><h2>最近记录</h2><span>最近 ${summary.recent.length} 条</span></div>
      <div class="record-list">${summary.recent.map((record) => recordCard(record, now)).join('')}</div>`;
  }
  return reminderBanner + hero + body;
}

function renderCalendar() {
  const now = nowMs();
  const currentMonth = D.startOfLocalMonth(now);
  const todayKey = D.localDateKey(now);
  const monthAnchor = D.startOfLocalMonth(state.calendarMonth);
  state.calendarMonth = monthAnchor;
  const counts = {};
  for (const record of store.records) {
    const key = D.localDateKey(record.occurredAt);
    counts[key] = (counts[key] || 0) + 1;
  }
  const weeks = D.buildMonthGrid(monthAnchor);
  const selectedKey = state.calendarSelectedKey;
  const selectedTs = D.parseLocalDateKey(selectedKey) ?? now;
  const dayRecords = D.newestFirst(store.records.filter((r) => D.localDateKey(r.occurredAt) === selectedKey));
  const canNext = currentMonth > monthAnchor;
  const atToday = monthAnchor === currentMonth && selectedKey === todayKey;

  const grid = weeks.map((week) => `<div class="week-row">${week.map((cell) => {
    if (!cell) return '<div class="day-cell"></div>';
    const selected = cell.dateKey === selectedKey;
    const today = cell.dateKey === todayKey;
    const count = counts[cell.dateKey] || 0;
    const classes = ['day-btn', selected ? 'selected' : '', today && !selected ? 'today' : ''].filter(Boolean).join(' ');
    const label = `${D.formatDayHeaderCN(cell.timestamp)}，${count} 条记录${selected ? '，已选中' : ''}`;
    return `<div class="day-cell">
      <button class="${classes}" type="button" data-action="calendar-select" data-key="${cell.dateKey}" aria-label="${esc(label)}" ${selected ? 'aria-pressed="true"' : ''}>${cell.dayOfMonth}</button>
      ${count > 0 ? `<span class="day-count">${count}</span>` : ''}
    </div>`;
  }).join('')}</div>`).join('');

  return `<section class="calendar-card glass" aria-label="月历">
    <div class="calendar-toolbar">
      <button class="icon-plain" type="button" data-action="calendar-prev" aria-label="上个月">${icon('chevronLeft', 22)}</button>
      <div class="calendar-month" aria-live="polite">${esc(D.formatMonthLabel(monthAnchor))}</div>
      <button class="icon-plain" type="button" data-action="calendar-next" aria-label="下个月" ${canNext ? '' : 'disabled'}>${icon('chevronRight', 22)}</button>
      <button class="text-btn strong" type="button" data-action="calendar-today" ${atToday ? 'disabled' : ''}>今天</button>
    </div>
    <div class="weekdays" aria-hidden="true">${['一', '二', '三', '四', '五', '六', '日'].map((d) => `<span>${d}</span>`).join('')}</div>
    <div class="weeks">${grid}</div>
  </section>
  <div class="day-heading"><h2>${esc(D.formatDayHeaderCN(selectedTs))}</h2><span>${dayRecords.length} 条</span></div>
  ${dayRecords.length === 0
    ? emptyState({ iconName: 'calendar', title: '这一天没有记录', description: '点右上角的「+」为这一天补记。' })
    : `<div class="record-list">${dayRecords.map((record) => recordCard(record, now)).join('')}</div>`}`;
}

function renderStats() {
  const now = nowMs();
  const kind = state.statsKind;
  const anchor = state.statsAnchor;
  const stats = D.getPeriodStats(store.records, kind, anchor, now);
  const periodLabel = D.formatPeriodLabel(kind, stats.start, stats.endExclusive);
  const canNext = D.canGoToNextPeriod(kind, anchor, now);
  const maxDay = stats.daily.reduce((best, day) => (!best || day.count > best.count ? day : best), null);
  const summary = maxDay && maxDay.count > 0
    ? `共 ${stats.totalCount} 次，${D.formatShortDateCN(maxDay.timestamp, now)}最多，${maxDay.count} 次`
    : `共 ${stats.totalCount} 次`;

  let body;
  if (stats.totalCount === 0) {
    body = emptyState({
      iconName: 'chart',
      title: '这个周期还没有记录',
      description: '切换周期，或记录一次后再来查看。',
    });
  } else {
    const activeKey = state.statsSelectedKey && stats.daily.some((d) => d.dateKey === state.statsSelectedKey)
      ? state.statsSelectedKey : null;
    const activeDay = activeKey ? stats.daily.find((d) => d.dateKey === activeKey) : null;
    const weekLabels = ['一', '二', '三', '四', '五', '六', '日'];
    const bars = stats.daily.map((day, index) => {
      const barHeight = day.count > 0 ? Math.max(6, Math.round((day.count / Math.max(1, stats.maxDailyCount)) * 100)) : 2;
      const active = day.dateKey === activeKey;
      const showLabel = kind === 'week' || index === 0 || (index + 1) % 5 === 0 || index === stats.daily.length - 1;
      const labelText = kind === 'week' ? weekLabels[index] : (showLabel ? String(day.dayOfMonth) : '');
      const aria = `${D.formatShortDateCN(day.timestamp, now)}，${day.count} 次${active ? '，已选中' : ''}`;
      return `<button class="bar-col ${active ? 'selected' : ''}" type="button" data-action="select-bar" data-key="${day.dateKey}" aria-label="${esc(aria)}" ${active ? 'aria-pressed="true"' : ''}>
        ${kind === 'week' ? `<span class="bar-value">${day.count}</span>` : ''}
        <span class="bar-track"><span class="bar ${day.count === 0 ? 'muted' : ''}" style="--h:${barHeight}%"></span></span>
        <span class="bar-label">${labelText}</span>
      </button>`;
    }).join('');

    const typeRows = stats.typeDistribution.map((row) => {
      const info = D.BRISTOL_INFO[row.type];
      const width = row.count > 0 ? Math.max(row.percent, 2) : 0;
      return `<div class="dist-row ${row.count === 0 ? 'muted' : ''}">
        <div class="dist-head"><span class="dist-label">${row.type} 型 · ${esc(info.name)}</span><span class="dist-value">${row.count} 次 · ${row.percent}%</span></div>
        <div class="track"><div class="fill" style="--w:${width}%"></div></div>
      </div>`;
    }).join('');
    const maxSymptom = stats.symptomCounts.reduce((max, row) => Math.max(max, row.count), 0);
    const symptomRows = stats.symptomCounts.length === 0
      ? '<p class="dist-value">没有记录症状</p>'
      : `<div class="dist-block">${stats.symptomCounts.map((row) => {
        const label = D.SYMPTOM_BY_KEY[row.symptom]?.label || row.symptom;
        const width = Math.max(4, Math.round((row.count / Math.max(1, maxSymptom)) * 100));
        return `<div class="dist-row">
          <div class="dist-head"><span class="dist-label">${esc(label)}</span><span class="dist-value">${row.count} 次</span></div>
          <div class="track"><div class="fill sage" style="--w:${width}%"></div></div>
        </div>`;
      }).join('')}</div>`;

    body = `<section class="chart-card glass" aria-label="每日次数">
        <div class="section-head" style="padding:0 2px 4px"><h2 style="font-size:17px">每日次数</h2><span>${activeDay ? '已选一天' : '点按柱子看详情'}</span></div>
        <div class="chart-summary">${esc(summary)}</div>
        <div class="bar-chart">${bars}</div>
        <div class="bar-detail">${activeDay ? `已选：${esc(D.formatShortDateCN(activeDay.timestamp, now))} · ${activeDay.count} 次` : '点按任意柱子可查看当天次数'}</div>
      </section>
      <section class="card glass" aria-label="分型分布">
        <div class="section-head" style="padding:0 0 12px"><h2 style="font-size:17px">分型分布</h2><span>占本周期记录</span></div>
        <div class="dist-block">${typeRows}</div>
      </section>
      <section class="card glass" aria-label="症状次数">
        <div class="section-head" style="padding:0 0 12px"><h2 style="font-size:17px">症状次数</h2><span>可多选</span></div>
        ${symptomRows}
      </section>
      <p class="disclaimer">数据只来自你的记录，仅用于自我观察，不构成医疗建议。</p>`;
  }

  return `<div class="segmented" role="tablist" aria-label="统计周期">
      <button type="button" class="${kind === 'week' ? 'active' : ''}" role="tab" aria-selected="${kind === 'week'}" data-action="stats-kind" data-value="week">周</button>
      <button type="button" class="${kind === 'month' ? 'active' : ''}" role="tab" aria-selected="${kind === 'month'}" data-action="stats-kind" data-value="month">月</button>
    </div>
    <div class="period-nav">
      <button class="icon-plain" type="button" data-action="stats-prev" aria-label="上一个周期">${icon('chevronLeft', 22)}</button>
      <div class="period-label" aria-live="polite">${esc(periodLabel)}</div>
      <button class="icon-plain" type="button" data-action="stats-next" aria-label="下一个周期" ${canNext ? '' : 'disabled'}>${icon('chevronRight', 22)}</button>
    </div>
    <div class="overview-grid">
      <div class="stat-tile glass"><span class="stat-label">记录次数</span><span class="stat-value"><strong>${stats.totalCount}</strong><span>次</span></span></div>
      <div class="stat-tile glass"><span class="stat-label">记录天数</span><span class="stat-value"><strong>${stats.recordedDays}</strong><span>天</span></span></div>
      <div class="stat-tile glass"><span class="stat-label">日均次数</span><span class="stat-value"><strong>${D.formatAveragePerDay(stats.averagePerDay)}</strong><span>次/天</span></span></div>
    </div>
    ${body}`;
}

// ---------- 设置 ----------

function switchButton(checked, label) {
  return `<button class="switch" type="button" role="switch" aria-checked="${checked}" aria-label="${esc(label)}" data-action="toggle-reminder"></button>`;
}

function renderSettings() {
  const settings = store.settings;
  const hasRecords = store.records.length > 0;
  const reminder = settings.reminder;
  const timeText = `${pad2(reminder.hour)}:${pad2(reminder.minute)}`;
  const installCard = isStandalone() ? '' : `<section class="install-note">
    <strong>安装到主屏幕：</strong>请用 Safari 打开本页，点底部的「分享」→「添加到主屏幕」。首次加载需要联网，安装后即可离线使用。
  </section>`;
  return `${installCard}
    <div class="group-label">外观</div>
    <div class="list-card glass">
      <button class="list-row" type="button" data-action="open-theme">
        <span class="row-icon">${icon('palette', 19)}</span>
        <span class="row-main"><span class="row-title">主题</span><span class="row-desc">当前：${esc(D.THEME_LABELS[settings.themeMode] || '跟随系统')}</span></span>
        <span class="row-chevron">${icon('chevronRight', 18)}</span>
      </button>
    </div>

    <div class="group-label">每日提醒</div>
    <div class="list-card glass">
      <div class="list-row">
        <span class="row-icon">${icon('bell', 19)}</span>
        <span class="row-main"><span class="row-title">每日提醒</span><span class="row-desc">${reminder.enabled ? '已开启站内提醒' : '关闭中'}</span></span>
        ${switchButton(reminder.enabled, '每日提醒')}
      </div>
      <button class="list-row" type="button" data-action="open-reminder-time">
        <span class="row-icon">${icon('clock', 19)}</span>
        <span class="row-main"><span class="row-title">提醒时间</span><span class="row-desc">按设备本地时间</span></span>
        <span class="row-value">${timeText}</span>
      </button>
    </div>
    <p class="reminder-caption">iOS 主屏幕网页应用不能在离线时定时发送系统通知。这里的提醒会在设定时间之后首次打开应用时显示在首页；当天已经记录后不会再提醒。</p>

    <div class="group-label">数据</div>
    <div class="list-card glass">
      <button class="list-row" type="button" data-action="export-backup" ${hasRecords ? '' : 'disabled'}>
        <span class="row-icon">${icon('download', 19)}</span>
        <span class="row-main"><span class="row-title">导出备份</span><span class="row-desc">${hasRecords ? '生成 JSON 文件，由系统保存或分享' : '还没有可导出的记录'}</span></span>
        <span class="row-chevron">${icon('share', 18)}</span>
      </button>
      <button class="list-row" type="button" data-action="import-backup">
        <span class="row-icon">${icon('upload', 19)}</span>
        <span class="row-main"><span class="row-title">导入备份</span><span class="row-desc">从“文件”选择 JSON，合并或替换</span></span>
        <span class="row-chevron">${icon('chevronRight', 18)}</span>
      </button>
      <button class="list-row row-danger" type="button" data-action="clear-records" ${hasRecords ? '' : 'disabled'}>
        <span class="row-icon">${icon('trash', 19)}</span>
        <span class="row-main"><span class="row-title">清空所有记录</span><span class="row-desc">${hasRecords ? '不可撤销，建议先导出备份' : '当前没有记录'}</span></span>
        <span class="row-chevron">${icon('chevronRight', 18)}</span>
      </button>
    </div>

    <div class="group-label">关于</div>
    <div class="list-card glass">
      <div class="about-body">
        <div class="about-row"><span>版本</span><b>1.0.0</b></div>
        <div class="about-divider"></div>
        <div class="about-block">
          <h3>隐私说明</h3>
          <p>便记不联网、无账号、无云同步。你的记录只保存在这台设备的本地存储中。你可以随时导出备份或清空记录。</p>
        </div>
        <div class="about-divider"></div>
        <div class="about-block">
          <h3>医疗免责声明</h3>
          <p>本应用仅用于个人记录，不能替代医生的诊断和治疗建议。如出现持续不适、便血、黑便或体重明显下降等情况，请及时就医。</p>
        </div>
        <div class="about-divider"></div>
        <div class="about-block">
          <h3>备份互通</h3>
          <p>导出的 JSON 备份格式与 Android 原生版一致（schemaVersion 1），可以在两端之间导入导出。</p>
        </div>
      </div>
    </div>`;
}

function renderTab() {
  switch (state.tab) {
    case 'calendar': return renderCalendar();
    case 'stats': return renderStats();
    case 'settings': return renderSettings();
    default: return renderHome();
  }
}

// ---------- 记录编辑页 ----------

function bristolRow(type, selected, draft) {
  const info = D.BRISTOL_INFO[type];
  return `<button class="bristol-row ${selected ? 'selected' : ''}" type="button" role="radio" aria-checked="${selected}" data-action="editor-bristol" data-value="${type}">
    ${bristolGlyph(type)}
    <span class="bristol-copy"><span class="bristol-name">${type} 型 · ${esc(info.name)}</span><span class="bristol-desc">${esc(info.description)}</span></span>
    <span class="radio-check">${icon('check', 14)}</span>
  </button>`;
}

function renderEditor() {
  const ed = state.editor;
  const draft = ed.draft;
  const errors = ed.errors || {};
  const showNotice = draft.color === 'red' || draft.color === 'dark' || draft.symptoms.includes('blood');
  const dateValue = D.localDateKey(draft.occurredAt);
  const timeValue = D.formatClock(draft.occurredAt);
  const colorChips = D.COLORS.map((c) =>
    `<button class="chip ${draft.color === c.key ? 'selected' : ''}" type="button" aria-pressed="${draft.color === c.key}" data-action="editor-color" data-value="${c.key}"><span class="dot" style="background:${c.swatch}"></span>${esc(c.label)}</button>`).join('');
  const amountChips = D.AMOUNTS.map((a) =>
    `<button class="chip ${draft.amount === a.key ? 'selected' : ''}" type="button" aria-pressed="${draft.amount === a.key}" data-action="editor-amount" data-value="${a.key}">${esc(a.label)}</button>`).join('');
  const symptomChips = D.SYMPTOMS.map((s) =>
    `<button class="chip ${draft.symptoms.includes(s.key) ? 'selected' : ''}" type="button" aria-pressed="${draft.symptoms.includes(s.key)}" data-action="editor-symptom" data-value="${s.key}">${esc(s.label)}</button>`).join('');

  return `<div class="editor">
    <header class="editor-header">
      <span class="editor-grabber" aria-hidden="true"></span>
      <button class="text-btn" type="button" data-action="editor-close">取消</button>
      <span class="editor-heading">${ed.id ? '编辑记录' : '新增记录'}</span>
      <button class="text-btn strong" type="button" data-action="editor-save">保存</button>
    </header>
    <div class="editor-scroll" id="editorScroll">
      <div class="editor-body">
        <p class="editor-caption">记录只保存在这台设备。带 * 的分型为必选项。</p>

        <section class="form-section">
          <div class="form-card glass">
            <div class="datetime-grid">
              <label class="field"><span class="field-label">日期</span><input class="native-input" type="date" data-field="date" value="${dateValue}" aria-label="记录日期"></label>
              <label class="field"><span class="field-label">时间</span><input class="native-input" type="time" data-field="time" value="${timeValue}" step="60" aria-label="记录时间"></label>
            </div>
          </div>
          ${errors.occurredAt ? `<p class="error-text">${esc(errors.occurredAt)}</p>` : ''}
        </section>

        <section class="form-section">
          <div class="section-label"><span>布里斯托分型 *</span><span class="hint">单选</span></div>
          <div class="bristol-list" role="radiogroup" aria-label="布里斯托分型">
            ${[1, 2, 3, 4, 5, 6, 7].map((type) => bristolRow(type, draft.bristolType === type, draft)).join('')}
          </div>
          ${errors.bristolType ? `<p class="error-text">${esc(errors.bristolType)}</p>` : ''}
          <p class="bristol-note">${esc(D.BRISTOL_NOTE)}</p>
        </section>

        <section class="form-section">
          <div class="section-label"><span>颜色</span></div>
          <div class="chip-row" role="radiogroup" aria-label="颜色">${colorChips}</div>
        </section>

        <section class="form-section">
          <div class="section-label"><span>量</span></div>
          <div class="chip-row" role="radiogroup" aria-label="量">${amountChips}</div>
        </section>

        <section class="form-section">
          <div class="section-label"><span>症状</span><span class="hint">可多选</span></div>
          <div class="chip-row" role="group" aria-label="症状">${symptomChips}</div>
          ${showNotice ? `<div class="notice" role="note">${icon('info', 17)}<span>${esc(D.RED_FLAG_NOTICE)}</span></div>` : ''}
        </section>

        <section class="form-section">
          <div class="section-label"><span>备注</span><span class="hint">选填</span></div>
          <div class="form-card glass" style="padding:10px">
            <textarea id="noteInput" class="note-field" data-field="note" maxlength="${D.MAX_NOTE_LENGTH}" placeholder="例如：饭后、饮水情况等" aria-label="备注，选填">${esc(draft.note)}</textarea>
            <div class="note-meta"><span class="error-text" id="noteError"></span><span class="note-counter" id="noteCounter">${draft.note.length}/${D.MAX_NOTE_LENGTH}</span></div>
          </div>
          ${errors.note ? `<p class="error-text" id="noteErrorText">${esc(errors.note)}</p>` : ''}
        </section>

        ${ed.id ? `<div class="delete-zone"><button class="glass-btn danger" type="button" data-action="editor-delete">${icon('trash', 18)} 删除这条记录</button></div>` : ''}
      </div>
    </div>
  </div>`;
}

// ---------- 覆盖层 ----------

function renderOverlay() {
  let html = '';
  const sheet = state.sheet;
  if (sheet) {
    let inner = '';
    if (sheet.type === 'theme') {
      const options = D.THEME_MODES.map((mode) => `<button class="sheet-option ${store.settings.themeMode === mode.key ? 'active' : ''}" type="button" data-action="pick-theme" data-value="${mode.key}">${esc(mode.label)}${store.settings.themeMode === mode.key ? `<span class="option-check">${icon('check', 18)}</span>` : ''}</button>`).join('');
      inner = `<div class="sheet-head"><h2>主题</h2><p>选择便记的外观</p></div>
        <div class="sheet-options">${options}</div>
        <button class="sheet-cancel" type="button" data-action="close-sheet">取消</button>`;
    } else if (sheet.type === 'import') {
      inner = `<div class="sheet-head"><h2>导入备份</h2><p>备份中有 ${sheet.records.length} 条记录。\n合并：保留现有记录，只新增或更新备份中的记录。\n替换：用备份覆盖当前全部记录。</p></div>
        <div class="sheet-options">
          <button class="sheet-option" type="button" data-action="import-merge">合并导入<span class="option-check">${icon('chevronRight', 18)}</span></button>
          <button class="sheet-option destructive" type="button" data-action="import-replace">替换全部<span class="option-check">${icon('chevronRight', 18)}</span></button>
        </div>
        <button class="sheet-cancel" type="button" data-action="close-sheet">取消</button>`;
    } else if (sheet.type === 'time') {
      const value = `${pad2(store.settings.reminder.hour)}:${pad2(store.settings.reminder.minute)}`;
      inner = `<div class="sheet-head"><h2>提醒时间</h2><p>到时后首次打开应用时会在首页提示</p></div>
        <div class="time-sheet-body">
          <input class="time-native" id="reminder-time-input" type="time" value="${value}" step="60" aria-label="提醒时间">
          <button class="glass-btn primary block" type="button" data-action="save-reminder-time">${icon('check', 18)} 保存时间</button>
        </div>
        <button class="sheet-cancel" type="button" data-action="close-sheet">取消</button>`;
    }
    html += `<div class="backdrop" data-action="backdrop"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(sheet.type === 'theme' ? '主题' : sheet.type === 'import' ? '导入备份' : '提醒时间')}"><div class="sheet-handle" aria-hidden="true"></div>${inner}</div></div>`;
  }
  const confirm = state.confirm;
  if (confirm) {
    const hasCancel = Boolean(confirm.cancelLabel);
    html += `<div class="backdrop center" data-action="backdrop"><div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title" aria-describedby="dialog-message">
      <h2 id="dialog-title">${esc(confirm.title)}</h2>
      <p id="dialog-message">${esc(confirm.message)}</p>
      <div class="dialog-actions ${hasCancel ? '' : 'single'}">
        ${hasCancel ? `<button class="dialog-btn" type="button" data-action="confirm-no">${esc(confirm.cancelLabel)}</button>` : ''}
        <button class="dialog-btn confirm ${confirm.destructive ? 'destructive' : ''}" type="button" data-action="confirm-yes">${esc(confirm.confirmLabel || '确定')}</button>
      </div>
    </div></div>`;
  }
  return html ? `<div class="overlay-root">${html}</div>` : '';
}

function renderShell(animatePage) {
  const tab = state.tab;
  const titleMap = { home: '便记', calendar: '日历', stats: '统计', settings: '设置' };
  const kickerMap = { home: '离线 · 仅本机', calendar: '月历回顾', stats: '周 / 月', settings: '本机数据' };
  let action = '';
  if (tab === 'home') {
    action = `<button class="round-btn accent" type="button" data-action="new-record" aria-label="记录一次">${icon('plus', 24)}</button>`;
  } else if (tab === 'calendar') {
    action = `<button class="round-btn accent" type="button" data-action="new-record-calendar" aria-label="为选中的日期新增记录">${icon('plus', 24)}</button>`;
  }
  const tabs = [
    ['home', '首页', 'home'], ['calendar', '日历', 'calendar'], ['stats', '统计', 'chart'], ['settings', '设置', 'settings'],
  ].map(([key, label, iconName]) => {
    const active = state.tab === key;
    return `<button class="tab ${active ? 'active' : ''}" type="button" role="tab" aria-selected="${active}" ${active ? 'aria-current="page"' : ''} data-action="tab" data-tab="${key}">
      <span class="tab-icon">${icon(iconName, 23)}</span><span class="tab-label">${label}</span>
    </button>`;
  }).join('');
  return `<div class="shell">
    <header class="topbar bar-glass">
      <div class="topbar-inner">
        <div class="title-block"><span class="topbar-kicker">${kickerMap[tab]}</span><h1 class="large-title">${titleMap[tab]}</h1></div>
        ${action}
      </div>
    </header>
    <main class="main" id="main"><div class="page ${animatePage ? 'tab-enter' : ''}" data-page="${tab}">${renderTab()}</div></main>
    <nav class="tabbar" aria-label="主导航" role="tablist">${tabs}</nav>
  </div>`;
}

// ---------- 渲染主入口 ----------

function render() {
  const mainEl = document.getElementById('main');
  const editorEl = document.getElementById('editorScroll');
  const prevMainScroll = mainEl ? mainEl.scrollTop : lastMainScroll;
  const prevEditorScroll = editorEl ? editorEl.scrollTop : 0;
  const previousTab = renderedTab;
  const previousWasEditor = wasEditor;
  applyTheme();

  if (state.editor) {
    lastMainScroll = prevMainScroll;
    appEl.innerHTML = renderEditor() + renderOverlay();
  } else {
    const animatePage = !previousWasEditor && (previousTab === null || previousTab !== state.tab);
    appEl.innerHTML = renderShell(animatePage) + renderOverlay();
  }
  renderedTab = state.tab;
  wasEditor = Boolean(state.editor);

  if (state.editor) {
    const nextEditor = document.getElementById('editorScroll');
    if (nextEditor) nextEditor.scrollTop = previousWasEditor ? prevEditorScroll : 0;
  } else {
    const nextMain = document.getElementById('main');
    if (nextMain) {
      if (previousTab !== null && previousTab !== state.tab) nextMain.scrollTop = 0;
      else nextMain.scrollTop = prevMainScroll;
      lastMainScroll = nextMain.scrollTop;
    }
  }

  if (state.sheet || state.confirm) {
    window.requestAnimationFrame(() => {
      const overlay = appEl.querySelector('.overlay-root');
      if (overlay) overlay.querySelector('button')?.focus({ preventScroll: true });
    });
  }
}

function animateEditorIn() {
  if (reducedMotion.matches) return;
  const editor = appEl.querySelector('.editor');
  if (editor && typeof editor.animate === 'function') {
    editor.animate(
      [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }],
      { duration: 440, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }
}

// ---------- 编辑器逻辑 ----------

function makerDraftFromRecord(record) {
  return {
    occurredAt: record.occurredAt,
    bristolType: record.bristolType,
    color: record.color,
    amount: record.amount,
    symptoms: [...record.symptoms],
    note: record.note,
  };
}

function openNewEditor(dateKey = null) {
  const now = nowMs();
  let occurredAt = now;
  if (dateKey) {
    const parsed = D.parseLocalDateKey(dateKey);
    if (parsed !== null) {
      const selected = new Date(parsed);
      const current = new Date(now);
      const candidate = new Date(
        selected.getFullYear(), selected.getMonth(), selected.getDate(),
        current.getHours(), current.getMinutes(), 0, 0,
      ).getTime();
      occurredAt = candidate <= now + D.MAX_FUTURE_SKEW_MS ? candidate : now;
    }
  }
  const draft = { occurredAt, bristolType: null, color: 'brown', amount: 'medium', symptoms: [], note: '' };
  state.editor = { id: null, draft, errors: {}, initialSnapshot: snapshotDraft(draft) };
  state.sheet = null;
  state.confirm = null;
  render();
  animateEditorIn();
}

function openEditEditor(id) {
  const record = store.records.find((r) => r.id === id);
  if (!record) {
    showToast('记录不存在');
    return;
  }
  const draft = makerDraftFromRecord(record);
  state.editor = { id: record.id, draft, errors: {}, initialSnapshot: snapshotDraft(draft) };
  state.sheet = null;
  state.confirm = null;
  render();
  animateEditorIn();
}

function closeEditor() {
  state.editor = null;
  state.confirm = null;
  state.sheet = null;
  render();
}

function requestCloseEditor() {
  if (!hasUnsavedChanges()) {
    closeEditor();
    return;
  }
  openConfirm({
    title: '放弃未保存的修改？',
    message: '当前填写的内容将不会保存。',
    confirmLabel: '放弃',
    cancelLabel: '继续编辑',
    destructive: true,
    onConfirm: closeEditor,
  });
}

function validateEditor() {
  const ed = state.editor;
  const now = nowMs();
  const errors = D.validateRecordForm(ed.draft, now);
  ed.errors = errors;
  return !D.hasErrors(errors);
}

function saveEditor() {
  if (!state.editor) return;
  if (!validateEditor()) {
    const errors = state.editor.errors;
    render();
    window.requestAnimationFrame(() => {
      const scroll = document.getElementById('editorScroll');
      if (!scroll) return;
      if (errors.occurredAt) scroll.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      else if (errors.bristolType) document.querySelector('.bristol-list')?.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      else if (errors.note) document.getElementById('noteInput')?.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
    return;
  }
  const ed = state.editor;
  try {
    if (ed.id) store.updateRecord(ed.id, ed.draft);
    else store.addRecord(ed.draft);
    state.editor = null;
    state.confirm = null;
    state.sheet = null;
    showToast('已保存');
    render();
  } catch (error) {
    showToast('保存失败，请重试');
  }
}

function requestDeleteEditor() {
  const ed = state.editor;
  if (!ed || !ed.id) return;
  const id = ed.id;
  openConfirm({
    title: '删除这条记录？',
    message: '删除后不可恢复。',
    confirmLabel: '删除',
    cancelLabel: '取消',
    destructive: true,
    onConfirm: () => {
      try {
        store.deleteRecord(id);
        state.editor = null;
        state.confirm = null;
        showToast('已删除');
        render();
      } catch (error) {
        state.confirm = null;
        showToast('删除失败，请重试');
        render();
      }
    },
  });
}

function mergeEditorDate(currentTs, value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(year, month - 1, day);
  if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) return null;
  const current = new Date(currentTs);
  return new Date(year, month - 1, day, current.getHours(), current.getMinutes(), 0, 0).getTime();
}

function mergeEditorTime(currentTs, value) {
  const match = /^(\d{2}):(\d{2})$/.exec(value || '');
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  const current = new Date(currentTs);
  return new Date(current.getFullYear(), current.getMonth(), current.getDate(), hour, minute, 0, 0).getTime();
}

// ---------- 确认框、工作表与系统交互 ----------

function openConfirm(options) {
  state.confirm = {
    title: options.title,
    message: options.message,
    confirmLabel: options.confirmLabel || '确定',
    cancelLabel: options.cancelLabel === null ? null : (options.cancelLabel || '取消'),
    destructive: Boolean(options.destructive),
    onConfirm: options.onConfirm || null,
  };
  render();
}

function resolveConfirm(accepted) {
  const confirm = state.confirm;
  state.confirm = null;
  if (accepted && confirm?.onConfirm) {
    try {
      confirm.onConfirm();
    } catch (error) {
      showToast('操作失败，请重试');
      render();
    }
  } else {
    render();
  }
}

function closeTopOverlay() {
  if (state.confirm) {
    resolveConfirm(false);
    return;
  }
  if (state.sheet) {
    state.sheet = null;
    render();
  }
}

function exportBackup() {
  if (store.records.length === 0) {
    showToast('没有可导出的记录');
    return;
  }
  try {
    const now = nowMs();
    const json = D.serializeBackup(store.records, now);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = D.makeBackupFilename(now);
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    showToast('已生成备份文件');
  } catch (error) {
    showToast('导出失败，请重试');
  }
}

function pickImportFile() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json,text/plain';
  input.style.position = 'fixed';
  input.style.left = '-9999px';
  input.style.opacity = '0';
  input.setAttribute('aria-hidden', 'true');
  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    input.remove();
    if (!file) return;
    try {
      if (file.size > D.MAX_BACKUP_BYTES) {
        showToast('备份文件不能超过 5 MB');
        return;
      }
      const text = await file.text();
      if (new Blob([text]).size > D.MAX_BACKUP_BYTES) {
        showToast('备份文件不能超过 5 MB');
        return;
      }
      const parsed = D.parseBackup(text);
      if (!parsed.ok) {
        showToast(parsed.reason);
        return;
      }
      state.sheet = { type: 'import', records: parsed.records };
      render();
    } catch (error) {
      showToast('读取备份失败');
    }
  });
  document.body.appendChild(input);
  input.click();
}

function clearRecordsRequest() {
  if (store.records.length === 0) return;
  openConfirm({
    title: '清空所有记录？',
    message: `将删除全部 ${store.records.length} 条记录，且不可恢复。建议先导出备份；主题和提醒设置会保留。`,
    confirmLabel: '清空',
    cancelLabel: '取消',
    destructive: true,
    onConfirm: () => {
      try {
        store.clearRecords();
        state.confirm = null;
        showToast('已清空所有记录');
        render();
      } catch (error) {
        state.confirm = null;
        showToast('清空失败，请重试');
        render();
      }
    },
  });
}

// ---------- 事件处理 ----------

function handleAction(action, target, event) {
  const now = nowMs();
  switch (action) {
    case 'tab': {
      const next = target.dataset.tab;
      if (!next || next === state.tab) return;
      state.tab = next;
      state.sheet = null;
      state.confirm = null;
      render();
      break;
    }
    case 'new-record':
      openNewEditor(null);
      break;
    case 'new-record-calendar':
      openNewEditor(state.calendarSelectedKey);
      break;
    case 'open-record':
      openEditEditor(target.dataset.id);
      break;
    case 'dismiss-reminder':
      store.dismissInAppReminder(now);
      state.reminderDismissedSession = true;
      render();
      break;
    case 'calendar-prev':
    case 'calendar-next': {
      const delta = action === 'calendar-prev' ? -1 : 1;
      const currentMonth = D.startOfLocalMonth(now);
      const targetMonth = D.startOfLocalMonth(D.shiftLocalMonths(state.calendarMonth, delta));
      if (targetMonth > currentMonth) break;
      const selectedTs = D.parseLocalDateKey(state.calendarSelectedKey) ?? now;
      const day = Math.min(new Date(selectedTs).getDate(), D.daysInLocalMonth(targetMonth));
      const nextDate = new Date(new Date(targetMonth).getFullYear(), new Date(targetMonth).getMonth(), day);
      state.calendarMonth = targetMonth;
      state.calendarSelectedKey = D.localDateKey(nextDate.getTime());
      render();
      break;
    }
    case 'calendar-today':
      state.calendarMonth = D.startOfLocalMonth(now);
      state.calendarSelectedKey = D.localDateKey(now);
      render();
      break;
    case 'calendar-select':
      if (target.dataset.key) {
        state.calendarSelectedKey = target.dataset.key;
        render();
      }
      break;
    case 'stats-kind': {
      const value = target.dataset.value;
      if (value !== 'week' && value !== 'month') return;
      state.statsKind = value;
      state.statsAnchor = D.getCurrentPeriodStart(value, now);
      state.statsSelectedKey = null;
      render();
      break;
    }
    case 'stats-prev':
      state.statsAnchor = D.getPreviousPeriodAnchor(state.statsKind, state.statsAnchor);
      state.statsSelectedKey = null;
      render();
      break;
    case 'stats-next':
      if (D.canGoToNextPeriod(state.statsKind, state.statsAnchor, now)) {
        state.statsAnchor = D.getNextPeriodAnchor(state.statsKind, state.statsAnchor);
        state.statsSelectedKey = null;
        render();
      }
      break;
    case 'select-bar':
      if (target.dataset.key) {
        state.statsSelectedKey = target.dataset.key;
        render();
      }
      break;
    case 'open-theme':
      state.sheet = { type: 'theme' };
      render();
      break;
    case 'pick-theme': {
      const mode = target.dataset.value;
      state.sheet = null;
      try {
        store.setThemeMode(mode);
        render();
      } catch (error) {
        render();
        showToast('主题保存失败，请重试');
      }
      break;
    }
    case 'toggle-reminder': {
      try {
        store.setReminderEnabled(!store.settings.reminder.enabled);
        render();
        showToast(store.settings.reminder.enabled ? '已开启站内提醒' : '已关闭提醒');
      } catch (error) {
        showToast('提醒设置失败，请重试');
      }
      break;
    }
    case 'open-reminder-time':
      state.sheet = { type: 'time' };
      render();
      break;
    case 'save-reminder-time': {
      const input = document.getElementById('reminder-time-input');
      const match = /^(\d{2}):(\d{2})$/.exec(input?.value || '');
      if (!match) {
        showToast('请选择提醒时间');
        return;
      }
      const hour = Number(match[1]);
      const minute = Number(match[2]);
      try {
        store.setReminderTime(hour, minute);
        state.sheet = null;
        render();
        showToast('提醒时间已更新');
      } catch (error) {
        showToast('提醒时间设置失败，请重试');
      }
      break;
    }
    case 'export-backup':
      exportBackup();
      break;
    case 'import-backup':
      pickImportFile();
      break;
    case 'import-merge': {
      const records = state.sheet?.records || [];
      state.sheet = null;
      try {
        const result = store.mergeImport(records);
        render();
        showToast(`新增 ${result.added} 条，更新 ${result.updated} 条，跳过 ${result.skipped} 条`);
      } catch (error) {
        render();
        showToast('导入失败，请重试');
      }
      break;
    }
    case 'import-replace': {
      const records = state.sheet?.records || [];
      state.sheet = null;
      if (records.length === 0) {
        render();
        showToast('备份中没有记录，无法替换');
        break;
      }
      openConfirm({
        title: '替换全部记录？',
        message: `将用备份中的 ${records.length} 条记录替换当前 ${store.records.length} 条记录，此操作不可撤销。`,
        confirmLabel: '替换',
        cancelLabel: '取消',
        destructive: true,
        onConfirm: () => {
          try {
            store.replaceImport(records);
            state.confirm = null;
            showToast(`已替换为 ${records.length} 条记录`);
            render();
          } catch (error) {
            state.confirm = null;
            showToast('导入失败，请重试');
            render();
          }
        },
      });
      break;
    }
    case 'clear-records':
      clearRecordsRequest();
      break;
    case 'close-sheet':
      state.sheet = null;
      render();
      break;
    case 'confirm-yes':
      resolveConfirm(true);
      break;
    case 'confirm-no':
      resolveConfirm(false);
      break;
    case 'backdrop':
      if (event.target !== target) return;
      closeTopOverlay();
      break;
    case 'editor-close':
      requestCloseEditor();
      break;
    case 'editor-save':
      saveEditor();
      break;
    case 'editor-delete':
      requestDeleteEditor();
      break;
    case 'editor-bristol': {
      if (!state.editor) return;
      const value = Number(target.dataset.value);
      if (value >= 1 && value <= 7) {
        state.editor.draft.bristolType = value;
        delete state.editor.errors.bristolType;
        render();
      }
      break;
    }
    case 'editor-color':
      if (!state.editor) return;
      if (D.COLOR_BY_KEY[target.dataset.value]) {
        state.editor.draft.color = target.dataset.value;
        render();
      }
      break;
    case 'editor-amount':
      if (!state.editor) return;
      if (D.AMOUNT_BY_KEY[target.dataset.value]) {
        state.editor.draft.amount = target.dataset.value;
        render();
      }
      break;
    case 'editor-symptom': {
      if (!state.editor) return;
      const key = target.dataset.value;
      if (!D.SYMPTOM_BY_KEY[key]) return;
      const selected = new Set(state.editor.draft.symptoms);
      if (selected.has(key)) selected.delete(key);
      else selected.add(key);
      state.editor.draft.symptoms = D.SYMPTOMS.filter((s) => selected.has(s.key)).map((s) => s.key);
      render();
      break;
    }
    default:
      break;
  }
}

function handleClick(event) {
  const target = event.target.closest?.('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  if (!action) return;
  handleAction(action, target, event);
}

function handleChange(event) {
  const target = event.target;
  if (!state.editor || !target?.dataset) return;
  const field = target.dataset.field;
  if (field === 'date') {
    const next = mergeEditorDate(state.editor.draft.occurredAt, target.value);
    if (next !== null) {
      state.editor.draft.occurredAt = next;
      if (state.editor.errors.occurredAt) {
        delete state.editor.errors.occurredAt;
        render();
      }
    }
  } else if (field === 'time') {
    const next = mergeEditorTime(state.editor.draft.occurredAt, target.value);
    if (next !== null) {
      state.editor.draft.occurredAt = next;
      if (state.editor.errors.occurredAt) {
        delete state.editor.errors.occurredAt;
        render();
      }
    }
  }
}

function handleInput(event) {
  const target = event.target;
  if (!state.editor || !target?.dataset) return;
  if (target.dataset.field === 'note') {
    state.editor.draft.note = target.value.slice(0, D.MAX_NOTE_LENGTH);
    if (target.value.length > D.MAX_NOTE_LENGTH) target.value = state.editor.draft.note;
    const counter = document.getElementById('noteCounter');
    if (counter) counter.textContent = `${state.editor.draft.note.length}/${D.MAX_NOTE_LENGTH}`;
    const noteError = document.getElementById('noteErrorText');
    if (noteError) noteError.textContent = '';
    if (state.editor.errors.note) delete state.editor.errors.note;
  }
}

function handleKeydown(event) {
  if (event.key !== 'Escape') return;
  if (state.confirm || state.sheet) {
    closeTopOverlay();
  } else if (state.editor) {
    requestCloseEditor();
  }
}

function bindEvents() {
  if (eventsBound) return;
  eventsBound = true;
  document.addEventListener('click', handleClick);
  document.addEventListener('change', handleChange);
  document.addEventListener('input', handleInput);
  document.addEventListener('keydown', handleKeydown);
  darkQuery.addEventListener?.('change', () => {
    applyTheme();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !state.editor) render();
  });
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

function init() {
  bindEvents();
  registerServiceWorker();
  render();
  window.requestAnimationFrame(() => {
    const boot = document.getElementById('boot');
    if (!boot) return;
    boot.classList.add('is-hidden');
    window.setTimeout(() => boot.remove(), 500);
  });
}

init();
