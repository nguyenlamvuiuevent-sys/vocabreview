/**
 * 4Lingo — Google Sheets Two-Way Sync Web App API (Code.gs / SyncAPI.gs)
 *
 * Deploy as Web App:
 *   - Execute as: Me
 *   - Who has access: Anyone
 *   - After any update, deploy a NEW VERSION so the /exec endpoint serves the latest code.
 *
 * Spreadsheet layout:
 *   - Target Spreadsheet ID: 1sXhJxPSfvyf963E7n10Zvey6_Uo9x0ko9qdRZNALoVs
 *   - Allowed Character Tabs: BO, RIO, SURI, BỐI (matched strictly, case-insensitive, trimmed)
 *   - Untouched / Protected Tabs: Vocabulary, Nháp
 *   - Dynamically locates the `vocab` (or `Keywords`) header column per tab.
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
    locked = lock.tryLock(10000);
    if (!locked) {
      return syncJsonResponse_({
        ok: false,
        error: 'Server busy, please retry.'
      });
    }

    var body = syncParsePostBody_(e);
    var action = String(body.action || (e && e.parameter && e.parameter.action) || '').trim();
    var tab = syncValidateTab_(body.tab || (e && e.parameter && e.parameter.tab));

    if (action === 'append') {
      var items = Array.isArray(body.items)
        ? body.items
        : (Array.isArray(body.words) ? body.words : (body.item || body.word ? [body.item || body.word] : []));
      if (!items.length) {
        return syncJsonResponse_({ ok: false, error: 'Missing items payload for append.' });
      }
      return syncJsonResponse_(syncAppendVocab_(tab, items));
    }

    if (action === 'delete') {
      var wordsToDelete = Array.isArray(body.words)
        ? body.words
        : (Array.isArray(body.items) ? body.items : (body.word || body.keyword ? [body.word || body.keyword] : []));
      if (!wordsToDelete.length) {
        return syncJsonResponse_({ ok: false, error: 'Missing words payload for delete.' });
      }
      return syncJsonResponse_(syncDeleteVocab_(tab, wordsToDelete));
    }

    if (action === 'upsertWord') {
      var words = Array.isArray(body.words)
        ? body.words
        : (body.word ? [body.word] : []);
      if (!words.length) {
        return syncJsonResponse_({ ok: false, error: 'Missing word payload for upsertWord.' });
      }
      return syncJsonResponse_(syncUpsertWords_(tab, words));
    }

    if (action === 'updateProgress') {
      var updates = Array.isArray(body.updates)
        ? body.updates
        : (body.update ? [body.update] : (body.keyword || body.word ? [body] : []));
      if (!updates.length) {
        return syncJsonResponse_({ ok: false, error: 'Missing update payload for updateProgress.' });
      }
      return syncJsonResponse_(syncUpdateProgress_(tab, updates));
    }

    if (action === 'updateLevel') {
      return syncJsonResponse_(syncUpdateLevel_(tab, body));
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

function syncNormalizeTabKey_(val) {
  var s = String(val || '').trim();
  if (typeof s.normalize === 'function') s = s.normalize('NFC');
  return s.toLowerCase();
}

function syncValidateTab_(rawTab) {
  var raw = String(rawTab || '').trim();
  if (!raw) {
    throw new Error('Missing tab parameter. Allowed tabs: ' + SYNC_ALLOWED_TABS.join(', '));
  }
  var norm = syncNormalizeTabKey_(raw);
  if (norm === 'bo') return 'BO';
  if (norm === 'rio') return 'RIO';
  if (norm === 'suri') return 'SURI';
  if (norm === 'bối' || norm === 'boi') return 'BỐI';
  throw new Error('Invalid or protected tab: "' + raw + '". Allowed tabs: ' + SYNC_ALLOWED_TABS.join(', '));
}

// Strict sheet lookup by tab name (case-insensitive, trimmed). NEVER falls back to getSheets()[0].
function syncGetSheet_(tab) {
  var ss = SpreadsheetApp.openById(SYNC_SPREADSHEET_ID);
  var targetKey = syncNormalizeTabKey_(tab);
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var sheetNameKey = syncNormalizeTabKey_(sheets[i].getName());
    if (sheetNameKey === targetKey) {
      return sheets[i];
    }
    if (targetKey === 'bối' && sheetNameKey === 'boi') {
      return sheets[i];
    }
  }
  throw new Error('Sheet tab not found: "' + tab + '"');
}

function syncParsePostBody_(e) {
  if (!e || !e.postData || !e.postData.contents) return {};
  var raw = String(e.postData.contents || '').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

/**
 * Dynamically locates the `vocab` column header (case-insensitive, trimmed)
 * in row 1 or row 2, falling back to `keywords` for the standard 4Lingo layout.
 */
