/* خطة دروس الحروف العربية للصف الأول */
(() => {
  "use strict";
  const DATA_URL = "curriculum/arabic-grade-1-letter-lessons.json";
  let curriculum = null;
  let selectedLessonId = "";
  let selectedStudentId = "";
  const root = () => document.getElementById("main-content");
  const esc = value => String(value ?? "").replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
  const students = () => window.getArabicLetterLessonStudents?.() || [];
  const progress = () => selectedStudentId ? (window.getArabicLetterLessonProgress?.(selectedStudentId) || {}) : {};
  const lessonProgress = lesson => (lesson.sessions || []).filter(s => progress()[lesson.lessonId + "_" + s.number]).length;
  const render = () => {
    const host = root();
    if (!host || !curriculum) return;
    const pupils = students();
    if (!pupils.some(p => p.id === selectedStudentId)) selectedStudentId = pupils[0]?.id || "";
    const selected = curriculum.letters.find(x => x.lessonId === selectedLessonId) || curriculum.letters[0];
    selectedLessonId = selected.lessonId;
    const currentProgress = progress();
    const totalDone = Object.keys(currentProgress).filter(key => key.startsWith("AR1_LETTER_")).length;
    const totalSessions = curriculum.letters.length * curriculum.lessonModel.sessionCount;
    const warmup = curriculum.bookStructure?.warmup;
    const pageInfo = selected.readingBook;
    const pageAction = pageInfo?.pdfPage
      ? '<button type="button" class="btn secondary" id="open-letter-book-page">فتح صفحة الدرس في كتاب القراءة</button>'
      : '<span class="hint">صفحة كتاب القراءة غير محددة.</span>';
    const activityInfo = selected.activityBook;
    const activityAction = activityInfo?.pdfPages?.start
      ? '<button type="button" class="btn secondary" id="open-letter-activity-page">فتح تمارين الحرف في كتاب النشاط</button>'
      : '<span class="hint">صفحات كتاب النشاط غير محددة.</span>';
    const cards = curriculum.letters.map(lesson => {
      const done = lessonProgress(lesson);
      return '<button type="button" class="btn ' + (lesson.lessonId === selected.lessonId ? 'primary' : 'secondary') + ' letter-lesson-choice" data-letter-id="' + esc(lesson.lessonId) + '">' +
        '<strong>' + esc(lesson.letter) + '</strong><small>' + done + '/6</small></button>';
    }).join("");
    const sessions = selected.sessions.map(session => {
      const key = selected.lessonId + "_" + session.number;
      const done = !!currentProgress[key];
      return '<article class="card letter-session-card">' +
        '<div class="letter-session-head"><label><input type="checkbox" data-session-key="' + esc(key) + '" ' + (done ? "checked" : "") + ' ' + (!selectedStudentId ? "disabled" : "") + '> <strong>الحصة ' + session.number + ': ' + esc(session.title) + '</strong></label>' +
        '<span class="pill ' + (done ? "success" : "") + '">' + (done ? "منجزة" : "لم تُنجز") + '</span></div>' +
        '<ul>' + (session.focus || []).map(item => '<li>' + esc(item) + '</li>').join("") + '</ul>' +
        '<p class="hint"><strong>التمارين:</strong> ' + esc(session.exercise_scope || "تُحدد من صفحات الكتاب الفعلية.") + '</p></article>';
    }).join("");
    const pupilOptions = pupils.map(p => '<option value="' + esc(p.id) + '" ' + (p.id === selectedStudentId ? "selected" : "") + '>' + esc(p.name) + ' – ' + esc(p.className) + '</option>').join("");
    host.innerHTML = '<section class="card">' +
      '<div class="toolbar"><button class="btn secondary" id="letter-lessons-back">→ العودة إلى الكتب والمناهج</button></div>' +
      '<h2>دروس الحروف العربية – الصف الأول</h2>' +
      '<p>كل حرف درس مستقل، ويتكون من ست حصص. يُحفظ إنجاز الحصص لكل تلميذ ضمن سجل المدرسة والمزامنة والنسخ الاحتياطي.</p>' +
      '<div class="notice"><strong>ترتيب الكتاب:</strong> الدروس مرتبة حسب تسلسل كتاب «قراءتي الجديدة»، وليس الترتيب الأبجدي العام. التهيئة: الصفحات المطبوعة ' + esc(warmup?.printedPages?.start || 7) + '–' + esc(warmup?.printedPages?.end || 16) + '.</div>' +
      '<div class="notice"><strong>التدرج الحالي:</strong> حروف المد (ا، و، ي)، الفتحة والضمة والكسرة، تنوين الضم، والسكون. تضاف بقية الحركات لاحقاً.</div>' +
      '<div class="letter-student-picker"><label for="letter-lesson-student">التلميذ</label><select id="letter-lesson-student" ' + (pupils.length ? "" : "disabled") + '><option value="">اختر تلميذاً</option>' + pupilOptions + '</select>' +
      (pupils.length ? "" : '<p class="hint">لا يوجد تلاميذ مسجلون في الصف الأول حالياً.</p>') + '</div>' +
      '<div class="letter-overall-progress"><strong>إنجاز التلميذ: ' + totalDone + ' من ' + totalSessions + ' حصة</strong><progress max="' + totalSessions + '" value="' + Math.min(totalDone,totalSessions) + '"></progress></div>' +
      '<h3>اختر الحرف</h3><div class="letter-lesson-grid">' + cards + '</div>' +
      '<div class="letter-selected-heading"><h3>' + esc(selected.lessonTitle) + '</h3><span class="pill">' + lessonProgress(selected) + ' من 6 حصص منجزة</span></div>' +
      '<div class="letter-book-page"><strong>كتاب القراءة – الصفحة المطبوعة: ' + esc(pageInfo?.printedPage || "غير محددة") + '</strong>' + pageAction + '</div>' +
      '<div class="letter-book-page"><strong>كتاب النشاط – صفحات PDF: ' + esc(activityInfo?.pdfPages?.start || "؟") + '–' + esc(activityInfo?.pdfPages?.end || "؟") + '</strong>' + activityAction + '</div>' +
      '<div class="letter-session-list">' + sessions + '</div></section>';
    document.getElementById("letter-lessons-back").onclick = () => {
      if (typeof window.navigate === "function") window.navigate("curriculumDocuments");
      else if (typeof window.renderCurriculumDocuments === "function") window.renderCurriculumDocuments();
    };
    document.getElementById("open-letter-book-page")?.addEventListener("click", () => {
      if (!window.openArabicLetterBookPage?.(pageInfo.pdfPage)) window.alert("لم يُعثر على كتاب «قراءتي الجديدة» ضمن الكتب المحفوظة.");
    });
    document.getElementById("open-letter-activity-page")?.addEventListener("click", () => {
      if (!window.openArabicActivityBookPage?.(activityInfo.pdfPages.start)) window.alert("لم يُعثر على كتاب النشاط ضمن الكتب المحفوظة.");
    });
    document.getElementById("letter-lesson-student")?.addEventListener("change", event => {
      selectedStudentId = event.target.value;
      render();
    });
    host.querySelectorAll("[data-letter-id]").forEach(button => button.addEventListener("click", () => {
      selectedLessonId = button.dataset.letterId;
      render();
    }));
    host.querySelectorAll("[data-session-key]").forEach(input => input.addEventListener("change", () => {
      if (!selectedStudentId) return;
      const ok = window.setArabicLetterLessonSession?.(selectedStudentId, input.dataset.sessionKey, input.checked);
      if (!ok) return;
      render();
    }));
  };
  window.openArabicLetterLessons = async () => {
    const host = root();
    if (!host) return;
    host.innerHTML = '<div class="loading-state">جارٍ تحميل خطة الحروف...</div>';
    try {
      if (!curriculum) {
        const response = await fetch(DATA_URL, {cache:"no-cache"});
        if (!response.ok) throw new Error("تعذر تحميل ملف خطة الحروف (" + response.status + ")");
        curriculum = await response.json();
        if (!Array.isArray(curriculum.letters) || !curriculum.letters.length) throw new Error("ملف خطة الحروف غير مكتمل");
      }
      selectedLessonId = selectedLessonId || curriculum.letters[0].lessonId;
      render();
    } catch (error) {
      host.innerHTML = '<div class="notice warning">تعذر فتح خطة الحروف: ' + esc(error.message) + '<p>تحقق من وجود ملف curriculum/arabic-grade-1-letter-lessons.json ضمن ملفات التطبيق.</p></div>';
    }
  };
})();
