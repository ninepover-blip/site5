/**
 * Atelier Juris — приём заявок сайта в отдельную Google-таблицу.
 * Telegram и webhook бота не используются.
 */

var SHEET_ID = '1uZcP0HOsGHNPn0-lfu9asf27P2LgFjmfP7KR3QkUp7w';
var SHEET_NAME = 'Лист1';

var COLUMNS = [
  'name',
  'phone',
  'email',
  'lossAmount',
  'message',
  'Google Click ID',
  'Conversion Name',
  'Conversion Time',
  'gbraid',
  'gad_campaignid',
  'review',
  'Website Domain'
];

function doGet() {
  var sheet = ensureSheet();
  return jsonResponse({
    result: 'success',
    message: 'Atelier Juris lead endpoint is active',
    sheet: sheet.getName()
  });
}

function doPost(e) {
  try {
    var data = parseRequest(e);
    var sheet = ensureSheet();
    var row = COLUMNS.map(function (column) {
      var value = data[column];
      return value === undefined || value === null ? '' : String(value);
    });
    sheet.appendRow(row);
    return jsonResponse({ result: 'success' });
  } catch (error) {
    console.error(error);
    return jsonResponse({ result: 'error', message: String(error.message || error) });
  }
}

function parseRequest(e) {
  if (!e || !e.postData || !e.postData.contents) {
    throw new Error('Пустой запрос');
  }
  try {
    return JSON.parse(e.postData.contents);
  } catch (error) {
    return e.parameter || {};
  }
}

function ensureSheet() {
  var spreadsheet = SpreadsheetApp.openById(SHEET_ID);
  var sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);

  // Synchronize the header row without touching existing leads.
  sheet.getRange(1, 1, 1, COLUMNS.length).setValues([COLUMNS]);
  sheet.setFrozenRows(1);
  return sheet;
}

function testConnection() {
  var sheet = ensureSheet();
  Logger.log('Подключено: ' + sheet.getParent().getName() + ' / ' + sheet.getName());
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
