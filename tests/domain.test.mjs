import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRISTOL_INFO, RED_FLAG_NOTICE, buildMonthGrid, canGoToNextPeriod, formatAveragePerDay,
  formatClock, formatDayHeaderCN, formatMonthLabel, formatPeriodLabel,
  formatRelativeLastRecord, formatShortDateCN, getCurrentPeriodStart, getHomeSummary,
  getNextPeriodAnchor, getPeriodRange, getPeriodStats, getPreviousPeriodAnchor,
  localDateKey, makeBackupFilename, mergeBackupRecords, nextLocalDayStart,
  parseBackup, parseLocalDateKey, parseStoolRecord, serializeBackup, shiftLocalMonths,
  startOfLocalDay, startOfLocalWeek, validateRecordForm,
} from '../domain.js';

const localTs = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();

function makeRecord(overrides = {}) {
  const occurredAt = overrides.occurredAt ?? localTs(2026, 12, 16, 8);
  return {
    id: 'r1', occurredAt, bristolType: 4, color: 'brown', amount: 'medium',
    symptoms: [], note: '', createdAt: occurredAt, updatedAt: occurredAt, ...overrides,
  };
}

test('catalog contains seven bristol types and safety copy', () => {
  assert.deepEqual(Object.keys(BRISTOL_INFO), ['1', '2', '3', '4', '5', '6', '7']);
  assert.equal(BRISTOL_INFO[4].name, '光滑香肠状');
  assert.match(RED_FLAG_NOTICE, /建议及时咨询医生/);
});

test('local dates, week start on Monday and month grid', () => {
  const wed = localTs(2026, 12, 16, 10, 30);
  assert.equal(startOfLocalDay(wed), localTs(2026, 12, 16));
  assert.equal(nextLocalDayStart(wed), localTs(2026, 12, 17));
  assert.equal(localDateKey(wed), '2026-12-16');
  assert.equal(startOfLocalWeek(wed), localTs(2026, 12, 14));
  assert.equal(startOfLocalWeek(localTs(2026, 12, 21)), localTs(2026, 12, 21));
  assert.equal(shiftLocalMonths(localTs(2026, 1, 31), 1), localTs(2026, 2, 28));
  assert.equal(shiftLocalMonths(localTs(2028, 1, 31), 1), localTs(2028, 2, 29));
  assert.equal(parseLocalDateKey('2026-02-30'), null);
  assert.equal(parseLocalDateKey('2026-12-16'), localTs(2026, 12, 16));
  const grid = buildMonthGrid(localTs(2026, 2, 15));
  assert.equal(grid.length, 6);
  assert.ok(grid.every((week) => week.length === 7));
  assert.equal(grid[0][0], null);
  assert.equal(grid[0][6].dateKey, '2026-02-01');
  assert.equal(grid.flat().filter(Boolean).length, 28);
  assert.equal(buildMonthGrid(localTs(2028, 2, 1)).flat().filter(Boolean).length, 29);
});

test('Chinese formatting follows the documented rules', () => {
  const now = localTs(2026, 12, 16, 10);
  assert.equal(formatClock(localTs(2026, 12, 16, 7, 5)), '07:05');
  assert.equal(formatShortDateCN(localTs(2026, 12, 15, 8), now), '12月15日');
  assert.equal(formatShortDateCN(localTs(2025, 12, 15, 8), now), '2025年12月15日');
  assert.equal(formatMonthLabel(localTs(2026, 12, 1)), '2026年12月');
  assert.equal(formatDayHeaderCN(localTs(2026, 12, 16)), '12月16日 周三');
  const week = getPeriodRange('week', now);
  assert.equal(formatPeriodLabel('week', week.start, week.endExclusive), '2026年12月14日 – 12月20日');
  const cross = getPeriodRange('week', localTs(2027, 1, 1));
  assert.equal(formatPeriodLabel('week', cross.start, cross.endExclusive), '2026年12月28日 – 2027年1月3日');
  assert.equal(formatRelativeLastRecord(now + 60000, now), '刚刚');
  assert.equal(formatRelativeLastRecord(now - 3 * 3600000, now), '3 小时前');
  assert.equal(formatRelativeLastRecord(localTs(2026, 12, 15, 8), now), '12月15日 08:00');
  assert.equal(formatAveragePerDay(4 / 3), '1.3');
  assert.equal(formatAveragePerDay(0), '0.0');
  assert.equal(makeBackupFilename(localTs(2026, 12, 16, 9, 5)), 'bianji-backup-20261216-0905.json');
});

