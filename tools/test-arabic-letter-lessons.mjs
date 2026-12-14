import assert from "node:assert/strict";
import fs from "node:fs";

const path = new URL("../curriculum/arabic-grade-1-letter-lessons.json", import.meta.url);
const curriculum = JSON.parse(fs.readFileSync(path, "utf8"));

assert.equal(curriculum.curriculumId, "ARABIC_READING_GRADE_1");
assert.equal(curriculum.lessonModel?.sessionCount, 6);
assert.equal(curriculum.letters.length, 29, "يجب أن يطابق عدد الدروس تسلسل كتاب القراءة");

const expected = [
  ["ب",18],["م",21],["د",24],["ف",27],["ر",32],["س",35],["ن",38],["ت",41],["ة",44],
  ["و",50],["ي",53],["ق",56],["ل",59],["ط",62],["ع",65],["ح",72],["ش",75],["ز",78],
  ["ج",81],["ص",84],["أ",90],["ض",93],["خ",96],["ث",99],["ك",102],["غ",110],["هـ",114],
  ["ذ",118],["ظ",122]
];

const expectedActivity = [
  [8,10],[11,13],[14,16],[17,19],[20,22],[23,25],[26,28],[29,31],[33,35],
  [37,40],[41,44],[45,48],[49,52],[53,55],[56,60],[61,62],[63,66],[67,70],
  [71,73],[74,77],[78,80],[81,83],[84,87],[88,91],[92,93],[96,99],[100,103],[104,106],[107,109]
];

const ids = new Set();
for (const [index, lesson] of curriculum.letters.entries()) {
  assert.equal(lesson.order, index + 1, `ترتيب الدرس غير صحيح عند ${lesson.letter}`);
  assert.deepEqual([lesson.letter, lesson.readingBook?.printedPage], expected[index]);
  assert.ok(lesson.lessonId && !ids.has(lesson.lessonId), `معرّف درس مكرر: ${lesson.lessonId}`);
  ids.add(lesson.lessonId);
  assert.equal(lesson.sessions.length, 6, `يجب أن يحتوي درس ${lesson.letter} على ست حصص`);
  assert.deepEqual(lesson.sessions.map(session => session.number), [1,2,3,4,5,6]);
  assert.ok(lesson.sessions.every(session => session.title && Array.isArray(session.focus) && session.focus.length));
  assert.equal(lesson.readingBook.pdfPage, lesson.readingBook.printedPage, "يجب أن تطابق صفحة PDF الصفحة المطبوعة بعد التحقق");
  assert.deepEqual([lesson.activityBook?.pdfPages?.start,lesson.activityBook?.pdfPages?.end], expectedActivity[index], `نطاق كتاب النشاط غير صحيح للحرف ${lesson.letter}`);
  assert.equal(lesson.activityBook.pageMappingStatus, "verified_visual_page_sequence");
}

assert.deepEqual(curriculum.bookStructure?.warmup?.printedPages, {start:7,end:16});
assert.deepEqual(curriculum.bookStructure?.warmup?.pdfPages, {start:7,end:16});
assert.ok(curriculum.exercisePolicy?.rule);
assert.equal(curriculum.activityBookStructure?.physicalPageCount, 112);
assert.deepEqual(curriculum.activityBookStructure?.sections?.tanweenDamm?.pdfPages, {start:36,end:36});
assert.deepEqual(curriculum.activityBookStructure?.sections?.shadda?.pdfPages, {start:94,end:95});
assert.deepEqual(curriculum.activityBookStructure?.sections?.warmup?.pdfPages, {start:3,end:7});
assert.match(curriculum.exercisePolicy?.pageNumbers || "", /كتاب النشاط/);
assert.equal(curriculum.bookStructure?.warmup?.pageMappingStatus, "verified_pdf_physical_pages");
console.log("PASS: 29 درساً، ست حصص لكل درس، وربط صفحات كتاب القراءة وكتاب النشاط بنطاقات موثقة.");
