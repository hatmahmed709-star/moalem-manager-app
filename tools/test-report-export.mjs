import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { Buffer } from "node:buffer";

const source = fs.readFileSync(new URL("../report-export.js", import.meta.url), "utf8");

function loadModule(window) {
  vm.runInNewContext(source, { window, Blob, Uint8Array, Set, Object, String, TypeError, RangeError, Error });
  return window.MoalemReportExport;
}

{
  let clicked = false;
  let revoked = false;
  let savedName = "";
  const window = {
    btoa: value => Buffer.from(value, "binary").toString("base64"),
    setTimeout: callback => callback(),
    URL: {
      createObjectURL: () => "blob:test-export",
      revokeObjectURL: value => { assert.equal(value, "blob:test-export"); revoked = true; }
    },
    document: {
      body: { appendChild: node => { node.parent = true; } },
      createElement: () => ({
        style: {},
        click() { clicked = true; },
        remove() {},
        set download(value) { savedName = value; }
      })
    }
  };
  const api = loadModule(window);
  const ok = await api.saveBlob(new Blob(["PNG test bytes"], { type: "image/png" }), "تقرير/صف.png");
  assert.equal(ok, true);
  assert.equal(clicked, true);
  assert.equal(revoked, true);
  assert.equal(savedName, "تقرير-صف.png");
}

{
  let nativeArgs;
  const window = {
    btoa: value => Buffer.from(value, "binary").toString("base64"),
    Android: {
      saveDocumentFile: (...args) => { nativeArgs = args; }
    }
  };
  const api = loadModule(window);
  const bytes = new Uint8Array([0, 1, 2, 127, 128, 254, 255]);
  const pending = api.saveBlob(new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  }), "ملف.docx");
  for (let attempt = 0; attempt < 10 && !nativeArgs; attempt++) await new Promise(resolve => setTimeout(resolve, 0));
  assert.ok(nativeArgs, "native save bridge should receive a document");
  assert.equal(nativeArgs[0], "ملف.docx");
  assert.equal(nativeArgs[1], "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  assert.deepEqual([...Buffer.from(nativeArgs[2], "base64")], [...bytes]);
  window.__documentSaveResult(true);
  assert.equal(await pending, true);
  assert.equal(window.__documentSaveResult, null);
}

{
  const api = loadModule({ btoa: value => Buffer.from(value, "binary").toString("base64") });
  await assert.rejects(
    api.saveBlob(new Blob(["not allowed"], { type: "application/json" }), "bad.json"),
    /نوع ملف التصدير غير مدعوم/
  );
  await assert.rejects(
    api.saveBlob(new Blob([], { type: "application/pdf" }), "empty.pdf"),
    /حجم ملف التصدير غير صالح/
  );
}

console.log("Report export bridge tests passed: browser download, native binary payload, callback, MIME and empty-file validation.");
