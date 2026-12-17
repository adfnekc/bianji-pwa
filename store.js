import {
  DEFAULT_SETTINGS, THEME_LABELS, hasErrors, localDateKey, newestFirst,
  mergeBackupRecords, parseStoolRecord, validateRecordForm,
} from './domain.js';

export const STORAGE_KEYS = {
  records: 'bianji.records.v1',
  settings: 'bianji.settings.v1',
  dismissedReminder: 'bianji.reminderDismissed.v1',
};

function defaultId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeSettings(raw) {
  const settings = {
    themeMode: DEFAULT_SETTINGS.themeMode,
    reminder: { ...DEFAULT_SETTINGS.reminder },
  };
  if (!raw || typeof raw !== 'object') return settings;
  if (typeof raw.themeMode === 'string' && THEME_LABELS[raw.themeMode]) {
    settings.themeMode = raw.themeMode;
  }
  const reminder = raw.reminder && typeof raw.reminder === 'object' ? raw.reminder : {};
  settings.reminder.enabled = reminder.enabled === true;
  if (Number.isInteger(reminder.hour) && reminder.hour >= 0 && reminder.hour <= 23) {
    settings.reminder.hour = reminder.hour;
  }
  if (Number.isInteger(reminder.minute) && reminder.minute >= 0 && reminder.minute <= 59) {
    settings.reminder.minute = reminder.minute;
  }
  return settings;
}

function sanitizeRecords(list) {
  if (!Array.isArray(list)) return [];
  const byId = new Map();
  for (const item of list) {
    const parsed = parseStoolRecord(item);
    if (parsed.ok) byId.set(parsed.record.id, parsed.record);
  }
  return newestFirst([...byId.values()]);
}

export class BianjiStore {
  constructor(storage, options = {}) {
    if (!storage) throw new Error('缺少本地存储');
    this.storage = storage;
    this.now = options.now || (() => Date.now());
    this.newId = options.newId || defaultId;
    this.records = [];
    this.settings = sanitizeSettings(null);
    this.reload();
  }

  reload() {
    let records = [];
    let settings = null;
    try {
      records = sanitizeRecords(JSON.parse(this.storage.getItem(STORAGE_KEYS.records) || '[]'));
    } catch {
      records = [];
    }
    try {
      settings = sanitizeSettings(JSON.parse(this.storage.getItem(STORAGE_KEYS.settings) || 'null'));
    } catch {
      settings = sanitizeSettings(null);
    }
    this.records = records;
    this.settings = settings;
  }

  persistRecords() {
    this.storage.setItem(STORAGE_KEYS.records, JSON.stringify(this.records));
  }

  persistSettings() {
    this.storage.setItem(STORAGE_KEYS.settings, JSON.stringify(this.settings));
  }

  validate(values) {
    const now = this.now();
    const errors = validateRecordForm(values, now);
    if (hasErrors(errors)) {
      const first = errors.occurredAt || errors.bristolType || errors.note;
      throw new Error(first);
    }
    return now;
  }

  addRecord(values) {
    const now = this.validate(values);
    const record = {
      id: this.newId(),
      occurredAt: values.occurredAt,
      bristolType: values.bristolType,
      color: values.color,
      amount: values.amount,
      symptoms: [...values.symptoms],
      note: values.note,
      createdAt: now,
      updatedAt: now,
    };
    const previous = this.records;
    try {
      this.records = newestFirst([...this.records, record]);
      this.persistRecords();
    } catch (error) {
      this.records = previous;
      throw error;
    }
    return record;
  }

  updateRecord(id, values) {
    const existing = this.records.find((r) => r.id === id);
    if (!existing) throw new Error('记录不存在');
    const now = this.validate(values);
    const updated = {
      id: existing.id,
      occurredAt: values.occurredAt,
      bristolType: values.bristolType,
      color: values.color,
      amount: values.amount,
      symptoms: [...values.symptoms],
      note: values.note,
      createdAt: existing.createdAt,
      updatedAt: Math.max(now, existing.updatedAt + 1),
    };
    const previous = this.records;
    try {
      this.records = newestFirst(this.records.map((r) => (r.id === id ? updated : r)));
      this.persistRecords();
    } catch (error) {
      this.records = previous;
      throw error;
    }
    return updated;
  }

  deleteRecord(id) {
    const previous = this.records;
    try {
      this.records = this.records.filter((r) => r.id !== id);
      this.persistRecords();
    } catch (error) {
      this.records = previous;
      throw error;
    }
  }

  clearRecords() {
    const previous = this.records;
    try {
      this.records = [];
      this.persistRecords();
    } catch (error) {
      this.records = previous;
      throw error;
    }
  }

  mergeImport(incoming) {
    const merged = mergeBackupRecords(this.records, incoming);
    const previous = this.records;
    try {
      this.records = newestFirst(merged.records);
      this.persistRecords();
    } catch (error) {
      this.records = previous;
      throw error;
    }
    return { added: merged.added, updated: merged.updated, skipped: merged.skipped };
  }

  replaceImport(incoming) {
    if (!Array.isArray(incoming) || incoming.length === 0) {
      throw new Error('备份中没有记录，无法替换');
    }
    const previous = this.records;
    try {
      this.records = newestFirst(incoming);
      this.persistRecords();
    } catch (error) {
      this.records = previous;
      throw error;
    }
  }

  setThemeMode(mode) {
    if (!THEME_LABELS[mode]) throw new Error('主题无效');
    const previous = this.settings;
    try {
      this.settings = { ...this.settings, themeMode: mode };
      this.persistSettings();
    } catch (error) {
      this.settings = previous;
      throw error;
    }
  }

  setReminderEnabled(enabled) {
    const previous = this.settings;
    try {
      this.settings = { ...this.settings, reminder: { ...this.settings.reminder, enabled: enabled === true } };
      this.persistSettings();
    } catch (error) {
      this.settings = previous;
      throw error;
    }
  }

  setReminderTime(hour, minute) {
    if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
      throw new Error('提醒时间无效');
    }
    const previous = this.settings;
    try {
      this.settings = { ...this.settings, reminder: { ...this.settings.reminder, hour, minute } };
      this.persistSettings();
    } catch (error) {
      this.settings = previous;
      throw error;
    }
  }

  // iOS 主屏幕 Web App 无法离线安排本地定时通知；以下为站内提醒回退逻辑。
  shouldShowInAppReminder(now = this.now()) {
    const reminder = this.settings.reminder;
    if (!reminder.enabled) return false;
    const d = new Date(now);
    if (d.getHours() * 60 + d.getMinutes() < reminder.hour * 60 + reminder.minute) return false;
    const todayKey = localDateKey(now);
    if (this.records.some((r) => localDateKey(r.occurredAt) === todayKey)) return false;
    try {
      if (this.storage.getItem(STORAGE_KEYS.dismissedReminder) === todayKey) return false;
    } catch {
      return false;
    }
    return true;
  }

  dismissInAppReminder(now = this.now()) {
    try {
      this.storage.setItem(STORAGE_KEYS.dismissedReminder, localDateKey(now));
    } catch {
      // 存不下也不影响应用使用，本次会话仍由界面状态控制隐藏
    }
  }
}

export { sanitizeSettings, sanitizeRecords };
