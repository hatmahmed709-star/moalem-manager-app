/* خطة دروس الحروف العربية للصف الأول */
(() => {
  "use strict";
  const DATA_URL = "curriculum/arabic-grade-1-letter-lessons.json";
  const PROGRESS_KEY = "moalem_ar1_letter_lesson_progress_v1";
  let curriculum = null;
  let progress = {};
  let selectedLessonId = "";
  const root = () => document.getElementById("main-content");
  const esc = value => String(value ?? "").replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
  const readProgress = () => { try { progress = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}") || {}; } catch { progress = {}; } };
  const saveProgress = () => localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  const lessonProgress = lesson => (lesson.sessions || []).filter(s => progress[s.sessionId || lesson.lessonId + "_" + s.number]).length;
  const render = () => {
    const host = root();
    if (!host || !curriculum) return;
    const selected = curriculum.letters.find(x => x.lessonId === selectedLessonId) || curriculum.letters[0];
    selectedLessonId = selected.lessonId;
    const totalDone = curriculum.letters.reduce((sum, lesson) => sum + lessonProgress(lesson), 0);
    const totalSessions = curriculum.letters.length * curriculum.lessonModel.sessionCount;
    const cards = curriculum.letters.map(lesson => {
      const done = lessonProgress(lesson);
      return '<button type="button" class="btn ' + (lesson.lessonId === selected.lessonId ? 'primary' : 'secondary') + ' letter-lesson-choice" data-letter-id="' + esc(lesson.lessonId) + '">' +
        '<strong>' + esc(lesson.letter) + '</strong><small>' + done + '/6</small></button>';
    }).join("");
    const sessions = selected.sessions.map(session => {
      const key = selected.lessonId + "_" + session.number;
      const done = !!progress[key];
      return '<article class="card letter-session-card">' +
        '<div class="letter-session-head"><label><input type="checkbox" data-session-key="' + esc(key) + '" ' + (done ? "checked" : "") + '> <strong>الحصة ' + session.number + ': ' + esc(session.title) + '</strong></label>' +
        '<span class="pill ' + (done ? "success" : "") + '">' + (done ? "منجزة" : "لم تُنجز") + '</span></div>' +
        '<ul>' + (session.focus || []).map(item => '<li>' + esc(item) + '</li>').join("") + '</ul>' +
        '<p class="hint"><strong>التمارين:</strong> ' + esc(session.exercise_scope || "تُحدد من صفحات الكتاب الفعلية.") + '</p></article>';
    }).join("");
    host.innerHTML = '<section class="card">' +
      '<div class="toolbar"><button class="btn secondary" id="letter-lessons-back">→ العودة إلى الكتب والمناهج</button></div>' +
      '<h2>دروس الحروف العربية – الصف الأول</h2>' +
      '<p>كل حرف درس مستقل، ويتكون من ست حصص. تُسجل علامة إنجاز الحصة على هذا الجهاز.</p>' +
      '<div class="notice"><strong>التدرج الحالي:</strong> حروف المد (ا، و، ي)، الفتحة والضمة والكسرة، تنوين الضم، والسكون. تضاف بقية الحركات لاحقاً.</div>' +
      '<div class="letter-overall-progress"><strong>الإنجاز الكلي: ' + totalDone + ' من ' + totalSessions + ' حصة</strong><progress max="' + totalSessions + '" value="' + totalDone + '"></progress></div>' +
      '<h3>اختر الحرف</h3><div class="letter-lesson-grid">' + cards + '</div>' +
      '<div class="letter-selected-heading"><h3>' + esc(selected.lessonTitle) + '</h3><span class="pill">' + lessonProgress(selected) + ' من 6 حصص منجزة</span></div>' +
      '<div class="letter-session-list">' + sessions + '</div></section>';
    document.getElementById("letter-lessons-back").onclick = () => {
      if (typeof window.navigate === "function") window.navigate("curriculumDocuments");
      else if (typeof window.renderCurriculumDocuments === "function") window.renderCurriculumDocuments();
    };
    host.querySelectorAll("[data-letter-id]").forEach(button => button.addEventListener("click", () => {
      selectedLessonId = button.dataset.letterId;
      render();
    }));
    host.querySelectorAll("[data-session-key]").forEach(input => input.addEventListener("change", () => {
      if (input.checked) progress[input.dataset.sessionKey] = true;
      else delete progress[input.dataset.sessionKey];
      saveProgress();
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
      readProgress();
      selectedLessonId = selectedLessonId || curriculum.letters[0].lessonId;
      render();
    } catch (error) {
      host.innerHTML = '<div class="notice warning">تعذر فتح خطة الحروف: ' + esc(error.message) + '<p>تحقق من وجود ملف curriculum/arabic-grade-1-letter-lessons.json ضمن ملفات التطبيق.</p></div>';
    }
  };
})();
