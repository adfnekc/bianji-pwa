// 便记 PWA 纯领域逻辑：不依赖 DOM 或存储，可在浏览器与 Node 测试中共用。

export const COLORS = [
  { key: 'brown', label: '棕色', swatch: '#8B5E3C' },
  { key: 'dark', label: '深棕或黑色', swatch: '#33261E' },
  { key: 'yellow', label: '黄色', swatch: '#C9A227' },
  { key: 'green', label: '绿色', swatch: '#5F7F4A' },
  { key: 'red', label: '红色', swatch: '#B23A3A' },
  { key: 'pale', label: '灰白色', swatch: '#D6D0C2' },
  { key: 'other', label: '其他', swatch: '#9E9E9E' },
];
export const COLOR_BY_KEY = Object.fromEntries(COLORS.map((c) => [c.key, c]));

export const AMOUNTS = [
  { key: 'small', label: '少量' },
  { key: 'medium', label: '中等' },
  { key: 'large', label: '较多' },
];
export const AMOUNT_BY_KEY = Object.fromEntries(AMOUNTS.map((a) => [a.key, a]));

export const SYMPTOMS = [
  { key: 'straining', label: '费力' },
  { key: 'urgency', label: '急迫' },
  { key: 'abdominal_pain', label: '腹痛' },
  { key: 'bloating', label: '腹胀' },
  { key: 'incomplete', label: '排不尽' },
  { key: 'mucus', label: '黏液' },
  { key: 'blood', label: '便血' },
];
export const SYMPTOM_BY_KEY = Object.fromEntries(SYMPTOMS.map((s) => [s.key, s]));

export const THEME_MODES = [
  { key: 'system', label: '跟随系统' },
  { key: 'light', label: '浅色' },
  { key: 'dark', label: '深色' },
];
export const THEME_LABELS = Object.fromEntries(THEME_MODES.map((t) => [t.key, t.label]));

export const BRISTOL_INFO = {
  1: { name: '硬球状', description: '一颗颗硬球，难以排出' },
  2: { name: '凹凸香肠状', description: '香肠状，表面凹凸不平' },
  3: { name: '裂痕香肠状', description: '香肠状，表面有裂痕' },
  4: { name: '光滑香肠状', description: '香肠或蛇状，光滑柔软' },
  5: { name: '柔软团块', description: '柔软团块，边缘清楚' },
  6: { name: '糊状', description: '蓬松糊状，边缘不清' },
  7: { name: '水样', description: '水样，无固体' },
};

export const BRISTOL_NOTE = '1–2 偏干硬，3–4 较常见，5–7 偏稀软。分型仅作记录参考，不构成医疗建议。';
export const RED_FLAG_NOTICE = '如反复出现红色或黑色，或伴有便血、持续腹痛等情况，建议及时咨询医生。';
export const MAX_NOTE_LENGTH = 500;
export const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000;
export const BACKUP_APP = 'bianji';
export const BACKUP_SCHEMA_VERSION = 1;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export const DEFAULT_SETTINGS = {
  themeMode: 'system',
  reminder: { enabled: false, hour: 21, minute: 0 },
};

// ---------- 本地日期 ----------

const pad2 = (n) => String(n).padStart(2, '0');