function syncFindVocabLayout_(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), SYNC_HEADERS.length);
  var candidateRows = [1, 2];

  for (var rIdx = 0; rIdx < candidateRows.length; rIdx++) {
    var rowNum = candidateRows[rIdx];
    if (rowNum > sheet.getMaxRows()) continue;
    var rowVals = sheet.getRange(rowNum, 1, 1, lastCol).getValues()[0];
    var colMap = {};
    var vocabCol = -1;
    var keywordsCol = -1;

    for (var c = 0; c < rowVals.length; c++) {
      var h = String(rowVals[c] || '').trim().toLowerCase();
      if (!h) continue;
      colMap[h] = c + 1;
      if (h === 'vocab') vocabCol = c + 1;
      else if (h === 'keywords' || h === 'keyword' || h === 'word') keywordsCol = c + 1;
    }

    if (vocabCol > 0 || keywordsCol > 0) {
      return {
        headerRow: rowNum,
        dataStartRow: rowNum + 1,
        vocabCol: vocabCol > 0 ? vocabCol : keywordsCol,
        colMap: colMap,
        headers: rowVals
      };
    }
  }

  throw new Error('Could not locate "vocab" or "Keywords" header column in tab "' + sheet.getName() + '".');
}

/**
 * Scans upward from the bottom of ONLY the vocab column to find its last non-empty row,
 * ignoring unrelated or longer columns in the same sheet.
 */
function syncFindLastNonEmptyInCol_(sheet, colIndex, dataStartRow) {
  var maxRow = sheet.getLastRow();
  if (maxRow < dataStartRow) return { lastFilledRow: dataStartRow - 1, values: [] };
  var numRows = maxRow - dataStartRow + 1;
  var colVals = sheet.getRange(dataStartRow, colIndex, numRows, 1).getValues();
  var lastFilledRow = dataStartRow - 1;
  for (var i = colVals.length - 1; i >= 0; i--) {
    if (String(colVals[i][0] || '').trim() !== '') {
      lastFilledRow = dataStartRow + i;
      break;
    }
  }
  return { lastFilledRow: lastFilledRow, values: colVals };
}

