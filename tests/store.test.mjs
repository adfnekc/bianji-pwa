import test from 'node:test';
import assert from 'node:assert/strict';
import { BianjiStore, STORAGE_KEYS, sanitizeSettings } from '../store.js';

class MemoryStorage {
  constructor() { this.map = new Map(); }
  getItem(key) { return this.map.has(key) ? this.map.get(key) : null; }
  setItem(key, value) { this.map.set(key, String(value)); }
  removeItem(key) { this.map.delete(key); }
}

const localTs = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const NOW = localTs(2026, 12, 16, 10);

function makeStore() {
  let now = NOW;
  let id = 0;
  const storage = new MemoryStorage();
  const store = new BianjiStore(storage, { now: () => now, newId: () => `id-${++id}` });
  return { store, storage, setNow: (value) => { now = value; } };
}

const form = (overrides = {}) => ({
  occurredAt: NOW, bristolType: 4, color: 'brown', amount: 'medium', symptoms: ['straining'], note: '晨起', ...overrides,
});

test('adds, updates, deletes and persists records', () => {
  const { store, setNow } = makeStore();
  const created = store.addRecord(form());
  assert.equal(created.id, 'id-1');
  assert.equal(created.createdAt, NOW);
  assert.equal(store.records.length, 1);

  setNow(NOW + 1000);
  const updated = store.updateRecord('id-1', form({ bristolType: 6, note: '改了' }));
  assert.equal(updated.createdAt, NOW);
  assert.equal(updated.updatedAt, NOW + 1000);
  assert.equal(updated.note, '改了');
  assert.equal(store.records[0].bristolType, 6);

  const reloaded = new BianjiStore(store.storage, { now: () => NOW });
  assert.equal(reloaded.records[0].note, '改了');

  store.deleteRecord('id-1');
  assert.equal(store.records.length, 0);
  assert.throws(() => store.updateRecord('missing', form()), /记录不存在/);
  assert.throws(() => store.addRecord(form({ bristolType: null })), /请选择分型/);
  setNow(NOW + 10 * 60000);
  assert.throws(() => store.addRecord(form({ occurredAt: NOW + 16 * 60000 })), /记录时间不能晚于现在/);
  assert.equal(store.records.length, 0);
});

test('rejects invalid theme and reminder settings but sanitizes on load', () => {
  const { store } = makeStore();
  assert.throws(() => store.setThemeMode('neon'), /主题无效/);
  assert.throws(() => store.setReminderTime(24, 0), /提醒时间无效/);
  assert.throws(() => store.setReminderTime(7, 60), /提醒时间无效/);
  store.setThemeMode('dark');
  store.setReminderEnabled(true);
  store.setReminderTime(7, 5);
  assert.deepEqual(store.settings, { themeMode: 'dark', reminder: { enabled: true, hour: 7, minute: 5 } });
  assert.deepEqual(sanitizeSettings({ themeMode: 'x', reminder: { enabled: 'yes', hour: 99, minute: -1 } }), {
    themeMode: 'system', reminder: { enabled: false, hour: 21, minute: 0 },
  });
  assert.deepEqual(sanitizeSettings({ themeMode: 'light', reminder: { enabled: true, hour: 0, minute: 0 } }), {
    themeMode: 'light', reminder: { enabled: true, hour: 0, minute: 0 },
  });
});

test('in-app reminder fires only after time when today has no record and can be dismissed', () => {
  const { store, setNow, storage } = makeStore();
  store.setReminderEnabled(true);
  store.setReminderTime(21, 0);
  assert.equal(store.shouldShowInAppReminder(localTs(2026, 12, 16, 20, 59)), false);
  assert.equal(store.shouldShowInAppReminder(localTs(2026, 12, 16, 21, 0)), true);
  store.dismissInAppReminder(localTs(2026, 12, 16, 21, 0));
  assert.equal(storage.getItem(STORAGE_KEYS.dismissedReminder), '2026-12-16');
  assert.equal(store.shouldShowInAppReminder(localTs(2026, 12, 16, 21, 30)), false);
  assert.equal(store.shouldShowInAppReminder(localTs(2026, 12, 17, 21, 0)), true);
  setNow(localTs(2026, 12, 17, 9));
  store.addRecord(form({ occurredAt: localTs(2026, 12, 17, 8) }));
  assert.equal(store.shouldShowInAppReminder(localTs(2026, 12, 17, 21, 0)), false);
  store.setReminderEnabled(false);
  assert.equal(store.shouldShowInAppReminder(localTs(2026, 12, 18, 22, 0)), false);
  setNow(NOW);
});

test('import merge and replace keep backup semantics and roll back on storage failure', () => {
  const { store, setNow } = makeStore();
  const existing = store.addRecord(form({ occurredAt: localTs(2026, 12, 16, 8), note: '本机' }));
  setNow(NOW + 5000);
  const incoming = [
    { ...existing, note: '备份更新', updatedAt: existing.updatedAt + 50 },
    { ...existing, id: 'imported', occurredAt: localTs(2026, 12, 15, 8), note: '导入', createdAt: localTs(2026, 12, 15, 8), updatedAt: localTs(2026, 12, 15, 8) },
  ];
  assert.deepEqual(store.mergeImport(incoming), { added: 1, updated: 1, skipped: 0 });
  assert.equal(store.records.length, 2);
  assert.equal(store.records.find((r) => r.id === existing.id).note, '备份更新');
  assert.throws(() => store.replaceImport([]), /备份中没有记录，无法替换/);
  store.replaceImport([incoming[1]]);
  assert.deepEqual(store.records.map((r) => r.id), ['imported']);

  const originalSetItem = store.storage.setItem.bind(store.storage);
  store.storage.setItem = () => { throw new Error('quota'); };
  assert.throws(() => store.addRecord(form({ occurredAt: localTs(2026, 12, 14, 8) })), /quota/);
  assert.equal(store.records.length, 1);
  store.storage.setItem = originalSetItem;
  store.clearRecords();
  assert.equal(store.records.length, 0);
  assert.deepEqual(JSON.parse(store.storage.getItem(STORAGE_KEYS.records)), []);
});

test('malformed storage falls back safely', () => {
  const storage = new MemoryStorage();
  storage.setItem(STORAGE_KEYS.records, '{bad json');
  storage.setItem(STORAGE_KEYS.settings, '{"themeMode":"dark","reminder":{"enabled":true,"hour":25,"minute":-2}}');
  const store = new BianjiStore(storage, { now: () => NOW });
  assert.deepEqual(store.records, []);
  assert.deepEqual(store.settings, { themeMode: 'dark', reminder: { enabled: true, hour: 21, minute: 0 } });
  storage.setItem(STORAGE_KEYS.records, JSON.stringify([
    { ...makeBad('x') }, { ...{ id: 'ok', occurredAt: NOW, bristolType: 4, color: 'brown', amount: 'medium', symptoms: [], note: '', createdAt: NOW, updatedAt: NOW } },
  ]));
  const reloaded = new BianjiStore(storage, { now: () => NOW });
  assert.deepEqual(reloaded.records.map((r) => r.id), ['ok']);
});

function makeBad(id) { return { id, occurredAt: 'bad' }; }
