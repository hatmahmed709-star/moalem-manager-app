/* Section 02: isolated home appearance controls. No authentication or security changes. */
(() => {
  "use strict";
  const KEY = "teacher-assistant-section02-font-scale-v1";
  const scales = [1, 1.1, 1.2, 1.3];
  function readScale() {
    try { const value = Number(localStorage.getItem(KEY)); return scales.includes(value) ? value : 1; }
    catch (_) { return 1; }
  }
  function saveScale(value) {
    try { localStorage.setItem(KEY, String(value)); } catch (_) { /* storage may be unavailable */ }
  }
  function applyScale(value) {
    document.documentElement.style.setProperty("--section02-font-scale", String(value));
    document.documentElement.style.fontSize = (16 * value) + "px";
  }
  function mount() {
    const main = document.getElementById("main-content");
    if (!main || !main.querySelector(".hero") || main.querySelector("#section02-accessibility")) return;
    const section = document.createElement("section");
    section.id = "section02-accessibility";
    section.className = "card no-print";
    section.setAttribute("aria-label", "إعدادات قراءة الصفحة الرئيسية");
    const label = document.createElement("label");
    label.htmlFor = "section02-font-size";
    label.textContent = "حجم خط الواجهة";
    const select = document.createElement("select");
    select.id = "section02-font-size";
    select.setAttribute("aria-label", "حجم خط الواجهة");
    for (const [value, name] of [[1,"عادي"],[1.1,"كبير"],[1.2,"أكبر"],[1.3,"كبير جداً"]]) {
      const option = document.createElement("option");
      option.value = String(value);
      option.textContent = name;
      select.append(option);
    }
    select.value = String(readScale());
    select.addEventListener("change", () => {
      const value = Number(select.value);
      if (!scales.includes(value)) return;
      saveScale(value);
      applyScale(value);
    });
    section.append(label, select);
    main.querySelector(".hero").after(section);
  }
  function init() {
    applyScale(readScale());
    const main = document.getElementById("main-content");
    if (!main) return;
    const observer = new MutationObserver(() => mount());
    observer.observe(main, {childList:true});
    mount();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true});
  else init();
})();