test('form validation covers time, type and note', () => {
  const now = localTs(2026, 12, 16, 10);
  const base = { occurredAt: now, bristolType: 4, color: 'brown', amount: 'medium', symptoms: [], note: '' };
  assert.deepEqual(validateRecordForm(base, now), {});
  assert.equal(validateRecordForm({ ...base, bristolType: null }, now).bristolType, '请选择分型');
  assert.equal(validateRecordForm({ ...base, occurredAt: now + 4 * 60000 }, now).occurredAt, undefined);
  assert.equal(validateRecordForm({ ...base, occurredAt: now + 6 * 60000 }, now).occurredAt, '记录时间不能晚于现在');
  assert.equal(validateRecordForm({ ...base, note: 'a'.repeat(501) }, now).note, '备注最多 500 个字');
  assert.equal(validateRecordForm({ ...base, note: 'a'.repeat(500) }, now).note, undefined);
});

test('week stats use Monday start, elapsed days and fixed tie ordering', () => {
  const now = localTs(2026, 12, 16, 10);
  const records = [
    makeRecord({ id: 'prev', occurredAt: localTs(2026, 12, 13, 23, 59) }),
    makeRecord({ id: 'mon', occurredAt: localTs(2026, 12, 14), bristolType: 4, symptoms: ['straining'] }),
    makeRecord({ id: 'wed1', occurredAt: localTs(2026, 12, 16, 7), bristolType: 7, symptoms: ['straining', 'blood'] }),
    makeRecord({ id: 'wed2', occurredAt: localTs(2026, 12, 16, 8, 30), bristolType: 4, symptoms: ['urgency', 'blood'] }),
    makeRecord({ id: 'sun', occurredAt: localTs(2026, 12, 20, 23, 59) }),
    makeRecord({ id: 'next', occurredAt: localTs(2026, 12, 21) }),
  ];
  const stats = getPeriodStats(records, 'week', now, now);
  assert.equal(stats.totalCount, 4);
  assert.equal(stats.recordedDays, 3);
  assert.equal(stats.elapsedDays, 3);
  assert.ok(Math.abs(stats.averagePerDay - 4 / 3) < 1e-9);
  assert.deepEqual(stats.daily.map((d) => d.count), [1, 0, 2, 0, 0, 0, 1]);
  assert.equal(stats.daily[0].dateKey, '2026-12-14');
  assert.equal(stats.maxDailyCount, 2);
  assert.deepEqual(stats.typeDistribution.find((r) => r.type === 4), { type: 4, count: 3, percent: 75 });
  assert.deepEqual(stats.typeDistribution.find((r) => r.type === 1), { type: 1, count: 0, percent: 0 });
  assert.deepEqual(stats.symptomCounts, [
    { symptom: 'straining', count: 2 }, { symptom: 'blood', count: 2 }, { symptom: 'urgency', count: 1 },
  ]);
});

test('period navigation and monthly denominators', () => {
  const now = localTs(2026, 12, 16, 10);
  assert.equal(canGoToNextPeriod('week', now, now), false);
  assert.equal(canGoToNextPeriod('month', now, now), false);
  const prevWeek = getPreviousPeriodAnchor('week', now);
  assert.equal(prevWeek, localTs(2026, 12, 7));
  assert.equal(canGoToNextPeriod('week', prevWeek, now), true);
  assert.equal(getNextPeriodAnchor('week', prevWeek), localTs(2026, 12, 14));
  const prevMonth = getPreviousPeriodAnchor('month', now);
  assert.equal(prevMonth, localTs(2026, 11, 1));
  assert.equal(getNextPeriodAnchor('month', prevMonth), localTs(2026, 12, 1));
  assert.equal(getCurrentPeriodStart('month', now), localTs(2026, 12, 1));
  const current = getPeriodStats([makeRecord({ occurredAt: localTs(2026, 12, 1) })], 'month', now, now);
  assert.equal(current.daily.length, 31);
  assert.equal(current.elapsedDays, 16);
  const past = getPeriodStats(
    [makeRecord({ occurredAt: localTs(2026, 12, 1) }), makeRecord({ occurredAt: localTs(2026, 12, 31) })],
    'month', localTs(2026, 12, 1), localTs(2027, 1, 15),
  );
  assert.equal(past.elapsedDays, 31);
  assert.ok(Math.abs(past.averagePerDay - 2 / 31) < 1e-9);
  const empty = getPeriodStats([], 'week', now, now);
  assert.equal(empty.totalCount, 0);
  assert.equal(empty.averagePerDay, 0);
  assert.ok(empty.typeDistribution.every((row) => row.percent === 0));
});

