"use strict";
(function (root) {
  const allowedTypes = new Set([
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/png",
    "image/jpeg",
    "text/csv"
  ]);
  let activeSave = null;

  function bytesToBase64(bytes) {
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return root.btoa(binary);
  }

  async function saveBlob(blob, filename) {
    if (!(blob instanceof Blob)) throw new TypeError("يجب تمرير ملف Blob صالح");
    const mimeType = String(blob.type || "").split(";")[0].trim().toLowerCase();
    if (!allowedTypes.has(mimeType)) throw new TypeError("نوع ملف التصدير غير مدعوم");
    if (blob.size <= 0 || blob.size > 30 * 1024 * 1024) throw new RangeError("حجم ملف التصدير غير صالح");
    const safeName = String(filename || "moalem-report").replace(/[\\/:*?"<>|]/g, "-");
    if (root.Android && typeof root.Android.saveDocumentFile === "function") {
      if (activeSave) throw new Error("هناك عملية حفظ أخرى قيد التنفيذ");
      const bytes = new Uint8Array(await blob.arrayBuffer());
      activeSave = new Promise((resolve, reject) => {
        let settled = false;
        const finish = value => {
          if (settled) return;
          settled = true;
          root.__documentSaveResult = null;
          activeSave = null;
          resolve(Boolean(value));
        };
        root.__documentSaveResult = finish;
        try {
          root.Android.saveDocumentFile(safeName, mimeType, bytesToBase64(bytes));
        } catch (error) {
          root.__documentSaveResult = null;
          activeSave = null;
          reject(error);
        }
      });
      return activeSave;
    }
    const url = root.URL.createObjectURL(blob);
    try {
      const anchor = root.document.createElement("a");
      anchor.href = url;
      anchor.download = safeName;
      anchor.style.display = "none";
      root.document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      return true;
    } finally {
      root.setTimeout(() => root.URL.revokeObjectURL(url), 1000);
    }
  }

  root.MoalemReportExport = Object.freeze({ saveBlob, allowedTypes: Object.freeze([...allowedTypes]) });
})(window);
