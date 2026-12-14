import assert from "node:assert/strict";
import fs from "node:fs";

const app=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
const subjects=fs.readFileSync(new URL("../subject-management.js",import.meta.url),"utf8");
const index=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const assets=fs.readFileSync(new URL("../sync-assets.sh",import.meta.url),"utf8");
const workflow=fs.readFileSync(new URL("../.github/workflows/build-apk.yml",import.meta.url),"utf8");
const serviceWorker=fs.readFileSync(new URL("../sw.js",import.meta.url),"utf8");

assert.match(subjects,/const DEFAULT_SUBJECT_DEFINITIONS = \[\];/);
assert.doesNotMatch(subjects,/applyTeacherSubjectProfile\(\)/);
assert.match(subjects,/showArchived=routeContext\.showArchived===true/);
assert.match(app,/function renderCurriculumDocuments\(\)/);
assert.doesNotMatch(app,/CURRICULUM_BOOK_CATALOG\.map\(/);
assert.match(app,/if\(!availableSubjects\.length\)/);
assert.match(app,/visitedPages/);
assert.match(app,/progressPercent/);
assert.match(app,/pdf-add-note/);
assert.match(app,/pdf-toggle-highlight/);
assert.match(app,/pdf-page-assistant/);
assert.match(app,/pdf-page-ocr/);
assert.match(app,/Tesseract\.createWorker\("ara"/);
assert.match(app,/curriculumOcrPages/);
assert.match(app,/data-annotation-delete/);
assert.match(app,/function renderCurriculumArchive\(\)/);
assert.match(app,/function renderCurriculumProgress\(\)/);
assert.match(app,/archiveCurriculumDocument\(button\.dataset\.bookDelete\)/);
assert.match(app,/data-restore-book/);
assert.match(app,/data-progress-toggle/);
assert.match(index,/vendor\/tesseract\.min\.js/);
assert.match(assets,/ara\.traineddata\.gz/);
assert.match(assets,/tesseract-core/);
assert.match(serviceWorker,/curriculum-letter-lessons\.js/);
assert.doesNotMatch(serviceWorker,/ara\.traineddata\.gz/);
assert.match(workflow,/workflow_dispatch:/);
assert.doesNotMatch(workflow,/push:/);

console.log("PASS: empty user-managed subjects, dynamic PDF library, progress, notes, highlights, page assistant, local Arabic OCR, offline assets and deferred APK build.");
