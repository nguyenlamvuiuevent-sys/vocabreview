/**
 * 4Lingo — Google Sheets Sync Web App API (SyncAPI.gs)
 *
 * Standalone Apps Script file — keep separate from any existing Code.gs / onEdit scripts.
 * Deploy as Web App:
 *   - Execute as: Me
 *   - Who has access: Anyone (or Anyone with Google account, as preferred)
 *   - Copy the resulting /exec URL into SHEETS_WEBAPP_URL / VITE_SHEETS_WEBAPP_URL.
 *
 * Spreadsheet layout:
 *   - Target Spreadsheet ID: 1sXhJxPSfvyf963E7n10Zvey6_Uo9x0ko9qdRZNALoVs
 *   - Allowed Character Tabs: BO, RIO, SURI, BỐI
 *   - Untouched Tabs: Vocabulary, Nháp
 *   - Row 2: Headers (11 columns A:K)
 *   - Row 3+: Vocabulary rows
 */

var SYNC_SPREADSHEET_ID = '1sXhJxPSfvyf963E7n10Zvey6_Uo9x0ko9qdRZNALoVs';
var SYNC_ALLOWED_TABS = ['BO', 'RIO', 'SURI', 'BỐI'];
var SYNC_HEADER_ROW = 2;
var SYNC_DATA_START_ROW = 3;
var SYNC_HEADERS = [
  'No.',
  'Keywords',
  'Pronunciation (IPA)',
  'Meanings',
  'Word Family',
  'Contextual Examples',
  'Dictionary',
  'Note',
  'Progress',
  'Categories',
  'Origin & Evidence'
];

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = String(params.action || 'getTab').trim();

    if (action === 'ping') {
      return syncJsonResponse_({
        ok: true,
        service: '4Lingo SyncAPI',
        spreadsheetId: SYNC_SPREADSHEET_ID,
        allowedTabs: SYNC_ALLOWED_TABS,
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'getTab') {
      var tab = syncValidateTab_(params.tab);
      var result = syncReadTab_(tab);
      return syncJsonResponse_(result);
    }

    return syncJsonResponse_({
      ok: false,
      error: 'Unsupported GET action: ' + action
    });
  } catch (err) {
    return syncJsonResponse_({
      ok: false,
      error: String(err && err.message ? err.message : err)
    });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    locked = lock.tryLock(15000);
    if (!locked) {
      return syncJsonResponse_({
        ok: false,
        error: 'Server busy, please retry.'
      });
    }

    var body = syncParsePostBody_(e);
    var action = String(body.action || (e && e.parameter && e.parameter.action) || '').trim();
    var tab = syncValidateTab_(body.tab || (e && e.parameter && e.parameter.tab));

    if (action === 'upsertWord') {
      var words = Array.isArray(body.words)
        ? body.words
        : (body.word ? [body.word] : []);
      if (!words.length) {
        return syncJsonResponse_({ ok: false, error: 'Missing word payload for upsertWord.' });
      }
      var upsertRes = syncUpsertWords_(tab, words);
      return syncJsonResponse_(upsertRes);
    }

    if (action === 'updateProgress') {
      var updates = Array.isArray(body.updates)
        ? body.updates
        : (body.update ? [body.update] : (body.keyword || body.word ? [body] : []));
      if (!updates.length) {
        return syncJsonResponse_({ ok: false, error: 'Missing update payload for updateProgress.' });
      }
      var progressRes = syncUpdateProgress_(tab, updates);
      return syncJsonResponse_(progressRes);
    }

    if (action === 'updateLevel') {
      var levelRes = syncUpdateLevel_(tab, body);
      return syncJsonResponse_(levelRes);
    }

    return syncJsonResponse_({
      ok: false,
      error: 'Unsupported POST action: ' + action
    });
  } catch (err) {
    return syncJsonResponse_({
      ok: false,
      error: String(err && err.message ? err.message : err)
    });
  } finally {
    if (locked) {
      try { lock.releaseLock(); } catch (_) {}
    }
  }
}

function syncValidateTab_(rawTab) {
  var raw = String(rawTab || '').trim();
  if (!raw) {
    throw new Error('Missing tab parameter. Allowed tabs: ' + SYNC_ALLOWED_TABS.join(', '));
  }
  var tab = typeof raw.normalize === 'function' ? raw.normalize('NFC') : raw;
  for (var i = 0; i < SYNC_ALLOWED_TABS.length; i++) {
    if (SYNC_ALLOWED_TABS[i] === tab) return tab;
  }
  var upper = tab.toUpperCase();
  if (upper === 'BO') return 'BO';
  if (upper === 'RIO') return 'RIO';
  if (upper === 'SURI') return 'SURI';
  if (upper === 'BỐI' || upper === 'BOI') return 'BỐI';
  throw new Error('Invalid or protected tab: "' + tab + '". Allowed tabs: ' + SYNC_ALLOWED_TABS.join(', '));
}

