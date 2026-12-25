import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const cloud = fs.readFileSync(new URL("../cloud-auth-sync.js", import.meta.url), "utf8");
const start = cloud.indexOf("async function syncCurriculumFiles(userId, payload) {");
const end = cloud.indexOf("\n  function finishSync(", start);
assert.ok(start >= 0 && end > start, "syncCurriculumFiles must remain a standalone testable function");
const source = cloud.slice(start, end);

function createHarness({ localFiles = {}, remoteFiles = {}, storage = {}, deletions = [], markers = {}, beforeGet = null } = {}) {
  const values = new Map();
  values.set("moalem_sync_file_deletions_v1_user-1", JSON.stringify(deletions));
  values.set("moalem_sync_files_v1_user-1", JSON.stringify(markers));
  const calls = { uploads: [], downloads: [], removals: [], puts: [] };
  const localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
  const harness = {
    activeUserId: "user-1",
    FILE_MARKER_PREFIX: "moalem_sync_files_v1_",
    FILE_DELETE_PREFIX: "moalem_sync_file_deletions_v1_",
    CURRICULUM_BUCKET: "moalem-curriculum",
    userKey(prefix, userId) { return prefix + String(userId || ""); },
    localStorage,
    calls,
    values,
    getClient() {
      return { storage: { from(bucket) {
        assert.equal(bucket, "moalem-curriculum");
        return {
          async upload(path, file, options) {
            calls.uploads.push({ path, file, options });
            if (storage.uploadError) return { error: new Error(storage.uploadError) };
            remoteFiles[path] = file;
            return { error: null };
          },
          async download(path) {
            calls.downloads.push(path);
            if (storage.downloadError) return { data: null, error: new Error(storage.downloadError) };
            if (!Object.hasOwn(remoteFiles, path)) return { data: null, error: new Error("not found") };
            return { data: remoteFiles[path], error: null };
          },
          async remove(paths) {
            calls.removals.push(paths);
            if (storage.removeError) return { error: new Error(storage.removeError) };
            paths.forEach(path => delete remoteFiles[path]);
            return { error: null };
          }
        };
      } } };
    },
    window: { MoalemApp: {
      async getCurriculumFile(id, userId) {
        assert.equal(userId, "user-1");
        if (beforeGet) await beforeGet(harness, id);
        return Object.hasOwn(localFiles, id) ? localFiles[id] : null;
      },
      async putCurriculumFile(id, data, userId) {
        calls.puts.push({ id, data, userId });
        localFiles[id] = data;
      }
    } }
  };
  vm.createContext(harness);
  vm.runInContext(source, harness);
  return harness;
}

const pdfA = { name: "a.pdf", size: 123 };
const uploadHarness = createHarness({ localFiles: { "book one": pdfA } });
const uploaded = await uploadHarness.syncCurriculumFiles("user-1", {
  curriculumDocuments: [{ id: "book one", title: "كتاب القراءة", sizeBytes: 123, uploadedAt: "2026-12-25" }],
  curriculumArchive: [{ id: "book one", title: "duplicate" }]
});
assert.equal(uploaded.total, 1, "Active and archived metadata with the same ID must be deduplicated");
assert.equal(uploaded.failed.length, 0);
assert.equal(uploadHarness.calls.uploads.length, 1);
assert.equal(uploadHarness.calls.uploads[0].path, "user-1/book%20one.pdf");
assert.equal(uploadHarness.calls.uploads[0].file, pdfA);
assert.equal(uploadHarness.calls.uploads[0].options.contentType, "application/pdf");
assert.equal(JSON.parse(uploadHarness.values.get("moalem_sync_files_v1_user-1"))["book one"], "123|2026-12-25");

const skipHarness = createHarness({
  localFiles: { book: { size: 77 } },
  markers: { book: "77|same-time" }
});
await skipHarness.syncCurriculumFiles("user-1", {
  curriculumDocuments: [{ id: "book", sizeBytes: 77, uploadedAt: "same-time" }]
});
assert.equal(skipHarness.calls.uploads.length, 0, "Unchanged files must not be uploaded repeatedly");

const remotePath = "user-1/remote%2Fbook.pdf";
const remotePdf = { name: "remote.pdf", size: 456 };
const downloadHarness = createHarness({ remoteFiles: { [remotePath]: remotePdf } });
const downloaded = await downloadHarness.syncCurriculumFiles("user-1", {
  curriculumDocuments: [{ id: "remote/book", title: "كتاب العلوم", sizeBytes: 456, uploadedAt: "remote-time" }]
});
assert.equal(downloaded.failed.length, 0);
assert.deepEqual(downloadHarness.calls.downloads, [remotePath]);
assert.equal(downloadHarness.calls.puts.length, 1);
assert.equal(downloadHarness.calls.puts[0].id, "remote/book");
assert.equal(downloadHarness.calls.puts[0].data, remotePdf);
assert.equal(downloadHarness.calls.puts[0].userId, "user-1");

const deletionHarness = createHarness({
  deletions: ["old-book"],
  markers: { "old-book": "1|old" },
  remoteFiles: { "user-1/old-book.pdf": { size: 1 } }
});
await deletionHarness.syncCurriculumFiles("user-1", { curriculumDocuments: [] });
assert.equal(JSON.stringify(deletionHarness.calls.removals), '[["user-1/old-book.pdf"]]');
assert.equal(deletionHarness.values.has("moalem_sync_file_deletions_v1_user-1"), false);
assert.equal(JSON.parse(deletionHarness.values.get("moalem_sync_files_v1_user-1"))["old-book"], undefined);

const failedHarness = createHarness({ localFiles: { book: pdfA }, storage: { uploadError: "storage unavailable" } });
const failed = await failedHarness.syncCurriculumFiles("user-1", {
  curriculumDocuments: [{ id: "book", title: "كتاب تجريبي", sizeBytes: 123 }]
});
assert.equal(failed.failed.length, 1, "A failed upload must remain visible as a failed file sync");
assert.match(failed.failed[0], /كتاب تجريبي: storage unavailable/);

const switchedHarness = createHarness({
  localFiles: { book: pdfA },
  beforeGet(harness) { harness.activeUserId = "user-2"; }
});
const switched = await switchedHarness.syncCurriculumFiles("user-1", {
  curriculumDocuments: [{ id: "book", sizeBytes: 123 }]
});
assert.equal(switched.cancelled, undefined);
assert.equal(switchedHarness.calls.uploads.length, 0, "Account switching must stop before uploading another account's file");

console.log("Curriculum file sync runtime tests passed: upload, deduplication, skip unchanged, download/restore, queued deletion, upload failure, and account-switch cancellation.");
