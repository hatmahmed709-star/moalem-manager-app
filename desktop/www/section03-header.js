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
    iconColor: "#ffffff",
    logoData: "",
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
        iconColor: validColor(raw.iconColor) ? raw.iconColor : "#ffffff",
        logoData: typeof raw.logoData === "string" && /^data:image\/(?:png|jpeg|webp);base64,/.test(raw.logoData) && raw.logoData.length < 500000 ? raw.logoData : "",
      };
    } catch (_error) {
      return { ...defaults };
    }
  }

  let prefs = load();

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
      return true;
    } catch (_error) {
      return false;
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
    if (banner) {
      banner.hidden = !prefs.showBanner;
      const nextLogo = prefs.logoData || "assets/name-bg.jpg";
      if (banner.getAttribute("src") !== nextLogo) banner.setAttribute("src", nextLogo);
    }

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
    const teacherText = prefs.showTeacher ? getTeacherName() : "";
    if (teacherNameEl.textContent !== teacherText) teacherNameEl.textContent = teacherText;

    header.style.setProperty("--section03-primary", prefs.primary || "var(--primary)");
    header.style.setProperty("--section03-secondary", prefs.secondary || "var(--primary-2)");
    header.style.setProperty("--section03-icon-color", prefs.iconColor);
  }

  function openSettingsDialog() {
    const root = document.getElementById("modal-root");
    if (!root) return;
    if (root.querySelector(".modal-backdrop")) return;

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
    addColor("iconColor", "لون الأيقونات");
    const logoLabel = document.createElement("label");
    logoLabel.textContent = "تغيير شعار المدرسة (PNG أو JPEG أو WebP، حتى ٢٥٠ كيلوبايت)";
    const logoInput = document.createElement("input");
    logoInput.type = "file";
    logoInput.accept = "image/png,image/jpeg,image/webp";
    logoLabel.append(logoInput);
    form.append(logoLabel);
    const saveStatus = document.createElement("p");
    saveStatus.setAttribute("role", "status");
    saveStatus.setAttribute("aria-live", "polite");
    form.append(saveStatus);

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

    const removeLogo = document.createElement("button");
    removeLogo.type = "button";
    removeLogo.className = "btn secondary";
    removeLogo.textContent = "إزالة الشعار المخصص";
    let logoRemoved = false;

    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "btn secondary";
    reset.textContent = "استعادة الافتراضي";

    actions.append(save, cancel, reset, removeLogo);
    panel.append(heading, form, actions);
    backdrop.append(panel);
    root.replaceChildren(backdrop);

    const originalPrefs = { ...prefs };
    let saved = false;
    let busy = false;
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      if (!saved) { prefs = originalPrefs; apply(); }
      backdrop.remove();
      document.removeEventListener("keydown", onKeyDown);
      if (dialogObserver) dialogObserver.disconnect();
    };
    const dialogObserver = new MutationObserver(() => {
      if (!backdrop.isConnected) close();
    });
    dialogObserver.observe(root, { childList: true });
    const onKeyDown = (event) => {
      if (event.key === "Escape" && backdrop.isConnected) {
        event.preventDefault();
        close();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    cancel.onclick = close;
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) close();
    });

    removeLogo.onclick = () => {
      if (busy || closed) return;
      logoRemoved = true;
      logoInput.value = "";
      prefs = { ...prefs, logoData: "" };
      apply();
      saveStatus.textContent = "معاينة إزالة الشعار — اضغط حفظ للاعتماد";
    };

    const preview = () => {
      const fd = new FormData(form);
      prefs = {
        ...prefs,
        size: String(fd.get("size") || defaults.size),
        showBanner: fd.get("showBanner") === "on",
        showTeacher: fd.get("showTeacher") === "on",
        showYear: fd.get("showYear") === "on",
        primary: validColor(fd.get("primary")) ? String(fd.get("primary")) : "",
        secondary: validColor(fd.get("secondary")) ? String(fd.get("secondary")) : "",
        iconColor: validColor(fd.get("iconColor")) ? String(fd.get("iconColor")) : "#ffffff",
      };
      apply();
      saveStatus.textContent = "معاينة مؤقتة — لم تُحفظ التغييرات";
    };
    form.addEventListener("input", preview);
    form.addEventListener("change", (event) => { if (event.target !== logoInput) preview(); });

    form.onsubmit = async (event) => {
      event.preventDefault();
      if (busy || closed) return;
      busy = true;
      save.disabled = true;
      const fd = new FormData(form);
      let logoData = logoRemoved ? "" : prefs.logoData;
      const file = logoInput.files?.[0];
      if (file) {
        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 250000) {
          saveStatus.textContent = "صيغة الشعار غير مدعومة أو حجمه أكبر من المسموح.";
          busy = false;
          save.disabled = false;
          return;
        }
        try {
          logoData = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("read failed"));
            reader.readAsDataURL(file);
          });
        } catch (_error) {
          saveStatus.textContent = "تعذر قراءة صورة الشعار.";
          busy = false;
          save.disabled = false;
          return;
        }
      }
      if (closed || !backdrop.isConnected) return;
      const next = {
        size: String(fd.get("size") || defaults.size),
        showBanner: fd.get("showBanner") === "on",
        showTeacher: fd.get("showTeacher") === "on",
        showYear: fd.get("showYear") === "on",
        primary: validColor(fd.get("primary")) ? String(fd.get("primary")) : "",
        secondary: validColor(fd.get("secondary")) ? String(fd.get("secondary")) : "",
        iconColor: validColor(fd.get("iconColor")) ? String(fd.get("iconColor")) : "#ffffff",
        logoData,
      };
      prefs = next;
      if (!persist()) {
        prefs = originalPrefs;
        apply();
        saveStatus.textContent = "فشل حفظ الإعدادات؛ لم تُعتمد التغييرات.";
        busy = false;
        save.disabled = false;
        return;
      }
      saved = true;
      apply();
      close();
      const status = document.getElementById("toast-root");
      if (status) status.textContent = "تم حفظ إعدادات الشريط العلوي بنجاح";
    };

    reset.onclick = () => {
      if (busy || closed) return;
      const previous = prefs;
      prefs = { ...defaults };
      if (!persist()) {
        prefs = previous;
        apply();
        saveStatus.textContent = "فشل استعادة الإعدادات الافتراضية.";
        return;
      }
      saved = true;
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
      .app-header .icon-button{min-width:44px;min-height:44px;color:var(--section03-icon-color,#fff);}
      .app-header #settings-button{grid-column:1;}
      .app-header .school-brand{grid-column:2;}
      .app-header #alerts-button{grid-column:3;}
      .app-header{direction:rtl;}
      .app-header[data-section03-size="medium"]{padding-block:7px;}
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

    // The existing settings button belongs exclusively to app.js/openSettings.
    // Expose customization to the main settings menu; do not add a second click handler.
    window.moalemSection03Header = Object.freeze({ open: openSettingsDialog, apply });

    apply();

    // Header preferences are reapplied after the existing app settings refresh.
    // Avoid observing mutations generated by apply() itself.
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();

