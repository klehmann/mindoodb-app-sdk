import { describe, expect, it } from "vitest";

import { createMindooTable } from "./table";
import { crc32, mindooTableToCsv, mindooTableToXlsx, zipStored } from "./xlsx";

/** Reads a stored ZIP back through its central directory, checking every CRC. */
function unzipStored(bytes: Uint8Array): Record<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const out: Record<string, string> = {};
  for (let i = 0; i < count; i++) {
    expect(view.getUint32(at, true)).toBe(0x02014b50);
    const crc = view.getUint32(at + 16, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    expect(view.getUint32(local, true)).toBe(0x04034b50);
    const dataStart = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const data = bytes.subarray(dataStart, dataStart + size);
    expect(crc32(data)).toBe(crc);
    out[name] = new TextDecoder().decode(data);
    at += 46 + nameLength;
  }
  return out;
}

const table = createMindooTable(
  [
    { key: "date", label: "Date", type: "date" },
    { key: "what", label: "Resource & use", type: "text" },
    { key: "minutes", label: "Booked", type: "duration" },
    { key: "amount", label: "Revenue", type: "money" },
  ],
  [
    ["2026-12-09", "Dryer hood 2", 95, "120.50"],
    ["2026-12-10", 'Chair "A", left', 30, null],
  ],
  { title: "Usage", currency: "EUR" },
);

describe("zipStored", () => {
  it("computes the standard CRC-32", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("writes entries that read back with matching CRCs", () => {
    const files = unzipStored(zipStored({ "a.txt": new TextEncoder().encode("hello"), "dir/ü.xml": new TextEncoder().encode("<x/>") }));
    expect(files).toEqual({ "a.txt": "hello", "dir/ü.xml": "<x/>" });
  });
});

describe("mindooTableToXlsx", () => {
  it("writes a workbook with typed cells, a bold header, a preamble and sums", () => {
    const files = unzipStored(mindooTableToXlsx(table, { preamble: ["Resource usage", "December 2026"], totalLabel: "Total" }));
    expect(Object.keys(files)).toEqual(["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/worksheets/sheet1.xml", "xl/styles.xml"]);
    const sheet = files["xl/worksheets/sheet1.xml"]!;
    // Preamble in rows 1–2, a blank row, the header in row 4.
    expect(sheet).toContain('<c r="A1" t="inlineStr" s="1"><is><t xml:space="preserve">Resource usage</t></is></c>');
    expect(sheet).toContain('<c r="B4" t="inlineStr" s="1"><is><t>Resource &amp; use</t></is></c>');
    // 2026-12-09 is serial 46365; 95 minutes as a fraction of a day; money as a number.
    expect(sheet).toContain('<c r="A5" s="2"><v>46365</v></c>');
    expect(sheet).toContain(`<c r="C5" s="3"><v>${95 / 1440}</v></c>`);
    expect(sheet).toContain('<c r="D5" s="4"><v>120.5</v></c>');
    expect(sheet).toContain('<c r="C7" s="5"><f>SUM(C5:C6)</f></c>');
    expect(files["xl/workbook.xml"]).toContain('<sheet name="Usage"');
  });
});

describe("mindooTableToCsv", () => {
  it("quotes what needs quoting and writes durations as h:mm", () => {
    expect(mindooTableToCsv(table)).toBe('Date,Resource & use,Booked,Revenue\r\n2026-12-09,Dryer hood 2,1:35,120.50\r\n2026-12-10,"Chair ""A"", left",0:30,\r\n');
    expect(mindooTableToCsv(table, { separator: ";" }).split("\r\n")[2]).toBe('2026-12-10;"Chair ""A"", left";0:30;');
  });
});
