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
  assert.equal(lesson.activityBook, undefined, "لا تُسجل صفحات كتاب نشاط قبل فحص ملفه الفعلي");
  assert.ok(lesson.sessions.every((session,index) => session.exercise_scope.includes(`نشاط ${index===5?"6 وما بعده":index+1}`)), `توزيع أنشطة كتاب القراءة غير مكتمل للحرف ${lesson.letter}`);
}

assert.deepEqual(curriculum.bookStructure?.warmup?.printedPages, {start:7,end:16});
assert.deepEqual(curriculum.bookStructure?.warmup?.pdfPages, {start:7,end:16});
assert.ok(curriculum.exercisePolicy?.rule);
assert.equal(curriculum.readingBookExercisePlan?.status, "verified_on_sampled_lesson_pages");
assert.equal(curriculum.readingBookExercisePlan?.sequence?.length, 6);
assert.match(curriculum.exercisePolicy?.pageNumbers || "", /لم يتوفر للفحص المباشر/);
assert.equal(curriculum.bookStructure?.warmup?.pageMappingStatus, "verified_pdf_physical_pages");

const appSource = fs.readFileSync(new URL("../app.js", import.meta.url), "utf8");
const uiSource = fs.readFileSync(new URL("../curriculum-letter-lessons.js", import.meta.url), "utf8");
assert.match(appSource, /window\.getArabicLetterLessonStudents = \(\) => state\.students/);
assert.match(appSource, /window\.getArabicLetterLessonProgress = studentId => \(state\.curriculumLetterProgress \|\| \{\}\)\[studentId\] \|\| \{\}/);
assert.match(appSource, /window\.setArabicLetterLessonSession = \(studentId, sessionKey, completed\) =>/);
assert.match(appSource, /item\.subjectEnum === "ARABIC_READING_GRADE_1" && Number\(item\.gradeLevel\) === 1 && item\.role === "TEXTBOOK"/);
assert.match(uiSource, /id="letter-lesson-student"/);
assert.match(uiSource, /data-session-key/);
assert.match(uiSource, /ينتظر فحص ملف PDF/);
assert.doesNotMatch(uiSource, /open-letter-activity-page/);
console.log("PASS: 29 درساً، ست حصص لكل درس، وأنشطة القراءة موزعة وفق الصفحات التي جرى فحصها دون اختلاق صفحات النشاط.");
