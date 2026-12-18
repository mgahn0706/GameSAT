// Bound to a response spreadsheet. No per-response state or spreadsheet writes.
const BATCH = 250;
const RETRIES = [1, 5, 15, 60, 240];
const PREFIX = 'GS_SYNC_';

function settings_() {
  const p = PropertiesService.getScriptProperties();
  const url = p.getProperty('API_URL');
  const secret = p.getProperty('FORMS_SECRET');
  const exams = JSON.parse(p.getProperty('EXAMS_JSON') || '{}');
  if (!/^https:\/\/[^/?#]+(?:\/[^?#]*)?\/imports\/google-forms$/.test(url) ||
      !secret || secret.length < 32 || !Object.keys(exams).length ||
      Object.values(exams).some(c => !/^[a-z0-9-]+$/.test(c.examId || ''))) {
    throw Error('API_URL, FORMS_SECRET, EXAMS_JSON 설정을 확인하세요.');
  }
  return { p, url, secret, exams };
}

function mapping_(headers, config) {
  function column(value) {
    const index = typeof value === 'number' ? value - 1 : headers.indexOf(value);
    if (!Number.isInteger(index) || index < 0 || index >= headers.length ||
        (typeof value === 'string' && headers.lastIndexOf(value) !== index) ||
        /^GS_/.test(headers[index])) throw Error('열 번호 또는 제목을 확인하세요.');
    return index;
  }
  const time = column(config.timestamp || 1);
  const columns = config.columns || Array.from({ length: config.count || 20 },
    (_, i) => config.firstColumn + i);
  const indexes = columns.map(column);
  if (!config.examId || !indexes.length || new Set([time].concat(indexes)).size !== indexes.length + 1) {
    throw Error('시험 ID 또는 중복 열을 확인하세요.');
  }
  return { time, indexes };
}

function answers_(row, map, config) {
  return map.indexes.map((col, index) => {
    const text = String(row[col] == null ? '' : row[col]).trim();
    if (!text) return 0;
    const options = (config.byQuestion || {})[index + 1] || config.values || {};
    const normalized = text.normalize('NFKC').replace(/\s*번$/, '');
    const n = Object.prototype.hasOwnProperty.call(options, text) ? options[text] :
      (/^[0-5]$/.test(normalized) ? Number(normalized) : NaN);
    if (!Number.isInteger(n) || n < 0 || n > 5) throw Error('question_' + (index + 1));
    return n;
  });
}

function post_(settings, suffix, data) {
  const res = UrlFetchApp.fetch(settings.url + suffix, {
    method: 'post', contentType: 'application/json', followRedirects: false,
    muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + settings.secret },
    payload: JSON.stringify(data),
  });
  if (res.getResponseCode() !== 200) throw Error('HTTP_' + res.getResponseCode());
  return JSON.parse(res.getContentText());
}

function sheetMap_(sheet, config) {
  if (!sheet) throw Error('missing_sheet');
  return mapping_(sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0], config);
}

// Only a complete snapshot can change D1. Each grading request is stateless.
function snapshot_(settings, book, examId) {
  let snapshot;
  for (const [name, config] of Object.entries(settings.exams)) {
    if (config.examId !== examId) continue;
    const sheet = book.getSheetByName(name);
    const map = sheetMap_(sheet, config);
    const last = sheet.getLastRow();
    for (let first = 2; first <= last; first += BATCH) {
      const size = Math.min(BATCH, last - first + 1);
      const values = sheet.getRange(first, 1, size, sheet.getLastColumn()).getValues();
      const rows = [];
      values.forEach((row, i) => {
        if (row.every(v => v === '')) return;
        if (!(row[map.time] instanceof Date)) throw Error('timestamp_row_' + (first + i));
        try {
          rows.push(answers_(row, map, config));
        } catch (err) {
          throw Error(err.message + '_row_' + (first + i));
        }
      });
      const part = post_(settings, '/grade', { examId, rows });
      if (part.total !== rows.length) throw Error('invalid_result');
      if (!snapshot) snapshot = part;
      else {
        snapshot.total += part.total;
        for (const key of ['histogram', 'wrong']) {
          if (snapshot[key].length !== part[key].length) throw Error('shape_changed');
          part[key].forEach((n, i) => { snapshot[key][i] += n; });
        }
      }
    }
  }
  if (!snapshot) snapshot = post_(settings, '/grade', { examId, rows: [] });
  if (!post_(settings, '', { examId, ...snapshot }).ok) throw Error('invalid_result');
  return snapshot.total;
}

function locked_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function install() {
  const settings = settings_();
  const book = SpreadsheetApp.getActiveSpreadsheet();
  Object.entries(settings.exams).forEach(([name, config]) => sheetMap_(book.getSheetByName(name), config));
  settings.p.setProperty('GS_BOOK', book.getId());
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'forwardResponse')) {
    ScriptApp.newTrigger('forwardResponse').forSpreadsheet(book).onFormSubmit().create();
  }
}

function schedule_(p) {
  const exams = Object.values(JSON.parse(p.getProperty('EXAMS_JSON')));
  const due = exams.map(c => JSON.parse(p.getProperty(PREFIX + c.examId) || '{}').due).filter(Boolean);
  const old = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'continueSync');
  if (due.length) {
    ScriptApp.newTrigger('continueSync').timeBased().after(Math.max(60000, Math.min(...due) - Date.now())).create();
  }
  old.forEach(t => ScriptApp.deleteTrigger(t));
}

function enqueue_(settings, ids) {
  locked_(() => {
    let changed = false;
    for (const id of ids) {
      const key = PREFIX + id;
      const state = JSON.parse(settings.p.getProperty(key) || '{}');
      if (state.due && state.status === 'WAITING') continue;
      settings.p.setProperty(key, JSON.stringify({ status: 'WAITING', attempt: 0, due: Date.now() }));
      changed = true;
    }
    if (changed) schedule_(settings.p);
  });
}

function forwardResponse(e) {
  const settings = settings_();
  const config = settings.exams[e.range.getSheet().getName()];
  if (config) enqueue_(settings, [config.examId]);
}

function importHistory() {
  const settings = settings_();
  enqueue_(settings, new Set(Object.values(settings.exams).map(c => c.examId)));
  continueSync();
}

function continueSync() {
  const settings = settings_();
  const p = settings.p;
  const book = SpreadsheetApp.openById(p.getProperty('GS_BOOK'));
  const ids = new Set(Object.values(settings.exams).map(c => c.examId));
  for (const id of ids) {
    const key = PREFIX + id;
    const ran = locked_(() => {
      const job = JSON.parse(p.getProperty(key) || '{}');
      if (!job.due || job.due > Date.now()) return false;
      const result = { time: new Date().toISOString() };
      try {
        result.total = snapshot_(settings, book, id);
        result.status = 'OK';
      } catch (err) {
        const code = String(err.message);
        result.status = /^(HTTP_\d+|question_\d+_row_\d+|timestamp_row_\d+|missing_sheet)$/.test(code)
          ? code : 'SYNC_ERROR';
        if (!/^(HTTP_4(?!08|29)|question_|timestamp_|missing_sheet)/.test(code) && job.attempt < RETRIES.length) {
          result.attempt = job.attempt + 1;
          result.due = Date.now() + RETRIES[job.attempt] * 60000;
        }
      }
      p.setProperty(key, JSON.stringify(result));
      return true;
    });
    if (ran) break;
  }
  locked_(() => schedule_(p));
}
