/**
 * Tenspick Client Portal — Full Live Backend (Google Sheets + Google Drive + Email + Calendar)
 *
 * SETUP INSTRUCTIONS (~2 minutes):
 * 1. Open https://sheets.new to create a Google Sheet (e.g. "Tenspick Portal Database").
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any code in Code.gs and paste this entire script.
 * 4. Optional: Set ADMIN_NOTIFICATION_EMAIL below if you want email alerts sent to your inbox.
 * 5. Click Save (Ctrl+S).
 * 6. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 7. Click Deploy, authorize Sheets + Drive + Mail + Calendar permissions when prompted,
 *    and copy the Web app URL (https://script.google.com/macros/s/.../exec).
 * 8. Paste that URL into the Portal ("Connect Sheets" button or .env VITE_GOOGLE_SHEETS_URL).
 */

var ADMIN_NOTIFICATION_EMAIL = ''; // Optional: e.g. 'contact@tenspick.com'
var DRIVE_FOLDER_NAME = 'Tenspick Client Portal Vault';

var COLLECTIONS = [
  'users',
  'projects',
  'deliverables',
  'feedbackItems',
  'milestoneCheckins',
  'finalFeedbacks',
  'messages',
  'files',
  'invoices',
  'tickets',
  'meetings',
  'testimonials',
  'portalFeedbacks',
];

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) || 'pull';

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        message: 'Connected to Tenspick Google Sheets & Drive Backend',
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'pull') {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var data = {};
      var hasAnyData = false;

      for (var i = 0; i < COLLECTIONS.length; i++) {
        var name = COLLECTIONS[i];
        var rows = readSheetAsObjects(ss, name);
        data[name] = rows;
        if (rows.length > 0) {
          hasAnyData = true;
        }
      }

      return jsonResponse({
        ok: true,
        hasAnyData: hasAnyData,
        timestamp: new Date().toISOString(),
        data: data,
      });
    }

    return jsonResponse({ ok: false, error: 'Unknown GET action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);

    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = body.action || '';
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        message: 'Tenspick Sheets API POST active',
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'seed_all') {
      var seedData = body.data || {};
      var force = Boolean(body.force);
      var seededTabs = [];

      for (var i = 0; i < COLLECTIONS.length; i++) {
        var colName = COLLECTIONS[i];
        var rows = seedData[colName];
        if (!Array.isArray(rows)) continue;

        var sheet = getOrCreateSheet(ss, colName);
        if (force || sheet.getLastRow() <= 1) {
          writeObjectsToSheet(sheet, rows);
          seededTabs.push(colName);
        }
      }

      return jsonResponse({
        ok: true,
        seededTabs: seededTabs,
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'upsert_row') {
      var sheetName = body.sheet;
      var rowObj = body.row;

      if (!sheetName || !rowObj || !rowObj.id) {
        return jsonResponse({
          ok: false,
          error: 'upsert_row requires sheet name and row object with id',
        });
      }

      var targetSheet = getOrCreateSheet(ss, sheetName);
      upsertObjectInSheet(targetSheet, rowObj);

      if (body.notifyEmail && body.notifySubject && body.notifyBody) {
        safeSendEmail(body.notifyEmail, body.notifySubject, body.notifyBody);
      }

      return jsonResponse({
        ok: true,
        sheet: sheetName,
        id: rowObj.id,
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'sync_collection') {
      var colSheetName = body.sheet;
      var colRows = body.rows || [];
      if (!colSheetName) {
        return jsonResponse({ ok: false, error: 'sync_collection requires sheet name' });
      }
      var colSheet = getOrCreateSheet(ss, colSheetName);
      writeObjectsToSheet(colSheet, colRows);

      return jsonResponse({
        ok: true,
        sheet: colSheetName,
        count: colRows.length,
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'upload_file') {
      var fileName = body.fileName || ('upload_' + Date.now());
      var mimeType = body.mimeType || 'application/octet-stream';
      var base64Data = body.base64Data || '';

      if (!base64Data) {
        return jsonResponse({ ok: false, error: 'upload_file requires base64Data' });
      }

      var folder = getOrCreateDriveFolder(DRIVE_FOLDER_NAME);
      var bytes = Utilities.base64Decode(base64Data);
      var blob = Utilities.newBlob(bytes, mimeType, fileName);
      var driveFile = folder.createFile(blob);

      try {
        driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (shareErr) {
        // Fallback if domain policy restricts Anyone-with-link sharing
      }

      var fileId = driveFile.getId();
      var viewUrl = driveFile.getUrl();
      var downloadUrl = 'https://drive.google.com/uc?export=download&id=' + fileId;
      var imagePreviewUrl =
        mimeType.indexOf('image/') === 0
          ? 'https://drive.google.com/thumbnail?id=' + fileId + '&sz=w1600'
          : viewUrl;

      return jsonResponse({
        ok: true,
        driveFileId: fileId,
        viewUrl: viewUrl,
        downloadUrl: downloadUrl,
        previewUrl: imagePreviewUrl,
        sizeBytes: driveFile.getSize(),
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'create_calendar_event') {
      var meeting = body.meeting || {};
      var createdEventId = null;
      try {
        if (meeting.date) {
          var startDate = new Date(meeting.date + 'T10:00:00');
          var endDate = new Date(startDate.getTime() + 45 * 60 * 1000);
          var calEvent = CalendarApp.getDefaultCalendar().createEvent(
            meeting.title || 'Tenspick Portal Meeting',
            startDate,
            endDate,
            {
              description: (meeting.notes || '') + '\nMeeting Link: ' + (meeting.meetUrl || ''),
            }
          );
          createdEventId = calEvent.getId();
        }
      } catch (calErr) {
        // Ignore if Calendar scope wasn't granted yet
      }

      if (ADMIN_NOTIFICATION_EMAIL) {
        safeSendEmail(
          ADMIN_NOTIFICATION_EMAIL,
          'New Meeting Scheduled: ' + (meeting.title || 'Tenspick Call'),
          'Date: ' + (meeting.date || '') + '\nTime: ' + (meeting.time || '') + '\nNotes: ' + (meeting.notes || '')
        );
      }

      return jsonResponse({
        ok: true,
        calendarEventId: createdEventId,
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'send_email') {
      var sent = safeSendEmail(body.to, body.subject, body.body);
      return jsonResponse({
        ok: true,
        sent: sent,
        timestamp: new Date().toISOString(),
      });
    }

    return jsonResponse({ ok: false, error: 'Unknown POST action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (releaseErr) {
      // ignore if lock was not held
    }
  }
}

// ==========================================
// DRIVE, EMAIL & SHEET HELPERS
// ==========================================

function getOrCreateDriveFolder(folderName) {
  var folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(folderName);
}

function safeSendEmail(to, subject, body) {
  var target = (to || ADMIN_NOTIFICATION_EMAIL || '').trim();
  if (!target || target.indexOf('@') === -1) return false;
  // Skip placeholder demo domain so real quota isn't wasted on bounces
  if (target.toLowerCase().indexOf('@acmecorp.io') !== -1 && !ADMIN_NOTIFICATION_EMAIL) {
    return false;
  }
  try {
    MailApp.sendEmail({
      to: target,
      subject: subject || 'Tenspick Client Portal Update',
      body: body || '',
    });
    return true;
  } catch (err) {
    return false;
  }
}

function getOrCreateSheet(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function serializeValue(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') return JSON.stringify(val);
  return val;
}

function deserializeValue(val, ssTimezone) {
  if (val === '' || val === null || val === undefined) return null;

  if (val instanceof Date) {
    return Utilities.formatDate(val, ssTimezone, 'yyyy-MM-dd');
  }

  if (typeof val === 'string') {
    var trimmed = val.trim();
    if (
      (trimmed.charAt(0) === '{' && trimmed.charAt(trimmed.length - 1) === '}') ||
      (trimmed.charAt(0) === '[' && trimmed.charAt(trimmed.length - 1) === ']')
    ) {
      try {
        return JSON.parse(trimmed);
      } catch (e) {
        return val;
      }
    }
  }

  return val;
}

function readSheetAsObjects(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) return [];

  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  var tz = ss.getSpreadsheetTimeZone();
  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0];
  var results = [];

  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    var hasValue = false;
    var obj = {};

    for (var c = 0; c < headers.length; c++) {
      var key = String(headers[c] || '').trim();
      if (!key) continue;
      var parsed = deserializeValue(row[c], tz);
      if (parsed !== null && parsed !== '') {
        hasValue = true;
      }
      obj[key] = parsed;
    }

    if (hasValue) {
      results.push(obj);
    }
  }

  return results;
}

function collectHeaders(rows) {
  var headerSet = {};
  var headers = [];

  headerSet['id'] = true;
  headers.push('id');

  for (var i = 0; i < rows.length; i++) {
    var keys = Object.keys(rows[i]);
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      if (!headerSet[key]) {
        headerSet[key] = true;
        headers.push(key);
      }
    }
  }

  return headers;
}

function applySafeTextFormatting(sheet, headers, startRow, numRows) {
  for (var c = 0; c < headers.length; c++) {
    var key = headers[c];
    if (
      key === 'id' ||
      key.toLowerCase().indexOf('date') !== -1 ||
      key.toLowerCase().indexOf('timestamp') !== -1 ||
      key.toLowerCase().indexOf('phone') !== -1 ||
      key === 'invoiceNumber' ||
      key === 'password'
    ) {
      sheet.getRange(startRow, c + 1, numRows, 1).setNumberFormat('@');
    }
  }
}

function writeObjectsToSheet(sheet, rows) {
  sheet.clearContents();
  if (!rows || rows.length === 0) return;

  var headers = collectHeaders(rows);
  var matrix = [headers];

  for (var r = 0; r < rows.length; r++) {
    var rowArr = [];
    for (var c = 0; c < headers.length; c++) {
      rowArr.push(serializeValue(rows[r][headers[c]]));
    }
    matrix.push(rowArr);
  }

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  sheet.setFrozenRows(1);

  if (matrix.length > 1) {
    applySafeTextFormatting(sheet, headers, 2, matrix.length - 1);
    sheet.getRange(2, 1, matrix.length - 1, headers.length).setValues(matrix.slice(1));
  }
}

function upsertObjectInSheet(sheet, rowObj) {
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();

  if (lastRow === 0 || lastCol === 0) {
    writeObjectsToSheet(sheet, [rowObj]);
    return;
  }

  var existingHeaders = sheet
    .getRange(1, 1, 1, lastCol)
    .getValues()[0]
    .map(function (h) {
      return String(h || '').trim();
    });

  var rowKeys = Object.keys(rowObj);
  var addedHeader = false;
  for (var k = 0; k < rowKeys.length; k++) {
    if (existingHeaders.indexOf(rowKeys[k]) === -1) {
      existingHeaders.push(rowKeys[k]);
      addedHeader = true;
    }
  }

  if (addedHeader) {
    sheet.getRange(1, 1, 1, existingHeaders.length).setValues([existingHeaders]);
    sheet.getRange(1, 1, 1, existingHeaders.length).setFontWeight('bold');
  }

  var idColIndex = existingHeaders.indexOf('id');
  var targetRowIndex = -1;

  if (idColIndex !== -1 && lastRow >= 2) {
    var idValues = sheet.getRange(2, idColIndex + 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < idValues.length; i++) {
      if (String(idValues[i][0]) === String(rowObj.id)) {
        targetRowIndex = i + 2;
        break;
      }
    }
  }

  var rowValues = [];
  for (var c = 0; c < existingHeaders.length; c++) {
    rowValues.push(serializeValue(rowObj[existingHeaders[c]]));
  }

  if (targetRowIndex === -1) {
    targetRowIndex = lastRow + 1;
  }

  applySafeTextFormatting(sheet, existingHeaders, targetRowIndex, 1);
  sheet.getRange(targetRowIndex, 1, 1, existingHeaders.length).setValues([rowValues]);
}
