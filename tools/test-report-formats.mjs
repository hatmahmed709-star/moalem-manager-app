import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../report-formats.js", import.meta.url), "utf8");
const window = {};
vm.runInNewContext(source, { window, Blob, TextEncoder, Uint8Array, Uint32Array, DataView, Set, String, Object, TypeError, RangeError });
const { buildXlsx, buildDocx, renderReportImage } = window.MoalemReportFormats;
const palette={primary:"123A6D",accent:"D8A31A",surface:"FFFFFF",surface2:"F2F4F7",text:"172332",onPrimary:"FFFFFF",border:"C9D2DC"};
const rows = [["ت", "اسم التلميذ", "التقدير", "الملاحظات"]];
for (let i = 1; i <= 40; i++) rows.push([i, "التلميذ " + i + " — أحمد محمد علي", i % 10, "متابعة القراءة والنشاط"]);
const blob = buildXlsx([
  { name: "سجل التلاميذ", rows },
  { name: "سجل الدرجات", rows: rows.slice(0, 12) },
  { name: "سجل التلاميذ", rows: rows.slice(0, 3) }
],{palette});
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
const xlsxStyles=files.get("xl/styles.xml");
assert.match(xlsxStyles,/rgb="FF123A6D"/,"Excel header fill should use the active primary color");
assert.match(xlsxStyles,/rgb="FFFFFFFF"/,"Excel header text should use the contrasting theme color");
assert.match(files.get("xl/worksheets/sheet1.xml"),/<c r="A1" t="inlineStr" s="1">/,"Excel first row should use the colored header style");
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

function readStoredZip(zipBytes) {
  const decoder = new TextDecoder();
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  const entries = new Map();
  let cursor = 0;
  while (cursor + 4 <= zipBytes.length && view.getUint32(cursor, true) === 0x04034B50) {
    const nameLength = view.getUint16(cursor + 26, true);
    const extraLength = view.getUint16(cursor + 28, true);
    const size = view.getUint32(cursor + 18, true);
    const name = decoder.decode(zipBytes.subarray(cursor + 30, cursor + 30 + nameLength));
    const start = cursor + 30 + nameLength + extraLength;
    entries.set(name, decoder.decode(zipBytes.subarray(start, start + size)));
    cursor = start + size;
  }
  return entries;
}

const docxRows = [["ت", "اسم التلميذ", "الملاحظات"]];
for (let i = 1; i <= 70; i++) docxRows.push([i, "تلميذ رقم " + i + " — أحمد محمد علي", "متابعة القراءة & النشاط"]);
const docx = buildDocx({
  title: "الملف المدرسي الشامل",
  schoolName: "مدرسة القادسية الابتدائية للبنين",
  teacherName: "أكرم حاتم الغزالي",
  academicYear: "٢٠٢٦–٢٠٢٧",
  sections: [{ title: "سجل التلاميذ", rows: docxRows }],palette
});
assert.equal(docx.type, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
const docxParts = readStoredZip(new Uint8Array(await docx.arrayBuffer()));
assert.ok(docxParts.has("[Content_Types].xml"));
assert.ok(docxParts.has("_rels/.rels"));
assert.ok(docxParts.has("word/document.xml"));
assert.ok(docxParts.has("word/styles.xml"));
const documentXml = docxParts.get("word/document.xml");
assert.match(documentXml, /مدرسة القادسية الابتدائية للبنين/);
assert.match(documentXml, /معلم المادة: أكرم حاتم الغزالي/);
assert.match(documentXml, /٢٠٢٦–٢٠٢٧/);
assert.match(documentXml, /w:shd w:val="clear" w:color="auto" w:fill="123A6D"/,"Word table headings should use the active primary color");
assert.match(documentXml, /<w:color w:val="FFFFFF"\/>/,"Word header text should use a contrasting color");
assert.match(documentXml, /<w:color w:val="D8A31A"\/>/,"Word report title should use the active accent color");
assert.match(documentXml, /w:bidi/);
assert.match(documentXml, /w:rtl/);
assert.match(documentXml, /تلميذ رقم 70 — أحمد محمد علي/);
assert.match(documentXml, /متابعة القراءة &amp; النشاط/);
assert.equal((documentXml.match(/<w:tr>/g) || []).length, 71);
assert.throws(() => buildDocx({ title: "ناقص", sections: [] }), /أقسام مستند Word/);
console.log("DOCX OOXML tests passed: ZIP structure, Arabic RTL, school/teacher metadata, escaped content and 70 historical rows.");

{
  const drawnColors=[];
  const context={
    font:"",direction:"",textAlign:"",lineWidth:1,
    measureText:value=>({width:String(value).length*12}),
    setTransform(){},fillRect(){drawnColors.push(this.fillStyle);},fillText(){drawnColors.push(this.fillStyle);},strokeRect(){drawnColors.push(this.strokeStyle);}
  };
  Object.defineProperty(context,"fillStyle",{get(){return this._fillStyle;},set(value){this._fillStyle=value;}});
  Object.defineProperty(context,"strokeStyle",{get(){return this._strokeStyle;},set(value){this._strokeStyle=value;}});
  const canvas={width:0,height:0,getContext:()=>context,toBlob(callback,mimeType){callback(new Blob(["image"],{type:mimeType}));}};
  window.document={createElement:()=>canvas};
  const image=await renderReportImage({title:"تقرير ملون",schoolName:"مدرسة القادسية",sections:[{title:"الدرجات",rows:[["التلميذ","التقدير"],["أحمد","ممتاز"]]}]},{mimeType:"image/png",palette});
  assert.equal(image.type,"image/png");
  assert.ok(drawnColors.includes("#123A6D"),"image header should use active primary color");
  assert.ok(drawnColors.includes("#D8A31A"),"image title should use active accent color");
  assert.ok(drawnColors.includes("#F2F4F7"),"image body rows should retain a light paper surface");
  assert.ok(drawnColors.includes("#172332"),"image text should remain legible on paper");
}
console.log("Theme-color report tests passed: XLSX header styles, DOCX fills/text, and PNG palette rendering.");