function syncAppendVocab_(tab, incomingItems) {
  var sheet = syncGetSheet_(tab);
  var layout = syncFindVocabLayout_(sheet);
  var scan = syncFindLastNonEmptyInCol_(sheet, layout.vocabCol, layout.dataStartRow);

  var existingSet = {};
  for (var i = 0; i < scan.values.length; i++) {
    var existing = String(scan.values[i][0] || '').trim().toLowerCase();
    if (existing) existingSet[existing] = true;
  }

  // Track max No. if a "no." column exists
  var noCol = layout.colMap['no.'] || layout.colMap['no'] || 0;
  var maxNo = 0;
  if (noCol > 0 && scan.lastFilledRow >= layout.dataStartRow) {
    var noVals = sheet.getRange(layout.dataStartRow, noCol, scan.lastFilledRow - layout.dataStartRow + 1, 1).getValues();
    for (var n = 0; n < noVals.length; n++) {
      var parsedNo = Number(noVals[n][0]);
      if (!isNaN(parsedNo) && parsedNo > maxNo) maxNo = parsedNo;
    }
  }

  var toAppend = [];
  var skipped = 0;
  for (var j = 0; j < incomingItems.length; j++) {
    var raw = incomingItems[j];
    var obj = typeof raw === 'string' ? { word: raw } : (raw || {});
    var text = String(obj.keywords || obj.word || obj.vocab || '').trim();
    if (!text) continue;
    var key = text.toLowerCase();
    if (existingSet[key]) {
      skipped++;
      continue;
    }
    existingSet[key] = true;
    toAppend.push({
      text: text,
      ipa: obj.ipa !== undefined ? String(obj.ipa) : '',
      meanings: obj.meanings !== undefined ? String(obj.meanings) : (obj.meaning !== undefined ? String(obj.meaning) : ''),
      wordFamily: obj.wordFamily !== undefined ? String(obj.wordFamily) : '',
      contextualExamples: obj.contextualExamples !== undefined ? String(obj.contextualExamples) : (obj.example !== undefined ? String(obj.example) : ''),
      dictionary: obj.dictionary !== undefined ? String(obj.dictionary) : '',
      note: obj.note !== undefined ? String(obj.note) : '',
      progress: obj.progress !== undefined ? String(obj.progress) : '',
      categories: obj.categories !== undefined ? String(obj.categories) : (obj.tag !== undefined ? String(obj.tag) : ''),
      originEvidence: obj.originEvidence !== undefined ? String(obj.originEvidence) : ''
    });
  }

  if (toAppend.length > 0) {
    var startRow = scan.lastFilledRow + 1;
    var vocabRows = toAppend.map(function(item) { return [item.text]; });
    sheet.getRange(startRow, layout.vocabCol, vocabRows.length, 1).setValues(vocabRows);

    // Populate optional companion columns if present in the tab's header row
    var writeColIfPresent = function(headerNames, extractor) {
      var targetCol = 0;
      for (var h = 0; h < headerNames.length; h++) {
        if (layout.colMap[headerNames[h]]) {
          targetCol = layout.colMap[headerNames[h]];
          break;
        }
      }
      if (!targetCol || targetCol === layout.vocabCol) return;
      var colData = toAppend.map(function(item, idx) { return [extractor(item, idx)]; });
      var hasAny = colData.some(function(r) { return r[0] !== '' && r[0] !== null && r[0] !== undefined; });
      if (hasAny) {
        sheet.getRange(startRow, targetCol, colData.length, 1).setValues(colData);
      }
    };

    writeColIfPresent(['no.', 'no'], function(_, idx) { return maxNo + idx + 1; });
    writeColIfPresent(['pronunciation (ipa)', 'ipa'], function(it) { return it.ipa; });
    writeColIfPresent(['meanings', 'meaning'], function(it) { return it.meanings; });
    writeColIfPresent(['word family'], function(it) { return it.wordFamily; });
    writeColIfPresent(['contextual examples', 'example'], function(it) { return it.contextualExamples; });
    writeColIfPresent(['dictionary'], function(it) { return it.dictionary; });
    writeColIfPresent(['note'], function(it) { return it.note; });
    writeColIfPresent(['progress'], function(it) { return it.progress; });
    writeColIfPresent(['categories', 'category', 'tag'], function(it) { return it.categories; });
    writeColIfPresent(['origin & evidence'], function(it) { return it.originEvidence; });
  }

  return {
    ok: true,
    action: 'append',
    tab: tab,
    inserted: toAppend.length,
    skipped: skipped,
    startRow: scan.lastFilledRow + 1,
    syncedAt: new Date().toISOString()
  };
}

function syncDeleteVocab_(tab, wordsToDelete) {
  var sheet = syncGetSheet_(tab);
  var layout = syncFindVocabLayout_(sheet);
  var scan = syncFindLastNonEmptyInCol_(sheet, layout.vocabCol, layout.dataStartRow);

  var targetSet = {};
  for (var i = 0; i < wordsToDelete.length; i++) {
    var raw = wordsToDelete[i];
    var text = typeof raw === 'string'
      ? raw.trim().toLowerCase()
      : String((raw && (raw.keywords || raw.word || raw.vocab)) || '').trim().toLowerCase();
    if (text) targetSet[text] = true;
  }

  var deletedCount = 0;
  // Delete matching rows from bottom to top so row indices never shift
  for (var r = scan.values.length - 1; r >= 0; r--) {
    var cellKey = String(scan.values[r][0] || '').trim().toLowerCase();
    if (cellKey && targetSet[cellKey]) {
      sheet.deleteRow(layout.dataStartRow + r);
      deletedCount++;
    }
  }

  return {
    ok: true,
    action: 'delete',
    tab: tab,
    deleted: deletedCount,
    syncedAt: new Date().toISOString()
  };
}