export function startOfLocalDay(ts) {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function addLocalDays(ts, days) {
  const d = new Date(ts);
  return new Date(
    d.getFullYear(), d.getMonth(), d.getDate() + days,
    d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds(),
  ).getTime();
}

export function nextLocalDayStart(ts) {
  return addLocalDays(startOfLocalDay(ts), 1);
}

export function localDateKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function localDaySerial(ts) {
  const d = new Date(ts);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

export function startOfLocalWeek(ts) {
  const d = new Date(ts);
  const offset = (d.getDay() + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - offset).getTime();
}

export function startOfLocalMonth(ts) {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}

export function shiftLocalMonths(ts, delta) {
  const d = new Date(ts);
  const targetYear = d.getFullYear();
  const targetMonth = d.getMonth() + delta;
  const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  const day = Math.min(d.getDate(), lastDay);
  return new Date(
    targetYear, targetMonth, day,
    d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds(),
  ).getTime();
}

export function daysInLocalMonth(monthAnchor) {
  const d = new Date(monthAnchor);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

export function parseLocalDateKey(key) {
  if (typeof key !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date.getTime();
}

export function getWeekdayMondayFirst(ts) {
  return (new Date(ts).getDay() + 6) % 7;
}

export function buildMonthGrid(monthAnchor) {
  const anchor = new Date(monthAnchor);
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const totalDays = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
  for (let day = 1; day <= totalDays; day += 1) {
    const timestamp = new Date(year, month, day).getTime();
    cells.push({ dateKey: localDateKey(timestamp), dayOfMonth: day, timestamp });
  }
  while (cells.length < 42) cells.push(null);
  const weeks = [];
  for (let row = 0; row < 6; row += 1) weeks.push(cells.slice(row * 7, row * 7 + 7));
  return weeks;
}

// ---------- 中文格式化 ----------

const WEEKDAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function formatClock(ts) {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatFullDateCN(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export function formatShortDateCN(ts, now) {
  const d = new Date(ts);
  const current = new Date(now);
  if (d.getFullYear() === current.getFullYear()) return `${d.getMonth() + 1}月${d.getDate()}日`;
  return formatFullDateCN(ts);
}

export function formatMonthLabel(monthStart) {
  const d = new Date(monthStart);
  return `${d.getFullYear()}年${d.getMonth() + 1}月`;
}

export function formatPeriodLabel(kind, start, endExclusive) {
  if (kind === 'month') return formatMonthLabel(start);
  const endDay = addLocalDays(endExclusive, -1);
  const s = new Date(start);
  const e = new Date(endDay);
  if (s.getFullYear() === e.getFullYear()) {
    return `${s.getFullYear()}年${s.getMonth() + 1}月${s.getDate()}日 – ${e.getMonth() + 1}月${e.getDate()}日`;
  }
  return `${formatFullDateCN(start)} – ${formatFullDateCN(endDay)}`;
}

export function formatDayHeaderCN(ts) {
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${WEEKDAY_NAMES[d.getDay()]}`;
}

export function formatRelativeLastRecord(ts, now) {
  const diff = now - ts;
  if (diff < 0) {
    return -diff <= MAX_FUTURE_SKEW_MS ? '刚刚' : `${formatShortDateCN(ts, now)} ${formatClock(ts)}`;
  }
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
  return `${formatShortDateCN(ts, now)} ${formatClock(ts)}`;
}

export function formatAveragePerDay(value) {
  return Number.isFinite(value) && value > 0 ? value.toFixed(1) : '0.0';
}

export function formatPercent(value) {
  return `${Math.round(value)}%`;
}

// ---------- 周期与统计 ----------

export function getPeriodRange(kind, anchor) {
  if (kind === 'week') {
    const start = startOfLocalWeek(anchor);
    return { start, endExclusive: addLocalDays(start, 7) };
  }
  const start = startOfLocalMonth(anchor);
  return { start, endExclusive: shiftLocalMonths(start, 1) };
}

export function getCurrentPeriodStart(kind, now) {
  return getPeriodRange(kind, now).start;
}

export function getPreviousPeriodAnchor(kind, anchor) {
  const { start } = getPeriodRange(kind, anchor);
  return kind === 'week' ? addLocalDays(start, -7) : shiftLocalMonths(start, -1);
}

export function getNextPeriodAnchor(kind, anchor) {
  const { start } = getPeriodRange(kind, anchor);
  return kind === 'week' ? addLocalDays(start, 7) : shiftLocalMonths(start, 1);
}

export function canGoToNextPeriod(kind, anchor, now) {
  return getPeriodRange(kind, anchor).start < getCurrentPeriodStart(kind, now);
}

export function getPeriodStats(records, kind, anchor, now) {
  const { start, endExclusive } = getPeriodRange(kind, anchor);
  const periodRecords = records.filter((r) => r.occurredAt >= start && r.occurredAt < endExclusive);
  const totalDays = localDaySerial(endExclusive) - localDaySerial(start);
  let elapsedDays = 0;
  if (start <= now) {
    if (endExclusive <= now) elapsedDays = totalDays;
    else elapsedDays = Math.min(totalDays, Math.max(0, localDaySerial(now) - localDaySerial(start) + 1));
  }
  const dayCounts = new Map();
  for (const record of periodRecords) {
    const key = localDateKey(record.occurredAt);
    dayCounts.set(key, (dayCounts.get(key) || 0) + 1);
  }
  const daily = [];
  for (let i = 0; i < totalDays; i += 1) {
    const ts = addLocalDays(start, i);
    const dateKey = localDateKey(ts);
    daily.push({
      dateKey,
      timestamp: ts,
      dayOfMonth: new Date(ts).getDate(),
      count: dayCounts.get(dateKey) || 0,
    });
  }
  const total = periodRecords.length;
  const typeDistribution = [1, 2, 3, 4, 5, 6, 7].map((type) => {
    const count = periodRecords.filter((r) => r.bristolType === type).length;
    return { type, count, percent: total > 0 ? Math.round((count * 100) / total) : 0 };
  });
  const symptomCounts = SYMPTOMS.map((symptom, index) => ({
    symptom: symptom.key,
    count: periodRecords.filter((r) => r.symptoms.includes(symptom.key)).length,
    index,
  }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count || a.index - b.index)
    .map(({ symptom, count }) => ({ symptom, count }));
  return {
    kind, start, endExclusive, totalCount: total, recordedDays: dayCounts.size,
    elapsedDays, averagePerDay: elapsedDays > 0 ? total / elapsedDays : 0,
    daily, typeDistribution, symptomCounts,
    maxDailyCount: daily.reduce((max, day) => Math.max(max, day.count), 0),
  };
}

export function compareNewestFirst(a, b) {
  if (a.occurredAt !== b.occurredAt) return b.occurredAt - a.occurredAt;
  if (a.createdAt !== b.createdAt) return b.createdAt - a.createdAt;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function newestFirst(records) {
  return [...records].sort(compareNewestFirst);
}

export function getHomeSummary(records, now) {
  const todayStart = startOfLocalDay(now);
  const tomorrowStart = nextLocalDayStart(now);
  const weekStart = startOfLocalWeek(now);
  let todayCount = 0;
  let weekCount = 0;
  for (const record of records) {
    if (record.occurredAt >= todayStart && record.occurredAt < tomorrowStart) todayCount += 1;
    if (record.occurredAt >= weekStart && record.occurredAt < tomorrowStart) weekCount += 1;
  }
  const sorted = newestFirst(records);
  return { todayCount, weekCount, lastRecord: sorted[0] || null, recent: sorted.slice(0, 5) };
}

// ---------- 表单校验 ----------

export function validateRecordForm(values, now) {
  const errors = {};
  if (typeof values.occurredAt !== 'number' || !Number.isFinite(values.occurredAt) || values.occurredAt > now + MAX_FUTURE_SKEW_MS) {
    errors.occurredAt = '记录时间不能晚于现在';
  }
  if (values.bristolType === null || values.bristolType === undefined) {
    errors.bristolType = '请选择分型';
  }
  if (typeof values.note !== 'string' || values.note.length > MAX_NOTE_LENGTH) {
    errors.note = '备注最多 500 个字';
  }
  return errors;
}

export function hasErrors(errors) {
  return Boolean(errors && (errors.occurredAt || errors.bristolType || errors.note));
}

// ---------- 备份 ----------

export function parseStoolRecord(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ok: false, reason: '记录格式不正确' };
  }
  const id = value.id;
  if (typeof id !== 'string' || id.length === 0 || id.length > 64) return { ok: false, reason: '记录 ID 无效' };
  const timestamps = ['occurredAt', 'createdAt', 'updatedAt'].map((key) => value[key]);
  if (!timestamps.every((v) => typeof v === 'number' && Number.isSafeInteger(v) && v > 0)) {
    return { ok: false, reason: '记录时间无效' };
  }
  const [occurredAt, createdAt, updatedAt] = timestamps;
  if (updatedAt < createdAt) return { ok: false, reason: '记录更新时间无效' };
  if (!Number.isInteger(value.bristolType) || value.bristolType < 1 || value.bristolType > 7) {
    return { ok: false, reason: '分型无效' };
  }
  if (!COLOR_BY_KEY[value.color]) return { ok: false, reason: '颜色无效' };
  if (!AMOUNT_BY_KEY[value.amount]) return { ok: false, reason: '量无效' };
  if (!Array.isArray(value.symptoms) || !value.symptoms.every((s) => typeof s === 'string' && SYMPTOM_BY_KEY[s])) {
    return { ok: false, reason: '症状无效' };
  }
  if (new Set(value.symptoms).size !== value.symptoms.length) return { ok: false, reason: '症状重复' };
  if (typeof value.note !== 'string' || value.note.length > MAX_NOTE_LENGTH) {
    return { ok: false, reason: '备注无效' };
  }
  return {
    ok: true,
    record: {
      id, occurredAt, bristolType: value.bristolType, color: value.color, amount: value.amount,
      symptoms: [...value.symptoms], note: value.note, createdAt, updatedAt,
    },
  };
}

export function serializeBackup(records, now) {
  const sorted = [...records]
    .sort((a, b) => a.occurredAt - b.occurredAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((r) => ({ ...r, symptoms: [...r.symptoms] }));
  return JSON.stringify({
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date(now).toISOString(),
    records: sorted,
  }, null, 2);
}

export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: '文件不是有效的 JSON' };
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, reason: '这不是便记支持的备份文件' };
  }
  if (data.app !== BACKUP_APP || typeof data.schemaVersion !== 'number') {
    return { ok: false, reason: '这不是便记支持的备份文件' };
  }
  if (data.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, reason: '备份版本不受支持' };
  }
  if (!Array.isArray(data.records)) return { ok: false, reason: '备份文件缺少记录列表' };
  const ids = new Set();
  const records = [];
  for (const item of data.records) {
    const parsed = parseStoolRecord(item);
    if (!parsed.ok) return { ok: false, reason: '备份文件中包含无效的记录' };
    if (ids.has(parsed.record.id)) return { ok: false, reason: '备份文件中存在重复的记录' };
    ids.add(parsed.record.id);
    records.push(parsed.record);
  }
  return { ok: true, records };
}

export function mergeBackupRecords(existing, incoming) {
  const byId = new Map();
  for (const record of existing) byId.set(record.id, { ...record, symptoms: [...record.symptoms] });
  let added = 0;
  let updated = 0;
  let skipped = 0;
  for (const record of incoming) {
    const current = byId.get(record.id);
    if (!current) {
      byId.set(record.id, { ...record, symptoms: [...record.symptoms] });
      added += 1;
    } else if (record.updatedAt > current.updatedAt) {
      byId.set(record.id, { ...record, symptoms: [...record.symptoms] });
      updated += 1;
    } else {
      skipped += 1;
    }
  }
  const records = [...byId.values()].sort((a, b) =>
    b.occurredAt - a.occurredAt || b.updatedAt - a.updatedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  return { records, added, updated, skipped };
}

export function makeBackupFilename(now) {
  const d = new Date(now);
  return `bianji-backup-${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}.json`;
}
