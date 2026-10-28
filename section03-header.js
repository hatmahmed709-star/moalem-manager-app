/* Section 03 / group 01: isolated header preferences; does not touch auth or student records. */
(() => {
  "use strict";

  const KEY = "moalem-header-prefs-v1";
  const defaults = {
    size: "medium",
    showBanner: true,
    showTeacher: true,
    showYear: true,
    primary: "",
    secondary: "",
  };

  const validColor = (value) => /^#[0-9a-fA-F]{6}$/.test(String(value || ""));

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
      const size = ["small", "medium", "large"].includes(raw.size) ? raw.size : "medium";
      return {
        ...defaults,
        size,
        showBanner: raw.showBanner !== false,
        showTeacher: raw.showTeacher !== false,
        showYear: raw.showYear !== false,
        primary: validColor(raw.primary) ? raw.primary : "",
        secondary: validColor(raw.secondary) ? raw.secondary : "",
      };
    } catch (_error) {
      return { ...defaults };
    }
  }

  let prefs = load();

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch (_error) {
      // read-only storage or browser privacy restrictions
    }
  }

  function getTeacherName() {
    try {
      const teacher = typeof state !== "undefined" ? state?.settings?.teacherName : undefined;
      return typeof teacher === "string" ? teacher : "";
    } catch (_error) {
      return "";
    }
  }

  function apply() {
    const header = document.querySelector(".app-header");
    if (!header) return;

    const size = ["small", "medium", "large"].includes(prefs.size) ? prefs.size : "medium";
    header.dataset.section03Size = size;

    const banner = header.querySelector(".teacher-name-banner");
    if (banner) banner.hidden = !prefs.showBanner;

    const year = header.querySelector("#academic-year");
    if (year) year.hidden = !prefs.showYear;

    let teacherNameEl = header.querySelector("#section03-teacher-name");
    if (!teacherNameEl) {
      teacherNameEl = document.createElement("span");
      teacherNameEl.id = "section03-teacher-name";
      teacherNameEl.className = "section03-teacher-name";
      const brand = header.querySelector(".school-brand");
      brand?.append(teacherNameEl);
    }

    teacherNameEl.hidden = !prefs.showTeacher;
    teacherNameEl.textContent = prefs.showTeacher ? getTeacherName() : "";

    header.style.setProperty("--section03-primary", prefs.primary || "var(--primary)");
    header.style.setProperty("--section03-secondary", prefs.secondary || "var(--primary-2)");
  }

  function openSettingsDialog() {
    const root = document.getElementById("modal-root");
    if (!root) return;

    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.setAttribute("role", "presentation");

    const panel = document.createElement("section");
    panel.className = "modal-card";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "تخصيص الشريط العلوي");

    const heading = document.createElement("h2");
    heading.textContent = "تخصيص الشريط العلوي";

    const form = document.createElement("form");
    form.className = "section03-header-controls";

    const addSelect = () => {
      const label = document.createElement("label");
      label.textContent = "حجم الشريط";
      const select = document.createElement("select");
      select.name = "size";
      for (const [value, title] of [["small", "صغير"], ["medium", "متوسط"], ["large", "كبير"]]) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = title;
        select.append(option);
      }
      select.value = prefs.size;
      label.append(select);
      form.append(label);
    };

    const addCheck = (key, title) => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = key;
      input.checked = Boolean(prefs[key]);
      label.append(input, document.createTextNode(title));
      form.append(label);
    };

    const addColor = (key, title) => {
      const label = document.createElement("label");
      label.textContent = title;
      const input = document.createElement("input");
      input.type = "color";
      input.name = key;
      input.value = validColor(prefs[key]) ? prefs[key] : (key === "primary" ? "#123a6d" : "#1d5d96");
      label.append(input);
      form.append(label);
    };

    addSelect();
    addCheck("showBanner", "إظهار الشعار");
    addCheck("showTeacher", "إظهار اسم المعلم");
    addCheck("showYear", "إظهار السنة الدراسية");
    addColor("primary", "اللون الأساسي");
    addColor("secondary", "اللون الثانوي");

    const actions = document.createElement("div");
    actions.className = "form-actions";

    const save = document.createElement("button");
    save.type = "submit";
    save.className = "btn primary";
    save.textContent = "حفظ";

    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "btn secondary";
    cancel.textContent = "إلغاء";

    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "btn secondary";
    reset.textContent = "استعادة الافتراضي";

    actions.append(save, cancel, reset);
    panel.append(heading, form, actions);
    backdrop.append(panel);
    root.append(backdrop);

    const close = () => backdrop.remove();

    cancel.onclick = close;
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) close();
    });

    form.onsubmit = (event) => {
      event.preventDefault();
      const fd = new FormData(form);
      prefs = {
        size: String(fd.get("size") || defaults.size),
        showBanner: fd.get("showBanner") === "on",
        showTeacher: fd.get("showTeacher") === "on",
        showYear: fd.get("showYear") === "on",
        primary: validColor(fd.get("primary")) ? String(fd.get("primary")) : "",
        secondary: validColor(fd.get("secondary")) ? String(fd.get("secondary")) : "",
      };
      persist();
      apply();
      close();
    };

    reset.onclick = () => {
      prefs = { ...defaults };
      persist();
      apply();
      close();
    };
  }

  function init() {
    const header = document.querySelector(".app-header");
    if (!header) return;

    const style = document.createElement("style");
    style.textContent = `
      .app-header{
        background:linear-gradient(135deg,var(--section03-primary,var(--primary)),var(--section03-secondary,var(--primary-2)));
        grid-template-columns:minmax(44px,auto) minmax(0,1fr) minmax(44px,auto);
      }
      .app-header .school-brand{min-width:0;overflow:hidden;}
      .app-header .icon-button{min-width:44px;min-height:44px;}
      .section03-teacher-name{display:block;font-size:.72rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .section03-teacher-name[hidden],.teacher-name-banner[hidden],#academic-year[hidden]{display:none!important;}
      .app-header[data-section03-size="small"] .teacher-name-banner{max-width:150px;}
      .app-header[data-section03-size="small"]{padding-block:4px;}
      .app-header[data-section03-size="large"] .teacher-name-banner{max-width:290px;}
      .app-header[data-section03-size="large"]{padding-block:12px;}
      .section03-header-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;}
      .section03-header-controls label{display:flex;align-items:center;gap:8px;min-height:44px;}
      .section03-header-controls input[type="checkbox"]{width:20px;height:20px;}
      @media(max-width:340px){.app-header{gap:4px;padding-inline:6px;}.school-brand small{font-size:.54rem;}}
    `;
    document.head.append(style);

    const settings = document.getElementById("settings-button");
    if (settings) {
      settings.setAttribute("aria-haspopup", "dialog");
      settings.setAttribute("data-section03-open", "true");
      settings.removeEventListener("click", openSettingsDialog);
      settings.addEventListener("click", openSettingsDialog);
    }

    const brand = header.querySelector(".school-brand");
    if (brand && !brand.querySelector("#section03-header-shortcut")) {
      const shortcut = document.createElement("button");
      shortcut.type = "button";
      shortcut.className = "icon-button no-print";
      shortcut.id = "section03-header-shortcut";
      shortcut.textContent = "🎛️";
      shortcut.title = "تخصيص الشريط العلوي";
      shortcut.setAttribute("aria-label", "تخصيص الشريط العلوي");
      shortcut.onclick = openSettingsDialog;
      brand.append(shortcut);
    }

    apply();

    const observer = new MutationObserver(() => {
      if (document.querySelector(".app-header")) apply();
    });
    observer.observe(header, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();