function syncReadTab_(tab) {
  var sheet = syncGetSheet_(tab);
  var layout = syncFindVocabLayout_(sheet);
  var lastRow = sheet.getLastRow();
  var lastCol = Math.max(sheet.getLastColumn(), SYNC_HEADERS.length);
  var rows = [];

  if (lastRow >= layout.dataStartRow) {
    var numRows = lastRow - layout.dataStartRow + 1;
    var values = sheet.getRange(layout.dataStartRow, 1, numRows, lastCol).getValues();
    var getCol = function(rowArr, names, fallbackIdx) {
      for (var h = 0; h < names.length; h++) {
        if (layout.colMap[names[h]]) return rowArr[layout.colMap[names[h]] - 1];
      }
      return fallbackIdx >= 0 && fallbackIdx < rowArr.length ? rowArr[fallbackIdx] : '';
    };

    for (var i = 0; i < values.length; i++) {
      var r = values[i];
      var keyword = String(r[layout.vocabCol - 1] || '').trim();
      if (!keyword) continue;
      var noVal = getCol(r, ['no.', 'no'], 0);
      rows.push({
        sheetRow: layout.dataStartRow + i,
        no: noVal === '' ? (i + 1) : noVal,
        keywords: keyword,
        ipa: String(getCol(r, ['pronunciation (ipa)', 'ipa'], 2) || '').trim(),
        meanings: String(getCol(r, ['meanings', 'meaning'], 3) || '').trim(),
        wordFamily: String(getCol(r, ['word family'], 4) || '').trim(),
        contextualExamples: String(getCol(r, ['contextual examples', 'example'], 5) || '').trim(),
        dictionary: String(getCol(r, ['dictionary'], 6) || '').trim(),
        note: String(getCol(r, ['note'], 7) || '').trim(),
        progress: String(getCol(r, ['progress'], 8) || '').trim(),
        categories: String(getCol(r, ['categories', 'category', 'tag'], 9) || '').trim(),
        originEvidence: String(getCol(r, ['origin & evidence'], 10) || '').trim()
      });
    }
  }

  return {
    ok: true,
    tab: tab,
    spreadsheetId: SYNC_SPREADSHEET_ID,
    headers: layout.headers,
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
  var layout = syncFindVocabLayout_(sheet);
  var lastRow = sheet.getLastRow();
  var existingValues = [];
  var keyToIndex = {};
  var maxNo = 0;

  if (lastRow >= layout.dataStartRow) {
    var numRows = lastRow - layout.dataStartRow + 1;
    existingValues = sheet.getRange(layout.dataStartRow, 1, numRows, SYNC_HEADERS.length).getValues();
    for (var i = 0; i < existingValues.length; i++) {
      var kw = String(existingValues[i][layout.vocabCol - 1] || '').trim().toLowerCase();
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
    sheet.getRange(layout.dataStartRow, 1, existingValues.length, SYNC_HEADERS.length).setValues(existingValues);
  }
  if (newRows.length > 0) {
    var scan = syncFindLastNonEmptyInCol_(sheet, layout.vocabCol, layout.dataStartRow);
    var appendStart = scan.lastFilledRow + 1;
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
  var layout = syncFindVocabLayout_(sheet);
  var lastRow = sheet.getLastRow();
  if (lastRow < layout.dataStartRow) {
    return {
      ok: true,
      action: 'updateProgress',
      tab: tab,
      updated: 0,
      notFound: updates.length,
      syncedAt: new Date().toISOString()
    };
  }

  var numRows = lastRow - layout.dataStartRow + 1;
  var values = sheet.getRange(layout.dataStartRow, 1, numRows, SYNC_HEADERS.length).getValues();
  var keyToIndex = {};
  for (var i = 0; i < values.length; i++) {
    var kw = String(values[i][layout.vocabCol - 1] || '').trim().toLowerCase();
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
    sheet.getRange(layout.dataStartRow, 1, values.length, SYNC_HEADERS.length).setValues(values);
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
