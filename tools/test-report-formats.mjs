import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../report-formats.js", import.meta.url), "utf8");
const window = {};
vm.runInNewContext(source, { window, Blob, TextEncoder, Uint8Array, Uint32Array, DataView, Set, String, Object, TypeError, RangeError });
const { buildXlsx } = window.MoalemReportFormats;
const rows = [["ت", "اسم التلميذ", "التقدير", "الملاحظات"]];
for (let i = 1; i <= 40; i++) rows.push([i, "التلميذ " + i + " — أحمد محمد علي", i % 10, "متابعة القراءة والنشاط"]);
const blob = buildXlsx([
  { name: "سجل التلاميذ", rows },
  { name: "سجل الدرجات", rows.slice(0, 12) },
  { name: "سجل التلاميذ", rows.slice(0, 3) }
]);
assert.equal(blob.type, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
const bytes = new Uint8Array(await blob.arrayBuffer());
assert.ok(bytes.length > 500, "XLSX package should contain real OOXML parts");

const decoder = new TextDecoder();
const files = new Map();
const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
let offset = 0;
while (offset + 4 <= bytes.length && view.getUint32(offset, true) === 0x04034B50) {
  const nameLength = view.getUint16(offset + 26, true);
  const extraLength = view.getUint16(offset + 28, true);
  const size = view.getUint32(offset + 18, true);
  const name = decoder.decode(bytes.subarray(offset + 30, offset + 30 + nameLength));
  const start = offset + 30 + nameLength + extraLength;
  files.set(name, decoder.decode(bytes.subarray(start, start + size)));
  offset = start + size;
}
for (const name of ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/styles.xml", "xl/worksheets/sheet1.xml", "xl/worksheets/sheet2.xml", "xl/worksheets/sheet3.xml"]) {
  assert.ok(files.has(name), "Missing OOXML part: " + name);
}
const workbook = files.get("xl/workbook.xml");
assert.match(workbook, /name="سجل التلاميذ"/);
assert.match(workbook, /name="سجل التلاميذ 2"/, "duplicate worksheet names should be made unique");
const sheet = files.get("xl/worksheets/sheet1.xml");
assert.match(sheet, /اسم التلميذ/);
assert.match(sheet, /التلميذ 40 — أحمد محمد علي/);
assert.equal((sheet.match(/<row r=/g) || []).length, 41);
assert.match(sheet, /<c r="A2" t="n"><v>1<\/v><\/c>/);
assert.match(sheet, /<c r="C2" t="n"><v>1<\/v><\/c>/);
assert.match(sheet, /xml:space="preserve"/);
assert.throws(() => buildXlsx([]), /ورقة بيانات/);
assert.throws(() => buildXlsx(Array.from({ length: 21 }, (_, i) => ({ name: "ورقة " + i, rows: [] }))), /عدد أوراق/);
console.log("XLSX OOXML tests passed: ZIP structure, workbook relationships, unique sheet names, Arabic cells, numeric cells and 40-row integrity.");
