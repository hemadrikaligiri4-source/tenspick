// Google Sheets + Google Drive Real-Time Sync API Client
// Communicates with your deployed Google Apps Script Web App URL

const REQUEST_TIMEOUT_MS = 25000;
const MAX_DRIVE_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB safe limit (base64 < 50 MB Apps Script cap)

export function validateAppsScriptUrl(url) {
  const trimmed = (url || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter your Google Apps Script Web App URL.' };
  }
  if (!trimmed.startsWith('https://script.google.com/macros/s/')) {
    return {
      valid: false,
      error:
        'URL must start with https://script.google.com/macros/s/.../exec (from Deploy -> New deployment -> Web app).',
    };
  }
  return { valid: true, url: trimmed };
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    const text = await response.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(
        'Received non-JSON response from Google Apps Script. Make sure "Who has access" is set to "Anyone" in Deploy settings.'
      );
    }
    if (!json.ok) {
      throw new Error(json.error || 'Google Sheets API returned an error.');
    }
    return json;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Request to Google Sheets timed out. Please check your internet connection.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function testSheetsConnection(url) {
  const check = validateAppsScriptUrl(url);
  if (!check.valid) throw new Error(check.error);
  const sep = check.url.includes('?') ? '&' : '?';
  return fetchWithTimeout(`${check.url}${sep}action=ping&t=${Date.now()}`, {
    method: 'GET',
  });
}

export async function pullAllFromSheets(url) {
  const check = validateAppsScriptUrl(url);
  if (!check.valid) throw new Error(check.error);
  const sep = check.url.includes('?') ? '&' : '?';
  return fetchWithTimeout(`${check.url}${sep}action=pull&t=${Date.now()}`, {
    method: 'GET',
  });
}

async function postToSheets(url, payload) {
  const check = validateAppsScriptUrl(url);
  if (!check.valid) throw new Error(check.error);

  return fetchWithTimeout(check.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
}

export async function seedAllToSheets(url, data, force = false) {
  return postToSheets(url, {
    action: 'seed_all',
    data,
    force,
  });
}

export async function upsertRowToSheets(url, sheet, row, notifyOptions = {}) {
  return postToSheets(url, {
    action: 'upsert_row',
    sheet,
    row,
    ...notifyOptions,
  });
}

export async function syncCollectionToSheets(url, sheet, rows) {
  return postToSheets(url, {
    action: 'sync_collection',
    sheet,
    rows,
  });
}

export async function deleteRowFromSheets(url, sheet, id, driveFileId = null) {
  return postToSheets(url, {
    action: 'delete_row',
    sheet,
    id,
    driveFileId,
  });
}

export async function loginViaSheets(url, email, password) {
  return postToSheets(url, {
    action: 'login',
    email,
    password,
  });
}

export async function registerViaSheets(url, { name, username, email, company, password }) {
  return postToSheets(url, {
    action: 'register',
    name,
    username,
    email,
    company,
    password,
  });
}

export async function changePasswordViaSheets(url, userId, newPassword) {
  return postToSheets(url, {
    action: 'change_password',
    userId,
    newPassword,
  });
}

export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_DRIVE_UPLOAD_BYTES) {
      reject(
        new Error(
          `File "${file.name}" exceeds the 20 MB direct Google Apps Script upload limit. For larger videos, paste an external Drive/Cloud link.`
        )
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read file from disk.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadFileToDrive(url, file) {
  const base64Data = await readFileAsBase64(file);
  return postToSheets(url, {
    action: 'upload_file',
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    base64Data,
  });
}

export async function createCalendarEventInSheets(url, meeting) {
  return postToSheets(url, {
    action: 'create_calendar_event',
    meeting,
  });
}

export async function sendEmailViaSheets(url, { to, subject, body }) {
  return postToSheets(url, {
    action: 'send_email',
    to,
    subject,
    body,
  });
}

export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
