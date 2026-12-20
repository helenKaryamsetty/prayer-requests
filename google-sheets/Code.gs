function doPost(e) {
  const spreadsheetId = '1TCMDDswbeq1eD-QBHZkC7MjrarFs_u7AQmecGv3f0gs';

  try {
    const data = JSON.parse(e.postData.contents);
    if (!spreadsheetId) {
      return jsonResponse({ success: false });
    }
    if (
      typeof data.name !== 'string' || !data.name.trim() || data.name.length > 100 ||
      typeof data.gender !== 'string' ||
      typeof data.phone !== 'string' || !/^[+0-9() .-]{7,20}$/.test(data.phone) || (data.phone.match(/\d/g) || []).length < 7 ||
      typeof data.category !== 'string' ||
      typeof data.request !== 'string' || !data.request.trim() || data.request.length > 5000
    ) {
      return jsonResponse({ success: false });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
      let sheet = spreadsheet.getSheetByName('Prayer Requests');
      if (!sheet) {
        sheet = spreadsheet.insertSheet('Prayer Requests');
        sheet.appendRow(['Submitted at', 'Name', 'Gender', 'Phone Number', 'Prayer Category', 'Prayer Request']);
        sheet.setFrozenRows(1);
      }
      sheet.appendRow([new Date(), safeCell(data.name), safeCell(data.gender), safeCell(data.phone), safeCell(data.category), safeCell(data.request)]);
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
    return jsonResponse({ success: true });
  } catch (error) {
    console.error('Could not save prayer request.');
    return jsonResponse({ success: false });
  }
}

function safeCell(value) {
  // The leading apostrophe stores user input as text, not a spreadsheet formula.
  return "'" + value.trim();
}

function jsonResponse(result) {
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}
