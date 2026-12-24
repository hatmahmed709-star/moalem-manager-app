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
      write16(lv, 8, 0); write16(lv, 10, 0); write16(lv, 12, 0x0021);
      write32(lv, 14, crc); write32(lv, 18, data.length); write32(lv, 22, data.length);
      write16(lv, 26, name.length); write16(lv, 28, 0);
      local.set(name, 30); local.set(data, 30 + name.length);
      localParts.push(local);

      const central = new Uint8Array(46 + name.length);
      const cv = new DataView(central.buffer);
      write32(cv, 0, 0x02014B50); write16(cv, 4, 20); write16(cv, 6, 20);
      write16(cv, 8, 0x0800); write16(cv, 10, 0);
      write16(cv, 12, 0); write16(cv, 14, 0x0021);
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

  function safeHexColor(value, fallback) {
    const color=String(value||"").trim().replace(/^#/,"");
    return /^[0-9a-f]{6}$/i.test(color)?color.toUpperCase():fallback;
  }

  function reportPalette(options={}) {
    const source=options.palette||{};
    return {
      primary:safeHexColor(source.primary,"173B61"),
      accent:safeHexColor(source.accent,"D6AD4B"),
      surface:safeHexColor(source.surface,"FFFFFF"),
      surface2:safeHexColor(source.surface2,"F1F4F8"),
      text:safeHexColor(source.text,"172332"),
      onPrimary:safeHexColor(source.onPrimary,"FFFFFF"),
      border:safeHexColor(source.border,"C9D2DC")
    };
  }

  function worksheetXml(rows) {
    const content = (Array.isArray(rows) ? rows : []).map((row, rowIndex) => {
      const cells = (Array.isArray(row) ? row : [row]).map((value, columnIndex) => {
        const ref = columnName(columnIndex) + (rowIndex + 1), style=rowIndex===0?' s="1"':"";
        if (typeof value === "number" && Number.isFinite(value)) return '<c r="' + ref + '" t="n"' + style + '><v>' + value + '</v></c>';
        const text = xmlEscape(value);
        return '<c r="' + ref + '" t="inlineStr"' + style + '><is><t xml:space="preserve">' + text + '</t></is></c>';
      }).join("");
      return '<row r="' + (rowIndex + 1) + '">' + cells + '</row>';
    }).join("");
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + content + '</sheetData></worksheet>';
  }

  function buildXlsx(sheets, options={}) {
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
      { name: "xl/styles.xml", content: (()=>{const p=reportPalette(options);return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Arial"/><color rgb="FF'+p.text+'"/></font><font><b/><sz val="11"/><name val="Arial"/><color rgb="FF'+p.onPrimary+'"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF'+p.primary+'"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF'+p.surface2+'"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF'+p.border+'"/></left><right style="thin"><color rgb="FF'+p.border+'"/></right><top style="thin"><color rgb="FF'+p.border+'"/></top><bottom style="thin"><color rgb="FF'+p.border+'"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="1" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/></cellXfs></styleSheet>'})() }
    ];
    normalized.forEach((sheet, index) => entries.push({ name: "xl/worksheets/sheet" + (index + 1) + ".xml", content: worksheetXml(sheet.rows) }));
    return zipStored(entries);
  }


  function docxParagraph(text, bold = false, size = 22, color = "172332") {
    const safeColor=safeHexColor(color,"172332");
    return '<w:p><w:pPr><w:bidi/><w:jc w:val="right"/></w:pPr><w:r><w:rPr><w:rtl/><w:lang w:val="ar-IQ"/>' +
      (bold ? '<w:b/>' : '') + '<w:color w:val="' + safeColor + '"/><w:sz w:val="' + size + '"/></w:rPr><w:t xml:space="preserve">' +
      xmlEscape(text) + '</w:t></w:r></w:p>';
  }

  function docxTable(rows, palette) {
    const normalizedRows = Array.isArray(rows) ? rows : [];
    const columnCount = Math.max(1, ...normalizedRows.map(row => Array.isArray(row) ? row.length : 1));
    const grid = Array.from({ length: columnCount }, () => '<w:gridCol w:w="' + Math.floor(9000 / columnCount) + '"/>').join("");
    const body = normalizedRows.map((row, rowIndex) => {
      const values = Array.isArray(row) ? row : [row];
      const cells = Array.from({ length: columnCount }, (_, columnIndex) => {
        const value = values[columnIndex] ?? "";
        const bold = rowIndex === 0;
        return '<w:tc><w:tcPr><w:tcW w:w="' + Math.floor(9000 / columnCount) + '" w:type="dxa"/>' +
          (bold ? '<w:shd w:val="clear" w:color="auto" w:fill="' + palette.primary + '"/>' : '') + '</w:tcPr>' +
          docxParagraph(value, bold, 20, bold?palette.onPrimary:palette.text) + '</w:tc>';
      }).join("");
      return '<w:tr>' + cells + '</w:tr>';
    }).join("");
    return '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:bidiVisual/><w:tblLayout w:type="autofit"/>' +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="' + palette.border + '"/><w:left w:val="single" w:sz="4" w:space="0" w:color="' + palette.border + '"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="' + palette.border + '"/><w:right w:val="single" w:sz="4" w:space="0" w:color="' + palette.border + '"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="' + palette.border + '"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="' + palette.border + '"/></w:tblBorders>'</w:tblPr><w:tblGrid>' + grid + '</w:tblGrid>' + body + '</w:tbl>';
  }

  function buildDocx(documentData) {
    if (!documentData || typeof documentData !== "object" || !Array.isArray(documentData.sections) || !documentData.sections.length) {
      throw new TypeError("يجب توفير أقسام مستند Word");
    }
    if (documentData.sections.length > 30) throw new RangeError("عدد أقسام مستند Word يتجاوز الحد المدعوم");
    const title = String(documentData.title || "تقرير مدرسي"),palette=reportPalette(documentData);
    const parts = [
      docxParagraph(documentData.schoolName || "مدرسة القادسية الابتدائية للبنين", true, 30,palette.primary),
      docxParagraph(title, true, 28,palette.accent),
      docxParagraph("معلم المادة: " + (documentData.teacherName || "—") + " • العام الدراسي: " + (documentData.academicYear || "—"), false, 20,palette.text)
    ];
    documentData.sections.forEach(section => {
      parts.push(docxParagraph(section.title || "بيانات التقرير", true, 24,palette.primary));
      if (Array.isArray(section.rows) && section.rows.length) parts.push(docxTable(section.rows,palette));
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


  async function renderReportImage(data, options = {}) {
    if (!data || !Array.isArray(data.sections) || !data.sections.length) throw new TypeError("بيانات التقرير المصور غير مكتملة");
    const mimeType = options.mimeType === "image/jpeg" ? "image/jpeg" : "image/png";
    const fontFamily = String(options.fontFamily || "Arial").replace(/["<>]/g, "");
    const palette=reportPalette(options),scale = Math.max(1, Math.min(2, Number(options.scale) || 1.5));
    const width = 1600, padding = 56, innerWidth = width - padding * 2;
    const canvas = root.document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("تعذر تهيئة لوحة رسم الصورة");
    if (root.document.fonts && fontFamily !== "Arial") {
      await root.document.fonts.load('24px "' + fontFamily + '"');
      await root.document.fonts.ready;
    }
    const font = '24px "' + fontFamily + '", Arial, sans-serif';
    const lineHeight = 34, cellPadding = 12;
    const wrap = (value, maxWidth) => {
      const words = String(value ?? "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
      if (!words.length) return [""];
      const lines = [];
      let line = "";
      for (const word of words) {
        const candidate = line ? line + " " + word : word;
        if (context.measureText(candidate).width <= maxWidth) {
          line = candidate;
        } else {
          if (line) lines.push(line);
          if (context.measureText(word).width <= maxWidth) line = word;
          else {
            let part = "";
            for (const character of word) {
              if (part && context.measureText(part + character).width > maxWidth) { lines.push(part); part = character; }
              else part += character;
            }
            line = part;
          }
        }
      }
      if (line) lines.push(line);
      return lines;
    };
    context.font = font;
    const items = [];
    const addText = (kind, text, size, bold = false, gap = 10) => {
      context.font = (bold ? "700 " : "") + size + 'px "' + fontFamily + '", Arial, sans-serif';
      const lines = wrap(text, innerWidth);
      items.push({ kind, text, lines, size, bold, height: lines.length * (size + 10) + gap });
    };
    addText("school", data.schoolName || "مدرسة القادسية الابتدائية للبنين", 34, true, 12);
    addText("title", data.title || "تقرير مدرسي", 32, true, 16);
    addText("meta", "المعلم: " + (data.teacherName || "—") + " • العام الدراسي: " + (data.academicYear || "—"), 22, false, 8);
    addText("meta", "تاريخ التصدير: " + (data.exportedAt || ""), 20, false, 18);
    for (const section of data.sections) {
      addText("section", section.title || "بيانات التقرير", 28, true, 10);
      const rows = Array.isArray(section.rows) ? section.rows : [];
      const columnCount = Math.max(1, ...rows.map(row => Array.isArray(row) ? row.length : 1));
      const columnWidth = innerWidth / columnCount;
      for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
        const row = Array.isArray(rows[rowIndex]) ? rows[rowIndex] : [rows[rowIndex]];
        const cells = Array.from({ length: columnCount }, (_, index) => {
          context.font = (rowIndex === 0 ? "700 " : "") + font;
          return wrap(row[index] ?? "", Math.max(30, columnWidth - cellPadding * 2));
        });
        const maxLines = Math.max(1, ...cells.map(lines => lines.length));
        items.push({ kind: rowIndex === 0 ? "table-header" : "table-row", cells, columnCount, columnWidth, height: maxLines * lineHeight + cellPadding * 2 });
      }
      items.push({ kind: "gap", height: 24 });
    }
    const totalHeight = items.reduce((sum, item) => sum + item.height, 2 * padding);
    if (totalHeight > 30000) throw new RangeError("التقرير أطول من الحد الآمن لصورة واحدة؛ قلّل نطاق السجلات");
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(totalHeight * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.fillStyle = "#"+palette.surface;
    context.fillRect(0, 0, width, totalHeight);
    context.direction = "rtl";
    context.textAlign = "right";
    let y = padding;
    for (const item of items) {
      if (item.kind === "gap") { y += item.height; continue; }
      if (item.kind === "table-header") {
        context.fillStyle = "#"+palette.primary;
        context.fillRect(padding, y, innerWidth, item.height);
      } else if (item.kind === "table-row") {
        context.fillStyle = "#"+palette.surface2;
        context.fillRect(padding, y, innerWidth, item.height);
      }
      if (item.kind === "table-header" || item.kind === "table-row") {
        const columnWidth = item.columnWidth;
        for (let col = 0; col < item.columnCount; col++) {
          const right = width - padding - col * columnWidth - cellPadding;
          context.font = (item.kind === "table-header" ? "700 " : "") + font;
          context.fillStyle = item.kind === "table-header" ? "#"+palette.onPrimary : "#"+palette.text;
          item.cells[col].forEach((line, lineIndex) => context.fillText(line, right, y + cellPadding + 25 + lineIndex * lineHeight, columnWidth - cellPadding * 2));
          context.strokeStyle = "#"+palette.border;
          context.lineWidth = 1;
          context.strokeRect(width - padding - (col + 1) * columnWidth, y, columnWidth, item.height);
        }
      } else {
        context.font = (item.bold ? "700 " : "") + item.size + 'px "' + fontFamily + '", Arial, sans-serif';
        context.fillStyle = item.kind === "school" || item.kind === "section" ? "#"+palette.primary : item.kind === "title" ? "#"+palette.accent : "#"+palette.text;
        item.lines.forEach((line, lineIndex) => context.fillText(line, width - padding, y + item.size + lineIndex * (item.size + 10), innerWidth));
      }
      y += item.height;
    }
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        canvas.width = 0; canvas.height = 0;
        if (!blob || blob.size === 0) reject(new Error("تعذر إنشاء صورة التقرير"));
        else resolve(blob);
      }, mimeType, 0.92);
    });
  }

  root.MoalemReportFormats = Object.freeze({ buildXlsx, buildDocx, renderReportImage, worksheetXml, zipStored });
})(window);
