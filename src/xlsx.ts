/**
 * Spreadsheet files from a `mindoo.table@1` table, without a library: a one-sheet .xlsx
 * workbook (dates as real dates, durations as [h]:mm, money with two decimals, a bold
 * header, optional preamble and sums) and CSV. The workbook is a ZIP with stored
 * (uncompressed) entries, which every spreadsheet program opens; tables from apps are
 * small, so compression would not be worth a dependency.
 */
import type { MindooTable, MindooTableCell, MindooTableColumn } from "./table";
import { formatMindooTableCell } from "./table";

export const XLSX_MIME_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export const CSV_MIME_TYPE = "text/csv";

const MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

// ---- ZIP (stored entries) ----------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

/** CRC-32 as used by ZIP. */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** A ZIP archive with stored (uncompressed) entries, in the given order. */
export function zipStored(files: Record<string, Uint8Array>): Uint8Array {
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  // 1980-01-01 00:00, the earliest DOS date: archives do not change with the clock.
  const dosTime = 0;
  const dosDate = (0 << 9) | (1 << 5) | 1;
  for (const [name, data] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(8, 0, true); // stored
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true);
    locals.push(new Uint8Array(local.buffer), nameBytes, data);
    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014b50, true);
    central.setUint16(4, 20, true);
    central.setUint16(6, 20, true);
    central.setUint16(8, 0x0800, true);
    central.setUint16(10, 0, true);
    central.setUint16(12, dosTime, true);
    central.setUint16(14, dosDate, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, data.length, true);
    central.setUint32(24, data.length, true);
    central.setUint16(28, nameBytes.length, true);
    central.setUint32(42, offset, true);
    centrals.push(new Uint8Array(central.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, Object.keys(files).length, true);
  end.setUint16(10, Object.keys(files).length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  const parts = [...locals, ...centrals, new Uint8Array(end.buffer)];
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

// ---- XLSX ---------------------------------------------------------------------------------

function xmlEscape(text: string): string {
  // Characters XML 1.0 does not allow are dropped.
  // eslint-disable-next-line no-control-regex
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** 0 → "A", 27 → "AB". */
function columnLetters(index: number): string {
  let letters = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) letters = String.fromCharCode(65 + ((n - 1) % 26)) + letters;
  return letters;
}

function isoToSerial(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return (Date.UTC(year!, month! - 1, day!) - Date.UTC(1899, 11, 30)) / 86_400_000;
}

export interface MindooTableXlsxOptions {
  /** Sheet name; default the table's title, else "Sheet1" (cut to Excel's 31 characters). */
  sheetName?: string;
  /** Rows above the table (a title, the period), written as bold text in column A. */
  preamble?: string[];
  /** Adds a row with sums of the duration, money and number columns, labelled with this. */
  totalLabel?: string;
}

/**
 * A one-sheet workbook from a `mindoo.table@1` table: dates as real dates, durations as
 * [h]:mm, money with two decimals, a bold header and optional sums (as formulas).
 */
export function mindooTableToXlsx(table: MindooTable, options: MindooTableXlsxOptions = {}): Uint8Array {
  // Style indexes: 0 normal, 1 bold, 2 date, 3 duration, 4 money, 5 bold duration, 6 bold money.
  const styleOf: Record<string, number> = { date: 2, duration: 3, money: 4, number: 0, text: 0 };
  const rows: string[] = [];
  let rowNumber = 0;
  const cellXml = (column: number, content: string) => `<c r="${columnLetters(column)}${rowNumber}"${content}</c>`;
  for (const line of options.preamble ?? []) {
    rowNumber += 1;
    rows.push(`<row r="${rowNumber}">${cellXml(0, ` t="inlineStr" s="1"><is><t xml:space="preserve">${xmlEscape(line)}</t></is>`)}</row>`);
  }
  if (options.preamble?.length) rowNumber += 1;
  rowNumber += 1;
  const headerRow = rowNumber;
  rows.push(`<row r="${rowNumber}">${table.columns.map((column, index) => cellXml(index, ` t="inlineStr" s="1"><is><t>${xmlEscape(column.label)}</t></is>`)).join("")}</row>`);
  for (const values of table.rows) {
    rowNumber += 1;
    const cells = table.columns.map((column, index) => {
      const value = values[index];
      if (value === null || value === undefined || value === "") return "";
      if (column.type === "date" && typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return cellXml(index, ` s="2"><v>${isoToSerial(value)}</v>`);
      if (column.type === "duration" && typeof value === "number") return cellXml(index, ` s="3"><v>${value / 1440}</v>`);
      if ((column.type === "money" || column.type === "number") && Number.isFinite(Number(value))) return cellXml(index, ` s="${styleOf[column.type]}"><v>${Number(value)}</v>`);
      return cellXml(index, ` t="inlineStr"><is><t xml:space="preserve">${xmlEscape(String(value))}</t></is>`);
    });
    rows.push(`<row r="${rowNumber}">${cells.join("")}</row>`);
  }
  if (options.totalLabel && table.rows.length) {
    const first = headerRow + 1;
    const last = rowNumber;
    rowNumber += 1;
    const cells = table.columns.map((column, index) => {
      if (index === 0) return cellXml(0, ` t="inlineStr" s="1"><is><t>${xmlEscape(options.totalLabel!)}</t></is>`);
      if (column.type === "duration" || column.type === "money" || column.type === "number") {
        const letters = columnLetters(index);
        return cellXml(index, ` s="${column.type === "duration" ? 5 : column.type === "money" ? 6 : 1}"><f>SUM(${letters}${first}:${letters}${last})</f>`);
      }
      return "";
    });
    rows.push(`<row r="${rowNumber}">${cells.join("")}</row>`);
  }
  const widths = table.columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.type === "text" ? 36 : 14}" customWidth="1"/>`).join("");
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="${MAIN_NS}"><cols>${widths}</cols><sheetData>${rows.join("")}</sheetData></worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="${MAIN_NS}"><numFmts count="2"><numFmt numFmtId="164" formatCode="[h]:mm"/><numFmt numFmtId="165" formatCode="#,##0.00"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="165" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs>
</styleSheet>`;
  const name = xmlEscape((options.sheetName ?? table.title ?? "Sheet1").replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Sheet1");
  const utf8 = (text: string) => new TextEncoder().encode(text);
  return zipStored({
    "[Content_Types].xml": utf8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`),
    "_rels/.rels": utf8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    "xl/workbook.xml": utf8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="${MAIN_NS}" xmlns:r="${REL_NS}"><sheets><sheet name="${name}" sheetId="1" r:id="rId1"/></sheets></workbook>`),
    "xl/_rels/workbook.xml.rels": utf8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    "xl/worksheets/sheet1.xml": utf8(sheet),
    "xl/styles.xml": utf8(styles),
  });
}

// ---- CSV ----------------------------------------------------------------------------------

export interface MindooTableCsvOptions {
  /** Field separator; default ",". Spreadsheets in locales with a decimal comma expect ";". */
  separator?: "," | ";" | "\t";
  /** Cell text; default `formatMindooTableCell` (ISO dates, durations as h:mm, money as stored). */
  format?: (value: MindooTableCell, column: MindooTableColumn) => string;
}

/** RFC 4180 CSV with a header row and CRLF line ends; fields with separators, quotes or line breaks are quoted. */
export function mindooTableToCsv(table: MindooTable, options: MindooTableCsvOptions = {}): string {
  const separator = options.separator ?? ",";
  const format = options.format ?? ((value: MindooTableCell, column: MindooTableColumn) => formatMindooTableCell(value, column.type));
  const field = (text: string) => (/["\r\n]/.test(text) || text.includes(separator) ? `"${text.replace(/"/g, '""')}"` : text);
  const lines = [table.columns.map((column) => field(column.label)).join(separator), ...table.rows.map((row) => table.columns.map((column, index) => field(format(row[index] ?? null, column))).join(separator))];
  return lines.join("\r\n") + "\r\n";
}