test('home summary counts and selects latest five', () => {
  const now = localTs(2026, 12, 16, 10);
  const records = [
    makeRecord({ id: 'today2', occurredAt: localTs(2026, 12, 16, 9) }),
    makeRecord({ id: 'today1', occurredAt: localTs(2026, 12, 16, 7) }),
    makeRecord({ id: 'yesterday', occurredAt: localTs(2026, 12, 15, 8) }),
    makeRecord({ id: 'monday', occurredAt: localTs(2026, 12, 14, 8) }),
    makeRecord({ id: 'lastweek', occurredAt: localTs(2026, 12, 13, 8) }),
    makeRecord({ id: 'older', occurredAt: localTs(2026, 12, 12, 8) }),
  ];
  const summary = getHomeSummary(records, now);
  assert.equal(summary.todayCount, 2);
  assert.equal(summary.weekCount, 4);
  assert.deepEqual(summary.recent.map((r) => r.id), ['today2', 'today1', 'yesterday', 'monday', 'lastweek']);
  assert.equal(summary.lastRecord.id, 'today2');
});

test('backup parsing, error reasons, merge rules and schema validation', () => {
  const now = localTs(2026, 12, 16, 10);
  const records = [
    makeRecord({ id: 'c', occurredAt: localTs(2026, 12, 16, 9), symptoms: ['blood'] }),
    makeRecord({ id: 'a', occurredAt: localTs(2026, 12, 15, 8) }),
    makeRecord({ id: 'b', occurredAt: localTs(2026, 12, 16, 9) }),
  ];
  const parsed = parseBackup(serializeBackup(records, now));
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.records.map((r) => r.id), ['a', 'b', 'c']);
  assert.deepEqual(parseBackup(serializeBackup([], now)), { ok: true, records: [] });
  assert.deepEqual(parseBackup('not json'), { ok: false, reason: '文件不是有效的 JSON' });
  assert.deepEqual(parseBackup('[]'), { ok: false, reason: '这不是便记支持的备份文件' });
  assert.deepEqual(parseBackup('{"app":"other","schemaVersion":1,"records":[]}'), { ok: false, reason: '这不是便记支持的备份文件' });
  assert.deepEqual(parseBackup('{"app":"bianji","records":[]}'), { ok: false, reason: '这不是便记支持的备份文件' });
  assert.deepEqual(parseBackup('{"app":"bianji","schemaVersion":2,"records":[]}'), { ok: false, reason: '备份版本不受支持' });
  assert.deepEqual(parseBackup('{"app":"bianji","schemaVersion":1}'), { ok: false, reason: '备份文件缺少记录列表' });
  const dup = { app: 'bianji', schemaVersion: 1, records: [makeRecord({ id: 'x' }), makeRecord({ id: 'x', occurredAt: localTs(2026, 12, 15) })] };
  assert.deepEqual(parseBackup(JSON.stringify(dup)), { ok: false, reason: '备份文件中存在重复的记录' });
  assert.deepEqual(parseBackup(JSON.stringify({ app: 'bianji', schemaVersion: 1, records: [makeRecord({ id: 'ok' }), { id: 'bad' }] })), { ok: false, reason: '备份文件中包含无效的记录' });
  assert.equal(parseBackup(JSON.stringify({ app: 'bianji', schemaVersion: 1, records: [{ ...makeRecord({ id: 'x' }), extra: 1 }] })).ok, true);
  assert.equal(parseStoolRecord(makeRecord({ color: 'purple' })).ok, false);
  assert.equal(parseStoolRecord(makeRecord({ symptoms: ['blood', 'blood'] })).ok, false);

  const existing = [
    makeRecord({ id: 'a', occurredAt: localTs(2026, 12, 14), updatedAt: 100, createdAt: 50 }),
    makeRecord({ id: 'b', occurredAt: localTs(2026, 12, 15), updatedAt: 300, createdAt: 50 }),
  ];
  const incoming = [
    makeRecord({ id: 'a', occurredAt: localTs(2026, 12, 14, 9), updatedAt: 200, createdAt: 50, note: 'newer' }),
    makeRecord({ id: 'b', occurredAt: localTs(2026, 12, 15), updatedAt: 200, createdAt: 50, note: 'older' }),
    makeRecord({ id: 'b', occurredAt: localTs(2026, 12, 15), updatedAt: 300, createdAt: 50 }),
    makeRecord({ id: 'c', occurredAt: localTs(2026, 12, 16), updatedAt: 100, createdAt: 100 }),
  ];
  const merged = mergeBackupRecords(existing, incoming);
  assert.equal(merged.added, 1);
  assert.equal(merged.updated, 1);
  assert.equal(merged.skipped, 2);
  assert.deepEqual(merged.records.map((r) => r.id), ['c', 'b', 'a']);
  assert.equal(merged.records.find((r) => r.id === 'a').note, 'newer');
  assert.equal(existing[0].note, '');
});
