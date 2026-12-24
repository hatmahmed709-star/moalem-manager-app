"use strict";
(function (root) {
  const encoder = new TextEncoder();
  const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = 0xFFFFFFFF;
    for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function write16(view, offset, value) { view.setUint16(offset, value, true); }
  function write32(view, offset, value) { view.setUint32(offset, value >>> 0, true); }

  function zipStored(entries, mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
    const localParts = [], centralParts = [];
    let localOffset = 0;
    for (const entry of entries) {
      const name = encoder.encode(entry.name);
      const data = typeof entry.content === "string" ? encoder.encode(entry.content) : entry.content;
      const crc = crc32(data);
      const local = new Uint8Array(30 + name.length + data.length);
      const lv = new DataView(local.buffer);
      write32(lv, 0, 0x04034B50); write16(lv, 4, 20); write16(lv, 6, 0x0800);
      write16(lv, 8, 0); write16(lv, 10, 0); write16(lv, 12, 0);
      write32(lv, 14, crc); write32(lv, 18, data.length); write32(lv, 22, data.length);
      write16(lv, 26, name.length); write16(lv, 28, 0);
      local.set(name, 30); local.set(data, 30 + name.length);
      localParts.push(local);

      const central = new Uint8Array(46 + name.length);
      const cv = new DataView(central.buffer);
      write32(cv, 0, 0x02014B50); write16(cv, 4, 20); write16(cv, 6, 20);
      write16(cv, 8, 0x0800); write16(cv, 10, 0);
      write16(cv, 12, 0); write16(cv, 14, 0);
      write32(cv, 16, crc); write32(cv, 20, data.length); write32(cv, 24, data.length);
      write16(cv, 28, name.length); write16(cv, 30, 0); write16(cv, 32, 0);
      write16(cv, 34, 0); write16(cv, 36, 0); write32(cv, 38, 0);
      write32(cv, 42, localOffset); central.set(name, 46);
      centralParts.push(central);
      localOffset += local.length;
    }
    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const end = new Uint8Array(22), ev = new DataView(end.buffer);
    write32(ev, 0, 0x06054B50); write16(ev, 4, 0); write16(ev, 6, 0);
    write16(ev, 8, entries.length); write16(ev, 10, entries.length);
    write32(ev, 12, centralSize); write32(ev, 16, localOffset); write16(ev, 20, 0);
    return new Blob([...localParts, ...centralParts, end], { type: mimeType });
  }

  function xmlEscape(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
  }

  function columnName(index) {
    let name = "";
    for (let value = index + 1; value > 0; value = Math.floor((value - 1) / 26)) name = String.fromCharCode(65 + ((value - 1) % 26)) + name;
    return name;
  }

  function uniqueSheetNames(sheets) {
    const used = new Set();
    return sheets.map((sheet, index) => {
      const base = String(sheet.name || "بيانات " + (index + 1)).replace(/[\\/?*:[\]]/g, " ").trim().slice(0, 31) || "Sheet" + (index + 1);
      let name = base, suffix = 2;
      while (used.has(name.toLowerCase())) {
        const tail = " " + suffix++;
        name = base.slice(0, 31 - tail.length) + tail;
      }
      used.add(name.toLowerCase());
      return { ...sheet, name };
    });
  }

  function worksheetXml(rows) {
    const content = (Array.isArray(rows) ? rows : []).map((row, rowIndex) => {
      const cells = (Array.isArray(row) ? row : [row]).map((value, columnIndex) => {
        const ref = columnName(columnIndex) + (rowIndex + 1);
        if (typeof value === "number" && Number.isFinite(value)) return '<c r="' + ref + '" t="n"><v>' + value + '</v></c>';
        const text = xmlEscape(value);
        return '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + text + '</t></is></c>';
      }).join("");
      return '<row r="' + (rowIndex + 1) + '">' + cells + '</row>';
    }).join("");
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + content + '</sheetData></worksheet>';
  }

  function buildXlsx(sheets) {
    if (!Array.isArray(sheets) || !sheets.length) throw new TypeError("يجب توفير ورقة بيانات واحدة على الأقل");
    if (sheets.length > 20) throw new RangeError("عدد أوراق المصنف يتجاوز الحد المدعوم");
    const normalized = uniqueSheetNames(sheets);
    const workbookSheets = normalized.map((sheet, index) => '<sheet name="' + xmlEscape(sheet.name) + '" sheetId="' + (index + 1) + '" r:id="rId' + (index + 1) + '"/>').join("");
    const workbookRels = normalized.map((sheet, index) => '<Relationship Id="rId' + (index + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (index + 1) + '.xml"/>').join("");
    const contentTypes = normalized.map((sheet, index) => '<Override PartName="/xl/worksheets/sheet' + (index + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("");
    const entries = [
      { name: "[Content_Types].xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + contentTypes + '</Types>' },
      { name: "_rels/.rels", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: "xl/workbook.xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + workbookSheets + '</sheets></workbook>' },
      { name: "xl/_rels/workbook.xml.rels", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + workbookRels + '<Relationship Id="rId' + (normalized.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: "xl/styles.xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Arial"/></font></fonts><fills count="1"><fill><patternFill patternType="none"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf xfId="0"/></cellXfs></styleSheet>' }
    ];
    normalized.forEach((sheet, index) => entries.push({ name: "xl/worksheets/sheet" + (index + 1) + ".xml", content: worksheetXml(sheet.rows) }));
    return zipStored(entries);
  }


  function docxParagraph(text, bold = false, size = 22) {
    return '<w:p><w:pPr><w:bidi/><w:jc w:val="right"/></w:pPr><w:r><w:rPr><w:rtl/><w:lang w:val="ar-IQ"/>' +
      (bold ? '<w:b/>' : '') + '<w:sz w:val="' + size + '"/></w:rPr><w:t xml:space="preserve">' +
      xmlEscape(text) + '</w:t></w:r></w:p>';
  }

  function docxTable(rows) {
    const normalizedRows = Array.isArray(rows) ? rows : [];
    const columnCount = Math.max(1, ...normalizedRows.map(row => Array.isArray(row) ? row.length : 1));
    const grid = Array.from({ length: columnCount }, () => '<w:gridCol w:w="' + Math.floor(9000 / columnCount) + '"/>').join("");
    const body = normalizedRows.map((row, rowIndex) => {
      const values = Array.isArray(row) ? row : [row];
      const cells = Array.from({ length: columnCount }, (_, columnIndex) => {
        const value = values[columnIndex] ?? "";
        const bold = rowIndex === 0;
        return '<w:tc><w:tcPr><w:tcW w:w="' + Math.floor(9000 / columnCount) + '" w:type="dxa"/></w:tcPr>' +
          docxParagraph(value, bold, 20) + '</w:tc>';
      }).join("");
      return '<w:tr>' + cells + '</w:tr>';
    }).join("");
    return '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:bidiVisual/><w:tblLayout w:type="autofit"/>' +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="777777"/><w:left w:val="single" w:sz="4" w:space="0" w:color="777777"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="777777"/><w:right w:val="single" w:sz="4" w:space="0" w:color="777777"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="AAAAAA"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="AAAAAA"/></w:tblBorders></w:tblPr><w:tblGrid>' + grid + '</w:tblGrid>' + body + '</w:tbl>';
  }

  function buildDocx(documentData) {
    if (!documentData || typeof documentData !== "object" || !Array.isArray(documentData.sections) || !documentData.sections.length) {
      throw new TypeError("يجب توفير أقسام مستند Word");
    }
    if (documentData.sections.length > 30) throw new RangeError("عدد أقسام مستند Word يتجاوز الحد المدعوم");
    const title = String(documentData.title || "تقرير مدرسي");
    const parts = [
      docxParagraph(documentData.schoolName || "مدرسة القادسية الابتدائية للبنين", true, 30),
      docxParagraph(title, true, 28),
      docxParagraph("معلم المادة: " + (documentData.teacherName || "—") + " • العام الدراسي: " + (documentData.academicYear || "—"), false, 20)
    ];
    documentData.sections.forEach(section => {
      parts.push(docxParagraph(section.title || "بيانات التقرير", true, 24));
      if (Array.isArray(section.rows) && section.rows.length) parts.push(docxTable(section.rows));
      else parts.push(docxParagraph("لا توجد سجلات في هذا القسم.", false, 20));
    });
    const documentXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      parts.join("") + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720" w:header="360" w:footer="360" w:gutter="0"/></w:sectPr></w:body></w:document>';
    const entries = [
      { name: "[Content_Types].xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>' },
      { name: "_rels/.rels", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
      { name: "word/document.xml", content: documentXml },
      { name: "word/styles.xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:lang w:val="ar-IQ" w:bidi="ar-IQ"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>' }
    ];
    return zipStored(entries, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  }

  root.MoalemReportFormats = Object.freeze({ buildXlsx, buildDocx, worksheetXml, zipStored });
})(window);