function syncGetSheet_(tab) {
  var ss = SpreadsheetApp.openById(SYNC_SPREADSHEET_ID);
  var sheet = ss.getSheetByName(tab);
  if (!sheet) {
    throw new Error('Sheet tab not found: ' + tab);
  }
  return sheet;
}

function syncParsePostBody_(e) {
  if (!e || !e.postData || !e.postData.contents) return {};
  var raw = String(e.postData.contents || '').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function syncReadTab_(tab) {
  var sheet = syncGetSheet_(tab);
  var lastRow = sheet.getLastRow();
  var headerVals = sheet.getRange(SYNC_HEADER_ROW, 1, 1, SYNC_HEADERS.length).getValues()[0];
  var rows = [];

  if (lastRow >= SYNC_DATA_START_ROW) {
    var numRows = lastRow - SYNC_DATA_START_ROW + 1;
    var values = sheet.getRange(SYNC_DATA_START_ROW, 1, numRows, SYNC_HEADERS.length).getValues();
    for (var i = 0; i < values.length; i++) {
      var r = values[i];
      var keyword = String(r[1] || '').trim();
      if (!keyword) continue;
      rows.push({
        sheetRow: SYNC_DATA_START_ROW + i,
        no: r[0] === '' ? (i + 1) : r[0],
        keywords: keyword,
        ipa: String(r[2] || '').trim(),
        meanings: String(r[3] || '').trim(),
        wordFamily: String(r[4] || '').trim(),
        contextualExamples: String(r[5] || '').trim(),
        dictionary: String(r[6] || '').trim(),
        note: String(r[7] || '').trim(),
        progress: String(r[8] || '').trim(),
        categories: String(r[9] || '').trim(),
        originEvidence: String(r[10] || '').trim()
      });
    }
  }

  return {
    ok: true,
    tab: tab,
    spreadsheetId: SYNC_SPREADSHEET_ID,
    headers: headerVals,
    count: rows.length,
    rows: rows,
    levelMeta: syncReadLevelMeta_(tab),
    fetchedAt: new Date().toISOString()
  };
}

function syncReadLevelMeta_(tab) {
  try {
    var props = PropertiesService.getScriptProperties();
    var raw = props.getProperty('4lingo_level_' + tab);
    if (!raw) return { level: 1, xp: 0, updatedAt: 0 };
    var parsed = JSON.parse(raw);
    return {
      level: Math.max(1, Math.floor(Number(parsed.level) || 1)),
      xp: Math.max(0, Math.floor(Number(parsed.xp) || 0)),
      updatedAt: Number(parsed.updatedAt) || 0
    };
  } catch (_) {
    return { level: 1, xp: 0, updatedAt: 0 };
  }
}

function syncUpdateLevel_(tab, body) {
  var prev = syncReadLevelMeta_(tab);
  var incomingXp = Math.max(0, Math.floor(Number(body.xp) || 0));
  var incomingLevel = Math.max(1, Math.floor(Number(body.level) || 1));
  var nextXp = Math.max(prev.xp, incomingXp);
  var nextLevel = nextXp > prev.xp ? incomingLevel : Math.max(prev.level, incomingLevel);
  var payload = {
    level: nextLevel,
    xp: nextXp,
    updatedAt: Number(body.updatedAt) || new Date().getTime()
  };
  try {
    PropertiesService.getScriptProperties().setProperty('4lingo_level_' + tab, JSON.stringify(payload));
  } catch (_) {}
  return {
    ok: true,
    action: 'updateLevel',
    tab: tab,
    levelMeta: payload,
    syncedAt: new Date().toISOString()
  };
}

function syncUpsertWords_(tab, incomingWords) {
  var sheet = syncGetSheet_(tab);
  var lastRow = sheet.getLastRow();
  var existingValues = [];
  var keyToIndex = {};
  var maxNo = 0;

  if (lastRow >= SYNC_DATA_START_ROW) {
    var numRows = lastRow - SYNC_DATA_START_ROW + 1;
    existingValues = sheet.getRange(SYNC_DATA_START_ROW, 1, numRows, SYNC_HEADERS.length).getValues();
    for (var i = 0; i < existingValues.length; i++) {
      var kw = String(existingValues[i][1] || '').trim().toLowerCase();
      if (kw) keyToIndex[kw] = i;
      var n = Number(existingValues[i][0]);
      if (!isNaN(n) && n > maxNo) maxNo = n;
    }
  }

  var updatedCount = 0;
  var insertedCount = 0;
  var newRows = [];

  for (var j = 0; j < incomingWords.length; j++) {
    var w = incomingWords[j] || {};
    var keyword = String(w.keywords || w.word || '').trim();
    if (!keyword) continue;
    var key = keyword.toLowerCase();

    if (Object.prototype.hasOwnProperty.call(keyToIndex, key)) {
      var idx = keyToIndex[key];
      var cur = existingValues[idx];
      existingValues[idx] = [
        cur[0] !== '' ? cur[0] : (idx + 1),
        keyword,
        w.ipa !== undefined ? String(w.ipa) : cur[2],
        w.meanings !== undefined ? String(w.meanings) : cur[3],
        w.wordFamily !== undefined ? String(w.wordFamily) : cur[4],
        w.contextualExamples !== undefined ? String(w.contextualExamples) : cur[5],
        w.dictionary !== undefined ? String(w.dictionary) : cur[6],
        w.note !== undefined ? String(w.note) : cur[7],
        w.progress !== undefined ? String(w.progress) : cur[8],
        w.categories !== undefined ? String(w.categories) : cur[9],
        w.originEvidence !== undefined ? String(w.originEvidence) : cur[10]
      ];
      updatedCount++;
    } else {
      maxNo += 1;
      var rowArr = [
        w.no !== undefined && w.no !== '' ? w.no : maxNo,
        keyword,
        String(w.ipa || ''),
        String(w.meanings || ''),
        String(w.wordFamily || ''),
        String(w.contextualExamples || ''),
        String(w.dictionary || ''),
        String(w.note || ''),
        String(w.progress || ''),
        String(w.categories || ''),
        String(w.originEvidence || '')
      ];
      keyToIndex[key] = existingValues.length + newRows.length;
      newRows.push(rowArr);
      insertedCount++;
    }
  }

  if (existingValues.length > 0 && updatedCount > 0) {
    sheet.getRange(SYNC_DATA_START_ROW, 1, existingValues.length, SYNC_HEADERS.length).setValues(existingValues);
  }
  if (newRows.length > 0) {
    var appendStart = SYNC_DATA_START_ROW + existingValues.length;
    sheet.getRange(appendStart, 1, newRows.length, SYNC_HEADERS.length).setValues(newRows);
  }

  return {
    ok: true,
    action: 'upsertWord',
    tab: tab,
    updated: updatedCount,
    inserted: insertedCount,
    syncedAt: new Date().toISOString()
  };
}

function syncUpdateProgress_(tab, updates) {
  var sheet = syncGetSheet_(tab);
  var lastRow = sheet.getLastRow();
  if (lastRow < SYNC_DATA_START_ROW) {
    return {
      ok: true,
      action: 'updateProgress',
      tab: tab,
      updated: 0,
      notFound: updates.length,
      syncedAt: new Date().toISOString()
    };
  }

  var numRows = lastRow - SYNC_DATA_START_ROW + 1;
  var values = sheet.getRange(SYNC_DATA_START_ROW, 1, numRows, SYNC_HEADERS.length).getValues();
  var keyToIndex = {};
  for (var i = 0; i < values.length; i++) {
    var kw = String(values[i][1] || '').trim().toLowerCase();
    if (kw) keyToIndex[kw] = i;
  }

  var updated = 0;
  var notFound = 0;
  for (var j = 0; j < updates.length; j++) {
    var u = updates[j] || {};
    var kwKey = String(u.keywords || u.keyword || u.word || '').trim().toLowerCase();
    if (!kwKey || !Object.prototype.hasOwnProperty.call(keyToIndex, kwKey)) {
      notFound++;
      continue;
    }
    var rowIdx = keyToIndex[kwKey];
    if (u.progress !== undefined) {
      values[rowIdx][8] = String(u.progress);
    }
    if (u.note !== undefined) {
      values[rowIdx][7] = String(u.note);
    }
    updated++;
  }

  if (updated > 0) {
    sheet.getRange(SYNC_DATA_START_ROW, 1, values.length, SYNC_HEADERS.length).setValues(values);
  }

  return {
    ok: true,
    action: 'updateProgress',
    tab: tab,
    updated: updated,
    notFound: notFound,
    syncedAt: new Date().toISOString()
  };
}

function syncJsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
