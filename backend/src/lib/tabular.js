import ExcelJS from 'exceljs';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { badRequest } from './errors.js';

export const FORMATS = {
  csv: 'text/csv; charset=utf-8',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  json: 'application/json; charset=utf-8',
};

// Spreadsheet programs run cells starting with = + - @ as formulas, so we escape them with '
const escapeCell = (v) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
const unescapeCell = (v) => (typeof v === 'string' && /^'[=+\-@\t\r]/.test(v) ? v.slice(1) : v);
const plain = (v) => (v instanceof Date ? v.toISOString() : v !== null && typeof v === 'object' ? JSON.stringify(v) : v);

/** rows -> Buffer in the wanted format */
export async function toFile(rows, columns, format, sheetName = 'Data') {
  const clean = rows.map((r) => Object.fromEntries(columns.map((c) => [c, plain(r[c]) ?? null])));
  if (format === 'json') return Buffer.from(JSON.stringify(clean, null, 2));
  const safe = clean.map((r) => Object.fromEntries(columns.map((c) => [c, escapeCell(r[c])])));
  if (format === 'csv') return Buffer.from('\uFEFF' + stringify(safe, { header: true, columns }));
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet(sheetName.slice(0, 31));
  sheet.columns = columns.map((c) => ({ header: c, key: c, width: Math.min(40, Math.max(14, c.length + 4)) }));
  sheet.getRow(1).font = { bold: true };
  sheet.addRows(safe);
  return Buffer.from(await book.xlsx.writeBuffer());
}

/** Uploaded file -> array of plain objects. Empty cells are left out. */
export async function fromFile(buffer, filename) {
  const ext = filename.split('.').pop().toLowerCase();
  let rows;
  try {
    if (ext === 'json') rows = JSON.parse(buffer.toString('utf8'));
    else if (ext === 'csv') rows = parse(buffer, { columns: true, bom: true, trim: true, skip_empty_lines: true });
    else if (ext === 'xlsx') rows = await readXlsx(buffer);
  } catch (err) {
    throw badRequest(`The file could not be read: ${err.message}`);
  }
  if (!rows) throw badRequest('Use a .csv, .xlsx or .json file');
  if (!Array.isArray(rows) || rows.some((r) => r === null || typeof r !== 'object' || Array.isArray(r))) {
    throw badRequest('The file must contain a list of records');
  }
  return rows.map((r) =>
    Object.fromEntries(Object.entries(r).map(([k, v]) => [k.trim(), unescapeCell(v)]).filter(([, v]) => v !== '' && v !== null)),
  );
}

async function readXlsx(buffer) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(buffer);
  const sheet = book.worksheets[0];
  if (!sheet) return [];
  const headers = [];
  sheet.getRow(1).eachCell((cell, col) => (headers[col] = cell.text.trim()));
  const rows = [];
  sheet.eachRow((row, n) => {
    if (n === 1) return;
    const item = {};
    headers.forEach((h, col) => (item[h] = row.getCell(col).text));
    rows.push(item);
  });
  return rows;
}

export function sendFile(res, buffer, format, name) {
  res.setHeader('Content-Type', FORMATS[format]);
  res.setHeader('Content-Disposition', `attachment; filename="${name}.${format}"`);
  res.send(buffer);
}
